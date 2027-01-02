import {mat4} from "gl-matrix";
import RedGPUContext from "../../context/RedGPUContext";
import getPreferredSrgbFormat from "../../utils/texture/getPreferredSrgbFormat";
import Geometry from "../../geometry/Geometry";
import Primitive from "../../primitive/core/Primitive";
import StorageBuffer from "../../resources/buffer/storageBuffer/StorageBuffer";
import ResourceManager from "../../resources/core/resourceManager/ResourceManager";

import validateUintRange from "../../runtimeChecker/validateFunc/validateUintRange";
import createBasePipeline from "../mesh/core/pipeline/createBasePipeline";
import PIPELINE_TYPE from "../mesh/core/pipeline/PIPELINE_TYPE";
import type {LODGPURenderInfo} from "../mesh/core/LODManager";
import VertexGPURenderInfo from "../mesh/core/VertexGPURenderInfo";
import Mesh from "../mesh/Mesh";
import RenderViewStateData from "../view/core/RenderViewStateData";
import InstancingMeshObject3D from "./core/InstancingMeshObject3D";
import cullingComputeSource from "./shader/instanceCullingCompute.wgsl";
import vertexModuleSourceHead from "./shader/instanceMeshVertex_head.wgsl";
import vertexModuleSourceBasic from "./shader/instanceMeshVertex_basic.wgsl";
import vertexModuleSourcePbr from "./shader/instanceMeshVertex_Pbr.wgsl";
import vertexModuleSourceInputBasic from "./shader/instanceMeshVertex_input_basic.wgsl";
import vertexModuleSourceOutputBasic from "./shader/instanceMeshVertex_output_basic.wgsl";
import vertexModuleSourceInputPbr from "./shader/instanceMeshVertex_input_Pbr.wgsl";
import vertexModuleSourceOutputPbr from "./shader/instanceMeshVertex_output_Pbr.wgsl";
import vertexModuleSourceShadow from "./shader/instanceMeshVertex_shadow.wgsl";
import PBRMaterial from "../../material/pbrMaterial/PBRMaterial";
import {ABaseMaterial} from "../../material/core";
import type BitmapTexture from "../../resources/texture/BitmapTexture";

type InstancingMaterialExtended = ABaseMaterial & {
    displacementTexture?: BitmapTexture | null;
    displacementScale?: number;
};

const VERTEX_SHADER_MODULE_NAME = "VERTEX_MODULE_INSTANCING";
const VERTEX_MODULE_SOURCE_ONLY_FRAGMENT_PBR = vertexModuleSourceBasic.replace(
    'return output;',
    `    output.uv1 = input_uv;

    // Scale calculations (KHR_materials_volume thickness/attenuation scaling)
    let combinedModelMatrix = u_instanceGroupModelMatrix * u_modelMatrix;
    let nodeScaleX = length(u_modelMatrix[0].xyz);
    let nodeScaleY = length(u_modelMatrix[1].xyz);
    let nodeScaleZ = length(u_modelMatrix[2].xyz);
    let volumeScaleX = length(combinedModelMatrix[0].xyz);
    let volumeScaleY = length(combinedModelMatrix[1].xyz);
    let volumeScaleZ = length(combinedModelMatrix[2].xyz);
    output.localNodeScale_volumeScale = vec2<f32>(
        pow(nodeScaleX * nodeScaleY * nodeScaleZ, 1.0 / 3.0),
        pow(volumeScaleX * volumeScaleY * volumeScaleZ, 1.0 / 3.0)
    );

    return output;`
);
const VERTEX_BIND_GROUP_DESCRIPTOR_NAME = "VERTEX_BIND_GROUP_DESCRIPTOR_INSTANCING";
const CULLING_COMPUTE_MODULE_NAME = "CULLING_COMPUTE_MODULE_INSTANCING";
const INDIRECT_ARGS_SIZE = 20;
const TEMP_LOD_SLOT_INDEXES = new Uint32Array(8);
const TEMP_INDIRECT_DRAW_DATA = new Uint32Array(5);
const TEMP_GROUP_NORMAL_MATRIX = new Float32Array(16);
const TEMP_VEC3 = new Float32Array(3);

/**
 * [KO] 단일 지오메트리와 재질을 공유하는 다수의 메시를 단일 드로우 콜로 렌더링하는 GPU 인스턴싱 메시 클래스입니다.
 * [EN] GPU instancing mesh class that renders multiple meshes sharing a single geometry and material in a single draw call.
 *
 * [KO] 각 인스턴스(`InstancingMeshObject3D`)는 개별 위치, 회전, 스케일, 불투명도(`opacity`)를 가지며, GPU 컴퓨트 셰이더 기반 프러스텀 컬링과 LOD(Level of Detail)를 지원합니다.
 * [EN] Each instance (`InstancingMeshObject3D`) has independent position, rotation, scale, and `opacity`, supporting GPU compute shader-based frustum culling and Level of Detail (LOD).
 *
 * ### Example
 * ```typescript
 * const instancingMesh = new RedGPU.Display.InstancingMesh(redGPUContext, 1000, 100, geometry, material);
 * scene.addChild(instancingMesh);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/instancedMesh/simple/"></iframe>
 *
 * @see [InstancingMesh Simple example](/RedGPU/examples/3d/instancedMesh/simple/)
 * @see [InstancingMesh Sphere example](/RedGPU/examples/3d/instancedMesh/sphere/)
 * @see [InstancingMesh GPU LOD example](/RedGPU/examples/3d/lod/InstanceMeshGPULOD/)
 * @see [InstancingMesh GPU LOD Material example](/RedGPU/examples/3d/lod/InstanceMeshGPULOD_material/)
 * @category Mesh
 */
