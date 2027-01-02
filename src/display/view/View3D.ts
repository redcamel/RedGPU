import {mat4} from "gl-matrix";
import Camera2D from "../../camera/camera/Camera2D";
import OrthographicCamera from "../../camera/camera/OrthographicCamera";
import PerspectiveCamera from "../../camera/camera/PerspectiveCamera";
import AController from "../../camera/core/AController";
import RedGPUContext from "../../context/RedGPUContext";
import GPU_ADDRESS_MODE from "../../gpuConst/GPU_ADDRESS_MODE";
import GPU_COMPARE_FUNCTION from "../../gpuConst/GPU_COMPARE_FUNCTION";
import BuiltInEffectManager from "../../postEffect/builtIn/BuiltInEffectManager";
import PostEffectManager from "../../postEffect/PostEffectManager";
import UniformBuffer from "../../resources/buffer/uniformBuffer/UniformBuffer";
import ResourceManager, {GPU_ALLOCATION_CATEGORY} from "../../resources/core/resourceManager/ResourceManager";
import type {WGSLUniformBufferInfo} from "../../resources/wgslParser/core/WGSLParserTypes";
import Sampler from "../../resources/sampler/Sampler";
import ShaderLibrary from "../../systemCodeManager/ShaderLibrary";
import CubeTexture from "../../resources/texture/CubeTexture";
import DirectCubeTexture from "../../resources/texture/DirectCubeTexture";
import IBL from "../../resources/texture/ibl/IBL";
import Scene from "../scene/Scene";
import SkyBox from "../skyboxs/skyBox/SkyBox";
import SkyAtmosphere from "../skyAtmosphere/SkyAtmosphere";
import AView from "./core/AView";
import RenderViewStateData from "./core/RenderViewStateData";
import ViewRenderTextureManager from "./core/viewRenderTextureManager/ViewRenderTextureManager";
import ToneMappingManager from "../../toneMapping/ToneMappingManager";
import SystemUniformUpdater from "../../renderer/helperFunc/SystemUniformUpdater";
import ClusterLightManager from "../../light/core/clusterLight/ClusterLightManager";
import HierarchicalZBuffer from "./hzb/HierarchicalZBuffer";

import {
    writeSystemUniformArray,
    writeSystemUniformScalar,
    writeSystemUniformVec2
} from "../../renderer/helperFunc/updateSystemUniformData";


interface View3DPrevBindGroupInfo {
    ibl: IBL | null;
    skyAtmosphere: SkyAtmosphere | null;
    skyAtmosphereSkyLightLUTTextureArray: unknown;
    skyAtmosphereSkyLightLUTTextureArrayRevision: number | undefined;
    ibl_prefilterTexture: GPUTexture | null | undefined;
    ibl_irradianceTexture: GPUTexture | null | undefined;
    renderPath1ResultTextureView: GPUTextureView | undefined;
    renderPath1DepthTextureView: GPUTextureView | undefined;
    shadowDepthTextureView: GPUTextureView | null | undefined;
    localShadowAtlasTextureView: GPUTextureView | null | undefined;
    localShadowDataBuffer: GPUBuffer | null | undefined;
    globalSSAOVertexGPUBuffer: GPUBuffer | undefined;
    globalSSAOFragmentGPUBuffer: GPUBuffer | undefined;
    globalSSAOFragmentBuiltInGPUBuffer: GPUBuffer | undefined;
    vertexUniformBindGroup: GPUBindGroup | null;
    debuggerUniformBindGroup: GPUBindGroup | null;
}

let temp = mat4.create()
let temp2 = mat4.create()
let temp3 = mat4.create()


/**
 * [KO] 3D 렌더링을 위한 뷰 클래스입니다.
 * [EN] View class for 3D rendering.
 *
 * [KO] `Scene`, `Camera`, `IBL`, `SkyBox`, `PostEffectManager`, `ToneMappingManager` 등을 소유하며 3D 씬을 그리는 렌더링의 단위입니다.
 * [EN] Represents a rendering unit that draws a 3D scene, owning `Scene`, `Camera`, `IBL`, `SkyBox`, `PostEffectManager`, `ToneMappingManager`, etc.
 *
 * ### Example
 * ```typescript
 * const scene = new RedGPU.Display.Scene();
 * const camera = new RedGPU.Camera.OrbitController(redGPUContext);
 * const view = new RedGPU.Display.View3D(redGPUContext, scene, camera);
 * redGPUContext.addView(view);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/view/singleView/"></iframe>
 *
 * @see [singleView Example](/RedGPU/examples/3d/view/singleView/)
 * @see [multiView Example](/RedGPU/examples/3d/view/multiView/)
 * @category View
 */
class View3D extends AView {
    #systemUniform_Vertex_StructInfo: WGSLUniformBufferInfo;
    #systemUniform_Vertex_UniformBindGroup: GPUBindGroup | null = null;
    #systemUniform_Debugger_UniformBindGroup: GPUBindGroup | null = null;
    #systemUniform_Vertex_UniformBuffer: UniformBuffer | null;
    #skybox: SkyBox | null = null
    #skyAtmosphere: SkyAtmosphere | null = null
    #ibl: IBL | null = null
    #renderViewStateData: RenderViewStateData
    #builtInEffectManager: BuiltInEffectManager | null
    #postEffectManager: PostEffectManager | null
    #toneMappingManager: ToneMappingManager
    #viewRenderTextureManager: ViewRenderTextureManager
    #prevInfoList: Record<string, View3DPrevBindGroupInfo> = {}
    #shadowDepthSampler: GPUSampler
    #basicSampler: GPUSampler
    #basicPackedSampler: GPUSampler
    #emptySkyAtmosphereCubeArrayTexture: GPUTexture | null
    #emptySkyAtmosphereCubeArrayView: GPUTextureView | null

