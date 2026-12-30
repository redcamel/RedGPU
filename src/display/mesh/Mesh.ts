import {mat4} from "gl-matrix";
import OrthographicCamera from "../../camera/camera/OrthographicCamera";
import IsometricController from "../../camera/controller/IsometricController";
import RedGPUContext from "../../context/RedGPUContext";
import getPreferredSrgbFormat from "../../utils/texture/getPreferredSrgbFormat";
import Geometry from "../../geometry/Geometry";
import GPU_COMPARE_FUNCTION from "../../gpuConst/GPU_COMPARE_FUNCTION";
import BLEND_MODE, {isProgrammableBlendMode} from "../../material/BLEND_MODE";
import {ABaseMaterial} from "../../material/core";
import Primitive from "../../primitive/core/Primitive";
import DrawBufferManager, {DrawCommandSlot} from "../../renderer/core/DrawBufferManager";
import ResourceManager from "../../resources/core/resourceManager/ResourceManager";
import validatePositiveNumberRange from "../../runtimeChecker/validateFunc/validatePositiveNumberRange";
import AABB from "../../bound/AABB";
import calculateMeshAABB from "../../bound/math/calculateMeshAABB";
import calculateMeshCombinedAABB from "../../bound/math/calculateMeshCombinedAABB";
import calculateMeshOBB from "../../bound/math/calculateMeshOBB";
import OBB from "../../bound/OBB";
import mat4ToEuler from "../../math/mat4ToEuler";
import consoleAndThrowError from "../../utils/consoleAndThrowError";
import uuidToUint from "../../utils/uuid/uuidToUint";
import DrawDebuggerMesh from "../drawDebugger/DrawDebuggerMesh";
import RenderViewStateData from "../view/core/RenderViewStateData";
import View3D from "../view/View3D";
import createMeshVertexUniformBuffers from "./core/createMeshVertexUniformBuffers";
import LODManager, {type LODGPURenderInfo} from "./core/LODManager";
import MeshBase, {hasRenderTextureSize} from "./core/MeshBase";
import Object3DContainer from "./core/Object3DContainer";
import createBasePipeline from "./core/pipeline/createBasePipeline";
import updateMeshDirtyPipeline from "./core/pipeline/updateMeshDirtyPipeline";
import getBasicMeshVertexBindGroupDescriptor from "./core/shader/getBasicMeshVertexBindGroupDescriptor";
import VertexGPURenderInfo from "./core/VertexGPURenderInfo";
import defineBoolean from "../../defineProperty/funcs/defineBoolean";
import LakeInteractionRegistry from "../../water/lakeCore/interaction/LakeInteractionRegistry";
import type ParticleEmitter from "../particle/ParticleEmitter";
import type PickingEvent from "../../picking/core/PickingEvent";
import type {WGSLParsedResult, WGSLUniformBufferInfo} from "../../resources/wgslParser/core/WGSLParserTypes";


const VERTEX_SHADER_MODULE_NAME_PBR_SKIN = 'VERTEX_MODULE_MESH_PBR_SKIN'
const CONVERT_RADIAN = Math.PI / 180;
const CPI = 3.141592653589793, CPI2 = 6.283185307179586, C225 = 0.225, C127 = 1.27323954, C045 = 0.405284735,
    C157 = 1.5707963267948966;
const tempFloat32_1 = new Float32Array(1);
const tempFloat32_4 = new Float32Array(4);
const tempUint32_1 = new Uint32Array(1);
const tempMat4_2DScale = mat4.create();
const tempMat4_2DResult = mat4.create();

interface Mesh2DLike {
    is2DMeshType: true;
    width: number;
    height: number;
}

type MeshMaterialExtended = ABaseMaterial & {
    displacementTexture?: unknown;
    displacementScale?: number;
    dirtyTextureTransform?: boolean;
    textureOffset?: [number, number];
    textureScale?: [number, number];
    softParticleDistance?: number;
    alphaBlend?: number;
    opacity?: number;
};

type MeshRenderBundle = GPURenderBundle & {
    mesh?: Mesh | null;
};

function is2DMesh(target: unknown): target is Mesh2DLike {
    return target !== null && typeof target === 'object' && 'is2DMeshType' in target && Boolean(target.is2DMeshType);
}

function hasDestroyMethod(target: unknown): target is { destroy(): void } {
    return target !== null && typeof target === 'object' && 'destroy' in target && typeof target.destroy === 'function';
}

function isParticleEmitter(target: Mesh): target is ParticleEmitter {
    return 'isParticleEmitter' in target && target.isParticleEmitter === true;
}
const up = new Float32Array([0, 1, 0]);

interface Mesh<TMaterial extends ABaseMaterial = ABaseMaterial> {
    /**
     * [KO] 그림자 수신 여부
     * [EN] Whether to receive shadows
     */
    receiveShadow: boolean

    /**
     * [KO] 변위 텍스처(Displacement Texture) 사용 여부
     * [EN] Whether to use displacement texture
     */
    useDisplacementTexture: boolean
    /**
     * [KO] Mesh 인스턴스 여부 판별 식별자
     * [EN] Identifier to determine if it is a Mesh instance
     */
    isInstanceofMesh: boolean
}

const LOOKAT_EYE = new Float32Array(3);
const LOOKAT_TARGET = new Float32Array(3);
const LOOKAT_ROT = [0, 0, 0];

/**
 * [KO] geometry와 material을 바탕으로 3D/2D 객체의 위치, 회전, 스케일, 피벗, 계층 구조, 렌더링, 그림자, 디버깅 등 다양한 기능을 제공하는 기본 메시 클래스입니다.
 * [EN] Basic mesh class that provides position, rotation, scale, pivot, hierarchy, rendering, shadow, and debugging features based on geometry and material.
 *
 * ### Example
 * ```typescript
 * const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
 * scene.addChild(mesh);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/mesh/basicMesh/"></iframe>
 *
 * @see [Mesh Hierarchy example](/RedGPU/examples/3d/mesh/hierarchy/)
 * @see [Mesh Pivot example](/RedGPU/examples/3d/mesh/pivot/)
 * @see [Mesh Child Methods example](/RedGPU/examples/3d/mesh/childMethod/)
 * @see [Mesh Clone example](/RedGPU/examples/3d/mesh/clone/)
 * @see [Mesh lookAt Methods example](/RedGPU/examples/3d/mesh/lookAt/)
 * @see [Mesh CPU LOD](/RedGPU/examples/3d/lod/MeshCPULOD/)
 * @category Mesh
 */
class Mesh<TMaterial extends ABaseMaterial = ABaseMaterial> extends MeshBase {

    /**
     * [KO] 그림자 캐스팅 여부
     * [EN] Whether to cast shadows
     */
    castShadow: boolean = false;
    /**
     * [KO] LOD 정보 변경 필요 여부
     * [EN] Whether LOD info needs update
     */
    dirtyLOD: boolean = false;
    /**
     * [KO] 프러스텀 컬링 통과 여부
     * [EN] Whether it passed frustum culling
     */
    passFrustumCulling: boolean = true
    /**
     * [KO] 커스텀 버텍스 셰이더 모듈 생성 함수
     * [EN] Function to create custom vertex shader module
     */
    createCustomMeshVertexShaderModule?: () => GPUShaderModule;

    #lastUpdateMSAAID: string = '';

    #enableWaterInteraction: boolean = false;
    #waterWaveStrength: number = 1.0;

    #parent: Object3DContainer | null = null
    #x: number = 0
    #y: number = 0
    #z: number = 0
    #positionArray: Float32Array = new Float32Array([0, 0, 0])
    #pivotX: number = 0
    #pivotY: number = 0
    #pivotZ: number = 0
    #pickingId: number
    #scaleX: number = 1
    #scaleY: number = 1
    #scaleZ: number = 1
    #scaleArray: Float32Array = new Float32Array([1, 1, 1])
    #rotationX: number = 0
    #rotationY: number = 0
    #rotationZ: number = 0
    #rotationArray: Float32Array = new Float32Array([0, 0, 0])
    #events: Record<string, (event: PickingEvent) => void> = {}
    #eventsNum: number = 0
    #ignoreFrustumCulling: boolean = false
    #useScreenSpaceSizeCulling: boolean = false
    #minScreenSpaceSize: number = 0.01
    #opacity: number = 1;
    #drawDebugger: DrawDebuggerMesh | null = null;
    #enableDebugger: boolean = false;
    #cachedBoundingAABB: AABB | null = new AABB();
    #dirtyBoundingAABB: boolean = true;
    #cachedBoundingOBB: OBB | null = null;
    #prevModelMatrix: Float32Array | null = null;
    #bundleEncoderList: GPURenderBundleEncoder[] = [];
    #renderBundleList: MeshRenderBundle[] = [];
    #renderBundle_LODList: MeshRenderBundle[][] = [];
    #prevSystemBindGroupList: (GPUBindGroup | null)[] = [];
    #prevFragmentBindGroup: GPUBindGroup | null = null;
    #prevIsDirect2DOverlay: boolean = false;
    #drawCommandSlot: DrawCommandSlot | null = null;
    #drawCommandSlot_LODList: DrawCommandSlot[] = [];
    #drawBufferManager: DrawBufferManager | null = null;
    #needUpdateNormalMatrixUniform: boolean = true;
    #needUpdateMatrixUniform: boolean = true;
    #needUpdatePrevMatrixUniform: boolean = true;
    #uniformDataMatrixList: Float32Array | null = null;
    #displacementScale: number = 0;
    #LODManager: LODManager;
    #lodGPURenderInfoList: LODGPURenderInfo[] = [];
    #currentLODIndex: number = -1;
    #interleavedCullingID: number = Math.floor(Math.random() * 4)
    #globalVertexSlotIndex: number = -1;
    #prevLodIDX: number = -1;

    #material: TMaterial | null = null;

    /**
     * [KO] 글로벌 버퍼 슬롯 인덱스를 반환합니다.
     * [EN] Returns the global buffer slot index.
     *
     * @returns
     * [KO] 글로벌 버텍스 슬롯 인덱스
     * [EN] Global vertex slot index
     */
    get globalVertexSlotIndex(): number {
        return this.#globalVertexSlotIndex;
    }

    /**
     * [KO] 드로우 커맨드 슬롯을 반환합니다.
     * [EN] Returns the draw command slot.
     *
     * @returns
     * [KO] DrawCommandSlot 인스턴스 또는 `null`
     * [EN] DrawCommandSlot instance or `null`
     */
    get drawCommandSlot(): DrawCommandSlot | null {
        return this.#drawCommandSlot;
    }

    /**
     * [KO] 드로우 버퍼 매니저를 반환합니다.
     * [EN] Returns the draw buffer manager.
     *
     * @returns
     * [KO] DrawBufferManager 인스턴스 또는 `null`
     * [EN] DrawBufferManager instance or `null`
     */
    get drawBufferManager(): DrawBufferManager | null {
        return this.#drawBufferManager;
    }

    /**
     * [KO] LOD(Level of Detail) 매니저를 반환합니다.
     * [EN] Returns the LOD (Level of Detail) manager.
     *
     * @returns
     * [KO] LODManager 인스턴스
     * [EN] LODManager instance
     */
    get LODManager(): LODManager {
        return this.#LODManager;
    }

    /**
     * [KO] 디버거 활성화 여부를 가져오거나 설정합니다.
     * [EN] Gets or sets whether the debugger is enabled.
     *
     * @returns
     * [KO] 디버거 활성화 여부
     * [EN] Whether the debugger is enabled
     */
    get enableDebugger(): boolean {
        return this.#enableDebugger;
    }