class InstancingMesh<TMaterial extends ABaseMaterial = ABaseMaterial> extends Mesh<TMaterial> {
    /**
     * [KO] `InstancingMesh` 인스턴스를 생성합니다.
     * [EN] Creates an `InstancingMesh` instance.
     *
     * ### Example
     * ```typescript
     * const instancingMesh = new RedGPU.Display.InstancingMesh(redGPUContext, 1000, 100, geometry, material);
     * ```
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     * @param maxInstanceCount -
     * [KO] 생성 가능한 최대 인스턴스 개수 (`InstancingMesh.getLimitSize` 한계값으로 클램프)
     * [EN] Maximum number of instances that can be created (clamped to `InstancingMesh.getLimitSize` limit)
     * @param instanceCount -
     * [KO] 초기 활성 인스턴스 개수 (최대 인스턴스 개수로 클램프)
     * [EN] Initial active instance count (clamped to maximum instance count)
     * @param geometry -
     * [KO] 지오메트리 또는 프리미티브 객체 (선택)
     * [EN] Geometry or primitive object (optional)
     * @param material -
     * [KO] 적용할 재질 객체 (선택)
     * [EN] Material object to apply (optional)
     */
    constructor(
        redGPUContext: RedGPUContext,
        maxInstanceCount: number,
        instanceCount: number,
        geometry?: Geometry | Primitive,
        material?: TMaterial | null
    ) {
        super(redGPUContext, geometry, material);
        this.#redGPUContext = redGPUContext;

        const limitNum = InstancingMesh.getLimitSize(this.#redGPUContext);
        this.#maxInstanceCount = Math.min(maxInstanceCount, limitNum);
        this.#instanceCount = Math.min(instanceCount, this.#maxInstanceCount);

        const {indirectDrawBuffer, cullingUniformBuffer} = this.#init();
        this.#indirectDrawBuffer = indirectDrawBuffer;
        this.#cullingUniformBuffer = cullingUniformBuffer;
        if (this.gpuRenderInfo) {
            this.gpuRenderInfo.vertexUniformInfo = redGPUContext.resourceManager.wgslParser.parse(`INSTANCING_MESH_VERTEX_${this.#maxInstanceCount}_${this.uuid}`, this.#getVertexModuleSource(this.geometry, this.material)).storage.instanceUniforms;
        }
        this.#rebuildInstanceUniformBuffer();
        this.#updateVisibilityStride();
        const {
            visibilityBuffer,
            cullingComputePipeline,
            cullingBindGroup
        } = this.#initGPURenderInfos(this.#redGPUContext);
        this.#visibilityBuffer = visibilityBuffer;
        this.#cullingComputePipeline = cullingComputePipeline;
        this.#cullingBindGroup = cullingBindGroup;
        this.instanceCount = this.#instanceCount;
    }

    /**
     * [KO] 개별 인스턴스 변환/속성 데이터가 변경되어 GPU 버퍼 갱신이 필요한지 여부
     * [EN] Whether individual instance transform or property data has changed and requires a GPU buffer update
     */
    dirtyInstanceMeshObject3D: boolean = true;
    /**
     * [KO] 활성 인스턴스 개수가 변경되었는지 여부
     * [EN] Whether the active instance count has changed
     */
    dirtyInstanceNum: boolean = true;
    #lastLodSlotIndexes: Uint32Array = new Uint32Array(8);

    #lastUpdateMSAAID: string = '';
    #prevIsDirect2DOverlay: boolean = false;
    #redGPUContext: RedGPUContext;
    #instanceCount: number = 1;
    #maxInstanceCount: number = 1;
    #instanceChildren: InstancingMeshObject3D[] = [];

    #displacementScale: number = 0;
    #useDisplacementTexture: boolean = false;
    #prevGroupModelMatrix: Float32Array = new Float32Array(16);
    #hasPrevGroupModelMatrix: boolean = false;
    #needUpdatePrevGroupMatrix: boolean = false;
    #lastMotionUpdateTimestamp: number = -1;

    #cullingComputePipeline: GPUComputePipeline | null;
    #cullingBindGroup: GPUBindGroup | null;
    #cullingUniformBuffer: StorageBuffer | null;

    #visibilityBuffer: StorageBuffer | null;
    #visibilityStrideBytes: number = 0;
    #visibilityStrideU32: number = 0;

    #indirectDrawBuffer: GPUBuffer | null;

    #lodGPURenderInfoList: LODGPURenderInfo[] = [];

    /**
     * [KO] `InstancingMesh` 인스턴스 식별자입니다. 번들러 난독화 환경에서도 안전하게 타입을 판별합니다.
     * [EN] Type guard flag for `InstancingMesh` instances, safe under bundler class-name minification.
     *
     * @returns
     * [KO] `true`
     * [EN] `true`
     */
    get isInstancingMesh(): boolean {
        return true;
    }

    /**
     * [KO] 현재 렌더링에 활성화된 인스턴스 개수를 반환하거나 설정합니다. (`0` ~ `maxInstanceCount`)
     * [EN] Returns or sets the number of active instances for rendering. (`0` to `maxInstanceCount`)
     *
     * [KO] 설정된 개수에 맞춰 `instanceChildren` 배열의 `InstancingMeshObject3D` 요소가 자동으로 생성되거나 조정됩니다.
     * [EN] `InstancingMeshObject3D` elements in `instanceChildren` are automatically created or adjusted according to the set count.
     *
     * @returns
     * [KO] 활성 인스턴스 개수
     * [EN] Active instance count
     */
    get instanceCount(): number {
        return this.#instanceCount;
    }

    set instanceCount(count: number) {
        validateUintRange(count);
        this.#instanceCount = Math.min(count, this.#maxInstanceCount);
        if (this.#instanceChildren.length > this.#instanceCount) {
            this.#instanceChildren.length = this.#instanceCount;
        }
        let i = this.#instanceCount;
        while (i--) {
            if (!this.#instanceChildren[i]) {
                this.#instanceChildren[i] = new InstancingMeshObject3D(this.#redGPUContext, i, this);
            }
        }
        this.dirtyInstanceNum = true;
    }

    /**
     * [KO] 허용 가능한 최대 인스턴스 개수를 반환합니다.
     * [EN] Returns the maximum allowed instance count.
     *
     * @returns
     * [KO] 최대 인스턴스 개수
     * [EN] Maximum instance count
     */
    get maxInstanceCount(): number {
        return this.#maxInstanceCount;
    }

    /**
     * [KO] 개별 인스턴스의 트랜스폼과 속성을 제어하는 자식 객체(`InstancingMeshObject3D`) 배열을 반환합니다.
     * [EN] Returns the array of child objects (`InstancingMeshObject3D`) controlling transform and properties of each instance.
     *
     * @returns
     * [KO] `InstancingMeshObject3D` 인스턴스 배열
     * [EN] Array of `InstancingMeshObject3D` instances
     */
    get instanceChildren(): InstancingMeshObject3D[] {
        return this.#instanceChildren;
    }

    /**
     * [KO] 현재 디바이스의 스토리지 버퍼 바인딩 한도(`maxStorageBufferBindingSize`)를 기준으로 생성 가능한 최대 인스턴스 개수를 계산합니다.
     * [EN] Calculates the maximum number of instances that can be created based on the current device's storage buffer binding limit (`maxStorageBufferBindingSize`).
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     * @returns
     * [KO] 하드웨어 한계 기반 최대 인스턴스 개수
     * [EN] Hardware-limited maximum instance count
     */
    static getLimitSize(redGPUContext: RedGPUContext): number {
        const headSize = 256;
        const perInstanceSize = (16 + 16 + 1) * 4;

        const SAFE_MAX_SIZE = 134217728 * 4;
        const maxStorageBufferBindingSize = Math.min(redGPUContext.detector.activeLimits.maxStorageBufferBindingSize, SAFE_MAX_SIZE);

        return Math.floor((maxStorageBufferBindingSize - headSize) / perInstanceSize);
    }

    /**
     * [KO] 인스턴싱 메시의 GPU 프러스텀 컬링을 수행하고 렌더 패스에 드로우 명령을 기록합니다.
     * [EN] Performs GPU frustum culling for the instancing mesh and records draw commands into the render pass.
     *
     * @param renderViewStateData -
     * [KO] 현재 뷰의 렌더링 상태 데이터
     * [EN] Render view state data for the current view
     * @param shadowRender -
     * [KO] 그림자 맵 렌더링 패스 여부 (기본값: `false`)
     * [EN] Whether it is a shadow map rendering pass (default: `false`)
     */
    render(renderViewStateData: RenderViewStateData, shadowRender: boolean = false): void {
        if (this.dirtyLOD) {
            this.#updateVisibilityStride();
            this.#initGPURenderInfos(this.#redGPUContext);
            this.dirtyInstanceNum = true;
            this.dirtyLOD = false;
            return;
        }
        const {view, currentRenderPassEncoder, renderResults} = renderViewStateData;
        const {scene} = view;
        const {shadowManager} = scene;
        const {directionalShadowManager} = shadowManager;
        const {castingList} = directionalShadowManager;
        if (this.dirtyTransform) {
            this.#updateTransformMatrix();
        }
        if (this.geometry && this.material) {
            renderResults.num3DObjects++;
        } else {
            renderResults.num3DGroups++;
        }
        const redGPUContext = this.#redGPUContext;
        if (this.geometry && this.material) {
            const {antialiasingManager} = redGPUContext;
            if (this.#lastUpdateMSAAID !== antialiasingManager.msaaID) {
                this.dirtyPipeline = true;
                this.#lastUpdateMSAAID = antialiasingManager.msaaID;
            }
            if (this.#prevIsDirect2DOverlay !== renderViewStateData.isDirect2DOverlay) {
                this.dirtyPipeline = true;
                this.#prevIsDirect2DOverlay = renderViewStateData.isDirect2DOverlay;
            }
            if (!this.gpuRenderInfo) {
                this.#initGPURenderInfos(redGPUContext);
            }
            let dirtyPipeline: boolean = this.dirtyPipeline || this.material.dirtyPipeline;
            if (!dirtyPipeline) {
                for (const lod of this.LODManager.LODList) {
                    if (lod.material?.dirtyPipeline) {
                        dirtyPipeline = true;
                        break;
                    }
                }
            }
            if (dirtyPipeline) {
                this.#updatePipelineState(renderViewStateData);
                const lodList = this.LODManager.LODList;
                for (let i = 0, len = lodList.length; i < len; i++) {
                    const lodMat = lodList[i].material;
                    if (lodMat) lodMat.dirtyPipeline = false;
                }
            }
            if (!shadowRender) {
                this.#performGPUCulling(renderViewStateData);
            }
            this.#renderGeometry(renderViewStateData, shadowRender, shadowRender ? currentRenderPassEncoder : null);
        }
        if (this.castShadow && this.geometry && this.material) {
            castingList[castingList.length] = this;
        }
        const {children} = this;
        let i = children.length;
        while (i--) {
            children[i].dirtyTransform = this.dirtyTransform;
            children[i].render(renderViewStateData);
        }
        this.dirtyTransform = false;
    }

    /**
     * [KO] `InstancingMesh` 인스턴스를 파기하고 할당된 인스턴싱 전용 GPU 버퍼 및 파이프라인 리소스를 해제합니다.
     * [EN] Destroys the `InstancingMesh` instance and releases allocated instancing-specific GPU buffers and pipeline resources.
     */
    destroy() {
        super.destroy();

        if (this.#indirectDrawBuffer) {
            this.#redGPUContext.commandEncoderManager.addDeferredDestroy(this.#indirectDrawBuffer);
            this.#indirectDrawBuffer = null;
        }

        if (this.#cullingUniformBuffer) {
            this.#cullingUniformBuffer.destroy();
            this.#cullingUniformBuffer = null;
        }

        if (this.#visibilityBuffer) {
            this.#visibilityBuffer.destroy();
            this.#visibilityBuffer = null;
        }

        if (this.gpuRenderInfo) {
            if (this.gpuRenderInfo.vertexUniformBuffer) {
                this.gpuRenderInfo.vertexUniformBuffer.destroy();
            }
            this.gpuRenderInfo = null;
        }

        this.#cullingComputePipeline = null;
        this.#cullingBindGroup = null;

        this.#lodGPURenderInfoList = [];

        this.#instanceChildren.forEach(child => {
            if ('destroy' in child && typeof child.destroy === 'function') {
                child.destroy();
            }
        });
        this.#instanceChildren.length = 0;


    }