    #prevIBL_prefilterTexture: DirectCubeTexture | null = null
    #prevIBL_irradianceTexture: DirectCubeTexture | null = null
    #uniformData: ArrayBuffer
    #uniformDataF32: Float32Array
    #uniformDataU32: Uint32Array
    #uniformDataU8: Uint8Array
    #noneJitterProjectionViewMatrix: mat4 = mat4.create()
    #clusterLightManager: ClusterLightManager | null
    #currentCascadeIndex: number | undefined = undefined
    #systemUniform_Cascade_Buffers: UniformBuffer[] = []
    #systemUniform_Cascade_BindGroups: GPUBindGroup[] = []
    #systemUniform_LocalShadow_Buffers: UniformBuffer[] = []
    #systemUniform_LocalShadow_BindGroups: GPUBindGroup[] = []
    #localShadowBindGroupEntriesBase: GPUBindGroupEntry[] | null = null
    #cascadeUniformData: ArrayBuffer
    #cascadeUniformDataF32: Float32Array
    #cascadeUniformDataU8: Uint8Array
    #hierarchicalZBuffer: HierarchicalZBuffer
    #projectionInfo: {
        projectionMatrix: mat4;
        projectionViewMatrix: mat4;
        noneJitterProjectionMatrix: mat4;
        noneJitterProjectionViewMatrix: mat4;
        inverseProjectionMatrix: mat4;
        inverseProjectionViewMatrix: mat4;
        prevNoneJitterProjectionViewMatrix: mat4;
    } = {
        projectionMatrix: mat4.create(),
        projectionViewMatrix: mat4.create(),
        noneJitterProjectionMatrix: mat4.create(),
        noneJitterProjectionViewMatrix: mat4.create(),
        inverseProjectionMatrix: mat4.create(),
        inverseProjectionViewMatrix: mat4.create(),
        prevNoneJitterProjectionViewMatrix: mat4.create()
    };

    /**
     * [KO] `View3D` 인스턴스 식별자입니다. 번들러 난독화 환경에서도 안전하게 타입을 판별합니다.
     * [EN] Type guard flag for `View3D` instances, safe under bundler class-name minification.
     *
     * @returns
     * [KO] `true`
     * [EN] `true`
     */
    get isView3D(): boolean {
        return true;
    }

    /**
     * [KO] `View3D` 인스턴스를 생성합니다.
     * [EN] Creates a `View3D` instance.
     *
     * ### Example
     * ```typescript
     * const view = new RedGPU.Display.View3D(redGPUContext, scene, camera, 'Main3DView');
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param scene -
     * [KO] 뷰에 렌더링할 씬
     * [EN] Scene to render in the view
     * @param camera -
     * [KO] 뷰에서 사용할 카메라 또는 컨트롤러
     * [EN] Camera or controller to use in the view
     * @param name -
     * [KO] 뷰 이름 (선택)
     * [EN] View name (optional)
     */
    constructor(redGPUContext: RedGPUContext, scene: Scene, camera: PerspectiveCamera | OrthographicCamera | AController | Camera2D, name?: string) {
        super(redGPUContext, scene, camera, name)
        const SHADER_INFO = this.resourceManager.wgslParser.parse('VIEW3D_SYSTEM_UNIFORM', ShaderLibrary.SYSTEM_UNIFORM)
        this.#systemUniform_Vertex_StructInfo = SHADER_INFO.uniforms.systemUniforms
        const {
            systemUniform_Vertex_UniformBuffer,
            cascadeUniformData,
            cascadeUniformDataF32,
            cascadeUniformDataU8,
            shadowDepthSampler,
            basicSampler,
            basicPackedSampler,
            emptySkyAtmosphereCubeArrayTexture,
            emptySkyAtmosphereCubeArrayView,
        } = this.#init()
        this.#systemUniform_Vertex_UniformBuffer = systemUniform_Vertex_UniformBuffer
        this.#cascadeUniformData = cascadeUniformData
        this.#cascadeUniformDataF32 = cascadeUniformDataF32
        this.#cascadeUniformDataU8 = cascadeUniformDataU8
        this.#shadowDepthSampler = shadowDepthSampler
        this.#basicSampler = basicSampler
        this.#basicPackedSampler = basicPackedSampler
        this.#emptySkyAtmosphereCubeArrayTexture = emptySkyAtmosphereCubeArrayTexture
        this.#emptySkyAtmosphereCubeArrayView = emptySkyAtmosphereCubeArrayView
        this.#clusterLightManager = new ClusterLightManager(this)
        this.#viewRenderTextureManager = new ViewRenderTextureManager(this)
        this.#hierarchicalZBuffer = new HierarchicalZBuffer(redGPUContext)
        this.#renderViewStateData = new RenderViewStateData(this)
        this.#builtInEffectManager = new BuiltInEffectManager(this)
        this.#postEffectManager = new PostEffectManager(this)
        this.#toneMappingManager = new ToneMappingManager(redGPUContext)
        this.#uniformData = new ArrayBuffer(this.systemUniform_Vertex_StructInfo.endOffset)
        this.#uniformDataF32 = new Float32Array(this.#uniformData)
        this.#uniformDataU32 = new Uint32Array(this.#uniformData)
        this.#uniformDataU8 = new Uint8Array(this.#uniformData)
    }

    /**
     * [KO] Hierarchical Z-Buffer (HZB) 전역 피라미드 객체를 반환합니다.
     * [EN] Returns the Hierarchical Z-Buffer (HZB) global pyramid instance.
     *
     * @returns
     * [KO] `HierarchicalZBuffer` 인스턴스
     * [EN] `HierarchicalZBuffer` instance
     */
    get hierarchicalZBuffer(): HierarchicalZBuffer {
        return this.#hierarchicalZBuffer;
    }

    /**
     * [KO] 클러스터 라이트 매니저를 반환합니다.
     * [EN] Returns the cluster light manager.
     *
     * @returns
     * [KO] `ClusterLightManager` 인스턴스
     * [EN] `ClusterLightManager` instance
     */
    get clusterLightManager(): ClusterLightManager {
        if (!this.#clusterLightManager) {
            throw new Error('View3D has been destroyed (clusterLightManager is null).');
        }
        return this.#clusterLightManager;
    }

    /**
     * [KO] 뷰 렌더 텍스처 매니저를 반환합니다.
     * [EN] Returns the view render texture manager.
     *
     * @returns
     * [KO] `ViewRenderTextureManager` 인스턴스
     * [EN] `ViewRenderTextureManager` instance
     */
    get viewRenderTextureManager(): ViewRenderTextureManager {
        return this.#viewRenderTextureManager;
    }

    /**
     * [KO] 시스템 버텍스 유니폼의 구조체 정보를 반환합니다.
     * [EN] Returns the structure information of the system vertex uniform.
     *
     * @returns
     * [KO] 시스템 유니폼 구조체 정보
     * [EN] System uniform structure information
     */
    get systemUniform_Vertex_StructInfo(): WGSLUniformBufferInfo {
        return this.#systemUniform_Vertex_StructInfo;
    }

    /**
     * [KO] 현재 렌더링 중인 CSM 캐스케이드 인덱스(0 ~ 3)를 반환하거나 설정합니다.
     * [EN] Returns or sets the CSM cascade index (0 to 3) currently being rendered.
     *
     * @returns
     * [KO] 현재 캐스케이드 인덱스 또는 `undefined`
     * [EN] Current cascade index or `undefined`
     */
    get currentCascadeIndex(): number | undefined {
        return this.#currentCascadeIndex;
    }

    set currentCascadeIndex(value: number | undefined) {
        this.#currentCascadeIndex = value;
    }

    /**
     * [KO] 시스템 버텍스 유니폼 바인드 그룹을 반환합니다. 캐스케이드 렌더링 중에는 해당 캐스케이드 바인드 그룹을 반환합니다.
     * [EN] Returns the system vertex uniform bind group. Returns the corresponding cascade bind group during cascade rendering.
     *
     * @returns
     * [KO] 시스템 유니폼 `GPUBindGroup`
     * [EN] System uniform `GPUBindGroup`
     */
    get systemUniform_Vertex_UniformBindGroup(): GPUBindGroup | null {
        if (this.#currentCascadeIndex !== undefined && this.#systemUniform_Cascade_BindGroups[this.#currentCascadeIndex]) {
            return this.#systemUniform_Cascade_BindGroups[this.#currentCascadeIndex];
        }
        return this.#systemUniform_Vertex_UniformBindGroup;
    }

    /**
     * [KO] 디버거 렌더링 패스 전용 시스템 버텍스 유니폼 바인드 그룹을 반환합니다.
     * [EN] Returns the system vertex uniform bind group dedicated to the debugger rendering pass.
     *
     * @returns
     * [KO] 디버거용 시스템 유니폼 `GPUBindGroup`
     * [EN] Debugger system uniform `GPUBindGroup`
     */
    get systemUniform_Debugger_UniformBindGroup(): GPUBindGroup | null {
        return this.#systemUniform_Debugger_UniformBindGroup;
    }

    /**
     * [KO] 시스템 버텍스 유니폼 버퍼를 반환합니다.
     * [EN] Returns the system vertex uniform buffer.
     *
     * @returns
     * [KO] `UniformBuffer` 인스턴스
     * [EN] `UniformBuffer` instance
     */
    get systemUniform_Vertex_UniformBuffer(): UniformBuffer {
        if (!this.#systemUniform_Vertex_UniformBuffer) {
            throw new Error('View3D has been destroyed (systemUniform_Vertex_UniformBuffer is null).');
        }
        return this.#systemUniform_Vertex_UniformBuffer;
    }

    /**
     * [KO] 이미지 기반 조명(IBL) 객체를 반환하거나 설정합니다.
     * [EN] Returns or sets the Image-Based Lighting (IBL) object.
     *
     * @returns
     * [KO] `IBL` 인스턴스 또는 `null`
     * [EN] `IBL` instance or `null`
     */
    get ibl(): IBL | null {
        return this.#ibl;
    }

    /**
     * [KO] 포스트 이펙트 매니저를 반환합니다.
     * [EN] Returns the post-effect manager.
     *
     * @returns
     * [KO] `PostEffectManager` 인스턴스
     * [EN] `PostEffectManager` instance
     */
    get postEffectManager(): PostEffectManager {
        if (!this.#postEffectManager) {
            throw new Error('View3D has been destroyed (postEffectManager is null).');
        }
        return this.#postEffectManager;
    }

    /**
     * [KO] 빌트인 이펙트 매니저를 반환합니다.
     * [EN] Returns the built-in effect manager.
     *
     * @returns
     * [KO] `BuiltInEffectManager` 인스턴스
     * [EN] `BuiltInEffectManager` instance
     */
    get builtInEffectManager(): BuiltInEffectManager {
        if (!this.#builtInEffectManager) {
            throw new Error('View3D has been destroyed (builtInEffectManager is null).');
        }
        return this.#builtInEffectManager;
    }

    set ibl(value: IBL | null) {
        this.#ibl = value;
    }

    /**
     * [KO] 톤 매핑 매니저를 반환합니다.
     * [EN] Returns the tone mapping manager.
     *
     * @returns
     * [KO] `ToneMappingManager` 인스턴스
     * [EN] `ToneMappingManager` instance
     */
    get toneMappingManager(): ToneMappingManager {
        return this.#toneMappingManager;
    }

    /**
     * [KO] 뷰 렌더링 상태 데이터를 반환합니다.
     * [EN] Returns the view rendering state data.
     *
     * @returns
     * [KO] `RenderViewStateData` 인스턴스
     * [EN] `RenderViewStateData` instance
     */
    get renderViewStateData(): RenderViewStateData {
        return this.#renderViewStateData;
    }

    /**
     * [KO] 스카이박스 객체를 반환하거나 설정합니다.
     * [EN] Returns or sets the skybox object.
     *
     * @returns
     * [KO] `SkyBox` 인스턴스 또는 `null`
     * [EN] `SkyBox` instance or `null`
     */
    get skybox(): SkyBox | null {
        return this.#skybox;
    }

    set skybox(value: SkyBox | null) {
        const {resourceManager} = this.redGPUContext
        const prevTexture = this.#skybox && !this.#skybox.destroyed ? this.#skybox.texture : null
        const newTexture = value && !value.destroyed ? value.texture : null
        if (prevTexture && prevTexture !== newTexture) this.#manageIBLResourceState(resourceManager, prevTexture.cacheKey, false);
        this.#skybox = value;
    }

    /**
     * [KO] 스카이 대기(`SkyAtmosphere`) 객체를 반환하거나 설정합니다.
     * [EN] Returns or sets the `SkyAtmosphere` object.
     *
     * @returns
     * [KO] `SkyAtmosphere` 인스턴스 또는 `null`
     * [EN] `SkyAtmosphere` instance or `null`
     */
    get skyAtmosphere(): SkyAtmosphere | null {
        return this.#skyAtmosphere;
    }

    /**
     * [KO] 기본 렌더 번들 인코더 디스크립터를 반환합니다.
     * [EN] Returns the basic render bundle encoder descriptor.
     *
     * @returns
     * [KO] `GPURenderBundleEncoderDescriptor` 객체
     * [EN] `GPURenderBundleEncoderDescriptor` object
     */
    get basicRenderBundleEncoderDescriptor(): GPURenderBundleEncoderDescriptor {
        const {antialiasingManager} = this.redGPUContext
        const {useMSAA} = antialiasingManager
        return {
            colorFormats: ['rgba16float', navigator.gpu.getPreferredCanvasFormat(), 'rg16float'],
            depthStencilFormat: 'depth32float',
            sampleCount: useMSAA ? 4 : 1
        }
    }

    set skyAtmosphere(value: SkyAtmosphere | null) {
        this.#skyAtmosphere = value;
    }

    /**
     * [KO] 지터(Jitter)가 적용되지 않은 투영 뷰 행렬을 반환합니다.
     * [EN] Returns the projection view matrix without jitter.
     *
     * @returns
     * [KO] 투영 뷰 행렬 (`mat4`)
     * [EN] Projection view matrix (`mat4`)
     */
    get noneJitterProjectionViewMatrix(): mat4 {
        return this.#noneJitterProjectionViewMatrix;
    }

    /**
     * [KO] 이전 프레임의 지터가 적용되지 않은 투영 뷰 행렬을 반환합니다.
     * [EN] Returns the projection view matrix without jitter from the previous frame.
     *
     * @returns
     * [KO] 이전 프레임 투영 뷰 행렬 (`mat4`)
     * [EN] Previous frame projection view matrix (`mat4`)
     */
    get prevNoneJitterProjectionViewMatrix(): mat4 {
        return this.redGPUContext.antialiasingManager.useTAA ? this.taa.prevNoneJitterProjectionViewMatrix : this.#noneJitterProjectionViewMatrix;
    }

    /**
     * [KO] 지정된 캐스케이드 인덱스에 대응하는 시스템 버텍스 유니폼 바인드 그룹을 반환합니다.
     * [EN] Returns the system vertex uniform bind group corresponding to the specified cascade index.
     *
     * @param cascadeIndex -
     * [KO] 캐스케이드 인덱스 (0 ~ 3)
     * [EN] Cascade index (0 to 3)
     * @returns
     * [KO] 시스템 유니폼 `GPUBindGroup`
     * [EN] System uniform `GPUBindGroup`
     */
    getCascadeUniformBindGroup(cascadeIndex: number): GPUBindGroup {
        return this.#systemUniform_Cascade_BindGroups[cascadeIndex] || this.#systemUniform_Vertex_UniformBindGroup;
    }

    /**
     * [KO] 뷰와 연결된 모든 GPU 리소스 및 하위 매니저를 해제합니다.
     * [EN] Destroys all GPU resources and sub-managers associated with the view.
     */
    destroy() {
        super.destroy();

        if (this.#systemUniform_Vertex_UniformBuffer) {
            this.#systemUniform_Vertex_UniformBuffer.destroy();
            this.#systemUniform_Vertex_UniformBuffer = null;
        }

        this.#systemUniform_Cascade_Buffers.forEach(buf => buf.destroy());
        this.#systemUniform_Cascade_Buffers = [];
        this.#systemUniform_Cascade_BindGroups = [];

        this.#prevInfoList = {}
        this.#systemUniform_Vertex_UniformBindGroup = null
        this.#systemUniform_Debugger_UniformBindGroup = null
        if (this.#viewRenderTextureManager) {
            this.#viewRenderTextureManager.destroy();
        }

        if (this.#hierarchicalZBuffer) {
            this.#hierarchicalZBuffer.destroy();
        }

        if (this.#clusterLightManager) {
            this.#clusterLightManager.destroy();
            this.#clusterLightManager = null;
        }


        this.#builtInEffectManager?.destroy()
        this.#builtInEffectManager = null
        this.#postEffectManager?.destroy()
        this.#postEffectManager = null

        if (this.#toneMappingManager) {
            this.#toneMappingManager.destroy();
        }

        if (this.#skybox) {
            const skybox = this.#skybox;
            this.skybox = null;
            skybox.destroy();
        }

        if (this.#skyAtmosphere) {
            this.#skyAtmosphere.destroy();
            this.#skyAtmosphere = null;
        }

        if (this.#emptySkyAtmosphereCubeArrayTexture) {
            this.#emptySkyAtmosphereCubeArrayTexture.destroy();
            this.#emptySkyAtmosphereCubeArrayTexture = null;
            this.#emptySkyAtmosphereCubeArrayView = null;
        }

        for (let i = 0; i < this.#systemUniform_LocalShadow_Buffers.length; i++) {
            this.#systemUniform_LocalShadow_Buffers[i].destroy();
        }
        this.#systemUniform_LocalShadow_Buffers.length = 0;
        this.#systemUniform_LocalShadow_BindGroups.length = 0;
        this.#localShadowBindGroupEntriesBase = null;
    }

    /**
     * [KO] 지정된 로컬 그림자 타일 인덱스에 대응하는 시스템 유니폼 바인드 그룹(`@group(0)`)을 지연 생성하여 반환합니다.
     * [EN] Lazily creates and returns the system uniform bind group (`@group(0)`) for the specified local shadow tile index.
     *
     * @param tileIndex -
     * [KO] 로컬 그림자 아틀라스 타일 인덱스
     * [EN] Local shadow atlas tile index
     * @returns
     * [KO] 생성된 `GPUBindGroup` 또는 초기화 미완료 시 `null`
     * [EN] Created `GPUBindGroup`, or `null` if not yet initialized
     */
    getLocalShadowTileUniformBindGroup(tileIndex: number): GPUBindGroup | null {
        const existing = this.#systemUniform_LocalShadow_BindGroups[tileIndex];
        if (existing) return existing;

        const baseEntries = this.#localShadowBindGroupEntriesBase;
        const systemBindGroupLayout = this.redGPUContext.resourceManager.getGPUBindGroupLayout(ResourceManager.PRESET_GPUBindGroupLayout_System);
        if (!baseEntries || !systemBindGroupLayout) return null;

        this.#ensureLocalShadowTileBuffers(tileIndex + 1);
        const buf = this.#systemUniform_LocalShadow_Buffers[tileIndex];
        if (!buf) return null;

        const entries = [...baseEntries];
        entries[0] = {
            binding: 0,
            resource: {
                buffer: buf.gpuBuffer,
                offset: 0,
                size: buf.size
            }
        };
        const bindGroup = this.redGPUContext.gpuDevice.createBindGroup({
            layout: systemBindGroupLayout,
            label: `SYSTEM_UNIFORM_LOCAL_SHADOW_BindGroup_${tileIndex}`,
            entries
        });
        this.#systemUniform_LocalShadow_BindGroups[tileIndex] = bindGroup;
        return bindGroup;
    }

    /**
     * [KO] 매 프레임 뷰의 시스템 유니폼 및 바인드 그룹 상태를 업데이트합니다.
     * [EN] Updates the view's system uniform and bind group state every frame.
     *
     * @param renderPath1ResultTextureView -
     * [KO] 렌더 패스 1단계 결과 텍스처 뷰 (선택)
     * [EN] Render path 1 result texture view (optional)
     * @param renderPath1DepthTextureView -
     * [KO] 렌더 패스 1단계 깊이 결과 텍스처 뷰 (선택)
     * [EN] Render path 1 depth result texture view (optional)
     */
    update(renderPath1ResultTextureView?: GPUTextureView, renderPath1DepthTextureView?: GPUTextureView) {
        const {scene, redGPUContext, ibl, skyAtmosphere} = this
        if (scene.hasSoundListener && this.rawCamera instanceof PerspectiveCamera) {
            scene.soundListener.updateFromCamera(this.rawCamera);
        }
        const {shadowManager,} = scene
        shadowManager.update(redGPUContext)
        const {directionalShadowManager, localShadowManager} = shadowManager

        if (skyAtmosphere) {
            skyAtmosphere.updateUniformParams(this);
        }
        this.#updateSystemUniform();
        if (skyAtmosphere) {
            skyAtmosphere.updateLUTs(this);
        }

        const ibl_prefilterTexture = ibl?.prefilterTexture?.gpuTexture
        const ibl_irradianceTexture = ibl?.irradianceTexture?.gpuTexture
        const shadowDepthTextureView = directionalShadowManager.shadowDepthTextureView
        const localShadowAtlasTextureView = localShadowManager.atlasTextureView
        const localShadowDataBuffer = localShadowManager.localShadowDataBuffer
        const index = this.redGPUContext.viewList.indexOf(this)
        const viewKey = index > -1 ? index : this.uuid
        const key = `${viewKey}_basic_2path${!!renderPath1ResultTextureView}_depth${!!renderPath1DepthTextureView}`

        if (index > -1 || this.renderTarget || this.pixelRectObject.width > 0) {
            let needResetBindGroup = true
            let prevInfo = this.#prevInfoList[key]

            const skyAtmosphereSkyLightLUTTextureArray = skyAtmosphere?.skyLightLUTTextureArray;

            const globalSSAOVertexGPUBuffer = redGPUContext.globalVertexSSBO.gpuBuffer;
            const globalSSAOFragmentGPUBuffer = redGPUContext.globalFragmentSSBO_PBR.gpuBuffer;
            const globalSSAOFragmentBuiltInGPUBuffer = redGPUContext.globalFragmentSSBO_BuiltIn.gpuBuffer;

            if (prevInfo) {
                needResetBindGroup = (
                    prevInfo.ibl !== ibl ||
                    prevInfo.skyAtmosphere !== skyAtmosphere ||
                    prevInfo.skyAtmosphereSkyLightLUTTextureArray !== skyAtmosphereSkyLightLUTTextureArray ||
                    prevInfo.skyAtmosphereSkyLightLUTTextureArrayRevision !== skyAtmosphereSkyLightLUTTextureArray?.revision ||
                    prevInfo.ibl_prefilterTexture !== ibl_prefilterTexture ||
                    prevInfo.ibl_irradianceTexture !== ibl_irradianceTexture ||
                    prevInfo.renderPath1ResultTextureView !== renderPath1ResultTextureView ||
                    prevInfo.renderPath1DepthTextureView !== renderPath1DepthTextureView ||
                    prevInfo.shadowDepthTextureView !== shadowDepthTextureView ||
                    prevInfo.localShadowAtlasTextureView !== localShadowAtlasTextureView ||
                    prevInfo.localShadowDataBuffer !== localShadowDataBuffer ||
                    prevInfo.globalSSAOVertexGPUBuffer !== globalSSAOVertexGPUBuffer ||
                    prevInfo.globalSSAOFragmentGPUBuffer !== globalSSAOFragmentGPUBuffer ||
                    prevInfo.globalSSAOFragmentBuiltInGPUBuffer !== globalSSAOFragmentBuiltInGPUBuffer ||
                    !this.#clusterLightManager?.passClustersLight
                )
            }
            if (needResetBindGroup && shadowDepthTextureView) this.#createVertexUniformBindGroup(key, shadowDepthTextureView, this.ibl, renderPath1ResultTextureView, renderPath1DepthTextureView)
            else {
                this.#systemUniform_Vertex_UniformBindGroup = this.#prevInfoList[key].vertexUniformBindGroup;
                this.#systemUniform_Debugger_UniformBindGroup = this.#prevInfoList[key].debuggerUniformBindGroup;
            }

            this.#prevInfoList[key] = {
                ibl,
                skyAtmosphere,
                skyAtmosphereSkyLightLUTTextureArray,
                skyAtmosphereSkyLightLUTTextureArrayRevision: skyAtmosphereSkyLightLUTTextureArray?.revision,
                ibl_prefilterTexture,
                ibl_irradianceTexture,
                renderPath1ResultTextureView,
                renderPath1DepthTextureView,
                shadowDepthTextureView,
                localShadowAtlasTextureView,
                localShadowDataBuffer,
                globalSSAOVertexGPUBuffer,
                globalSSAOFragmentGPUBuffer,
                globalSSAOFragmentBuiltInGPUBuffer,
                vertexUniformBindGroup: this.#systemUniform_Vertex_UniformBindGroup,
                debuggerUniformBindGroup: this.#systemUniform_Debugger_UniformBindGroup
            }
        }
    }

    #ensureLocalShadowTileBuffers(requiredCount: number): void {
        const existingCount = this.#systemUniform_LocalShadow_Buffers.length;
        if (requiredCount <= existingCount) return;
        const uniformBufferSize = this.#systemUniform_Vertex_StructInfo.arrayBufferByteLength;
        for (let i = existingCount; i < requiredCount; i++) {
            const buf = new UniformBuffer(
                this.redGPUContext,
                new ArrayBuffer(uniformBufferSize),
                `View3D_LocalShadowTileUniform_${i}`
            );
            this.#systemUniform_LocalShadow_Buffers.push(buf);
        }
    }

    #updateSystemUniform() {
        const {
            noneJitterProjectionMatrix,
            projectionMatrix,
            inverseProjectionMatrix,
            rawCamera,
        } = this;
        rawCamera.updateExposure(this);

        const {redGPUContext, systemUniform_Vertex_UniformBuffer} = this
        const {gpuDevice} = redGPUContext
        const {lightManager, shadowManager} = this.scene
        const {viewMatrix} = rawCamera
        const structInfo = this.systemUniform_Vertex_StructInfo;
        const {members} = structInfo
        {
            this.#noneJitterProjectionViewMatrix = mat4.multiply(temp2, noneJitterProjectionMatrix, viewMatrix)
            const projectionViewMatrix = mat4.multiply(temp, projectionMatrix, viewMatrix);
            SystemUniformUpdater.updateCamera(rawCamera, members.camera.members, this.#uniformDataF32, this.#uniformDataU32)
            SystemUniformUpdater.updateShadow(shadowManager, members.shadow.members, this.#uniformDataF32, this.#uniformDataU32)
            SystemUniformUpdater.updateSkyAtmosphere(this.skyAtmosphere ?? undefined, members, this.#uniformDataF32, this.#uniformDataU32)
            SystemUniformUpdater.updateDirectionalLights(lightManager.directionalLights, members.directionalLights.memberList, this.#uniformDataF32, this.#uniformDataU32)
            SystemUniformUpdater.updateAmbientLight(lightManager.ambientLight, members.ambientLight.members, this.#uniformDataF32, this.#uniformDataU32)
            SystemUniformUpdater.updateHemisphereLight(lightManager.hemisphereLight, members.hemisphereLight.members, this.#uniformDataF32, this.#uniformDataU32)
            SystemUniformUpdater.updateWind(this.scene?.windManager, members.wind, this.#uniformDataF32, this.#uniformDataU32)
            SystemUniformUpdater.updateTime(this.renderViewStateData, members.time.members, this.#uniformDataF32, this.#uniformDataU32)
            const projectionInfo = this.#projectionInfo;
            projectionInfo.projectionMatrix = projectionMatrix;
            projectionInfo.projectionViewMatrix = projectionViewMatrix;
            projectionInfo.noneJitterProjectionMatrix = noneJitterProjectionMatrix;
            projectionInfo.noneJitterProjectionViewMatrix = this.#noneJitterProjectionViewMatrix;
            projectionInfo.inverseProjectionMatrix = inverseProjectionMatrix;
            projectionInfo.inverseProjectionViewMatrix = mat4.invert(temp3, projectionViewMatrix) ?? temp3;
            projectionInfo.prevNoneJitterProjectionViewMatrix = redGPUContext.antialiasingManager.useTAA ? this.taa.prevNoneJitterProjectionViewMatrix : this.#noneJitterProjectionViewMatrix;

            SystemUniformUpdater.updateProjection(
                projectionInfo,
                members.projection.members,
                this.#uniformDataF32,
                this.#uniformDataU32
            )

            const {pixelRectArray} = this;
            const width = pixelRectArray[2];
            const height = pixelRectArray[3];
            const combinedScale = window.devicePixelRatio * redGPUContext.renderScale;
            const physicalX = width > 0 ? Math.max(0, Math.min(width - 1, Math.floor(this.pickingManager.mouseX * combinedScale))) : 0;
            const physicalY = height > 0 ? Math.max(0, Math.min(height - 1, Math.floor(this.pickingManager.mouseY * combinedScale))) : 0;
            const pickingOffsetX = width > 0 ? ((physicalX + 0.5) / width) * 2.0 - 1.0 : 0.0;
            const pickingOffsetY = height > 0 ? 1.0 - ((physicalY + 0.5) / height) * 2.0 : 0.0;

            writeSystemUniformVec2(members.resolution, this.#uniformDataF32, this.#uniformDataU32, width, height);
            writeSystemUniformVec2(members.pickingOffset, this.#uniformDataF32, this.#uniformDataU32, pickingOffsetX, pickingOffsetY);
            writeSystemUniformScalar(members.usePrefilterTexture, this.#uniformDataF32, this.#uniformDataU32, this.ibl?.prefilterTexture?.gpuTexture ? 1 : 0);
            writeSystemUniformScalar(members.isView3D, this.#uniformDataF32, this.#uniformDataU32, this.constructor === View3D ? 1 : 0);
            writeSystemUniformScalar(members.directionalLightCount, this.#uniformDataF32, this.#uniformDataU32, lightManager.directionalLightCount);
            writeSystemUniformScalar(members.iblIntensity, this.#uniformDataF32, this.#uniformDataU32, this.ibl ? this.ibl.luminance * this.ibl.intensityMultiplier : 1.0);
            writeSystemUniformArray(members.directionalLightProjectionViewMatrix, this.#uniformDataF32, this.#uniformDataU32, shadowManager.directionalShadowManager.cascadeProjectionViewMatrices[0]);
            writeSystemUniformScalar(members.preExposure, this.#uniformDataF32, this.#uniformDataU32, this.builtInEffectManager.getPreExposure());
        }
        gpuDevice.queue.writeBuffer(systemUniform_Vertex_UniformBuffer.gpuBuffer, 0, this.#uniformData);

        let activeCascadeCount = 0;
        const dirLightVPInfo = members.directionalLightProjectionViewMatrix;
        if (dirLightVPInfo && this.#systemUniform_Cascade_Buffers.length && lightManager.directionalLightCount > 0 && shadowManager) {
            const vpOffsetF32 = dirLightVPInfo.uniformOffset / Float32Array.BYTES_PER_ELEMENT;
            const cascadePV = shadowManager.directionalShadowManager.cascadeProjectionViewMatrices;
            activeCascadeCount = Math.min(this.#systemUniform_Cascade_Buffers.length, Math.min(4, Math.max(1, shadowManager.directionalShadowManager.cascadeCount || 3)));
            this.#cascadeUniformDataU8.set(this.#uniformDataU8);
            for (let c = 0; c < activeCascadeCount; c++) {
                const cascadeBuffer = this.#systemUniform_Cascade_Buffers[c];
                if (cascadeBuffer) {
                    this.#cascadeUniformDataF32.set(cascadePV[c], vpOffsetF32);
                    gpuDevice.queue.writeBuffer(cascadeBuffer.gpuBuffer, 0, this.#cascadeUniformData);
                }
            }
        }

        const localShadowManager = shadowManager?.localShadowManager;
        const activeLocalTileCount = localShadowManager?.activeTileCount ?? 0;
        if (dirLightVPInfo && activeLocalTileCount > 0 && localShadowManager) {
            const vpOffsetF32 = dirLightVPInfo.uniformOffset / Float32Array.BYTES_PER_ELEMENT;
            this.#ensureLocalShadowTileBuffers(activeLocalTileCount);
            this.#cascadeUniformDataU8.set(this.#uniformDataU8);
            for (let t = 0; t < activeLocalTileCount; t++) {
                const tileBuffer = this.#systemUniform_LocalShadow_Buffers[t];
                if (tileBuffer) {
                    const tileVP = localShadowManager.getTileInfo(t).viewProjectionMatrix;
                    this.#cascadeUniformDataF32.set(tileVP, vpOffsetF32);
                    gpuDevice.queue.writeBuffer(tileBuffer.gpuBuffer, 0, this.#cascadeUniformData);
                }
            }
        }

        if (rawCamera.useAutoExposure && this.constructor === View3D && members.preExposure) {
            this.builtInEffectManager.autoExposure.syncVertexSystemUniformBuffers(
                systemUniform_Vertex_UniformBuffer.gpuBuffer,
                members.preExposure.uniformOffset,
                this.#systemUniform_Cascade_Buffers,
                activeCascadeCount
            );
        }
    }

    #createVertexUniformBindGroup(
        key: string,
        shadowDepthTextureView: GPUTextureView,
        ibl: IBL | null,
        renderPath1ResultTextureView?: GPUTextureView,
        renderPath1DepthTextureView?: GPUTextureView
    ) {

        const ibl_prefilterTexture = ibl?.prefilterTexture
        const ibl_irradianceTexture = ibl?.irradianceTexture
        const {redGPUContext} = this
        const {gpuDevice, resourceManager} = redGPUContext;
        const systemUniformBuffer = this.#systemUniform_Vertex_UniformBuffer;
        const clusterLightManager = this.#clusterLightManager;
        const emptySkyAtmosphereCubeArrayView = this.#emptySkyAtmosphereCubeArrayView;
        const systemBindGroupLayout = resourceManager.getGPUBindGroupLayout(ResourceManager.PRESET_GPUBindGroupLayout_System);
        const localShadowManager = this.scene?.shadowManager?.localShadowManager;
        const localShadowDataBuffer = localShadowManager?.localShadowDataBuffer;
        if (!systemUniformBuffer || !clusterLightManager || !emptySkyAtmosphereCubeArrayView || !systemBindGroupLayout || !localShadowDataBuffer) return;
        const systemUniform_Vertex_BindGroupDescriptor: GPUBindGroupDescriptor = {
            layout: systemBindGroupLayout,
            label: `SYSTEM_UNIFORM_bindGroup_${key}`,
            entries: [
                {
                    binding: 0,
                    resource: {
                        buffer: systemUniformBuffer.gpuBuffer,
                        offset: 0,
                        size: systemUniformBuffer.size
                    }
                },
                {binding: 1, resource: this.#shadowDepthSampler},
                {binding: 2, resource: shadowDepthTextureView},
                {binding: 3, resource: this.#basicSampler},
                {
                    binding: 5,
                    resource: {
                        buffer: clusterLightManager.clusterLightsBuffer,
                        offset: 0,
                        size: clusterLightManager.clusterLightsBuffer.size
                    }
                },
                {
                    binding: 6,
                    resource: {
                        buffer: clusterLightManager.passClustersLight.clusterLightsBuffer,
                        offset: 0,
                        size: clusterLightManager.passClustersLight.clusterLightsBuffer.size
                    }
                },
                {binding: 7, resource: this.#basicSampler},
                {binding: 8, resource: renderPath1ResultTextureView || resourceManager.emptyBitmapTextureView},
                {binding: 9, resource: this.#basicPackedSampler},
                {
                    binding: 10,
                    resource: resourceManager.getGPUResourceCubeTextureView(ibl_prefilterTexture, ibl_prefilterTexture?.viewDescriptor || CubeTexture.defaultViewDescriptor) || resourceManager.emptyCubeTextureView
                },
                {
                    binding: 11,
                    resource: resourceManager.getGPUResourceCubeTextureView(ibl_irradianceTexture, ibl_irradianceTexture?.viewDescriptor || CubeTexture.defaultViewDescriptor) || resourceManager.emptyCubeTextureView
                },
                {
                    binding: 12,
                    resource: resourceManager.brdfGenerator.brdfLUTTexture?.createView() || resourceManager.emptyBitmapTextureView
                },
                {
                    binding: 13,
                    resource: this.skyAtmosphere ? this.skyAtmosphere.atmosphereSampler.gpuSampler : this.#basicSampler
                },
                {
                    binding: 14,
                    resource: this.skyAtmosphere?.transmittanceLUT.gpuTextureView || resourceManager.emptyBitmapTextureView
                },
                {
                    binding: 15,
                    resource: (this.skyAtmosphere?.skyLightLUTTextureArray?.gpuTexture
                        ? resourceManager.getGPUResourceCubeTextureView(
                            this.skyAtmosphere.skyLightLUTTextureArray,
                            {dimension: 'cube-array'}
                        )
                        : null) || emptySkyAtmosphereCubeArrayView
                },
                {
                    binding: 17,
                    resource: {
                        buffer: redGPUContext.globalVertexSSBO.gpuBuffer,
                        offset: 0,
                        size: redGPUContext.globalVertexSSBO.gpuBuffer.size
                    }
                },
                {
                    binding: 18,
                    resource: {
                        buffer: redGPUContext.globalFragmentSSBO_PBR.gpuBuffer,
                        offset: 0,
                        size: redGPUContext.globalFragmentSSBO_PBR.gpuBuffer.size
                    }
                },
                {
                    binding: 19,
                    resource: {
                        buffer: redGPUContext.globalFragmentSSBO_BuiltIn.gpuBuffer,
                        offset: 0,
                        size: redGPUContext.globalFragmentSSBO_BuiltIn.gpuBuffer.size
                    }
                },
                {
                    binding: 20,
                    resource: renderPath1DepthTextureView || resourceManager.emptyDepthTextureView
                },
                {
                    binding: 21,
                    resource: localShadowManager?.atlasTextureView || resourceManager.emptyDepthTextureView
                },
                {
                    binding: 22,
                    resource: {
                        buffer: localShadowDataBuffer,
                        offset: 0,
                        size: localShadowDataBuffer.size
                    }
                },
            ]
        }
        this.#systemUniform_Vertex_UniformBindGroup = gpuDevice.createBindGroup(systemUniform_Vertex_BindGroupDescriptor);

        const debuggerEntries = [...systemUniform_Vertex_BindGroupDescriptor.entries];
        const binding20Idx = debuggerEntries.findIndex(e => e.binding === 20);
        if (binding20Idx !== -1) {
            debuggerEntries[binding20Idx] = {
                binding: 20,
                resource: resourceManager.emptyDepthTextureView
            };
        }
        this.#systemUniform_Debugger_UniformBindGroup = gpuDevice.createBindGroup({
            layout: systemUniform_Vertex_BindGroupDescriptor.layout,
            label: `SYSTEM_UNIFORM_DEBUGGER_BindGroup_${key}`,
            entries: debuggerEntries
        });

        const shadowDepthTextureViewEmpty = this.scene?.shadowManager?.directionalShadowManager?.shadowDepthTextureViewEmpty || shadowDepthTextureView;
        const localShadowAtlasTextureViewEmpty = this.scene?.shadowManager?.localShadowManager?.atlasTextureViewEmpty || resourceManager.emptyDepthTextureView;
        const localShadowBaseEntries = [...systemUniform_Vertex_BindGroupDescriptor.entries];
        const binding21Idx = localShadowBaseEntries.findIndex(e => e.binding === 21);
        localShadowBaseEntries[2] = {
            binding: 2,
            resource: shadowDepthTextureViewEmpty
        };
        if (binding21Idx !== -1) {
            localShadowBaseEntries[binding21Idx] = {
                binding: 21,
                resource: localShadowAtlasTextureViewEmpty
            };
        }
        this.#localShadowBindGroupEntriesBase = localShadowBaseEntries;
        this.#systemUniform_LocalShadow_BindGroups.length = 0;

        this.#systemUniform_Cascade_BindGroups = this.#systemUniform_Cascade_Buffers.map((buf, c) => {
            const entries = [...localShadowBaseEntries];
            entries[0] = {
                binding: 0,
                resource: {
                    buffer: buf.gpuBuffer,
                    offset: 0,
                    size: buf.size
                }
            };
            return gpuDevice.createBindGroup({
                layout: systemUniform_Vertex_BindGroupDescriptor.layout,
                label: `SYSTEM_UNIFORM_CASCADE_BindGroup_${c}_${key}`,
                entries
            });
        });

        this.#updateIBLResourceStates(resourceManager, ibl_prefilterTexture, ibl_irradianceTexture);
    }

    #updateIBLResourceStates(
        resourceManager: ResourceManager,
        ibl_prefilterTexture: DirectCubeTexture | null | undefined,
        ibl_irradianceTexture: DirectCubeTexture | null | undefined
    ) {
        const prevPrefilter = this.#prevIBL_prefilterTexture;
        if (prevPrefilter !== ibl_prefilterTexture) {
            if (prevPrefilter) this.#manageIBLResourceState(resourceManager, prevPrefilter.cacheKey, false);
            if (ibl_prefilterTexture) this.#manageIBLResourceState(resourceManager, ibl_prefilterTexture.cacheKey, true);
        }
        const prevIrradiance = this.#prevIBL_irradianceTexture;
        if (prevIrradiance !== ibl_irradianceTexture) {
            if (prevIrradiance) this.#manageIBLResourceState(resourceManager, prevIrradiance.cacheKey, false);
            if (ibl_irradianceTexture) this.#manageIBLResourceState(resourceManager, ibl_irradianceTexture.cacheKey, true);
        }
        this.#prevIBL_prefilterTexture = ibl_prefilterTexture ?? null;
        this.#prevIBL_irradianceTexture = ibl_irradianceTexture ?? null;
    }

    #manageIBLResourceState(resourceManager: ResourceManager, cacheKey: string, isAddingListener: boolean) {
        const targetResourceManagedState = resourceManager['managedCubeTextureState']
        const targetState = targetResourceManagedState?.table.get(cacheKey);
        if (targetState) isAddingListener ? targetState.useNum++ : targetState.useNum--;
    }

    #init() {
        const systemUniform_Vertex_UniformData = new ArrayBuffer(this.#systemUniform_Vertex_StructInfo.arrayBufferByteLength)
        const systemUniform_Vertex_UniformBuffer = new UniformBuffer(this.redGPUContext, systemUniform_Vertex_UniformData, 'SYSTEM_UNIFORM_BUFFER_VERTEX', 'SYSTEM_UNIFORM_BUFFER_VERTEX');

        const cascadeUniformData = new ArrayBuffer(this.#systemUniform_Vertex_StructInfo.arrayBufferByteLength);
        const cascadeUniformDataF32 = new Float32Array(cascadeUniformData);
        const cascadeUniformDataU8 = new Uint8Array(cascadeUniformData);
        this.#systemUniform_Cascade_Buffers = [];
        for (let c = 0; c < 4; c++) {
            const cascadeBuf = new UniformBuffer(this.redGPUContext, new ArrayBuffer(this.#systemUniform_Vertex_StructInfo.arrayBufferByteLength), `SYSTEM_UNIFORM_BUFFER_CASCADE_${c}`, `SYSTEM_UNIFORM_BUFFER_CASCADE_${c}`);
            this.#systemUniform_Cascade_Buffers.push(cascadeBuf);
        }

        const shadowDepthSampler = new Sampler(this.redGPUContext, {
            addressModeU: GPU_ADDRESS_MODE.CLAMP_TO_EDGE,
            addressModeV: GPU_ADDRESS_MODE.CLAMP_TO_EDGE,
            addressModeW: GPU_ADDRESS_MODE.CLAMP_TO_EDGE,
            compare: GPU_COMPARE_FUNCTION.LESS_EQUAL
        }).gpuSampler
        const basicSampler = new Sampler(this.redGPUContext).gpuSampler
        const basicPackedSampler = new Sampler(this.redGPUContext, {
            addressModeU: GPU_ADDRESS_MODE.REPEAT,
            addressModeV: GPU_ADDRESS_MODE.REPEAT
        }).gpuSampler
        const emptySkyAtmosphereCubeArrayTexture = this.redGPUContext.resourceManager.createManagedTexture({
            size: {width: 1, height: 1, depthOrArrayLayers: 6},
            format: 'rgba8unorm',
            usage: GPUTextureUsage.TEXTURE_BINDING,
            label: 'VIEW3D_EMPTY_SKY_ATMOSPHERE_CUBE_ARRAY_TEXTURE',
        }, GPU_ALLOCATION_CATEGORY.OTHER);
        const emptySkyAtmosphereCubeArrayView = emptySkyAtmosphereCubeArrayTexture.createView({dimension: 'cube-array'});
        return {
            systemUniform_Vertex_UniformBuffer,
            cascadeUniformData,
            cascadeUniformDataF32,
            cascadeUniformDataU8,
            shadowDepthSampler,
            basicSampler,
            basicPackedSampler,
            emptySkyAtmosphereCubeArrayTexture,
            emptySkyAtmosphereCubeArrayView,
        };
    }
}

Object.freeze(View3D)
export default View3D