    set enableDebugger(value: boolean) {
        this.#enableDebugger = value;
        if (value && !this.#drawDebugger) this.#drawDebugger = new DrawDebuggerMesh(this.redGPUContext, this, Mesh);
    }

    /**
     * [KO] 디버그 메시 객체를 반환합니다.
     * [EN] Returns the debug mesh object.
     *
     * @returns
     * [KO] DrawDebuggerMesh 인스턴스
     * [EN] DrawDebuggerMesh instance
     */
    get drawDebugger(): DrawDebuggerMesh | null {
        return this.#drawDebugger;
    }
    #geometry: Geometry | Primitive | null;

    /**
     * [KO] Mesh 인스턴스를 생성합니다.
     * [EN] Creates an instance of Mesh.
     *
     * ### Example
     * ```typescript
     * const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material, 'myMesh');
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param geometry -
     * [KO] geometry 또는 primitive 객체(선택)
     * [EN] geometry or primitive object (optional)
     * @param material -
     * [KO] 머티리얼(선택)
     * [EN] Material (optional)
     * @param name -
     * [KO] 메시 이름(선택)
     * [EN] Mesh name (optional)
     */
    constructor(redGPUContext: RedGPUContext, geometry?: Geometry | Primitive | null, material?: TMaterial | null, name?: string) {
        super(redGPUContext);
        if (name) this.name = name;
        this.#geometry = geometry ?? null;
        this.#material = material ?? null;
        this.#pickingId = uuidToUint(this.uuid);
        this.#drawBufferManager = redGPUContext.drawBufferManager;
        this.#checkDrawCommandSlot();
        this.#LODManager = new LODManager(this, () => {
            this.dirtyLOD = true;
            this.#prevLodIDX = -1
        });
        const slot = redGPUContext.globalVertexSSBO.allocateSlot();
        this.#globalVertexSlotIndex = slot.index;
    }

    /**
     * [KO] 머티리얼을 가져오거나 설정합니다.
     * [EN] Gets or sets the material.
     *
     * @returns
     * [KO] 설정된 머티리얼 인스턴스
     * [EN] Configured material instance
     */
    get material(): TMaterial | null {
        return this.#material;
    }

    set material(value: TMaterial | null) {
        this.#material = value;
        this.dirtyPipeline = true;
        if ("blendMode" in this) {
            this.blendMode = this.blendMode;
        }
    }

    /**
     * [KO] 지오메트리를 가져오거나 설정합니다.
     * [EN] Gets or sets the geometry.
     *
     * @returns
     * [KO] Geometry 또는 Primitive 인스턴스 (`null` 가능)
     * [EN] Geometry or Primitive instance (or `null`)
     */
    get geometry(): Geometry | Primitive | null {
        return this.#geometry;
    }

    set geometry(value: Geometry | Primitive | null) {
        this.#geometry = value;
        this.dirtyPipeline = true;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 메시의 투명도를 가져오거나 설정합니다 (0~1).
     * [EN] Gets or sets the opacity of the mesh (0~1).
     *
     * @returns
     * [KO] 투명도 값 (0~1)
     * [EN] Opacity value (0~1)
     */
    get opacity(): number {
        return this.#opacity;
    }

    set opacity(value: number) {
        validatePositiveNumberRange(value, 0, 1);
        this.#opacity = value;
        this.dirtyOpacity = true;
    }

    /**
     * [KO] 프러스텀 컬링 무시 여부를 가져오거나 설정합니다.
     * [EN] Gets or sets whether to ignore frustum culling.
     *
     * @returns
     * [KO] 프러스텀 컬링 무시 여부
     * [EN] Whether frustum culling is ignored
     */
    get ignoreFrustumCulling(): boolean {
        return this.#ignoreFrustumCulling;
    }

    set ignoreFrustumCulling(value: boolean) {
        this.#ignoreFrustumCulling = value;
    }

    /**
     * [KO] 투영 면적 컬링(Screen Space Size Culling) 사용 여부를 가져오거나 설정합니다.
     * [EN] Gets or sets whether to use screen space size culling.
     *
     * @returns
     * [KO] 투영 면적 컬링 사용 여부
     * [EN] Whether screen space size culling is used
     */
    get useScreenSpaceSizeCulling(): boolean {
        return this.#useScreenSpaceSizeCulling;
    }

    set useScreenSpaceSizeCulling(value: boolean) {
        this.#useScreenSpaceSizeCulling = value;
    }

    /**
     * [KO] 투영 면적 컬링의 화면상 크기 비율 임계값을 가져오거나 설정합니다.
     * [EN] Gets or sets the minimum size ratio threshold for screen space size culling.
     *
     * @returns
     * [KO] 화면상 크기 비율 임계값
     * [EN] Screen space size ratio threshold
     */
    get minScreenSpaceSize(): number {
        return this.#minScreenSpaceSize;
    }

    set minScreenSpaceSize(value: number) {
        this.#minScreenSpaceSize = value;
    }

    /**
     * [KO] 피킹 ID를 반환합니다.
     * [EN] Returns the picking ID.
     *
     * @returns
     * [KO] 피킹 식별자 값
     * [EN] Picking identifier value
     */
    get pickingId(): number {
        return this.#pickingId;
    }

    /**
     * [KO] 등록된 이벤트 맵 객체를 반환합니다.
     * [EN] Returns the registered event map object.
     *
     * @returns
     * [KO] 등록된 이벤트 객체
     * [EN] Registered events object
     */
    get events(): Record<string, (event: PickingEvent) => void> {
        return this.#events;
    }

    /**
     * [KO] 버텍스 상태 버퍼 레이아웃 배열을 반환합니다.
     * [EN] Returns the array of vertex state buffer layouts.
     *
     * @returns
     * [KO] GPUVertexBufferLayout 배열
     * [EN] Array of GPUVertexBufferLayout
     */
    get vertexStateBuffers(): GPUVertexBufferLayout[] {
        return this.#geometry?.gpuRenderInfo?.buffers ?? [];
    }

    /**
     * [KO] 설정된 부모 컨테이너 객체를 가져오거나 설정합니다.
     * [EN] Gets or sets the parent container object.
     *
     * @returns
     * [KO] 부모 Object3DContainer 인스턴스
     * [EN] Parent Object3DContainer instance
     */
    get parent(): Object3DContainer | null {
        return this.#parent;
    }

    set parent(value: Object3DContainer | null) {
        this.#parent = value;
    }

    /**
     * [KO] 물(Lake)과의 실시간 파동 인터랙션 활성화 여부를 가져오거나 설정합니다.
     * [EN] Gets or sets whether real-time wave interaction with water (Lake) is enabled.
     *
     * @returns
     * [KO] 물 파동 인터랙션 활성화 여부
     * [EN] Whether water wave interaction is enabled
     */
    get enableWaterInteraction(): boolean {
        return this.#enableWaterInteraction;
    }

    set enableWaterInteraction(value: boolean) {
        const boolVal = !!value;
        if (this.#enableWaterInteraction !== boolVal) {
            this.#enableWaterInteraction = boolVal;
            if (boolVal) {
                LakeInteractionRegistry.register(this);
            } else {
                LakeInteractionRegistry.unregister(this);
            }
        }
        this.#setEnableWaterInteractionRecursively(boolVal);
    }

    /**
     * [KO] 물 파동 생성 강도 배율을 가져오거나 설정합니다 (기본값: 1.0).
     * [EN] Gets or sets the wave generation strength multiplier (default: 1.0).
     *
     * @returns
     * [KO] 물 파동 생성 강도 배율
     * [EN] Water wave generation strength multiplier
     */
    get waterWaveStrength(): number {
        return this.#waterWaveStrength;
    }

    set waterWaveStrength(value: number) {
        const strength = Math.max(0, value);
        this.#waterWaveStrength = strength;
        const children = this.children;
        if (children) {
            const len = children.length;
            for (let i = 0; i < len; i++) {
                children[i].waterWaveStrength = strength;
            }
        }
    }

    /**
     * [KO] 피벗 X 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the pivot X coordinate.
     *
     * @returns
     * [KO] 피벗 X 좌표
     * [EN] Pivot X coordinate
     */
    get pivotX(): number {
        return this.#pivotX;
    }

    set pivotX(value: number) {
        this.#pivotX = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 피벗 Y 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the pivot Y coordinate.
     *
     * @returns
     * [KO] 피벗 Y 좌표
     * [EN] Pivot Y coordinate
     */
    get pivotY(): number {
        return this.#pivotY;
    }

    set pivotY(value: number) {
        this.#pivotY = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 피벗 Z 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the pivot Z coordinate.
     *
     * @returns
     * [KO] 피벗 Z 좌표
     * [EN] Pivot Z coordinate
     */
    get pivotZ(): number {
        return this.#pivotZ;
    }

    set pivotZ(value: number) {
        this.#pivotZ = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] X 위치 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the X position coordinate.
     *
     * @returns
     * [KO] X 위치 좌표
     * [EN] X position coordinate
     */
    get x(): number {
        return this.#x;
    }

    set x(value: number) {
        this.#x = this.#positionArray[0] = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] Y 위치 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the Y position coordinate.
     *
     * @returns
     * [KO] Y 위치 좌표
     * [EN] Y position coordinate
     */
    get y(): number {
        return this.#y;
    }

    set y(value: number) {
        this.#y = this.#positionArray[1] = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] Z 위치 좌표를 가져오거나 설정합니다.
     * [EN] Gets or sets the Z position coordinate.
     *
     * @returns
     * [KO] Z 위치 좌표
     * [EN] Z position coordinate
     */
    get z(): number {
        return this.#z;
    }

    set z(value: number) {
        this.#z = this.#positionArray[2] = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 현재 위치를 반환합니다. [x, y, z]
     * [EN] Returns the current position. [x, y, z]
     *
     * @returns
     * [KO] 위치 배열
     * [EN] Position array
     */
    get position(): Float32Array {
        return this.#positionArray;
    }

    /**
     * [KO] X축 스케일을 가져오거나 설정합니다.
     * [EN] Gets or sets the X-axis scale.
     *
     * @returns
     * [KO] X축 스케일 값
     * [EN] X-axis scale value
     */
    get scaleX(): number {
        return this.#scaleX;
    }

    set scaleX(value: number) {
        this.#scaleX = this.#scaleArray[0] = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] Y축 스케일을 가져오거나 설정합니다.
     * [EN] Gets or sets the Y-axis scale.
     *
     * @returns
     * [KO] Y축 스케일 값
     * [EN] Y-axis scale value
     */
    get scaleY(): number {
        return this.#scaleY;
    }

    set scaleY(value: number) {
        this.#scaleY = this.#scaleArray[1] = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] Z축 스케일을 가져오거나 설정합니다.
     * [EN] Gets or sets the Z-axis scale.
     *
     * @returns
     * [KO] Z축 스케일 값
     * [EN] Z-axis scale value
     */
    get scaleZ(): number {
        return this.#scaleZ;
    }

    set scaleZ(value: number) {
        this.#scaleZ = this.#scaleArray[2] = value;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 현재 스케일을 반환합니다. [x, y, z]
     * [EN] Returns the current scale. [x, y, z]
     *
     * @returns
     * [KO] 스케일 배열
     * [EN] Scale array
     */
    get scale(): Float32Array {
        return this.#scaleArray;
    }

    /**
     * [KO] X축 회전값을 가져오거나 설정합니다 (도).
     * [EN] Gets or sets the X-axis rotation value (degrees).
     *
     * @returns
     * [KO] X축 회전값 (도)
     * [EN] X-axis rotation value (degrees)
     */
    get rotationX(): number {
        return this.#rotationX;
    }

    set rotationX(value: number) {
        this.#rotationX = this.#rotationArray[0] = value % 360;
        this.dirtyTransform = true;
    }

    /**
     * [KO] Y축 회전값을 가져오거나 설정합니다 (도).
     * [EN] Gets or sets the Y-axis rotation value (degrees).
     *
     * @returns
     * [KO] Y축 회전값 (도)
     * [EN] Y-axis rotation value (degrees)
     */
    get rotationY(): number {
        return this.#rotationY;
    }

    set rotationY(value: number) {
        this.#rotationY = this.#rotationArray[1] = value % 360;
        this.dirtyTransform = true;
    }

    /**
     * [KO] Z축 회전값을 가져오거나 설정합니다 (도).
     * [EN] Gets or sets the Z-axis rotation value (degrees).
     *
     * @returns
     * [KO] Z축 회전값 (도)
     * [EN] Z-axis rotation value (degrees)
     */
    get rotationZ(): number {
        return this.#rotationZ;
    }

    set rotationZ(value: number) {
        this.#rotationZ = this.#rotationArray[2] = value % 360;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 현재 회전값을 반환합니다. [x, y, z] (도)
     * [EN] Returns the current rotation values. [x, y, z] (degrees)
     *
     * @returns
     * [KO] 회전값 배열 (도)
     * [EN] Rotation values array (degrees)
     */
    get rotation(): Float32Array {
        return this.#rotationArray;
    }

    /**
     * [KO] OBB(Oriented Bounding Box) 정보를 반환합니다.
     * [EN] Returns the OBB (Oriented Bounding Box) information.
     *
     * @returns
     * [KO] 계산된 OBB 인스턴스
     * [EN] Calculated OBB instance
     */
    get boundingOBB(): OBB {
        if (!this.#cachedBoundingOBB || this.dirtyTransform) {
            this.#cachedBoundingOBB = calculateMeshOBB(this);
        }
        return this.#cachedBoundingOBB;
    }

    /**
     * [KO] AABB(Axis-Aligned Bounding Box) 정보를 반환합니다. (Zero-GC 인플레이스 재사용)
     * [EN] Returns the AABB (Axis-Aligned Bounding Box) information. (Zero-GC in-place reuse)
     *
     * @returns
     * [KO] 계산된 AABB 인스턴스
     * [EN] Calculated AABB instance
     */
    get boundingAABB(): AABB {
        if (!this.#cachedBoundingAABB) {
            this.#cachedBoundingAABB = new AABB();
            this.#dirtyBoundingAABB = true;
        }
        if (this.#dirtyBoundingAABB || this.dirtyTransform) {
            calculateMeshAABB(this, this.#cachedBoundingAABB);
            this.#dirtyBoundingAABB = false;
        }
        return this.#cachedBoundingAABB;
    }

    /**
     * [KO] 자식 객체들을 포함한 통합 AABB 정보를 반환합니다.
     * [EN] Returns the combined AABB information including child objects.
     *
     * @returns
     * [KO] 통합된 AABB 인스턴스
     * [EN] Combined AABB instance
     */
    get combinedBoundingAABB(): AABB {
        return calculateMeshCombinedAABB(this);
    }

    /**
     * [KO] 하위 계층의 모든 객체에 디버거 활성화 여부를 설정합니다.
     * [EN] Sets the debugger visibility for all objects in the hierarchy.
     *
     * @param enableDebugger -
     * [KO] 활성화 여부 (기본값: false)
     * [EN] Whether to enable (default: false)
     */
    setEnableDebuggerRecursively(enableDebugger: boolean = false) {
        if ('enableDebugger' in this) {
            this.enableDebugger = enableDebugger;
        }
        if (this.children) {
            this.children.forEach(child => {
                child.setEnableDebuggerRecursively(enableDebugger);
            });
        }
    }

    /**
     * [KO] 하위 계층의 모든 객체에 그림자 캐스팅 여부를 설정합니다.
     * [EN] Sets shadow casting for all objects in the hierarchy.
     *
     * @param value -
     * [KO] 캐스팅 여부 (기본값: false)
     * [EN] Whether to cast (default: false)
     */
    setCastShadowRecursively(value: boolean = false) {
        if ('castShadow' in this) {
            this.castShadow = value;
        }
        if (this.children) {
            this.children.forEach(child => {
                child.setCastShadowRecursively(value);
            });
        }
    }

    /**
     * [KO] 하위 계층의 모든 객체에 그림자 수신 여부를 설정합니다.
     * [EN] Sets shadow receiving for all objects in the hierarchy.
     *
     * @param value -
     * [KO] 수신 여부 (기본값: false)
     * [EN] Whether to receive (default: false)
     */
    setReceiveShadowRecursively(value: boolean = false) {
        if ('receiveShadow' in this) {
            this.receiveShadow = value;
        }
        if (this.children) {
            this.children.forEach(child => {
                child.setReceiveShadowRecursively(value);
            });
        }
    }

    /**
     * [KO] 하위 계층의 모든 객체에 프러스텀 컬링 무시 여부를 설정합니다.
     * [EN] Sets whether to ignore frustum culling for all objects in the hierarchy.
     *
     * @param value -
     * [KO] 무시 여부 (기본값: false)
     * [EN] Whether to ignore (default: false)
     */
    setIgnoreFrustumCullingRecursively(value: boolean = false) {
        if ('ignoreFrustumCulling' in this) {
            this.ignoreFrustumCulling = value;
        }
        if (this.children) {
            this.children.forEach(child => {
                child.setIgnoreFrustumCullingRecursively(value);
            });
        }
    }

    #setEnableWaterInteractionRecursively(enable: boolean): void {
        const children = this.children;
        if (children) {
            const len = children.length;
            for (let i = 0; i < len; i++) {
                children[i].enableWaterInteraction = enable;
            }
        }
    }

    /**
     * [KO] 부모 계층을 고려한 통합 투명도를 계산하여 반환합니다. 2D 메시(`is2DMeshType`)인 경우 부모 계층의 투명도를 누적 곱산하며, 일반 3D 메시는 `1`을 반환합니다.
     * [EN] Calculates and returns the combined opacity considering the parent hierarchy. For 2D meshes (`is2DMeshType`), multiplies parent opacities recursively; for 3D meshes, returns `1`.
     *
     * @returns
     * [KO] 통합 투명도 값
     * [EN] Combined opacity value
     */
    getCombinedOpacity(): number {
        if (is2DMesh(this)) {
            const parent = this.parent;
            if (parent && 'getCombinedOpacity' in parent && typeof parent.getCombinedOpacity === 'function') {
                return this.#opacity * parent.getCombinedOpacity();
            }
            return this.#opacity;
        }
        return 1;
    }

    /**
     * [KO] 이벤트 리스너를 추가합니다.
     * [EN] Adds an event listener.
     *
     * @param eventName -
     * [KO] 이벤트 이름
     * [EN] Event name
     * @param callback -
     * [KO] 콜백 함수
     * [EN] Callback function
     */
    addListener(eventName: string, callback: (event: PickingEvent) => void) {
        this.#events[eventName] = callback;
        this.#eventsNum = Object.keys(this.#events).length;
    }

    /**
     * [KO] 메시가 특정 좌표를 바라보도록 회전시킵니다.
     * [EN] Rotates the mesh to look at a specific coordinate.
     *
     * ### Example
     * ```typescript
     * mesh.lookAt(0, 0, 0);
     * ```
     *
     * @param targetX -
     * [KO] 대상 X 좌표 또는 [x, y, z] 배열
     * [EN] Target X coordinate or [x, y, z] array
     * @param targetY -
     * [KO] 대상 Y 좌표 (targetX가 배열인 경우 무시됨)
     * [EN] Target Y coordinate (ignored if targetX is an array)
     * @param targetZ -
     * [KO] 대상 Z 좌표 (targetX가 배열인 경우 무시됨)
     * [EN] Target Z coordinate (ignored if targetX is an array)
     */
    lookAt(targetX: number | [number, number, number], targetY?: number, targetZ?: number): void {
        if (Array.isArray(targetX)) {
            LOOKAT_TARGET[0] = targetX[0];
            LOOKAT_TARGET[1] = targetX[1];
            LOOKAT_TARGET[2] = targetX[2];
        } else {
            LOOKAT_TARGET[0] = targetX;
            LOOKAT_TARGET[1] = targetY ?? 0;
            LOOKAT_TARGET[2] = targetZ ?? 0;
        }
        LOOKAT_EYE[0] = this.#x;
        LOOKAT_EYE[1] = this.#y;
        LOOKAT_EYE[2] = this.#z;
        mat4.identity(this.localMatrix);
        mat4.targetTo(this.localMatrix, LOOKAT_EYE, LOOKAT_TARGET, up);
        mat4ToEuler(this.localMatrix, LOOKAT_ROT);
        this.rotationX = LOOKAT_ROT[0] * 180 / Math.PI;
        this.rotationY = LOOKAT_ROT[1] * 180 / Math.PI;
        this.rotationZ = LOOKAT_ROT[2] * 180 / Math.PI;
    }

    /**
     * [KO] 스케일을 설정합니다.
     * [EN] Sets the scale.
     *
     * ### Example
     * ```typescript
     * mesh.setScale(2, 2, 2);
     * ```
     *
     * @param x -
     * [KO] X축 스케일
     * [EN] X-axis scale
     * @param y -
     * [KO] Y축 스케일 (생략 시 x와 동일)
     * [EN] Y-axis scale (if omitted, same as x)
     * @param z -
     * [KO] Z축 스케일 (생략 시 x와 동일)
     * [EN] Z-axis scale (if omitted, same as x)
     */
    setScale(x: number, y?: number, z?: number) {
        y = y ?? x;
        z = z ?? x;
        const scaleArray = this.#scaleArray;
        this.#scaleX = scaleArray[0] = x;
        this.#scaleY = scaleArray[1] = y;
        this.#scaleZ = scaleArray[2] = z;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 위치를 설정합니다.
     * [EN] Sets the position.
     *
     * ### Example
     * ```typescript
     * mesh.setPosition(10, 5, 0);
     * ```
     *
     * @param x -
     * [KO] X 좌표
     * [EN] X coordinate
     * @param y -
     * [KO] Y 좌표 (생략 시 x와 동일)
     * [EN] Y coordinate (if omitted, same as x)
     * @param z -
     * [KO] Z 좌표 (생략 시 x와 동일)
     * [EN] Z coordinate (if omitted, same as x)
     */
    setPosition(x: number, y?: number, z?: number) {
        y = y ?? x;
        z = z ?? x;
        const positionArray = this.#positionArray;
        this.#x = positionArray[0] = x;
        this.#y = positionArray[1] = y;
        this.#z = positionArray[2] = z;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 회전값을 설정합니다. (도)
     * [EN] Sets the rotation values. (degrees)
     *
     * ### Example
     * ```typescript
     * mesh.setRotation(0, 45, 0);
     * ```
     *
     * @param rotationX -
     * [KO] X축 회전
     * [EN] X-axis rotation
     * @param rotationY -
     * [KO] Y축 회전 (생략 시 rotationX와 동일)
     * [EN] Y-axis rotation (if omitted, same as rotationX)
     * @param rotationZ -
     * [KO] Z축 회전 (생략 시 rotationX와 동일)
     * [EN] Z-axis rotation (if omitted, same as rotationX)
     */
    setRotation(rotationX: number, rotationY?: number, rotationZ?: number) {
        rotationY = rotationY ?? rotationX;
        rotationZ = rotationZ ?? rotationX;
        const rotationArray = this.#rotationArray;
        this.#rotationX = rotationArray[0] = rotationX;
        this.#rotationY = rotationArray[1] = rotationY;
        this.#rotationZ = rotationArray[2] = rotationZ;
        this.dirtyTransform = true;
    }

    /**
     * [KO] 다른 `Mesh` 인스턴스의 변환·렌더 상태·LOD·하위 계층을 현재 인스턴스로 복사합니다.
     * [EN] Copies transform, render states, LOD entries, and optionally child hierarchy from another `Mesh` instance.
     *
     * @param source -
     * [KO] 복사 원본 `Mesh` 인스턴스
     * [EN] Source `Mesh` instance to copy from
     * @param recursive -
     * [KO] 하위 자식 객체까지 재귀 복제할지 여부 (기본값: `true`)
     * [EN] Whether to recursively clone child objects (default: `true`)
     * @returns
     * [KO] 현재 `Mesh` 인스턴스
     * [EN] This `Mesh` instance
     */
    copy(source: this, recursive: boolean = true): this {
        if (source === this) return this;
        this.name = source.name;
        this.visible = source.visible;
        this.opacity = source.opacity;
        this.x = source.x;
        this.y = source.y;
        this.z = source.z;
        this.rotationX = source.rotationX;
        this.rotationY = source.rotationY;
        this.rotationZ = source.rotationZ;
        this.scaleX = source.scaleX;
        this.scaleY = source.scaleY;
        this.scaleZ = source.scaleZ;
        this.pivotX = source.pivotX;
        this.pivotY = source.pivotY;
        this.pivotZ = source.pivotZ;
        this.castShadow = source.castShadow;
        this.receiveShadow = source.receiveShadow;
        this.ignoreFrustumCulling = source.ignoreFrustumCulling;
        this.useScreenSpaceSizeCulling = source.useScreenSpaceSizeCulling;
        this.minScreenSpaceSize = source.minScreenSpaceSize;
        this.enableWaterInteraction = source.enableWaterInteraction;
        this.waterWaveStrength = source.waterWaveStrength;
        this.primitiveState.copy(source.primitiveState);
        this.depthStencilState.copy(source.depthStencilState);

        this.#LODManager.clearLOD();
        const lodList = source.#LODManager.LODList;
        for (let i = 0, len = lodList.length; i < len; i++) {
            const entry = lodList[i];
            if (entry.material !== undefined) {
                this.#LODManager.addLOD(entry.distance, entry.geometry, entry.material);
            }
        }

        if (recursive) {
            const {children} = source;
            for (let i = 0, len = children.length; i < len; i++) {
                const child = children[i];
                if (child && 'clone' in child && typeof child.clone === 'function') {
                    this.addChild(child.clone(true));
                }
            }
        }
        return this;
    }

    /**
     * [KO] 메시를 복제합니다. `geometry`와 `material`은 참조를 공유하며 변환·렌더 상태·LOD·하위 계층은 독립적으로 복제됩니다.
     * [EN] Clones the mesh. `geometry` and `material` references are shared while transform, render states, LOD entries, and child hierarchy are cloned independently.
     *
     * ### Example
     * ```typescript
     * const clonedMesh = mesh.clone();
     * ```
     *
     * @param recursive -
     * [KO] 하위 자식 객체까지 재귀 복제할지 여부 (기본값: `true`)
     * [EN] Whether to recursively clone child objects (default: `true`)
     * @returns
     * [KO] 복제된 `Mesh` 인스턴스
     * [EN] Cloned `Mesh` instance
     * @throws
     * [KO] `Mesh`의 서브클래스가 `clone()`을 오버라이드하지 않고 호출할 경우 에러 발생
     * [EN] Throws an error if called on a subclass of `Mesh` that has not overridden `clone()`
     */
    clone(recursive: boolean = true): Mesh {
        if (this.constructor !== Mesh) {
            consoleAndThrowError('Subclasses of Mesh must override clone() instead of relying on Mesh.clone().');
        }
        return new Mesh(this.redGPUContext, this.#geometry, this.#material).copy(this, recursive);
    }

    /**
     * [KO] 메시를 렌더링합니다.
     * [EN] Renders the mesh.
     *
     * @param renderViewStateData -
     * [KO] 렌더 상태 데이터
     * [EN] Render view state data
     */
    render(renderViewStateData: RenderViewStateData) {
        if (!this.visible) return;
        const {redGPUContext} = this
        const {
            view,
            isScene2DMode,
            isDirect2DOverlay,
            frustumPlanes,
            dirtyVertexUniformFromMaterial,
            useDistanceCulling,
            interleavedCullingInfo,
        } = renderViewStateData
        const {interleavedCullingCheckFrameIndex} = interleavedCullingInfo
        const {antialiasingManager} = redGPUContext
        const {castingList} = view.scene.shadowManager.directionalShadowManager
        const currentGeometry = this.#geometry
        const currentMaterial = this.#material
        const currentMaterialUUID = currentMaterial?.uuid
        let dirtyTransformForChildren = false
        let dirtyOpacityForChildren = false
        let currentDirtyPipeline = this.dirtyPipeline
        const {skinInfo} = this.animationInfo
        if (this.#prevIsDirect2DOverlay !== isDirect2DOverlay) {
            currentDirtyPipeline = true
            this.#prevIsDirect2DOverlay = isDirect2DOverlay
        }
        if (isScene2DMode) {
            this.#z = 0
            this.#pivotZ = 0
            if (this.depthStencilState.depthWriteEnabled) {
                this.depthStencilState.depthWriteEnabled = false
                currentDirtyPipeline = true
            }
            if (this.depthStencilState.depthCompare !== GPU_COMPARE_FUNCTION.ALWAYS) {
                this.depthStencilState.depthCompare = GPU_COMPARE_FUNCTION.ALWAYS
                currentDirtyPipeline = true
            }
        }
        if (this.dirtyTransform) {
            dirtyTransformForChildren = true
            this.#needUpdateNormalMatrixUniform = true
            this.#needUpdateMatrixUniform = true
            this.#updateTransform(isScene2DMode)
        }

        const needCheckInterleavedCulling = dirtyTransformForChildren ||
            (interleavedCullingInfo.forceCullingCheck || (this.#interleavedCullingID === interleavedCullingCheckFrameIndex))
        let passFrustumCulling = this.passFrustumCulling = redGPUContext.viewList.length > 1 ? true : this.passFrustumCulling
        let distanceSquared = 0
        const lodLen = this.#LODManager.LODList.length;
        const aabb = (useDistanceCulling && currentGeometry || lodLen || (frustumPlanes && !this.#ignoreFrustumCulling)) ? this.boundingAABB : null;
        if (aabb && (useDistanceCulling && currentGeometry || lodLen)) {
            const {rawCamera} = view
            const dx = rawCamera.x - aabb.centerX;
            const dy = rawCamera.y - aabb.centerY;
            const dz = rawCamera.z - aabb.centerZ;
            distanceSquared = dx * dx + dy * dy + dz * dz;
        }
        if (needCheckInterleavedCulling) {
            passFrustumCulling = this.#evaluateFrustumCulling(renderViewStateData, aabb, distanceSquared)
        }
        if (this.castShadow) passFrustumCulling = true
        if (passFrustumCulling) {
            if (this.#needUpdateMatrixUniform || antialiasingManager.useTAA || this.#prevModelMatrix || !this.#uniformDataMatrixList) {
                if (this.#uploadMatrixUniforms(redGPUContext)) {
                    dirtyTransformForChildren = true
                }
            }
            if (this.gltfLoaderInfo?.activeAnimations?.length) {
                renderViewStateData.animationList[renderViewStateData.animationList.length] = this.gltfLoaderInfo.activeAnimations
            }
            if (skinInfo) {
                if (this.currentShaderModuleName === VERTEX_SHADER_MODULE_NAME_PBR_SKIN) {
                    renderViewStateData.skinList[renderViewStateData.skinList.length] = this
                    dirtyTransformForChildren = false
                } else if (!this.currentShaderModuleName.includes(VERTEX_SHADER_MODULE_NAME_PBR_SKIN)) {
                    currentDirtyPipeline = true
                }
            }
        }
        this.passFrustumCulling = passFrustumCulling
        if (currentMaterialUUID && (currentDirtyPipeline || currentMaterial?.dirtyPipeline || dirtyVertexUniformFromMaterial[currentMaterialUUID])) {
            dirtyVertexUniformFromMaterial[currentMaterialUUID] = true
        }
        if (currentGeometry && currentMaterial) {
            currentDirtyPipeline = this.#syncPipelineAndUVTransform(renderViewStateData, currentMaterialUUID, currentDirtyPipeline)
        } else {
            renderViewStateData.renderResults.num3DGroups++
        }

        if (currentGeometry && currentMaterial && passFrustumCulling) {
            dirtyOpacityForChildren = this.#enqueueVisibleMesh(renderViewStateData, currentDirtyPipeline, distanceSquared)
        }
        if (this.castShadow && (!currentGeometry || currentMaterial)) castingList[castingList.length] = this
        if (this.#enableDebugger && this.#drawDebugger) this.#drawDebugger.render(renderViewStateData)

        const {children} = this
        let i = 0
        const childNum = children.length
        this.dirtyTransform = false
        for (; i < childNum; i++) {
            const child = children[i]
            if (dirtyTransformForChildren) child.dirtyTransform = dirtyTransformForChildren
            if (dirtyOpacityForChildren) child.dirtyOpacity = dirtyOpacityForChildren
            child.render(renderViewStateData)
        }
    }

    /**
     * [KO] Mesh 인스턴스를 파기하고 할당된 드로우 커맨드 슬롯, 전역 버퍼 슬롯 및 리소스를 즉시 해제합니다.
     * [EN] Destroys the Mesh instance and immediately releases the allocated draw command slots, global buffer slots, and resources.
     */
    destroy() {
        if (this.#drawDebugger) {
            this.#drawDebugger.destroy();
            this.#drawDebugger = null;
            this.#enableDebugger = false;
        }
        if (this.#enableWaterInteraction) {
            LakeInteractionRegistry.unregister(this);
            this.#enableWaterInteraction = false;
        }

        super.destroy();

        if (this.#parent) {
            this.#parent.removeChild(this);
            this.#parent = null;
        }

        if (this.#globalVertexSlotIndex !== -1) {
            this.redGPUContext.globalVertexSSBO.freeSlot(this.#globalVertexSlotIndex);
            this.#globalVertexSlotIndex = -1;
        }

        if (this.#drawCommandSlot && this.#drawBufferManager) {
            this.#drawBufferManager.setInstanceNum(this.#drawCommandSlot, 0);
            this.#drawCommandSlot = null;
        }
        if (this.#drawCommandSlot_LODList && this.#drawBufferManager) {
            for (const slot of this.#drawCommandSlot_LODList) {
                if (slot) {
                    this.#drawBufferManager.setInstanceNum(slot, 0);
                }
            }
            this.#drawCommandSlot_LODList = [];
        }
        this.#drawBufferManager = null;

        this.#lodGPURenderInfoList = [];
        this.#bundleEncoderList = [];
        this.#renderBundleList = [];
        this.#renderBundle_LODList = [];
        this.#prevSystemBindGroupList = [];
        this.#prevFragmentBindGroup = null;
        this.#cachedBoundingAABB = null;
        this.#cachedBoundingOBB = null;

        if (this.#geometry) {
            if (hasDestroyMethod(this.#geometry)) {
                this.#geometry.destroy();
            }
            this.#geometry = null;
        }
        if (this.#material) {
            if (hasDestroyMethod(this.#material)) {
                this.#material.destroy();
            }
            this.#material = null;
        }

        if (this.animationInfo) {
            this.animationInfo.morphInfo = null;
            this.animationInfo.weightBuffer = null;
            this.animationInfo.jointBuffer = null;
            this.animationInfo.animationsList = null;
            if (this.animationInfo.skinInfo) {
                this.animationInfo.skinInfo.destroy();
                this.animationInfo.skinInfo = null;
            }
        }
        if (this.gltfLoaderInfo) {
            this.gltfLoaderInfo.destroy();
            this.gltfLoaderInfo = null;
        }

        this.#events = {};
        this.#eventsNum = 0;


    }

    #evaluateFrustumCulling(
        renderViewStateData: RenderViewStateData,
        aabb: AABB | null,
        distanceSquared: number
    ): boolean {
        const {
            view,
            frustumPlanes,
            useDistanceCulling,
            cullingDistanceSquared,
            interleavedCullingInfo
        } = renderViewStateData
        let passFrustumCulling = true

        if (useDistanceCulling && this.#geometry && aabb) {
            const geometryRadius = aabb.geometryRadius;
            const cullingDistanceWithRadius = cullingDistanceSquared + (geometryRadius * geometryRadius);
            if (distanceSquared > cullingDistanceWithRadius) {
                passFrustumCulling = false;
            }
        }
        if (frustumPlanes && passFrustumCulling && !this.#ignoreFrustumCulling && aabb) {
            const {rawCamera} = view
            if (view.camera instanceof IsometricController && rawCamera instanceof OrthographicCamera) {
                const {centerX, centerY, centerZ, geometryRadius: radius} = aabb;
                const {left, right, top, bottom, nearClipping: near, farClipping: far} = rawCamera;
                const {x: camX, y: camY, z: camZ} = rawCamera;
                const cameraAngle = 45;

                if (cameraAngle) {
                    const relX = centerX - camX;
                    const relY = centerY - camY;
                    const relZ = centerZ - camZ;

                    const angleRad = cameraAngle * (Math.PI / 180);
                    const cos = Math.cos(angleRad);
                    const sin = Math.sin(angleRad);

                    const rotatedX = relX * cos + relZ * sin;
                    const rotatedZ = -relX * sin + relZ * cos;

                    if (rotatedX + radius < left || rotatedX - radius > right ||
                        relY + radius < bottom || relY - radius > top ||
                        rotatedZ + radius < near || rotatedZ - radius > far) {
                        passFrustumCulling = false;
                    }
                } else {
                    if (centerX + radius < left || centerX - radius > right ||
                        centerY + radius < bottom || centerY - radius > top ||
                        centerZ + radius < near || centerZ - radius > far) {
                        passFrustumCulling = false;
                    }
                }
            } else {
                const centerX = aabb.centerX;
                const centerY = aabb.centerY;
                const centerZ = aabb.centerZ;
                const radius = aabb.geometryRadius;

                const viewMatrix = rawCamera.viewMatrix;
                const camForwardX = -viewMatrix[2];
                const camForwardY = -viewMatrix[6];
                const camForwardZ = -viewMatrix[10];

                const dx = centerX - rawCamera.x;
                const dy = centerY - rawCamera.y;
                const dz = centerZ - rawCamera.z;

                const dot = dx * camForwardX + dy * camForwardY + dz * camForwardZ;
                const bias = 1.0;

                if (dot < -radius - bias) {
                    passFrustumCulling = false;
                } else {
                    let passedScreenSpaceCulling = true;
                    if (this.#useScreenSpaceSizeCulling && dot > 0) {
                        const screenRatio = (radius * 2.0 / dot) * interleavedCullingInfo.projectionScale;
                        if (screenRatio < this.#minScreenSpaceSize) {
                            passedScreenSpaceCulling = false;
                            passFrustumCulling = false;
                        }
                    }

                    if (passedScreenSpaceCulling) {
                        const frustumPlanes0 = frustumPlanes[0];
                        const frustumPlanes1 = frustumPlanes[1];
                        const frustumPlanes2 = frustumPlanes[2];
                        const frustumPlanes3 = frustumPlanes[3];
                        const frustumPlanes4 = frustumPlanes[4];
                        const frustumPlanes5 = frustumPlanes[5];

                        frustumPlanes0[0] * centerX + frustumPlanes0[1] * centerY + frustumPlanes0[2] * centerZ + frustumPlanes0[3] <= -radius - bias ? passFrustumCulling = false
                            : frustumPlanes1[0] * centerX + frustumPlanes1[1] * centerY + frustumPlanes1[2] * centerZ + frustumPlanes1[3] <= -radius - bias ? passFrustumCulling = false
                                : frustumPlanes2[0] * centerX + frustumPlanes2[1] * centerY + frustumPlanes2[2] * centerZ + frustumPlanes2[3] <= -radius - bias ? passFrustumCulling = false
                                    : frustumPlanes3[0] * centerX + frustumPlanes3[1] * centerY + frustumPlanes3[2] * centerZ + frustumPlanes3[3] <= -radius - bias ? passFrustumCulling = false
                                        : frustumPlanes4[0] * centerX + frustumPlanes4[1] * centerY + frustumPlanes4[2] * centerZ + frustumPlanes4[3] <= -radius - bias ? passFrustumCulling = false
                                            : frustumPlanes5[0] * centerX + frustumPlanes5[1] * centerY + frustumPlanes5[2] * centerZ + frustumPlanes5[3] <= -radius - bias ? passFrustumCulling = false : 0;
                    }
                }
            }
        }
        return passFrustumCulling;
    }

    #updateTransform(isScene2DMode: boolean) {
        const parent = this.parent
        const tLocalMatrix = this.localMatrix;
        let aX, aY, aZ;
        tLocalMatrix[12] = this.#x;
        tLocalMatrix[13] = this.#y;
        tLocalMatrix[14] = this.#z;
        tLocalMatrix[15] = 1;
        aX = this.#rotationX * CONVERT_RADIAN;
        aY = this.#rotationY * CONVERT_RADIAN;
        aZ = this.#rotationZ * CONVERT_RADIAN;
        let aSx, aSy, aSz, aCx, aCy, aCz;
        let b0, b1, b2, b3;
        let b00, b01, b02, b10, b11, b12, b20, b21, b22;
        let a00, a01, a02, a03, a10, a11, a12, a13, a20, a21, a22, a23, a30, a31, a32, a33;
        let tRadian;
        a00 = 1, a01 = 0, a02 = 0;
        a10 = 0, a11 = 1, a12 = 0;
        a20 = 0, a21 = 0, a22 = 1;
        tRadian = aX % CPI2;
        tRadian < -CPI ? tRadian = tRadian + CPI2 : tRadian > CPI ? tRadian = tRadian - CPI2 : 0;
        tRadian = tRadian < 0 ? C127 * tRadian + C045 * tRadian * tRadian : C127 * tRadian - C045 * tRadian * tRadian;
        aSx = tRadian < 0 ? C225 * (tRadian * -tRadian - tRadian) + tRadian : C225 * (tRadian * tRadian - tRadian) + tRadian;
        tRadian = (aX + C157) % CPI2;
        tRadian < -CPI ? tRadian = tRadian + CPI2 : tRadian > CPI ? tRadian = tRadian - CPI2 : 0;
        tRadian = tRadian < 0 ? C127 * tRadian + C045 * tRadian * tRadian : C127 * tRadian - C045 * tRadian * tRadian;
        aCx = tRadian < 0 ? C225 * (tRadian * -tRadian - tRadian) + tRadian : C225 * (tRadian * tRadian - tRadian) + tRadian;
        tRadian = aY % CPI2;
        tRadian < -CPI ? tRadian = tRadian + CPI2 : tRadian > CPI ? tRadian = tRadian - CPI2 : 0;
        tRadian = tRadian < 0 ? C127 * tRadian + C045 * tRadian * tRadian : C127 * tRadian - C045 * tRadian * tRadian;
        aSy = tRadian < 0 ? C225 * (tRadian * -tRadian - tRadian) + tRadian : C225 * (tRadian * tRadian - tRadian) + tRadian;
        tRadian = (aY + C157) % CPI2;
        tRadian < -CPI ? tRadian = tRadian + CPI2 : tRadian > CPI ? tRadian = tRadian - CPI2 : 0;
        tRadian = tRadian < 0 ? C127 * tRadian + C045 * tRadian * tRadian : C127 * tRadian - C045 * tRadian * tRadian;
        aCy = tRadian < 0 ? C225 * (tRadian * -tRadian - tRadian) + tRadian : C225 * (tRadian * tRadian - tRadian) + tRadian;
        tRadian = aZ % CPI2;
        tRadian < -CPI ? tRadian = tRadian + CPI2 : tRadian > CPI ? tRadian = tRadian - CPI2 : 0;
        tRadian = tRadian < 0 ? C127 * tRadian + C045 * tRadian * tRadian : C127 * tRadian - C045 * tRadian * tRadian;
        aSz = tRadian < 0 ? C225 * (tRadian * -tRadian - tRadian) + tRadian : C225 * (tRadian * tRadian - tRadian) + tRadian;
        tRadian = (aZ + C157) % CPI2;
        tRadian < -CPI ? tRadian = tRadian + CPI2 : tRadian > CPI ? tRadian = tRadian - CPI2 : 0;
        tRadian = tRadian < 0 ? C127 * tRadian + C045 * tRadian * tRadian : C127 * tRadian - C045 * tRadian * tRadian;
        aCz = tRadian < 0 ? C225 * (tRadian * -tRadian - tRadian) + tRadian : C225 * (tRadian * tRadian - tRadian) + tRadian;
        b00 = aCy * aCz;
        b01 = aCx * aSz + aSx * aSy * aCz;
        b02 = aSx * aSz - aCx * aSy * aCz;

        b10 = -aCy * aSz;
        b11 = aCx * aCz - aSx * aSy * aSz;
        b12 = aSx * aCz + aCx * aSy * aSz;

        b20 = aSy;
        b21 = -aSx * aCy;
        b22 = aCx * aCy;
        let sX = this.#scaleX, sY = this.#scaleY, sZ = this.#scaleZ;
        if (hasRenderTextureSize(this)) {
            sX *= this.renderTextureWidth;
            sY *= this.renderTextureHeight;
        }

        tLocalMatrix[0] = b00 * sX;
        tLocalMatrix[1] = b01 * sX;
        tLocalMatrix[2] = b02 * sX;
        tLocalMatrix[3] = 0;

        tLocalMatrix[4] = b10 * sY;
        tLocalMatrix[5] = b11 * sY;
        tLocalMatrix[6] = b12 * sY;
        tLocalMatrix[7] = 0;

        tLocalMatrix[8] = b20 * sZ;
        tLocalMatrix[9] = b21 * sZ;
        tLocalMatrix[10] = b22 * sZ;
        tLocalMatrix[11] = 0;
        if (this.#pivotX || this.#pivotY || this.#pivotZ) {
            a00 = tLocalMatrix[0], a01 = tLocalMatrix[1], a02 = tLocalMatrix[2], a03 = tLocalMatrix[3];
            a10 = tLocalMatrix[4], a11 = tLocalMatrix[5], a12 = tLocalMatrix[6], a13 = tLocalMatrix[7];
            a20 = tLocalMatrix[8], a21 = tLocalMatrix[9], a22 = tLocalMatrix[10], a23 = tLocalMatrix[11];
            a30 = tLocalMatrix[12], a31 = tLocalMatrix[13], a32 = tLocalMatrix[14], a33 = tLocalMatrix[15];
            b0 = 1, b1 = 0, b2 = 0, b3 = 0;
            tLocalMatrix[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
            tLocalMatrix[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
            tLocalMatrix[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
            tLocalMatrix[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
            b0 = 0, b1 = 1, b2 = 0, b3 = 0;
            tLocalMatrix[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
            tLocalMatrix[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
            tLocalMatrix[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
            tLocalMatrix[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
            b0 = 0, b1 = 0, b2 = 1, b3 = 0;
            tLocalMatrix[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
            tLocalMatrix[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
            tLocalMatrix[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
            tLocalMatrix[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
            if (isScene2DMode) {
                if (parent?.modelMatrix) {
                    b0 = -this.#pivotX, b1 = -this.#pivotY, b2 = -this.#pivotZ, b3 = 1;
                } else {
                    b0 = sX !== 0 ? -this.#pivotX / sX : 0, b1 = sY !== 0 ? -this.#pivotY / sY : 0, b2 = -this.#pivotZ, b3 = 1;
                }
            } else {
                b0 = -this.#pivotX, b1 = -this.#pivotY, b2 = -this.#pivotZ, b3 = 1;
            }
            tLocalMatrix[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
            tLocalMatrix[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
            tLocalMatrix[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
            tLocalMatrix[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
        }
        if (parent?.modelMatrix) {
            const p = parent.modelMatrix
            const l = this.localMatrix
            const out = this.modelMatrix
            const p00 = p[0], p01 = p[1], p02 = p[2], p03 = p[3];
            const p10 = p[4], p11 = p[5], p12 = p[6], p13 = p[7];
            const p20 = p[8], p21 = p[9], p22 = p[10], p23 = p[11];
            const p30 = p[12], p31 = p[13], p32 = p[14], p33 = p[15];
            let l0 = l[0], l1 = l[1], l2 = l[2], l3 = l[3];
            out[0] = l0 * p00 + l1 * p10 + l2 * p20 + l3 * p30;
            out[1] = l0 * p01 + l1 * p11 + l2 * p21 + l3 * p31;
            out[2] = l0 * p02 + l1 * p12 + l2 * p22 + l3 * p32;
            out[3] = l0 * p03 + l1 * p13 + l2 * p23 + l3 * p33;
            l0 = l[4], l1 = l[5], l2 = l[6], l3 = l[7];
            out[4] = l0 * p00 + l1 * p10 + l2 * p20 + l3 * p30;
            out[5] = l0 * p01 + l1 * p11 + l2 * p21 + l3 * p31;
            out[6] = l0 * p02 + l1 * p12 + l2 * p22 + l3 * p32;
            out[7] = l0 * p03 + l1 * p13 + l2 * p23 + l3 * p33;
            l0 = l[8], l1 = l[9], l2 = l[10], l3 = l[11];
            out[8] = l0 * p00 + l1 * p10 + l2 * p20 + l3 * p30;
            out[9] = l0 * p01 + l1 * p11 + l2 * p21 + l3 * p31;
            out[10] = l0 * p02 + l1 * p12 + l2 * p22 + l3 * p32;
            out[11] = l0 * p03 + l1 * p13 + l2 * p23 + l3 * p33;
            l0 = l[12], l1 = l[13], l2 = l[14], l3 = l[15];
            out[12] = l0 * p00 + l1 * p10 + l2 * p20 + l3 * p30;
            out[13] = l0 * p01 + l1 * p11 + l2 * p21 + l3 * p31;
            out[14] = l0 * p02 + l1 * p12 + l2 * p22 + l3 * p32;
            out[15] = l0 * p03 + l1 * p13 + l2 * p23 + l3 * p33;
        } else {
            const {modelMatrix, localMatrix} = this
            modelMatrix[0] = localMatrix[0], modelMatrix[1] = localMatrix[1], modelMatrix[2] = localMatrix[2], modelMatrix[3] = localMatrix[3];
            modelMatrix[4] = localMatrix[4], modelMatrix[5] = localMatrix[5], modelMatrix[6] = localMatrix[6], modelMatrix[7] = localMatrix[7];
            modelMatrix[8] = localMatrix[8], modelMatrix[9] = localMatrix[9], modelMatrix[10] = localMatrix[10], modelMatrix[11] = localMatrix[11];
            modelMatrix[12] = localMatrix[12], modelMatrix[13] = localMatrix[13], modelMatrix[14] = localMatrix[14], modelMatrix[15] = localMatrix[15];
        }

        this.dirtyTransform = false
        this.#dirtyBoundingAABB = true
        this.#cachedBoundingOBB = null
    }

    /**
     * [KO] 기본 메시 버텍스 셰이더 모듈과 유니폼 바인드 그룹을 생성하고 반환합니다.
     * [EN] Creates and returns the basic mesh vertex shader module and uniform bind group.
     *
     * @param VERTEX_SHADER_MODULE_NAME -
     * [KO] 버텍스 셰이더 모듈 이름
     * [EN] Vertex shader module name
     * @param SHADER_INFO -
     * [KO] 파싱된 WGSL 셰이더 정보
     * [EN] Parsed WGSL shader info
     * @param UNIFORM_STRUCT_BASIC -
     * [KO] 버텍스 유니폼 구조체 정보
     * [EN] Vertex uniform struct info
     * @param vertexModuleSource -
     * [KO] 버텍스 셰이더 WGSL 소스 코드
     * [EN] Vertex shader WGSL source code
     * @returns
     * [KO] 생성된 GPUShaderModule 인스턴스
     * [EN] Created GPUShaderModule instance
     */
    createMeshVertexShaderModuleBASIC = (VERTEX_SHADER_MODULE_NAME: string, SHADER_INFO: WGSLParsedResult, UNIFORM_STRUCT_BASIC: WGSLUniformBufferInfo, vertexModuleSource: string): GPUShaderModule => {
        const {redGPUContext} = this
        const {gpuRenderInfo} = this
        if (!gpuRenderInfo) {
            throw new Error('Mesh: gpuRenderInfo is not initialized.');
        }
        if (gpuRenderInfo.vertexUniformInfo !== UNIFORM_STRUCT_BASIC) {
            gpuRenderInfo.vertexUniformInfo = UNIFORM_STRUCT_BASIC
            gpuRenderInfo.vertexStructInfo = SHADER_INFO
            createMeshVertexUniformBuffers(this)
        }
        gpuRenderInfo.vertexShaderSourceVariant = SHADER_INFO.shaderSourceVariant
        gpuRenderInfo.vertexShaderVariantConditionalBlocks = SHADER_INFO.conditionalBlocks
        gpuRenderInfo.vertexUniformBindGroup = redGPUContext.gpuDevice.createBindGroup(getBasicMeshVertexBindGroupDescriptor(this));
        return this.#checkVariant(VERTEX_SHADER_MODULE_NAME)
    }

    #uploadMatrixUniforms(redGPUContext: RedGPUContext): boolean {
        const {antialiasingManager, resourceManager} = redGPUContext
        const {members: vertexUniformInfoMembers} = resourceManager.GLOBAL_VERTEX_STRUCT
        const {members: vertexUniformInfoMatrixListMembers} = vertexUniformInfoMembers.matrixList

        if (antialiasingManager.useTAA && this.#uniformDataMatrixList) {
            if (this.#needUpdateMatrixUniform || this.#needUpdatePrevMatrixUniform || !this.#prevModelMatrix) {
                if (this.#prevModelMatrix && vertexUniformInfoMatrixListMembers.prevModelMatrix) {
                    this.#uniformDataMatrixList.set(this.#prevModelMatrix, vertexUniformInfoMatrixListMembers.prevModelMatrix.uniformOffsetForData / Float32Array.BYTES_PER_ELEMENT)
                    if (!this.#needUpdateMatrixUniform) {
                        redGPUContext.globalVertexSSBO.updateFloatData(
                            this.#globalVertexSlotIndex,
                            this.#prevModelMatrix,
                            vertexUniformInfoMatrixListMembers.prevModelMatrix.uniformOffset / 4
                        )
                    }
                }
                if (this.#needUpdateMatrixUniform || !this.#prevModelMatrix) {
                    if (!this.#prevModelMatrix) this.#prevModelMatrix = new Float32Array(16)
                    const prev = this.#prevModelMatrix
                    const current = this.modelMatrix
                    prev[0] = current[0], prev[1] = current[1], prev[2] = current[2], prev[3] = current[3];
                    prev[4] = current[4], prev[5] = current[5], prev[6] = current[6], prev[7] = current[7];
                    prev[8] = current[8], prev[9] = current[9], prev[10] = current[10], prev[11] = current[11];
                    prev[12] = current[12], prev[13] = current[13], prev[14] = current[14], prev[15] = current[15];
                    this.#needUpdatePrevMatrixUniform = true
                } else {
                    this.#needUpdatePrevMatrixUniform = false
                }
            }
        } else if (this.#prevModelMatrix) {
            this.#prevModelMatrix = null
            this.#needUpdatePrevMatrixUniform = true
        }

        if (!this.#uniformDataMatrixList) {
            this.#uniformDataMatrixList = new Float32Array(vertexUniformInfoMembers.matrixList.endOffset / Float32Array.BYTES_PER_ELEMENT)
        }

        if (this.#needUpdateMatrixUniform) {
            let modelMatrix = this.modelMatrix;
            if (is2DMesh(this)) {
                tempMat4_2DScale[0] = this.width;
                tempMat4_2DScale[5] = this.height;
                modelMatrix = mat4.multiply(tempMat4_2DResult, this.modelMatrix, tempMat4_2DScale);
            }
            this.#uniformDataMatrixList.set(modelMatrix, vertexUniformInfoMatrixListMembers.modelMatrix.uniformOffsetForData / Float32Array.BYTES_PER_ELEMENT)

            if (this.#needUpdateNormalMatrixUniform && vertexUniformInfoMatrixListMembers.normalModelMatrix) {
                this.#needUpdateNormalMatrixUniform = false
                const m = this.modelMatrix;
                const n = this.normalModelMatrix;
                const a00 = m[0], a01 = m[1], a02 = m[2];
                const a10 = m[4], a11 = m[5], a12 = m[6];
                const a20 = m[8], a21 = m[9], a22 = m[10];
                const det = a00 * (a11 * a22 - a12 * a21) - a01 * (a10 * a22 - a12 * a20) + a02 * (a10 * a21 - a11 * a20);
                if (det === 0) {
                    n[0] = 1, n[1] = 0, n[2] = 0, n[3] = 0, n[4] = 0, n[5] = 1, n[6] = 0, n[7] = 0, n[8] = 0, n[9] = 0, n[10] = 1, n[11] = 0, n[12] = 0, n[13] = 0, n[14] = 0, n[15] = 1;
                } else {
                    const invDet = 1 / det;
                    n[0] = (a11 * a22 - a12 * a21) * invDet;
                    n[1] = (a12 * a20 - a10 * a22) * invDet;
                    n[2] = (a10 * a21 - a11 * a20) * invDet;
                    n[3] = 0;
                    n[4] = (a02 * a21 - a01 * a22) * invDet;
                    n[5] = (a00 * a22 - a02 * a20) * invDet;
                    n[6] = (a01 * a20 - a00 * a21) * invDet;
                    n[7] = 0;
                    n[8] = (a01 * a12 - a02 * a11) * invDet;
                    n[9] = (a02 * a10 - a00 * a12) * invDet;
                    n[10] = (a00 * a11 - a01 * a10) * invDet;
                    n[11] = 0;
                    n[12] = 0, n[13] = 0, n[14] = 0, n[15] = 1;
                }
            }
            this.#uniformDataMatrixList.set(this.normalModelMatrix, vertexUniformInfoMatrixListMembers.normalModelMatrix.uniformOffsetForData / Float32Array.BYTES_PER_ELEMENT)

            if (vertexUniformInfoMatrixListMembers.localMatrix) {
                this.#uniformDataMatrixList.set(this.localMatrix, vertexUniformInfoMatrixListMembers.localMatrix.uniformOffsetForData / Float32Array.BYTES_PER_ELEMENT)
            }
            this.#needUpdateMatrixUniform = false
            redGPUContext.globalVertexSSBO.updateFloatData(
                this.#globalVertexSlotIndex,
                this.#uniformDataMatrixList,
                vertexUniformInfoMembers.matrixList.startOffset / 4
            )
            return true
        }
        return false
    }

    #syncPipelineAndUVTransform(
        renderViewStateData: RenderViewStateData,
        currentMaterialUUID: string | undefined,
        currentDirtyPipeline: boolean
    ): boolean {
        const {redGPUContext} = this
        const {antialiasingManager, resourceManager} = redGPUContext
        const {dirtyVertexUniformFromMaterial} = renderViewStateData
        const currentMaterial: MeshMaterialExtended | null = this.#material
        if (!currentMaterial) return currentDirtyPipeline

        renderViewStateData.renderResults.num3DObjects++
        if (this.#lastUpdateMSAAID !== antialiasingManager.msaaID) {
            currentDirtyPipeline = true
            this.dirtyLOD = true
            this.#lastUpdateMSAAID = antialiasingManager.msaaID
        }
        if (!this.gpuRenderInfo) this.initGPURenderInfos()
        const currentUseDisplacementTexture = !!currentMaterial.displacementTexture
        if (this.useDisplacementTexture !== currentUseDisplacementTexture) {
            this.useDisplacementTexture = currentUseDisplacementTexture
            currentDirtyPipeline = true
        }
        if (currentDirtyPipeline || (currentMaterialUUID && dirtyVertexUniformFromMaterial[currentMaterialUUID])) {
            updateMeshDirtyPipeline(this, renderViewStateData)
            this.#bundleEncoderList.length = 0
            this.#renderBundleList.length = 0
            this.#renderBundle_LODList.length = 0
            this.#prevSystemBindGroupList.length = 0
        }

        const {members: vertexUniformInfoMembers} = resourceManager.GLOBAL_VERTEX_STRUCT
        if (!this.#uniformDataMatrixList) {
            this.#uniformDataMatrixList = new Float32Array(vertexUniformInfoMembers.matrixList.endOffset / Float32Array.BYTES_PER_ELEMENT)
        }
        if (vertexUniformInfoMembers.uvTransform && (currentMaterial.dirtyTextureTransform || (currentMaterialUUID && dirtyVertexUniformFromMaterial[currentMaterialUUID]))) {
            const material = currentMaterial;
            const offset = material.textureOffset || [0, 0];
            const scale = material.textureScale || [1, 1];

            if (offset) {
                if (currentMaterialUUID) dirtyVertexUniformFromMaterial[currentMaterialUUID] = true
                tempFloat32_4[0] = offset[0];
                tempFloat32_4[1] = offset[1];
                tempFloat32_4[2] = scale[0];
                tempFloat32_4[3] = scale[1];

                redGPUContext.globalVertexSSBO.updateFloatData(
                    this.#globalVertexSlotIndex,
                    tempFloat32_4,
                    vertexUniformInfoMembers.uvTransform.uniformOffset / 4
                );

                currentMaterial.dirtyTextureTransform = false
            }
        }
        return currentDirtyPipeline
    }

    /**
     * [KO] 메시의 GPU 렌더링 정보(VertexGPURenderInfo)를 초기화하고 파이프라인을 갱신합니다.
     * [EN] Initializes the mesh's GPU render info (VertexGPURenderInfo) and updates the pipeline.
     */
    initGPURenderInfos() {
        this.gpuRenderInfo = new VertexGPURenderInfo(
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            null,
        )
        updateMeshDirtyPipeline(this)
    }

    #enqueueVisibleMesh(
        renderViewStateData: RenderViewStateData,
        currentDirtyPipeline: boolean,
        distanceSquared: number
    ): boolean {
        const {redGPUContext} = this
        const {resourceManager} = redGPUContext
        const {members: vertexUniformInfoMembers} = resourceManager.GLOBAL_VERTEX_STRUCT
        const currentGeometry = this.#geometry
        const currentMaterial: MeshMaterialExtended | null = this.#material
        if (!currentMaterial) return false
        const displacementScale = currentMaterial.displacementScale ?? 0
        let dirtyOpacityForChildren = false

        if (vertexUniformInfoMembers.displacementScale !== undefined &&
            this.#displacementScale !== displacementScale
        ) {
            this.#displacementScale = displacementScale
            tempFloat32_1[0] = displacementScale
            redGPUContext.globalVertexSSBO.updateFloatData(
                this.#globalVertexSlotIndex,
                tempFloat32_1,
                vertexUniformInfoMembers.displacementScale.uniformOffset / 4
            );
        }

        if (this.dirtyOpacity) {
            dirtyOpacityForChildren = true
            if (vertexUniformInfoMembers.combinedOpacity) {
                tempFloat32_1[0] = this.getCombinedOpacity()
                redGPUContext.globalVertexSSBO.updateFloatData(
                    this.#globalVertexSlotIndex,
                    tempFloat32_1,
                    vertexUniformInfoMembers.combinedOpacity.uniformOffset / 4
                );
            }
            this.dirtyOpacity = false
        }

        const {view, viewIndex, isScene2DMode, isDirect2DOverlay} = renderViewStateData
        const {
            bundleListRender2PathLayer,
            bundleListParticleLayer,
            bundleListTransparentLayer,
            bundleListAlphaLayer,
            bundleListBasicList,
            bundleListDebuggerLayer,
            programmableBlendIndices
        } = renderViewStateData.renderBundleResults
        const fragmentUniformBindGroup = currentMaterial.gpuRenderInfo?.fragmentUniformBindGroup ?? null
        if (
            currentDirtyPipeline
            || this.#prevFragmentBindGroup !== fragmentUniformBindGroup
            || this.dirtyLOD
        ) {
            this.#bundleEncoderList.length = 0
            this.#renderBundleList.length = 0
            this.#renderBundle_LODList.length = 0
            this.#prevSystemBindGroupList.length = 0
        }
        if (
            !this.#bundleEncoderList[viewIndex]
            || this.#prevSystemBindGroupList[viewIndex] !== (currentMaterial.isDebuggerMaterial ? view.systemUniform_Debugger_UniformBindGroup : view.systemUniform_Vertex_UniformBindGroup)
        ) {
            this.#setRenderBundle(renderViewStateData)
        }

        let renderBundle = this.#renderBundleList[viewIndex];
        let activeGeometry = currentGeometry;
        if (this.#LODManager.LODList.length) {
            renderBundle = this.#selectLODRenderBundle(renderViewStateData, distanceSquared, renderBundle);
            if (this.#currentLODIndex >= 0 && this.#currentLODIndex < this.#LODManager.LODList.length) {
                activeGeometry = this.#LODManager.LODList[this.#currentLODIndex].geometry || currentGeometry;
            }
        }

        renderViewStateData.renderResults.numDrawCalls++
        const isParticle = isParticleEmitter(this)
        const particleInstanceCount = isParticle ? (this.maxParticles || 1) : 1
        if (activeGeometry && activeGeometry.indexBuffer) {
            const {indexBuffer} = activeGeometry
            const {indexCount, triangleCount} = indexBuffer
            renderViewStateData.renderResults.numTriangles += triangleCount * particleInstanceCount
            renderViewStateData.renderResults.numPoints += indexCount * particleInstanceCount
        } else if (activeGeometry) {
            const {vertexBuffer} = activeGeometry
            const {vertexCount, triangleCount} = vertexBuffer
            renderViewStateData.renderResults.numTriangles += triangleCount * particleInstanceCount;
            renderViewStateData.renderResults.numPoints += vertexCount * particleInstanceCount
        }

        if (currentMaterial.isDebuggerMaterial) {
            bundleListDebuggerLayer[bundleListDebuggerLayer.length] = renderBundle
        } else if (isScene2DMode) {
            const bundleIdx = bundleListBasicList.length;
            bundleListBasicList[bundleIdx] = renderBundle;
            if (
                'blendModeValue' in this &&
                typeof this.blendModeValue === 'number' &&
                isProgrammableBlendMode(this.blendModeValue) &&
                !(isDirect2DOverlay && this.blendModeValue === BLEND_MODE.MULTIPLY && (currentMaterial.opacity ?? 1) >= 1 && this.getCombinedOpacity() >= 1)
            ) {
                programmableBlendIndices[programmableBlendIndices.length] = bundleIdx;
            }
        } else if (currentMaterial.use2PathRender) {
            bundleListRender2PathLayer[bundleListRender2PathLayer.length] = renderBundle
            renderBundle.mesh = this
        } else if (isParticle) {
            bundleListParticleLayer[bundleListParticleLayer.length] = renderBundle
            if ((currentMaterial.softParticleDistance ?? 0) > 0) {
                renderViewStateData.hasSoftParticle = true
            }
        } else if (currentMaterial.transparent) {
            bundleListTransparentLayer[bundleListTransparentLayer.length] = renderBundle
            renderBundle.mesh = this
        } else if (currentMaterial.alphaBlend === 2 || (currentMaterial.opacity ?? 1) < 1 || !this.depthStencilState.depthWriteEnabled) {
            bundleListAlphaLayer[bundleListAlphaLayer.length] = renderBundle
        } else {
            bundleListBasicList[bundleListBasicList.length] = renderBundle
        }

        if (this.#eventsNum) {
            const {pickingManager} = view
            pickingManager.castingList[pickingManager.castingList.length] = this
        }
        return dirtyOpacityForChildren
    }

    #selectLODRenderBundle(
        renderViewStateData: RenderViewStateData,
        distanceSquared: number,
        renderBundle: MeshRenderBundle
    ): MeshRenderBundle {
        const {redGPUContext} = this
        const {resourceManager} = redGPUContext
        const {viewIndex} = renderViewStateData
        const currentMaterial = this.#material
        const lodList = this.#LODManager.LODList
        const lodLen = lodList.length
        const viewLODBundleList = this.#renderBundle_LODList[viewIndex];
        let idx = this.#currentLODIndex;

        if (idx < 0 || idx >= lodLen) {
            idx = -1;
        }

        let needUpdate = false;

        if (idx === -1) {
            if (distanceSquared >= lodList[0].distanceSquared) {
                needUpdate = true;
            }
        } else if (idx === lodLen - 1) {
            if (distanceSquared < lodList[idx].distanceSquared) {
                needUpdate = true;
            }
        } else {
            const lowerBoundary = lodList[idx].distanceSquared;
            const upperBoundary = lodList[idx + 1].distanceSquared;
            if (distanceSquared < lowerBoundary || distanceSquared >= upperBoundary) {
                needUpdate = true;
            }
        }

        if (needUpdate) {
            let newIdx = -1;
            for (let i = 0; i < lodLen; i++) {
                if (distanceSquared >= lodList[i].distanceSquared) {
                    newIdx = i;
                } else {
                    break;
                }
            }

            if (newIdx !== idx) {
                this.#currentLODIndex = newIdx;
                if (newIdx >= 0 && newIdx < lodLen) {
                    renderBundle = viewLODBundleList[newIdx];
                }
            }
        } else if (idx >= 0 && idx < lodLen) {
            renderBundle = viewLODBundleList[idx];
        }

        const targetIdx = viewLODBundleList.indexOf(renderBundle)
        const lodMaterial = lodList[targetIdx]?.material || currentMaterial
        if (this.#prevLodIDX !== targetIdx && lodMaterial && lodMaterial.globalFragmentSlotIndex !== undefined && lodMaterial.globalFragmentSlotIndex > -1) {
            tempUint32_1[0] = lodMaterial.globalFragmentSlotIndex;
            redGPUContext.globalVertexSSBO.updateUintData(
                this.#globalVertexSlotIndex,
                tempUint32_1,
                resourceManager.GLOBAL_VERTEX_STRUCT.members.globalFragmentSlotIndex.uniformOffset / 4
            );
            redGPUContext.globalVertexSSBO.flush();
            this.#prevLodIDX = targetIdx
        }
        return renderBundle
    }

    #updateLODPipeline = () => {

        const {redGPUContext} = this
        const {resourceManager} = redGPUContext
        this.#lodGPURenderInfoList.length = 0;
        const vertexBindGroupLayout = resourceManager.getGPUBindGroupLayout(
            ResourceManager.PRESET_GLOBAL_VERTEX_GPUBindGroupLayout,
        );
        if (!vertexBindGroupLayout) return;

        this.LODManager.LODList.forEach((lod, index) => {
            const vModuleDescriptor: GPUShaderModuleDescriptor = {
                code: lod.source ?? ''
            };
            const vertexShaderModule: GPUShaderModule = resourceManager.createGPUShaderModule(
                lod.label ?? `${this.uuid}_LOD_${index}`,
                vModuleDescriptor,
            );
            this.#lodGPURenderInfoList[index] = {
                pipeline: createBasePipeline(
                    {
                        vertexStateBuffers: lod.geometry.gpuRenderInfo?.buffers ?? [],
                        primitiveState: this.primitiveState,
                        depthStencilState: this.depthStencilState,
                        material: lod.material || this.material,
                        redGPUContext: redGPUContext,
                    },
                    vertexShaderModule,
                    vertexBindGroupLayout,
                ),
                vertexUniformBindGroup: redGPUContext.gpuDevice.createBindGroup(getBasicMeshVertexBindGroupDescriptor({
                    redGPUContext: redGPUContext,
                    material: lod.material || this.material,
                    gpuRenderInfo: {
                        vertexBindGroupLayout,
                        vertexUniformBuffer: this.gpuRenderInfo?.vertexUniformBuffer ?? null
                    }
                }))
            };
        });
        this.#currentLODIndex = -1;
    }

    #setRenderBundle(renderViewStateData: RenderViewStateData) {
        const {view, viewIndex} = renderViewStateData
        const {redGPUContext} = this
        const {resourceManager} = redGPUContext
        const currentMaterial = this.#material
        if (currentMaterial && currentMaterial.globalFragmentSlotIndex !== undefined && currentMaterial.globalFragmentSlotIndex > -1) {
            tempUint32_1[0] = currentMaterial.globalFragmentSlotIndex;
            redGPUContext.globalVertexSSBO.updateUintData(
                this.#globalVertexSlotIndex,
                tempUint32_1,
                resourceManager.GLOBAL_VERTEX_STRUCT.members.globalFragmentSlotIndex.uniformOffset / 4
            );
            redGPUContext.globalVertexSSBO.flush();
        }
        this.#prevLodIDX = -1;
        if (this.dirtyLOD) {
            this.#updateLODPipeline()
            this.dirtyLOD = false
        }
        if (this.#geometry && currentMaterial) {
            this.#renderBundleList[viewIndex] = this.#createRenderBundle(view, this.#geometry, currentMaterial)
        }
        let viewLODBundleList = this.#renderBundle_LODList[viewIndex]
        if (!viewLODBundleList) {
            viewLODBundleList = this.#renderBundle_LODList[viewIndex] = []
        } else {
            viewLODBundleList.length = 0
        }
        this.LODManager.LODList.forEach((lod, index) => {
            const lodMat = lod.material || this.#material
            if (lodMat) {
                viewLODBundleList[index] = this.#createRenderBundle(view, lod.geometry, lodMat, index)
            }
        });
    }

    #createRenderBundle(view: View3D, geometry: Geometry | Primitive, material: ABaseMaterial, lodIndex: number | null = null): MeshRenderBundle {
        const {gpuDevice} = this.redGPUContext
        const {renderViewStateData} = view

        const {vertexBuffer, indexBuffer} = geometry
        const fragmentUniformBindGroup = material.gpuRenderInfo?.fragmentUniformBindGroup ?? null
        this.#setDrawBuffer(geometry, lodIndex)
        const isLOD = lodIndex !== null
        const presentationFormat = navigator.gpu.getPreferredCanvasFormat()
        const srgbFormat: GPUTextureFormat = getPreferredSrgbFormat(presentationFormat)
        const bundleEncoderDescriptor: GPURenderBundleEncoderDescriptor = material.isDebuggerMaterial
            ? {
                colorFormats: ['rgba8unorm'],
                depthStencilFormat: 'depth32float',
                sampleCount: 1,
                label: this.uuid,
            }
            : renderViewStateData.isDirect2DOverlay
                ? {
                    colorFormats: [srgbFormat],
                    sampleCount: 1,
                    label: this.uuid,
                }
                : {
                    ...view.basicRenderBundleEncoderDescriptor,
                    label: this.uuid,
                }
        const bundleEncoder = gpuDevice.createRenderBundleEncoder(bundleEncoderDescriptor)
        if (isLOD) {

        } else {
            this.#bundleEncoderList[renderViewStateData.viewIndex] = bundleEncoder
            this.#prevSystemBindGroupList[renderViewStateData.viewIndex] = material.isDebuggerMaterial ? view.systemUniform_Debugger_UniformBindGroup : view.systemUniform_Vertex_UniformBindGroup
            this.#prevFragmentBindGroup = fragmentUniformBindGroup
        }

        const {gpuBuffer} = vertexBuffer

        const pipeline = isLOD ? this.#lodGPURenderInfoList[lodIndex].pipeline : this.gpuRenderInfo?.pipeline ?? null
        const vertexUniformBindGroup = isLOD ? this.#lodGPURenderInfoList[lodIndex].vertexUniformBindGroup : this.gpuRenderInfo?.vertexUniformBindGroup ?? null

        if (pipeline && vertexUniformBindGroup && fragmentUniformBindGroup) {
            bundleEncoder.setPipeline(pipeline)
            bundleEncoder.setVertexBuffer(0, gpuBuffer)
            if (isParticleEmitter(this) && this.particleInstanceBuffer) {
                bundleEncoder.setVertexBuffer(1, this.particleInstanceBuffer)
            }
            bundleEncoder.setBindGroup(0, material.isDebuggerMaterial ? view.systemUniform_Debugger_UniformBindGroup : view.systemUniform_Vertex_UniformBindGroup);
            bundleEncoder.setBindGroup(1, vertexUniformBindGroup);
            bundleEncoder.setBindGroup(2, fragmentUniformBindGroup)
            let drawCommandSlot = this.#drawCommandSlot
            if (lodIndex !== null) {
                drawCommandSlot = this.#drawCommandSlot_LODList[lodIndex]
            }
            if (drawCommandSlot) {
                if (indexBuffer) {
                    const {gpuBuffer: indexGPUBuffer, format} = indexBuffer
                    bundleEncoder.setIndexBuffer(indexGPUBuffer, format)
                    bundleEncoder.drawIndexedIndirect(drawCommandSlot.buffer, drawCommandSlot.commandOffset * 4)
                } else {
                    bundleEncoder.drawIndirect(drawCommandSlot.buffer, drawCommandSlot.commandOffset * 4)
                }
            }
        }
        const renderBundle = bundleEncoder.finish({
            label: `${this.name}_LOD${lodIndex || 0}`
        }) as MeshRenderBundle;
        renderBundle.mesh = null
        return renderBundle
    }

    #checkDrawCommandSlot() {
        if (!this.#drawCommandSlot && this.#drawBufferManager) {
            this.#drawCommandSlot = this.#drawBufferManager.allocateDrawCommand(this.name)
        }
    }

    #setDrawBuffer(geometry: Geometry | Primitive, lodIndex: number | null = null) {
        const {vertexBuffer, indexBuffer} = geometry
        const drawBufferManager = this.#drawBufferManager
        if (!drawBufferManager) return
        let drawCommandSlot = this.#drawCommandSlot
        if (lodIndex !== null) {
            if (!this.#drawCommandSlot_LODList[lodIndex]) {
                this.#drawCommandSlot_LODList[lodIndex] = drawBufferManager.allocateDrawCommand(`${this.name}_LOD${lodIndex}`)
            }
            drawCommandSlot = this.#drawCommandSlot_LODList[lodIndex]
        }
        this.#checkDrawCommandSlot()
        if (!drawCommandSlot) drawCommandSlot = this.#drawCommandSlot
        if (!drawCommandSlot) return
        const isParticle = isParticleEmitter(this)
        const instanceCount = isParticle ? (this.maxParticles || 1) : 1
        const firstInstance = isParticle ? 0 : this.#globalVertexSlotIndex
        if (indexBuffer) {
            const {indexCount} = indexBuffer
            drawBufferManager.setIndexedIndirectCommand(drawCommandSlot, indexCount, instanceCount, 0, 0, firstInstance)
        } else {
            const {vertexCount} = vertexBuffer
            drawBufferManager.setIndirectCommand(drawCommandSlot, vertexCount, instanceCount, 0, firstInstance)
        }
    }

    #checkVariant(moduleName: string): GPUShaderModule {
        const gpuRenderInfo = this.gpuRenderInfo;
        if (!gpuRenderInfo) {
            throw new Error('Mesh: gpuRenderInfo is not initialized.');
        }
        const {resourceManager} = this.redGPUContext
        const currentVariantKey = this.#findMatchingVariantKey();
        const variantShaderModuleName = `${moduleName}_${currentVariantKey}`;
        let targetShaderModule: GPUShaderModule | null = resourceManager.getGPUShaderModule(variantShaderModuleName) ?? null;
        if (!targetShaderModule) {
            const variantSource = gpuRenderInfo.vertexShaderSourceVariant?.getVariant(currentVariantKey);
            if (variantSource) {
                targetShaderModule = resourceManager.createGPUShaderModule(
                    `${variantShaderModuleName}`,
                    {code: variantSource}
                );
            } else {
                console.warn('⚠️ 버텍스 바리안트 소스를 찾을 수 없음:', currentVariantKey);
                targetShaderModule = gpuRenderInfo.vertexShaderModule;
            }
        }
        if (!targetShaderModule) {
            throw new Error(`Mesh: Failed to resolve vertex shader module for variant '${currentVariantKey}'.`);
        }
        gpuRenderInfo.vertexShaderModule = targetShaderModule;
        return targetShaderModule;
    }

    #findMatchingVariantKey(): string {
        const vertexShaderVariantConditionalBlocks = this.gpuRenderInfo?.vertexShaderVariantConditionalBlocks;
        if (!vertexShaderVariantConditionalBlocks) return 'none';
        const activeFeatures = new Set<string>();
        for (const uniformName of vertexShaderVariantConditionalBlocks) {
            if (Reflect.get(this, uniformName)) {
                activeFeatures.add(uniformName);
            }
        }

        const variantKey = activeFeatures.size > 0 ?
            Array.from(activeFeatures).sort().join('+') : 'none';
        if (activeFeatures.size) {

        }
        return variantKey;
    }
}

Object.defineProperty(Mesh.prototype, 'isInstanceofMesh', {
    value: true,
    writable: false
});
defineBoolean(Mesh, [
    {key: 'receiveShadow', value: false},
    {key: 'useDisplacementTexture', value: false},

])
Object.freeze(Mesh)
export default Mesh