    #updateTransformMatrix(): void {
        const toRad = Math.PI / 180;
        mat4.identity(this.localMatrix);
        TEMP_VEC3[0] = this.x;
        TEMP_VEC3[1] = this.y;
        TEMP_VEC3[2] = this.z;
        mat4.translate(this.localMatrix, this.localMatrix, TEMP_VEC3);
        mat4.rotateX(this.localMatrix, this.localMatrix, this.rotationX * toRad);
        mat4.rotateY(this.localMatrix, this.localMatrix, this.rotationY * toRad);
        mat4.rotateZ(this.localMatrix, this.localMatrix, this.rotationZ * toRad);
        TEMP_VEC3[0] = this.scaleX;
        TEMP_VEC3[1] = this.scaleY;
        TEMP_VEC3[2] = this.scaleZ;
        mat4.scale(this.localMatrix, this.localMatrix, TEMP_VEC3);
        const parent = this.parent;
        if (parent?.modelMatrix) {
            mat4.multiply(this.modelMatrix, parent.modelMatrix, this.localMatrix);
        } else {
            mat4.copy(this.modelMatrix, this.localMatrix);
        }
    }

    #updatePipelineState(renderViewStateData: RenderViewStateData): void {
        this.dirtyTransform = true;
        const material = this.material;
        if (material?.dirtyPipeline) {
            material._updateFragmentState();
        }
        this.#updatePipelines(renderViewStateData.isDirect2DOverlay);
        if (material) material.dirtyPipeline = false;
        this.dirtyPipeline = false;
        renderViewStateData.renderResults.numDirtyPipelines++;
    }

    #renderGeometry(
        renderViewStateData: RenderViewStateData,
        shadowRender: boolean,
        renderPassEncoder: GPURenderPassEncoder | null
    ): void {
        const gpuRenderInfo = this.gpuRenderInfo;
        if (!gpuRenderInfo) return;
        const {pipeline, shadowPipeline} = gpuRenderInfo;
        const {view, renderResults, renderBundleResults} = renderViewStateData
        this.#updateDisplacementUniforms();
        this.#updateInstanceUniforms(renderViewStateData, shadowRender);
        const fragmentUniformBindGroup = this.material?.gpuRenderInfo?.fragmentUniformBindGroup ?? null;
        const presentationFormat = navigator.gpu.getPreferredCanvasFormat();
        const srgbFormat: GPUTextureFormat = getPreferredSrgbFormat(presentationFormat);
        let bundleEncoder: GPURenderBundleEncoder | null = null;
        let targetEncoder: GPURenderPassEncoder | GPURenderBundleEncoder;
        if (renderPassEncoder) {
            targetEncoder = renderPassEncoder;
        } else {
            const bundleEncoderDescriptor: GPURenderBundleEncoderDescriptor = renderViewStateData.isDirect2DOverlay
                ? {
                    colorFormats: [srgbFormat],
                    sampleCount: 1,
                    label: this.uuid,
                }
                : {
                    ...view.basicRenderBundleEncoderDescriptor,
                    label: this.uuid,
                };
            bundleEncoder = this.#redGPUContext.gpuDevice.createRenderBundleEncoder(bundleEncoderDescriptor);
            targetEncoder = bundleEncoder;
        }
        const activePipeline = shadowRender ? shadowPipeline : pipeline;
        if (!activePipeline || !fragmentUniformBindGroup) return;
        targetEncoder.setBindGroup(0, view.systemUniform_Vertex_UniformBindGroup);
        targetEncoder.setBindGroup(2, fragmentUniformBindGroup);
        targetEncoder.setPipeline(activePipeline);

        const indirectArgsSize = INDIRECT_ARGS_SIZE;

        const vertexUniformBindGroup = gpuRenderInfo.vertexUniformBindGroup;
        if (!this.geometry || !vertexUniformBindGroup) return;
        this.#renderGeometryWithBuffer(
            targetEncoder,
            this.geometry,
            vertexUniformBindGroup,
            fragmentUniformBindGroup,
            0,
            indirectArgsSize,
        );

        const lodList = this.LODManager.LODList;
        for (let index = 0, len = lodList.length; index < len; index++) {
            const lod = lodList[index];
            const lodRenderInfo = this.#lodGPURenderInfoList[index];
            targetEncoder.setPipeline(lodRenderInfo.pipeline);
            this.#renderGeometryWithBuffer(
                targetEncoder,
                lod.geometry,
                lodRenderInfo.vertexUniformBindGroup,
                lod.material?.gpuRenderInfo?.fragmentUniformBindGroup ?? fragmentUniformBindGroup,
                index + 1,
                indirectArgsSize,
            );
        }

        if (bundleEncoder) {
            const renderBundle = bundleEncoder.finish({
                label: `${this.name}_Instancing`
            });
            if (renderViewStateData.isScene2DMode) {
                renderBundleResults.bundleListBasicList[renderBundleResults.bundleListBasicList.length] = renderBundle;
            } else if (this.material?.use2PathRender) {
                renderBundleResults.bundleListRender2PathLayer[renderBundleResults.bundleListRender2PathLayer.length] = renderBundle;
            } else {
                renderBundleResults.bundleListBasicList[renderBundleResults.bundleListBasicList.length] = renderBundle;
            }
        }

        const activeCount = this.#instanceCount;
        renderResults.numDrawCalls += 1 + lodList.length;
        if (!shadowRender) {
            renderResults.numInstances += activeCount;
        }
        if (activeCount > 0) {
            if (this.geometry.indexBuffer) {
                const {indexCount, triangleCount} = this.geometry.indexBuffer;
                renderResults.numTriangles += triangleCount * activeCount;
                renderResults.numPoints += indexCount * activeCount;
            } else {
                const {vertexCount, triangleCount} = this.geometry.vertexBuffer;
                renderResults.numTriangles += triangleCount * activeCount;
                renderResults.numPoints += vertexCount * activeCount;
            }
        }
    }

    #renderGeometryWithBuffer(
        renderPassEncoder: GPURenderPassEncoder | GPURenderBundleEncoder,
        geometry: Geometry | Primitive,
        vertexUniformBindGroup: GPUBindGroup,
        fragmentUniformBindGroup: GPUBindGroup,
        lodIndex: number,
        indirectArgsSize: number
    ): void {
        const indirectDrawBuffer = this.#indirectDrawBuffer;
        if (!indirectDrawBuffer) return;
        const {vertexBuffer, indexBuffer} = geometry;
        const offsetInBuffer = indirectArgsSize * lodIndex;
        renderPassEncoder.setBindGroup(1, vertexUniformBindGroup);
        renderPassEncoder.setBindGroup(2, fragmentUniformBindGroup);
        renderPassEncoder.setVertexBuffer(0, vertexBuffer.gpuBuffer);
        if (indexBuffer) {
            const {gpuBuffer: indexGPUBuffer, format} = indexBuffer;
            renderPassEncoder.setIndexBuffer(indexGPUBuffer, format);
            renderPassEncoder.drawIndexedIndirect(indirectDrawBuffer, offsetInBuffer);
        } else {
            renderPassEncoder.drawIndirect(indirectDrawBuffer, offsetInBuffer);
        }
    }

    #updateDisplacementUniforms(): void {
        const gpuRenderInfo = this.gpuRenderInfo;
        if (!gpuRenderInfo?.vertexUniformBuffer || !gpuRenderInfo.vertexUniformInfo) return;
        const {vertexUniformBuffer, vertexUniformInfo} = gpuRenderInfo;
        const extMat: InstancingMaterialExtended | null = this.material;
        const displacementTexture = extMat?.displacementTexture;
        const displacementScale = extMat?.displacementScale ?? 0;
        const {members} = vertexUniformInfo;
        if (members.displacementScale !== undefined && this.#displacementScale !== displacementScale) {
            this.#displacementScale = displacementScale;
            vertexUniformBuffer.dataViewF32[members.displacementScale.uniformOffset / 4] = displacementScale;
        }
        if (members.useDisplacementTexture !== undefined && this.#useDisplacementTexture !== !!displacementTexture) {
            this.#useDisplacementTexture = !!displacementTexture;
            vertexUniformBuffer.dataViewF32[members.useDisplacementTexture.uniformOffset / 4] = displacementTexture ? 1 : 0;
        }
    }

    #updateInstanceUniforms(renderViewStateData: RenderViewStateData, shadowRender: boolean): void {
        const gpuRenderInfo = this.gpuRenderInfo;
        if (!gpuRenderInfo?.vertexUniformBuffer || !gpuRenderInfo.vertexUniformInfo) return;
        const {vertexUniformBuffer, vertexUniformInfo} = gpuRenderInfo;
        const {gpuDevice} = this.#redGPUContext;
        const {members} = vertexUniformInfo;

        if (members.lodGlobalFragmentBufferSlotIndex !== undefined) {
            TEMP_LOD_SLOT_INDEXES.fill(0);
            TEMP_LOD_SLOT_INDEXES[0] = Math.max(0, this.material?.globalFragmentSlotIndex ?? 0);
            const lodList = this.LODManager.LODList;
            const lodLen = lodList.length < 7 ? lodList.length : 7;
            for (let index = 0; index < lodLen; index++) {
                const mat = lodList[index].material || this.material;
                TEMP_LOD_SLOT_INDEXES[index + 1] = Math.max(0, mat?.globalFragmentSlotIndex ?? 0);
            }

            let changed = false;
            for (let i = 0; i < 8; i++) {
                if (this.#lastLodSlotIndexes[i] !== TEMP_LOD_SLOT_INDEXES[i]) {
                    changed = true;
                    this.#lastLodSlotIndexes[i] = TEMP_LOD_SLOT_INDEXES[i];
                }
            }

            if (changed) {
                vertexUniformBuffer.dataViewU32.set(
                    TEMP_LOD_SLOT_INDEXES,
                    members.lodGlobalFragmentBufferSlotIndex.uniformOffset / 4,
                );
                gpuDevice.queue.writeBuffer(
                    vertexUniformBuffer.gpuBuffer,
                    members.lodGlobalFragmentBufferSlotIndex.uniformOffset,
                    TEMP_LOD_SLOT_INDEXES,
                );
            }
        }

        if (this.dirtyTransform) {
            vertexUniformBuffer.dataViewF32.set(
                this.modelMatrix,
                members.instanceGroupModelMatrix.uniformOffset / 4,
            );

            mat4.invert(TEMP_GROUP_NORMAL_MATRIX, this.modelMatrix);
            mat4.transpose(TEMP_GROUP_NORMAL_MATRIX, TEMP_GROUP_NORMAL_MATRIX);
            vertexUniformBuffer.dataViewF32.set(
                TEMP_GROUP_NORMAL_MATRIX,
                members.instanceGroupNormalModelMatrix.uniformOffset / 4,
            );

            if (this.modelMatrix instanceof Float32Array) {
                gpuDevice.queue.writeBuffer(
                    vertexUniformBuffer.gpuBuffer,
                    members.instanceGroupModelMatrix.uniformOffset,
                    this.modelMatrix.buffer,
                    this.modelMatrix.byteOffset,
                    this.modelMatrix.byteLength,
                );
            }
            gpuDevice.queue.writeBuffer(
                vertexUniformBuffer.gpuBuffer,
                members.instanceGroupNormalModelMatrix.uniformOffset,
                TEMP_GROUP_NORMAL_MATRIX,
            );
        }

        if (
            !shadowRender &&
            members.prevInstanceGroupModelMatrix !== undefined &&
            this.#lastMotionUpdateTimestamp !== renderViewStateData.timestamp
        ) {
            this.#lastMotionUpdateTimestamp = renderViewStateData.timestamp;
            const prevOffset = members.prevInstanceGroupModelMatrix.uniformOffset;
            if (!this.#hasPrevGroupModelMatrix) {
                mat4.copy(this.#prevGroupModelMatrix, this.modelMatrix);
                vertexUniformBuffer.dataViewF32.set(this.#prevGroupModelMatrix, prevOffset / 4);
                gpuDevice.queue.writeBuffer(
                    vertexUniformBuffer.gpuBuffer,
                    prevOffset,
                    this.#prevGroupModelMatrix.buffer,
                    this.#prevGroupModelMatrix.byteOffset,
                    this.#prevGroupModelMatrix.byteLength,
                );
                this.#hasPrevGroupModelMatrix = true;
                this.#needUpdatePrevGroupMatrix = false;
            } else if (this.dirtyTransform) {
                vertexUniformBuffer.dataViewF32.set(this.#prevGroupModelMatrix, prevOffset / 4);
                gpuDevice.queue.writeBuffer(
                    vertexUniformBuffer.gpuBuffer,
                    prevOffset,
                    this.#prevGroupModelMatrix.buffer,
                    this.#prevGroupModelMatrix.byteOffset,
                    this.#prevGroupModelMatrix.byteLength,
                );
                mat4.copy(this.#prevGroupModelMatrix, this.modelMatrix);
                this.#needUpdatePrevGroupMatrix = true;
            } else if (this.#needUpdatePrevGroupMatrix) {
                vertexUniformBuffer.dataViewF32.set(this.#prevGroupModelMatrix, prevOffset / 4);
                gpuDevice.queue.writeBuffer(
                    vertexUniformBuffer.gpuBuffer,
                    prevOffset,
                    this.#prevGroupModelMatrix.buffer,
                    this.#prevGroupModelMatrix.byteOffset,
                    this.#prevGroupModelMatrix.byteLength,
                );
                this.#needUpdatePrevGroupMatrix = false;
            }
        }

        if (this.dirtyInstanceMeshObject3D || this.dirtyInstanceNum) {
            gpuDevice.queue.writeBuffer(
                vertexUniformBuffer.gpuBuffer,
                0,
                vertexUniformBuffer.data,
            );
            this.dirtyInstanceMeshObject3D = false;
            this.dirtyInstanceNum = false;
        }
    }

    #init() {
        this.gpuRenderInfo = new VertexGPURenderInfo(
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
        );
        const totalIndirectSize = INDIRECT_ARGS_SIZE * 8;
        const indirectDrawBuffer = this.#redGPUContext.resourceManager.createManagedBuffer({
            size: totalIndirectSize,
            usage: GPUBufferUsage.INDIRECT | GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
            label: `IndirectDrawBuffer_${this.uuid}`,
        });
        const cullingUniformData = new Float32Array(40);
        const cullingUniformBuffer = new StorageBuffer(
            this.#redGPUContext,
            cullingUniformData.buffer,
            `CullingUniformBuffer_${this.uuid}`,
        );
        return {indirectDrawBuffer, cullingUniformBuffer};
    }

    #initGPURenderInfos(redGPUContext: RedGPUContext) {
        this.dirtyPipeline = true;
        const visibilityData = new ArrayBuffer(
            this.#visibilityStrideBytes * (this.LODManager.LODList.length + 1),
        );
        this.#visibilityBuffer?.destroy();
        const visibilityBuffer = new StorageBuffer(
            redGPUContext,
            visibilityData,
            `VisibilityBuffer_${this.uuid}`,
        );
        this.#visibilityBuffer = visibilityBuffer;
        this.#updatePipelines();
        const {cullingComputePipeline, cullingBindGroup} = this.#initGPUCulling(this.#redGPUContext);
        return {visibilityBuffer, cullingComputePipeline, cullingBindGroup};
    }

    #initGPUCulling(redGPUContext: RedGPUContext) {
        const {gpuDevice, resourceManager} = redGPUContext;
        const computeModuleDescriptor: GPUShaderModuleDescriptor = {
            code: this.#getCullingComputeSource(),
        };
        const computeShaderModule = resourceManager.createGPUShaderModule(
            `${CULLING_COMPUTE_MODULE_NAME}_${this.#maxInstanceCount}_${this.uuid}`,
            computeModuleDescriptor,
        );
        const computeBindGroupLayout = resourceManager.createBindGroupLayout('INSTANCING_CULLING_BGL', {
            entries: [
                {
                    binding: 0,
                    visibility: GPUShaderStage.COMPUTE,
                    buffer: {type: "read-only-storage"},
                },
                {
                    binding: 1,
                    visibility: GPUShaderStage.COMPUTE,
                    buffer: {type: "read-only-storage"},
                },
                {
                    binding: 2,
                    visibility: GPUShaderStage.COMPUTE,
                    buffer: {type: "storage"},
                },
                {
                    binding: 3,
                    visibility: GPUShaderStage.COMPUTE,
                    buffer: {type: "storage"},
                },
            ],
        });
        const computePipelineLayout = resourceManager.createGPUPipelineLayout('INSTANCING_CULLING_PL', {
            bindGroupLayouts: [computeBindGroupLayout],
        });
        this.#cullingComputePipeline = gpuDevice.createComputePipeline({
            layout: computePipelineLayout,
            compute: {
                module: computeShaderModule,
                entryPoint: "main",
            },
        });
        const vertexUniformBuffer = this.gpuRenderInfo?.vertexUniformBuffer;
        if (!this.#cullingUniformBuffer || !this.#visibilityBuffer || !this.#indirectDrawBuffer || !vertexUniformBuffer) {
            throw new Error('InstancingMesh culling buffers are not initialized.');
        }
        this.#cullingBindGroup = gpuDevice.createBindGroup({
            layout: computeBindGroupLayout,
            entries: [
                {
                    binding: 0,
                    resource: {buffer: vertexUniformBuffer.gpuBuffer},
                },
                {
                    binding: 1,
                    resource: {buffer: this.#cullingUniformBuffer.gpuBuffer},
                },
                {
                    binding: 2,
                    resource: {buffer: this.#visibilityBuffer.gpuBuffer},
                },
                {
                    binding: 3,
                    resource: {buffer: this.#indirectDrawBuffer},
                },
            ],
        });
        return {
            cullingComputePipeline: this.#cullingComputePipeline,
            cullingBindGroup: this.#cullingBindGroup,
        };
    }

    #updateCullingUniforms(renderViewStateData: RenderViewStateData): void {
        const cullingUniformBuffer = this.#cullingUniformBuffer;
        if (!cullingUniformBuffer) return;
        const {view} = renderViewStateData;
        const {gpuDevice} = this.#redGPUContext;
        const {data, dataViewU32, dataViewF32} = cullingUniformBuffer;
        const lodList = this.LODManager.LODList;
        const lodLen = lodList.length;
        dataViewU32[0] = this.#instanceCount;
        dataViewU32[1] = this.#visibilityStrideU32;
        dataViewU32[2] = lodLen;
        dataViewF32.set(view.rawCamera.position, 4);
        dataViewF32.set(renderViewStateData.frustumPlanesFlat, 8);
        for (let i = 0; i < lodLen; i++) {
            dataViewF32[32 + i] = lodList[i].distance;
        }
        gpuDevice.queue.writeBuffer(
            cullingUniformBuffer.gpuBuffer,
            0,
            data,
        );
    }

    #performGPUCulling(renderViewStateData: RenderViewStateData): void {
        const indirectDrawBuffer = this.#indirectDrawBuffer;
        const cullingComputePipeline = this.#cullingComputePipeline;
        const cullingBindGroup = this.#cullingBindGroup;
        if (!this.geometry || !indirectDrawBuffer || !cullingComputePipeline || !cullingBindGroup) return;
        const {gpuDevice, commandEncoderManager} = this.#redGPUContext;
        const {indexBuffer, vertexBuffer} = this.geometry
        this.#updateCullingUniforms(renderViewStateData);
        const indexCount = indexBuffer
            ? indexBuffer.indexCount
            : vertexBuffer.vertexCount;

        TEMP_INDIRECT_DRAW_DATA[0] = indexCount;
        TEMP_INDIRECT_DRAW_DATA[1] = 0;
        TEMP_INDIRECT_DRAW_DATA[2] = 0;
        TEMP_INDIRECT_DRAW_DATA[3] = 0;
        TEMP_INDIRECT_DRAW_DATA[4] = 0;
        gpuDevice.queue.writeBuffer(indirectDrawBuffer, 0, TEMP_INDIRECT_DRAW_DATA);

        const lodList = this.LODManager.LODList;
        for (let index = 0, len = lodList.length; index < len; index++) {
            const lodGeo = lodList[index].geometry;
            TEMP_INDIRECT_DRAW_DATA[0] = lodGeo.indexBuffer ? lodGeo.indexBuffer.indexCount : lodGeo.vertexBuffer.vertexCount;
            const offset = INDIRECT_ARGS_SIZE * (index + 1);
            gpuDevice.queue.writeBuffer(indirectDrawBuffer, offset, TEMP_INDIRECT_DRAW_DATA);
        }

        if (this.#instanceCount > 0) {
            commandEncoderManager.addPreProcessComputePass('InstancingMesh_GPUCulling_ComputePass', (computePass) => {
                computePass.setPipeline(cullingComputePipeline);
                computePass.setBindGroup(0, cullingBindGroup);
                const workgroupSize = 64;
                const workgroupCount = Math.ceil(this.#instanceCount / workgroupSize);
                if (workgroupCount > 0) {
                    computePass.dispatchWorkgroups(workgroupCount);
                }
            });
        }
    }

    #updatePipelines(isDirect2DOverlay: boolean = false): void {
        const {resourceManager, gpuDevice} = this.#redGPUContext;
        if (!this.geometry) return;
        const pipelineType = isDirect2DOverlay ? PIPELINE_TYPE.DIRECT_2D_OVERLAY : undefined;
        const vModuleDescriptor: GPUShaderModuleDescriptor = {
            code: this.#getVertexModuleSource(this.geometry, this.material),
        };
        const vertexShaderModule: GPUShaderModule = resourceManager.createGPUShaderModule(
            `${VERTEX_SHADER_MODULE_NAME}_${this.#maxInstanceCount}_${this.uuid}`,
            vModuleDescriptor,
        );
        const vertexBindGroupLayout = resourceManager.getGPUBindGroupLayout(
            ResourceManager.PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_Instancing,
        );
        if (!vertexBindGroupLayout) return;

        const gpuRenderInfo = this.gpuRenderInfo;
        if (!gpuRenderInfo) return;
        gpuRenderInfo.vertexShaderModule = vertexShaderModule;
        gpuRenderInfo.pipeline = createBasePipeline(
            this,
            vertexShaderModule,
            vertexBindGroupLayout,
            pipelineType,
        );
        gpuRenderInfo.shadowPipeline = createBasePipeline(
            this,
            vertexShaderModule,
            vertexBindGroupLayout,
            PIPELINE_TYPE.SHADOW,
        );
        gpuRenderInfo.vertexUniformBindGroup = gpuDevice.createBindGroup(
            this.#getVertexBindGroupDescriptor(),
        );

        this.#lodGPURenderInfoList.length = 0;
        const lodList = this.LODManager.LODList;
        for (let index = 0, len = lodList.length; index < len; index++) {
            const lod = lodList[index];
            const vModuleDescriptor: GPUShaderModuleDescriptor = {
                code: this.#getVertexModuleSource(lod.geometry, lod.material ?? this.material),
            };
            const vertexShaderModule: GPUShaderModule = resourceManager.createGPUShaderModule(
                `${VERTEX_SHADER_MODULE_NAME}_${this.#maxInstanceCount}_LOD${index}_${this.uuid}`,
                vModuleDescriptor,
            );

            this.#lodGPURenderInfoList[index] = {
                pipeline: createBasePipeline(
                    {
                        vertexStateBuffers: lod.geometry.gpuRenderInfo?.buffers ?? [],
                        primitiveState: this.primitiveState,
                        depthStencilState: this.depthStencilState,
                        material: lod.material || this.material,
                        redGPUContext: this.#redGPUContext,
                    },
                    vertexShaderModule,
                    vertexBindGroupLayout,
                    pipelineType,
                ),
                vertexUniformBindGroup: gpuDevice.createBindGroup(
                    this.#getVertexBindGroupDescriptor(index + 1),
                )
            };
        }
    }

    #getVertexBindGroupDescriptor(index: number = 0): GPUBindGroupDescriptor {
        const {resourceManager} = this.#redGPUContext;
        const vertexUniformBuffer = this.gpuRenderInfo?.vertexUniformBuffer;
        const {material} = this;
        const {basicDisplacementSampler, emptyBitmapTextureView} = resourceManager;
        const vertexBindGroupLayout = resourceManager.getGPUBindGroupLayout(
            ResourceManager.PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_Instancing,
        );
        if (!vertexBindGroupLayout) {
            throw new Error("InstancingMesh: PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_Instancing is not initialized.");
        }
        const stride = this.#visibilityStrideBytes;
        const offset = stride * index;
        const size = stride;

        const visibilityBuffer = this.#visibilityBuffer;
        if (!visibilityBuffer) {
            throw new Error("InstancingMesh has been destroyed (visibilityBuffer is null).");
        }
        if (offset + size > visibilityBuffer.size) {
            throw new Error("Binding range exceeds visibility buffer size.");
        }
        if (!vertexUniformBuffer) {
            throw new Error("InstancingMesh vertexUniformBuffer is null.");
        }
        const extMaterial: InstancingMaterialExtended | null = material;
        return {
            layout: vertexBindGroupLayout,
            label: VERTEX_BIND_GROUP_DESCRIPTOR_NAME,
            entries: [
                {
                    binding: 0,
                    resource: {
                        buffer: vertexUniformBuffer.gpuBuffer,
                        offset: 0,
                        size: vertexUniformBuffer.size,
                    },
                },
                {
                    binding: 1,
                    resource: basicDisplacementSampler.gpuSampler
                },
                {
                    binding: 2,
                    resource: resourceManager.getGPUResourceBitmapTextureView(extMaterial?.displacementTexture)
                        || emptyBitmapTextureView,
                },
                {
                    binding: 3,
                    resource: {
                        buffer: visibilityBuffer.gpuBuffer,
                        offset,
                        size,
                    },
                },
            ],
        };
    }

    #updateVisibilityStride(): void {
        const rawStride = this.#maxInstanceCount * 8;
        this.#visibilityStrideBytes = Math.ceil(rawStride / 256) * 256;
        this.#visibilityStrideU32 = this.#visibilityStrideBytes / 8;
    }

    #rebuildInstanceUniformBuffer(): void {
        const gpuRenderInfo = this.gpuRenderInfo;
        if (!gpuRenderInfo) return;
        const info = gpuRenderInfo.vertexUniformInfo;
        if (!info) return;
        const newData = new ArrayBuffer(info.arrayBufferByteLength);
        const newBuffer = new StorageBuffer(
            this.#redGPUContext,
            newData,
            `InstanceBuffer_${this.uuid}`,
        );
        const prevBuffer = gpuRenderInfo.vertexUniformBuffer;
        if (prevBuffer?.gpuBuffer) {
            if (prevBuffer.dataViewF32.length > newBuffer.dataViewF32.length) {
                newBuffer.dataViewF32.set(prevBuffer.dataViewF32.subarray(0, newBuffer.dataViewF32.length), 0);
            } else {
                newBuffer.dataViewF32.set(prevBuffer.dataViewF32, 0);
            }
            prevBuffer.destroy();
        }
        gpuRenderInfo.vertexUniformBuffer = newBuffer;
        this.#needUpdatePrevGroupMatrix = true;
        this.#lastMotionUpdateTimestamp = -1;
    }

    #injectInstanceCount(source: string, headSource: string = '', inputSource: string = '', outputSource: string = '', shadowSource: string = ''): string {
        return [
            headSource,
            inputSource,
            outputSource,
            source.replaceAll(/__INSTANCE_COUNT__/g, this.#maxInstanceCount.toString()),
            shadowSource
        ].join('\n');
    }

    #getVertexModuleSource(geometry: Geometry | Primitive | null, material: ABaseMaterial | null): string {
        const label = geometry?.vertexBuffer.interleavedStruct.label;
        const isPbrMaterial = material instanceof PBRMaterial;

        const isPBR = label === 'PBR' && isPbrMaterial;
        const isPBROnlyFragment = label !== 'PBR' && isPbrMaterial;

        const input = isPBR ? vertexModuleSourceInputPbr : vertexModuleSourceInputBasic;
        const output = isPBROnlyFragment ? vertexModuleSourceOutputPbr :
            isPBR ? vertexModuleSourceOutputPbr :
                vertexModuleSourceOutputBasic;

        return this.#injectInstanceCount(
            vertexModuleSourceHead,
            isPBR ? vertexModuleSourcePbr : (isPBROnlyFragment ? VERTEX_MODULE_SOURCE_ONLY_FRAGMENT_PBR : vertexModuleSourceBasic),
            input,
            output,
            vertexModuleSourceShadow
        );
    }

    #getCullingComputeSource(): string {
        return this.#injectInstanceCount(cullingComputeSource);
    }
}

Object.freeze(InstancingMesh)
export default InstancingMesh;