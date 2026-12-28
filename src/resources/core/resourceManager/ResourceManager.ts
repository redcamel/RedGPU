import consoleAndThrowError from "../../../utils/consoleAndThrowError";
import calculateTextureByteSize from "../../../utils/texture/calculateTextureByteSize";
import RedGPUContext from "../../../context/RedGPUContext";

import Sampler from "../../sampler/Sampler";
import {
    BRDFGenerator,
    EquirectangularToCubeGenerator,
    IrradianceGenerator,
    PrefilterGenerator
} from "../../texture/ibl/core";
import DownSampleCubeMapGenerator from "../../texture/core/downSampleCubeMapGenerator/DownSampleCubeMapGenerator";
import MipmapGenerator from "../../texture/core/mipmapGenerator/MipmapGenerator";
import CubeTexture from "../../texture/CubeTexture";

import ManagementResourceBase from "../ManagementResourceBase";
import ResourceStateIndexBuffer from "./resourceState/ResourceStateIndexBuffer";
import ResourceStateStorageBuffer from "./resourceState/ResourceStateStorageBuffer";
import ResourceStateUniformBuffer from "./resourceState/ResourceStateUniformBuffer";
import ResourceStateVertexBuffer from "./resourceState/ResourceStateVertexBuffer";
import ResourceStatusInfo from "./resourceState/ResourceStatusInfo";
import ResourceStateBitmapTexture from "./resourceState/texture/ResourceStateBitmapTexture";
import ResourceStateCubeTexture from "./resourceState/texture/ResourceStateCubeTexture";
import ResourceStateHDRTexture from "./resourceState/texture/ResourceStateHDRTexture";
import RedGPUObject from "../../../base/RedGPUObject";
import PackedTextureManager from "../../texture/packedTexture/PackedTextureManager";
import GLTFCacheManager from "../../../loader/gltf/core/GLTFCacheManager";
import WGSLParser from "../../wgslParser/WGSLParser";
import type Geometry from "../../../geometry/Geometry";
import type VertexBuffer from "../../buffer/vertexBuffer/VertexBuffer";
import type IndexBuffer from "../../buffer/indexBuffer/IndexBuffer";
import {GPU_ALLOCATION_CATEGORY, type GPUAllocationCategory, type GPUAllocationStats} from "./GPU_ALLOCATION_CATEGORY";
import ImmutableKeyMap from "./ImmutableKeyMap";
import MemoryTrackingMap, {getTrackedMemorySize} from "./MemoryTrackingMap";
import MeshShaderPresetCache, {
    type WGSLParsedResult,
    type WGSLStructFormat,
    type WGSLStructMemberInfo
} from "./MeshShaderPresetCache";


const ResourceType = {
    GPUShaderModule: 'GPUShaderModule',
    GPUBindGroupLayout: 'GPUBindGroupLayout',
    GPUPipelineLayout: 'GPUPipelineLayout',
    GPUBuffer: 'GPUBuffer',
} as const;
type ResourceType = typeof ResourceType[keyof typeof ResourceType];
Object.freeze(ResourceType);

export {GPU_ALLOCATION_CATEGORY, ImmutableKeyMap};
export type {
    GPUAllocationCategory,
    GPUAllocationStats,
    WGSLParsedResult,
    WGSLStructFormat,
    WGSLStructMemberInfo
};

/**
 * [KO] 내부 버퍼/지오메트리 캐시에 저장되는 값의 유니온 타입입니다.
 * [EN] Union type of values stored in the internal cached buffer state.
 *
 * @category Resource
 */
export type CachedBufferValue = Geometry | VertexBuffer | IndexBuffer;

/**
 * [KO] `pruneUnusedResources()` 호출 시 정리 대상 카테고리를 지정하는 옵션 인터페이스입니다.
 * [EN] Options interface specifying target categories for `pruneUnusedResources()`.
 *
 * @category Resource
 */
export interface PruneUnusedResourcesOptions {
    /**
     * [KO] 미사용 공유 텍스처(`BitmapTexture`, `CubeTexture`, `HDRTexture`) 정리 여부 (기본값: `true`)
     * [EN] Whether to prune unused shared textures (`BitmapTexture`, `CubeTexture`, `HDRTexture`) (default: `true`)
     */
    textures?: boolean;
    /**
     * [KO] 미사용 공유 지오메트리 버퍼(`VertexBuffer`, `IndexBuffer`) 정리 여부 (기본값: `true`)
     * [EN] Whether to prune unused shared geometry buffers (`VertexBuffer`, `IndexBuffer`) (default: `true`)
     */
    buffers?: boolean;
}

/**
 * [KO] `pruneUnusedResources()` 실행 결과 요약 인터페이스입니다.
 * [EN] Summary result interface returned by `pruneUnusedResources()`.
 *
 * @category Resource
 */
export interface PruneUnusedResourcesResult {
    /**
     * [KO] 해제된 총 리소스 수
     * [EN] Total number of pruned resources
     */
    prunedCount: number;
    /**
     * [KO] 해제된 추정 VRAM 크기 (바이트)
     * [EN] Estimated freed VRAM size in bytes
     */
    freedBytes: number;
    /**
     * [KO] 리소스 타입별 해제 수량
     * [EN] Pruned resource count by type
     */
    byType: {
        bitmapTexture: number;
        cubeTexture: number;
        hdrTexture: number;
        vertexBuffer: number;
        indexBuffer: number;
    };
}

export type {
    ResourceStateIndexBuffer,
    ResourceStateStorageBuffer,
    ResourceStateUniformBuffer,
    ResourceStateVertexBuffer,
    ResourceStateBitmapTexture,
    ResourceStateCubeTexture,
    ResourceStateHDRTexture
};

/**
 * [KO] 관리 대상 리소스 상태 타입들의 유니온 타입입니다.
 * [EN] Union type of managed resource state types.
 *
 * @category Resource
 */
export type ResourceState = ResourceStateVertexBuffer
    | ResourceStateIndexBuffer
    | ResourceStateUniformBuffer
    | ResourceStateStorageBuffer
    | ResourceStateCubeTexture
    | ResourceStateBitmapTexture
    | ResourceStateHDRTexture;

/**
 * [KO] RedGPU의 모든 GPU 리소스를 통합 관리하는 클래스입니다.
 * [EN] Class that integrates and manages all GPU resources in RedGPU.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] RedGPUContext를 통해 접근합니다.
 * // [EN] Access via RedGPUContext.
 * const resourceManager = redGPUContext.resourceManager;
 * ```
 *
 * @category Resource
 */
class ResourceManager extends RedGPUObject {
    /**
     * [KO] 시스템 공용 바인드 그룹 레이아웃 프리셋 키
     * [EN] System common bind group layout preset key
     */
    static PRESET_GPUBindGroupLayout_System = 'PRESET_GPUBindGroupLayout_System'
    /**
     * [KO] 인스턴싱 전역 정점 바인드 그룹 레이아웃 프리셋 키
     * [EN] Instancing global vertex bind group layout preset key
     */
    static PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_Instancing = 'PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_Instancing'
    /**
     * [KO] 전역 정점 바인드 그룹 레이아웃 프리셋 키
     * [EN] Global vertex bind group layout preset key
     */
    static PRESET_GLOBAL_VERTEX_GPUBindGroupLayout = 'PRESET_GLOBAL_VERTEX_GPUBindGroupLayout'
    /**
     * [KO] 정점 바인드 그룹 레이아웃 프리셋 키
     * [EN] Vertex bind group layout preset key
     */
    static PRESET_VERTEX_GPUBindGroupLayout = 'PRESET_VERTEX_GPUBindGroupLayout'
    /**
     * [KO] 스키닝 전역 정점 바인드 그룹 레이아웃 프리셋 키
     * [EN] Skinning global vertex bind group layout preset key
     */
    static PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_SKIN = 'PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_SKIN'


    #shaderModuleMap: Map<string, GPUShaderModule> = new Map();
    #bindGroupLayoutMap: Map<string, GPUBindGroupLayout> = new Map();
    #pipelineLayoutMap: Map<string, GPUPipelineLayout> = new Map();
    #gpuBufferMap: MemoryTrackingMap<string, GPUBuffer> = new MemoryTrackingMap();
    #resources = new ImmutableKeyMap<ResourceType, Map<string, unknown>>([
        [ResourceType.GPUShaderModule, this.#shaderModuleMap],
        [ResourceType.GPUBindGroupLayout, this.#bindGroupLayoutMap],
        [ResourceType.GPUPipelineLayout, this.#pipelineLayoutMap],
        [ResourceType.GPUBuffer, this.#gpuBufferMap]
    ])
    #managedBitmapTextureState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedTextureArrayState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedCubeTextureState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedHDRTextureState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedUniformBufferState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedVertexBufferState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedIndexBufferState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedStorageBufferState: ResourceStatusInfo = new ResourceStatusInfo()
    #cachedBufferState: Map<string, CachedBufferValue> = new Map()
    #emptyBitmapTextureView: GPUTextureView | null = null
    #emptyTexture2DArrayView: GPUTextureView | null = null
    #emptyCubeTextureView: GPUTextureView | null = null
    #emptyTexture3DView: GPUTextureView | null = null
    #emptyDepthTextureView: GPUTextureView | null = null
    #emptyR32FloatTextureView: GPUTextureView | null = null
    #emptyBindGroupLayout: GPUBindGroupLayout | null = null;
    #emptyBindGroup: GPUBindGroup | null = null;
    #mipmapGenerator: MipmapGenerator | null = null
    #downSampleCubeMapGenerator: DownSampleCubeMapGenerator | null = null
    #brdfGenerator: BRDFGenerator | null = null
    #irradianceGenerator: IrradianceGenerator | null = null
    #prefilterGenerator: PrefilterGenerator | null = null
    #equirectangularToCubeGenerator: EquirectangularToCubeGenerator | null = null
    #packedTextureManager: PackedTextureManager | null = null
    #wgslParser: WGSLParser | null = null
    #gltfCacheManager: GLTFCacheManager | null = null
    readonly #samplerCache: Map<string, GPUSampler> = new Map();
    #basicSampler: Sampler | null = null
    #basicDisplacementSampler: Sampler | null = null
    #bitmapTextureViewCache: WeakMap<GPUTexture, Map<string, GPUTextureView>> = new WeakMap();
    #cubeTextureViewCache: WeakMap<GPUTexture, Map<string, GPUTextureView>> = new WeakMap();
    #emptyTextures: GPUTexture[] = [];
    #trackedResources: WeakSet<object> = new WeakSet();
    #gpuMemoryStats: GPUAllocationStats = {
        totalBytes: 0,
        textureBytes: 0,
        bufferBytes: 0,
        byCategory: {
            TEXTURE: 0,
            GBUFFER: 0,
            SHADOW: 0,
            POST_EFFECT: 0,
            PICKING: 0,
            HZB: 0,
            BUFFER: 0,
            PROFILER: 0,
            OTHER: 0,
        },
    };

    readonly #meshShaderPresetCache: MeshShaderPresetCache;

    /**
     * [KO] ResourceManager 인스턴스를 생성합니다.
     * [EN] Creates a ResourceManager instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    constructor(redGPUContext: RedGPUContext) {
        super(redGPUContext)
        this.#wgslParser = new WGSLParser();
        this.#meshShaderPresetCache = new MeshShaderPresetCache(this.#wgslParser);
    }

    /**
     * [KO] PBR 전역 프래그먼트 구조체 포맷 정보를 반환합니다.
     * [EN] Returns the PBR global fragment struct format information.
     *
     * @returns
     * [KO] PBR 전역 프래그먼트 구조체 포맷 정보
     * [EN] PBR global fragment struct format information
     */
    get GLOBAL_FRAGMENT_STRUCT_PBR(): WGSLStructFormat {
        return this.#meshShaderPresetCache.globalFragmentStructPBR;
    }

    /**
     * [KO] 빌트인 전역 프래그먼트 구조체 포맷 정보를 반환합니다.
     * [EN] Returns the built-in global fragment struct format information.
     *
     * @returns
     * [KO] 빌트인 전역 프래그먼트 구조체 포맷 정보
     * [EN] Built-in global fragment struct format information
     */
    get GLOBAL_FRAGMENT_STRUCT_BUILT_IN(): WGSLStructFormat {
        return this.#meshShaderPresetCache.globalFragmentStructBuiltIn;
    }

    /**
     * [KO] 전역 정점 구조체 포맷 정보를 반환합니다.
     * [EN] Returns the global vertex struct format information.
     *
     * @returns
     * [KO] 전역 정점 구조체 포맷 정보
     * [EN] Global vertex struct format information
     */
    get GLOBAL_VERTEX_STRUCT(): WGSLStructFormat {
        return this.#meshShaderPresetCache.globalVertexStruct;
    }

    /**
     * [KO] PBR 메시 셰이더 파싱 정보를 반환합니다.
     * [EN] Returns the PBR mesh shader parsing information.
     *
     * @returns
     * [KO] PBR 메시 셰이더 정보
     * [EN] PBR mesh shader information
     */
    get SHADER_INFO_PBR(): WGSLParsedResult {
        return this.#meshShaderPresetCache.shaderInfoPBR;
    }

    /**
     * [KO] 기본 메시 셰이더 파싱 정보를 반환합니다.
     * [EN] Returns the basic mesh shader parsing information.
     *
     * @returns
     * [KO] 기본 메시 셰이더 정보
     * [EN] Basic mesh shader information
     */
    get SHADER_INFO_BASIC(): WGSLParsedResult {
        return this.#meshShaderPresetCache.shaderInfoBasic;
    }

    /**
     * [KO] 프래그먼트 전용 PBR 메시 셰이더 파싱 정보를 반환합니다.
     * [EN] Returns the fragment-only PBR mesh shader parsing information.
     *
     * @returns
     * [KO] 프래그먼트 전용 PBR 메시 셰이더 정보
     * [EN] Fragment-only PBR mesh shader information
     */
    get SHADER_INFO_ONLY_FRAGMENT_PBR(): WGSLParsedResult {
        return this.#meshShaderPresetCache.shaderInfoOnlyFragmentPBR;
    }

    /**
     * [KO] 정점 전용 PBR 메시 셰이더 파싱 정보를 반환합니다.
     * [EN] Returns the vertex-only PBR mesh shader parsing information.
     *
     * @returns
     * [KO] 정점 전용 PBR 메시 셰이더 정보
     * [EN] Vertex-only PBR mesh shader information
     */
    get SHADER_INFO_ONLY_VERTEX_PBR(): WGSLParsedResult {
        return this.#meshShaderPresetCache.shaderInfoOnlyVertexPBR;
    }

    /**
     * [KO] WGSL 파서 인스턴스를 반환합니다.
     * [EN] Returns the WGSL parser instance.
     *
     * @returns
     * [KO] WGSLParser 인스턴스
     * [EN] WGSLParser instance
     */
    get wgslParser(): WGSLParser {
        return this.#requireInitialized(this.#wgslParser, 'wgslParser');
    }

    /**
     * [KO] 기본 샘플러를 반환합니다.
     * [EN] Returns the basic sampler.
     *
     * @returns
     * [KO] 기본 Sampler 인스턴스
     * [EN] Basic Sampler instance
     */
    get basicSampler(): Sampler {
        return this.#requireInitialized(this.#basicSampler, 'basicSampler');
    }

    /**
     * [KO] 기본 디스플레이스먼트 맵용 샘플러를 반환합니다.
     * [EN] Returns the basic displacement sampler.
     *
     * @returns
     * [KO] 디스플레이스먼트용 Sampler 인스턴스
     * [EN] Displacement Sampler instance
     */
    get basicDisplacementSampler(): Sampler {
        return this.#requireInitialized(this.#basicDisplacementSampler, 'basicDisplacementSampler');
    }

    /**
     * [KO] BRDF 생성기를 반환합니다.
     * [EN] Returns the BRDF generator.
     *
     * @returns
     * [KO] BRDFGenerator 인스턴스
     * [EN] BRDFGenerator instance
     */
    get brdfGenerator(): BRDFGenerator {
        return this.#requireInitialized(this.#brdfGenerator, 'brdfGenerator');
    }

    /**
     * [KO] Irradiance 생성기를 반환합니다.
     * [EN] Returns the Irradiance generator.
     *
     * @returns
     * [KO] IrradianceGenerator 인스턴스
     * [EN] IrradianceGenerator instance
     */
    get irradianceGenerator(): IrradianceGenerator {
        return this.#requireInitialized(this.#irradianceGenerator, 'irradianceGenerator');
    }

    /**
     * [KO] Prefilter 생성기를 반환합니다.
     * [EN] Returns the Prefilter generator.
     *
     * @returns
     * [KO] PrefilterGenerator 인스턴스
     * [EN] PrefilterGenerator instance
     */
    get prefilterGenerator(): PrefilterGenerator {
        return this.#requireInitialized(this.#prefilterGenerator, 'prefilterGenerator');
    }

    /**
     * [KO] Equirectangular(2D)를 CubeMap으로 변환하는 생성기를 반환합니다.
     * [EN] Returns the generator that converts Equirectangular (2D) to CubeMap.
     *
     * @returns
     * [KO] EquirectangularToCubeGenerator 인스턴스
     * [EN] EquirectangularToCubeGenerator instance
     */
    get equirectangularToCubeGenerator(): EquirectangularToCubeGenerator {
        return this.#requireInitialized(this.#equirectangularToCubeGenerator, 'equirectangularToCubeGenerator');
    }

    /**
     * [KO] 패킹 텍스처 매니저를 반환합니다.
     * [EN] Returns the packed texture manager.
     *
     * @returns
     * [KO] PackedTextureManager 인스턴스
     * [EN] PackedTextureManager instance
     */
    get packedTextureManager(): PackedTextureManager {
        return this.#requireInitialized(this.#packedTextureManager, 'packedTextureManager');
    }

    /**
     * [KO] GLTF 캐시 매니저를 반환합니다.
     * [EN] Returns the GLTF cache manager.
     *
     * @returns
     * [KO] GLTFCacheManager 인스턴스
     * [EN] GLTFCacheManager instance
     */
    get gltfCacheManager(): GLTFCacheManager {
        return this.#requireInitialized(this.#gltfCacheManager, 'gltfCacheManager');
    }

    /**
     * [KO] 밉맵 생성기를 반환합니다.
     * [EN] Returns the mipmap generator.
     *
     * @returns
     * [KO] MipmapGenerator 인스턴스
     * [EN] MipmapGenerator instance
     */
    get mipmapGenerator(): MipmapGenerator {
        return this.#requireInitialized(this.#mipmapGenerator, 'mipmapGenerator');
    }

    /**
     * [KO] 큐브맵 다운샘플링 생성기를 반환합니다.
     * [EN] Returns the down-sample cube map generator.
     *
     * @returns
     * [KO] DownSampleCubeMapGenerator 인스턴스
     * [EN] DownSampleCubeMapGenerator instance
     */
    get downSampleCubeMapGenerator(): DownSampleCubeMapGenerator {
        return this.#requireInitialized(this.#downSampleCubeMapGenerator, 'downSampleCubeMapGenerator');
    }

    /**
     * [KO] 빈 비트맵 텍스처 뷰를 반환합니다.
     * [EN] Returns the empty bitmap texture view.
     *
     * @returns
     * [KO] 빈 비트맵 GPUTextureView
     * [EN] Empty bitmap GPUTextureView
     */
    get emptyBitmapTextureView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyBitmapTextureView, 'emptyBitmapTextureView');
    }

    /**
     * [KO] 내부 리소스 맵을 반환합니다.
     * [EN] Returns the internal resource map.
     *
     * @returns
     * [KO] `ImmutableKeyMap` 기반 리소스 맵
     * [EN] `ImmutableKeyMap` based resource map
     */
    get resources(): ImmutableKeyMap<ResourceType, Map<string, unknown>> {
        return this.#resources;
    }

    /**
     * [KO] 내부 공용 버퍼/지오메트리 캐시에서 항목을 조회합니다.
     * [EN] Retrieves an entry from the internal cached buffer state.
     *
     * @internal
     * @param key -
     * [KO] 캐시 키
     * [EN] Cache key
     * @returns
     * [KO] 캐시된 값 또는 undefined
     * [EN] Cached value or undefined
     */
    getCachedBufferState(key: string): CachedBufferValue | undefined {
        return this.#cachedBufferState.get(key);
    }

    /**
     * [KO] 내부 공용 버퍼/지오메트리 캐시에 항목을 등록합니다.
     * [EN] Stores an entry in the internal cached buffer state.
     *
     * @internal
     * @param key -
     * [KO] 캐시 키
     * [EN] Cache key
     * @param value -
     * [KO] 캐시할 지오메트리 또는 버퍼
     * [EN] Geometry or buffer to cache
     */
    setCachedBufferState(key: string, value: CachedBufferValue): void {
        this.#cachedBufferState.set(key, value);
    }

    /**
     * [KO] 빈 2D 텍스처 배열 뷰를 반환합니다.
     * [EN] Returns the empty 2D texture array view.
     *
     * @returns
     * [KO] 빈 2D 배열 GPUTextureView
     * [EN] Empty 2D array GPUTextureView
     */
    get emptyTexture2DArrayView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyTexture2DArrayView, 'emptyTexture2DArrayView');
    }

    /**
     * [KO] 빈 큐브 텍스처 뷰를 반환합니다.
     * [EN] Returns the empty cube texture view.
     *
     * @returns
     * [KO] 빈 큐브 GPUTextureView
     * [EN] Empty cube GPUTextureView
     */
    get emptyCubeTextureView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyCubeTextureView, 'emptyCubeTextureView');
    }

    /**
     * [KO] 빈 3D 텍스처 뷰를 반환합니다.
     * [EN] Returns the empty 3D texture view.
     *
     * @returns
     * [KO] 빈 3D GPUTextureView
     * [EN] Empty 3D GPUTextureView
     */
    get emptyTexture3DView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyTexture3DView, 'emptyTexture3DView');
    }

    /**
     * [KO] 빈 깊이 텍스처 뷰를 반환합니다.
     * [EN] Returns the empty depth texture view.
     *
     * @returns
     * [KO] 빈 깊이 GPUTextureView
     * [EN] Empty depth GPUTextureView
     */
    get emptyDepthTextureView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyDepthTextureView, 'emptyDepthTextureView');
    }

    /**
     * [KO] 빈 1x1 R32Float 텍스처 뷰를 반환합니다.
     * [EN] Returns the empty 1x1 R32Float texture view.
     *
     * @returns
     * [KO] 빈 R32Float GPUTextureView
     * [EN] Empty R32Float GPUTextureView
     */
    get emptyR32FloatTextureView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyR32FloatTextureView, 'emptyR32FloatTextureView');
    }

    /**
     * [KO] 중앙 GPU Allocation Tracker의 실시간 VRAM 통계 객체를 반환합니다 (Zero-GC 재사용 객체).
     * [EN] Returns the real-time VRAM statistics object from the central GPU Allocation Tracker (Zero-GC reusable object).
     *
     * @returns
     * [KO] GPU 메모리 할당 통계 객체
     * [EN] GPU memory allocation statistics object
     */
    get gpuMemoryStats(): GPUAllocationStats {
        return this.#gpuMemoryStats;
    }

    /**
     * [KO] 내부 공용 버퍼/지오메트리 캐시에 키가 존재하는지 확인합니다.
     * [EN] Checks whether a key exists in the internal cached buffer state.
     *
     * @internal
     * @param key -
     * [KO] 캐시 키
     * [EN] Cache key
     * @returns
     * [KO] 존재 여부
     * [EN] Whether the key exists
     */
    hasCachedBufferState(key: string): boolean {
        return this.#cachedBufferState.has(key);
    }

    /**
     * [KO] ResourceManager 인스턴스를 파기하고 캐싱된 모든 WebGPU 자원들을 해제합니다.
     * [EN] Destroys the ResourceManager instance and releases all cached WebGPU resources.
     */
    destroy(): void {
        for (const buffer of this.#gpuBufferMap.values()) {
            try {
                buffer.destroy();
            } catch (e) {
            }
        }
        this.#gpuBufferMap.clear();
        this.#shaderModuleMap.clear();
        this.#bindGroupLayoutMap.clear();
        this.#pipelineLayoutMap.clear();
        this.#cachedBufferState.clear();

        for (const state of this.#managedBitmapTextureState.table.values()) {
            try {
                state.texture.destroy();
            } catch (e) {
            }
        }
        this.#managedBitmapTextureState.table.clear();

        for (const state of this.#managedTextureArrayState.table.values()) {
            try {
                state.texture.destroy();
            } catch (e) {
            }
        }
        this.#managedTextureArrayState.table.clear();

        for (const state of this.#managedCubeTextureState.table.values()) {
            try {
                state.texture.destroy();
            } catch (e) {
            }
        }
        this.#managedCubeTextureState.table.clear();

        for (const state of this.#managedHDRTextureState.table.values()) {
            try {
                state.texture.destroy();
            } catch (e) {
            }
        }
        this.#managedHDRTextureState.table.clear();

        for (const state of this.#managedUniformBufferState.table.values()) {
            try {
                state.buffer.destroy();
            } catch (e) {
            }
        }
        this.#managedUniformBufferState.table.clear();

        for (const state of this.#managedVertexBufferState.table.values()) {
            try {
                state.buffer.destroy();
            } catch (e) {
            }
        }
        this.#managedVertexBufferState.table.clear();

        for (const state of this.#managedIndexBufferState.table.values()) {
            try {
                state.buffer.destroy();
            } catch (e) {
            }
        }
        this.#managedIndexBufferState.table.clear();

        for (const state of this.#managedStorageBufferState.table.values()) {
            try {
                state.buffer.destroy();
            } catch (e) {
            }
        }
        this.#managedStorageBufferState.table.clear();

        if (this.#mipmapGenerator) {
            this.#mipmapGenerator.destroy();
            this.#mipmapGenerator = null;
        }
        if (this.#downSampleCubeMapGenerator) {
            this.#downSampleCubeMapGenerator.destroy();
            this.#downSampleCubeMapGenerator = null;
        }
        if (this.#brdfGenerator) {
            this.#brdfGenerator.destroy();
            this.#brdfGenerator = null;
        }
        if (this.#irradianceGenerator) {
            this.#irradianceGenerator.destroy();
            this.#irradianceGenerator = null;
        }
        if (this.#prefilterGenerator) {
            this.#prefilterGenerator.destroy();
            this.#prefilterGenerator = null;
        }
        if (this.#equirectangularToCubeGenerator) {
            this.#equirectangularToCubeGenerator.destroy();
            this.#equirectangularToCubeGenerator = null;
        }
        this.#packedTextureManager?.destroy();
        this.#gltfCacheManager?.destroy();
        this.#samplerCache.clear();
        this.#packedTextureManager = null;
        this.#gltfCacheManager = null;
        this.#basicSampler = null;
        this.#basicDisplacementSampler = null;
        this.#emptyBitmapTextureView = null;
        this.#emptyTexture2DArrayView = null;
        this.#emptyCubeTextureView = null;
        this.#emptyTexture3DView = null;
        this.#emptyDepthTextureView = null;
        this.#emptyR32FloatTextureView = null;
        for (const texture of this.#emptyTextures) {
            try {
                texture.destroy();
            } catch (e) {
            }
        }
        this.#emptyTextures.length = 0;
        this.#emptyBindGroupLayout = null;
        this.#emptyBindGroup = null;
        this.#wgslParser?.destroy();
        this.#wgslParser = null;
        this.#resetGPUMemoryStats();


    }

    /**
     * [KO] 참조 카운트(`useNum`)가 `0`인 미사용 공유 GPU 리소스를 수동으로 일괄 해제합니다.
     * 시스템 소유 텍스처(`ADirectTexture`, `ANoiseTexture`, `TextureArray`)와
     * 내부 캐시(`#cachedBufferState`)에 등록된 공용 지오메트리/버퍼는 자동으로 보호됩니다.
     * [EN] Manually prunes unused shared GPU resources whose reference count (`useNum`) is `0`.
     * System-owned textures (`ADirectTexture`, `ANoiseTexture`, `TextureArray`) and
     * shared geometries/buffers registered in the internal cache (`#cachedBufferState`) are automatically protected.
     *
     * @param options -
     * [KO] 정리 대상 카테고리 옵션 (생략 시 텍스처 및 버퍼 모두 정리)
     * [EN] Target category options (defaults to pruning both textures and buffers)
     * @returns
     * [KO] 해제된 리소스 수량 및 추정 VRAM 해제량 요약
     * [EN] Summary of pruned resource counts and estimated freed VRAM bytes
     */
    pruneUnusedResources(options?: PruneUnusedResourcesOptions): PruneUnusedResourcesResult {
        const pruneTextures = options?.textures ?? true;
        const pruneBuffers = options?.buffers ?? true;
        const result: PruneUnusedResourcesResult = {
            prunedCount: 0,
            freedBytes: 0,
            byType: {
                bitmapTexture: 0,
                cubeTexture: 0,
                hdrTexture: 0,
                vertexBuffer: 0,
                indexBuffer: 0,
            },
        };

        if (pruneTextures) {
            const bitmapTargets: { destroy: () => void; videoMemorySize?: number }[] = [];
            for (const state of this.#managedBitmapTextureState.table.values()) {
                if (state.useNum === 0 && state.texture && 'isBitmapTexture' in state.texture && state.texture.isBitmapTexture === true) {
                    bitmapTargets.push(state.texture);
                }
            }
            for (const target of bitmapTargets) {
                const bytes = getTrackedMemorySize(target);
                try {
                    target.destroy();
                } catch {
                }
                result.byType.bitmapTexture++;
                result.prunedCount++;
                result.freedBytes += bytes;
            }

            const cubeTargets: { destroy: () => void; videoMemorySize?: number }[] = [];
            for (const state of this.#managedCubeTextureState.table.values()) {
                if (state.useNum === 0 && state.texture && 'isCubeTexture' in state.texture && state.texture.isCubeTexture === true) {
                    cubeTargets.push(state.texture);
                }
            }
            for (const target of cubeTargets) {
                const bytes = getTrackedMemorySize(target);
                try {
                    target.destroy();
                } catch {
                }
                result.byType.cubeTexture++;
                result.prunedCount++;
                result.freedBytes += bytes;
            }

            const hdrTargets: { destroy: () => void; videoMemorySize?: number }[] = [];
            for (const state of this.#managedHDRTextureState.table.values()) {
                if (state.useNum === 0 && state.texture) {
                    hdrTargets.push(state.texture);
                }
            }
            for (const target of hdrTargets) {
                const bytes = getTrackedMemorySize(target);
                try {
                    target.destroy();
                } catch {
                }
                result.byType.hdrTexture++;
                result.prunedCount++;
                result.freedBytes += bytes;
            }
        }

        if (pruneBuffers) {
            const protectedBuffers = new Set<unknown>();
            for (const entry of this.#cachedBufferState.values()) {
                protectedBuffers.add(entry);
                if ('vertexBuffer' in entry && entry.vertexBuffer) {
                    protectedBuffers.add(entry.vertexBuffer);
                }
                if ('indexBuffer' in entry && entry.indexBuffer) {
                    protectedBuffers.add(entry.indexBuffer);
                }
            }

            const vertexTargets: { destroy: () => void; size?: number }[] = [];
            for (const state of this.#managedVertexBufferState.table.values()) {
                if (state.useNum === 0 && state.buffer && !protectedBuffers.has(state.buffer)) {
                    vertexTargets.push(state.buffer);
                }
            }
            for (const target of vertexTargets) {
                const bytes = getTrackedMemorySize(target);
                try {
                    target.destroy();
                } catch {
                }
                result.byType.vertexBuffer++;
                result.prunedCount++;
                result.freedBytes += bytes;
            }

            const indexTargets: { destroy: () => void; size?: number }[] = [];
            for (const state of this.#managedIndexBufferState.table.values()) {
                if (state.useNum === 0 && state.buffer && !protectedBuffers.has(state.buffer)) {
                    indexTargets.push(state.buffer);
                }
            }
            for (const target of indexTargets) {
                const bytes = getTrackedMemorySize(target);
                try {
                    target.destroy();
                } catch {
                }
                result.byType.indexBuffer++;
                result.prunedCount++;
                result.freedBytes += bytes;
            }
        }

        return result;
    }

    /**
     * [KO] 전역 공용 빈 바인드 그룹 레이아웃(`entries: []`)을 반환합니다.
     * [EN] Returns the global empty bind group layout (`entries: []`).
     *
     * @returns
     * [KO] 빈 GPUBindGroupLayout 인스턴스
     * [EN] Empty GPUBindGroupLayout instance
     */
    get emptyBindGroupLayout(): GPUBindGroupLayout {
        if (!this.#emptyBindGroupLayout) {
            this.#emptyBindGroupLayout = this.createBindGroupLayout(
                'RedGPU_ResourceManager_EmptyBindGroupLayout',
                {entries: []}
            );
        }
        return this.#emptyBindGroupLayout;
    }

    /**
     * [KO] 전역 공용 빈 바인드 그룹(`entries: []`)을 반환합니다.
     * [EN] Returns the global empty bind group (`entries: []`).
     *
     * @returns
     * [KO] 빈 GPUBindGroup 인스턴스
     * [EN] Empty GPUBindGroup instance
     */
    get emptyBindGroup(): GPUBindGroup {
        if (!this.#emptyBindGroup) {
            this.#emptyBindGroup = this.redGPUContext.gpuDevice.createBindGroup({
                label: 'RedGPU_ResourceManager_EmptyBindGroup',
                layout: this.emptyBindGroupLayout,
                entries: [],
            });
        }
        return this.#emptyBindGroup;
    }

    /**
     * [KO] 비트맵 텍스처 관리 상태를 반환합니다.
     * [EN] Returns the managed bitmap texture state.
     *
     * @returns
     * [KO] 비트맵 텍스처 관리 상태 정보 객체
     * [EN] Managed bitmap texture status info object
     */
    get managedBitmapTextureState(): ResourceStatusInfo {
        return this.#managedBitmapTextureState;
    }

    /**
     * [KO] 텍스처 배열 관리 상태를 반환합니다.
     * [EN] Returns the managed texture array state.
     *
     * @returns
     * [KO] 텍스처 배열 관리 상태 정보 객체
     * [EN] Managed texture array status info object
     */
    get managedTextureArrayState(): ResourceStatusInfo {
        return this.#managedTextureArrayState;
    }

    /**
     * [KO] 큐브 텍스처 관리 상태를 반환합니다.
     * [EN] Returns the managed cube texture state.
     *
     * @returns
     * [KO] 큐브 텍스처 관리 상태 정보 객체
     * [EN] Managed cube texture status info object
     */
    get managedCubeTextureState(): ResourceStatusInfo {
        return this.#managedCubeTextureState;
    }

    /**
     * [KO] HDR 텍스처 관리 상태를 반환합니다.
     * [EN] Returns the managed HDR texture state.
     *
     * @returns
     * [KO] HDR 텍스처 관리 상태 정보 객체
     * [EN] Managed HDR texture status info object
     */
    get managedHDRTextureState(): ResourceStatusInfo {
        return this.#managedHDRTextureState;
    }

    /**
     * [KO] 유니폼 버퍼 관리 상태를 반환합니다.
     * [EN] Returns the managed uniform buffer state.
     *
     * @returns
     * [KO] 유니폼 버퍼 관리 상태 정보 객체
     * [EN] Managed uniform buffer status info object
     */
    get managedUniformBufferState(): ResourceStatusInfo {
        return this.#managedUniformBufferState;
    }

    /**
     * [KO] 정점 버퍼 관리 상태를 반환합니다.
     * [EN] Returns the managed vertex buffer state.
     *
     * @returns
     * [KO] 정점 버퍼 관리 상태 정보 객체
     * [EN] Managed vertex buffer status info object
     */
    get managedVertexBufferState(): ResourceStatusInfo {
        return this.#managedVertexBufferState;
    }

    /**
     * [KO] 인덱스 버퍼 관리 상태를 반환합니다.
     * [EN] Returns the managed index buffer state.
     *
     * @returns
     * [KO] 인덱스 버퍼 관리 상태 정보 객체
     * [EN] Managed index buffer status info object
     */
    get managedIndexBufferState(): ResourceStatusInfo {
        return this.#managedIndexBufferState;
    }

    /**
     * [KO] 스토리지 버퍼 관리 상태를 반환합니다.
     * [EN] Returns the managed storage buffer state.
     *
     * @returns
     * [KO] 스토리지 버퍼 관리 상태 정보 객체
     * [EN] Managed storage buffer status info object
     */
    get managedStorageBufferState(): ResourceStatusInfo {
        return this.#managedStorageBufferState;
    }

    /**
     * [KO] 관리형 GPU 텍스처를 생성하고 중앙 Allocation Tracker에 등록합니다.
     * [EN] Creates a managed GPU texture and registers it in the central Allocation Tracker.
     *
     * @param desc -
     * [KO] 텍스처 디스크립터
     * [EN] Texture descriptor
     * @param category -
     * [KO] GPU 메모리 할당 카테고리 (기본값: `GPU_ALLOCATION_CATEGORY.TEXTURE`)
     * [EN] GPU memory allocation category (default: `GPU_ALLOCATION_CATEGORY.TEXTURE`)
     * @returns
     * [KO] 생성된 GPUTexture 인스턴스
     * [EN] Created GPUTexture instance
     */
    createManagedTexture(
        desc: GPUTextureDescriptor,
        category: GPUAllocationCategory = GPU_ALLOCATION_CATEGORY.TEXTURE
    ): GPUTexture {
        const texture = this.gpuDevice.createTexture(desc);
        const bytes = calculateTextureByteSize(texture);
        this.#trackedResources.add(texture);
        this.#gpuMemoryStats.totalBytes += bytes;
        this.#gpuMemoryStats.textureBytes += bytes;
        this.#gpuMemoryStats.byCategory[category] += bytes;

        const originalDestroy = texture.destroy.bind(texture);
        let destroyed = false;
        texture.destroy = (): undefined => {
            if (!destroyed) {
                destroyed = true;
                this.#gpuMemoryStats.totalBytes = Math.max(0, this.#gpuMemoryStats.totalBytes - bytes);
                this.#gpuMemoryStats.textureBytes = Math.max(0, this.#gpuMemoryStats.textureBytes - bytes);
                this.#gpuMemoryStats.byCategory[category] = Math.max(0, this.#gpuMemoryStats.byCategory[category] - bytes);
                this.#clearTextureCache(texture);
                originalDestroy();
            }
        };
        return texture;
    }

    /**
     * [KO] 캐시에서 샘플러를 조회하거나 존재하지 않으면 새로 생성하여 반환합니다.
     * [EN] Retrieves a sampler from cache, or creates and returns a new one if it does not exist.
     *
     * @param descriptorKey -
     * [KO] 샘플러 디스크립터 캐시 키
     * [EN] Sampler descriptor cache key
     * @param samplerOptions -
     * [KO] GPUSamplerDescriptor 옵션 객체
     * [EN] GPUSamplerDescriptor options object
     * @returns
     * [KO] 캐싱되었거나 새로 생성된 GPUSampler
     * [EN] Cached or newly created GPUSampler
     */
    createSampler(descriptorKey: string, samplerOptions: GPUSamplerDescriptor): GPUSampler {
        let sampler = this.#samplerCache.get(descriptorKey);
        if (!sampler) {
            sampler = this.gpuDevice.createSampler(samplerOptions);
            this.#samplerCache.set(descriptorKey, sampler);
        }
        return sampler;
    }

    /**
     * [KO] 리소스를 관리 대상으로 등록합니다.
     * [EN] Registers a resource for management.
     *
     * @param target -
     * [KO] 등록할 대상 리소스
     * [EN] Target resource to register
     * @param resourceState -
     * [KO] 리소스 상태 정보
     * [EN] Resource state information
     */
    registerManagementResource(target: ManagementResourceBase, resourceState: ResourceState) {
        const {cacheKey, targetResourceManagedState} = target;
        const {table} = targetResourceManagedState;
        if (table.get(cacheKey)) {
            console.warn(`Resource with cacheKey ${cacheKey} is already registered.`);
            return;
        }
        table.set(cacheKey, resourceState);
        targetResourceManagedState.videoMemory += getTrackedMemorySize(target);
    }

    /**
     * [KO] 리소스를 관리 대상에서 해제합니다.
     * [EN] Unregisters a resource from management.
     *
     * @param target -
     * [KO] 해제할 대상 리소스
     * [EN] Target resource to unregister
     */
    unregisterManagementResource(target: ManagementResourceBase) {
        const {cacheKey, targetResourceManagedState} = target;
        const {table} = targetResourceManagedState;
        const resourceState = table.get(cacheKey);
        if (!resourceState) {
            return;
        }
        targetResourceManagedState.videoMemory -= getTrackedMemorySize(target);
        table.delete(cacheKey);
    }

    /**
     * [KO] 비트맵 텍스처의 뷰를 캐시에서 가져오거나 새로 생성하여 반환합니다.
     * [EN] Retrieves or creates a view for a bitmap texture from cache.
     *
     * @param texture -
     * [KO] 대상 텍스처 (BitmapTexture, PackedTexture, DirectTexture 또는 GPUTexture)
     * [EN] Target texture (BitmapTexture, PackedTexture, DirectTexture, or GPUTexture)
     * @param viewDescriptor -
     * [KO] 뷰 디스크립터 (선택)
     * [EN] View descriptor (optional)
     * @returns
     * [KO] GPUTextureView 인스턴스
     * [EN] GPUTextureView instance
     */
    getGPUResourceBitmapTextureView(
        texture?: GPUTexture | { gpuTexture?: GPUTexture | null; viewDescriptor?: GPUTextureViewDescriptor } | null,
        viewDescriptor?: GPUTextureViewDescriptor
    ): GPUTextureView {
        const targetGPUTexture = texture instanceof GPUTexture ? texture : texture?.gpuTexture;
        if (!targetGPUTexture) {
            if (viewDescriptor?.dimension === '2d-array') {
                return this.emptyTexture2DArrayView;
            }
            return this.emptyBitmapTextureView;
        }
        let textureViewMap = this.#bitmapTextureViewCache.get(targetGPUTexture);
        if (!textureViewMap) {
            textureViewMap = new Map();
            this.#bitmapTextureViewCache.set(targetGPUTexture, textureViewMap);
        }
        let effectiveDescriptor: GPUTextureViewDescriptor | undefined =
            viewDescriptor || (!(texture instanceof GPUTexture) ? texture?.viewDescriptor : undefined);
        if (!effectiveDescriptor && targetGPUTexture) {
            if (targetGPUTexture.depthOrArrayLayers > 1) {
                effectiveDescriptor = {
                    dimension: '2d',
                    baseArrayLayer: 0,
                    arrayLayerCount: 1,
                    baseMipLevel: 0,
                    mipLevelCount: targetGPUTexture.mipLevelCount,
                };
            }
        }
        const cacheKey = this.#createDescriptorKey(effectiveDescriptor);
        let cachedView = textureViewMap.get(cacheKey);
        if (!cachedView) {
            const targetDescriptor = effectiveDescriptor ? {
                ...effectiveDescriptor,
                label: effectiveDescriptor.label || targetGPUTexture.label
            } : {
                label: targetGPUTexture.label
            };
            cachedView = targetGPUTexture.createView(targetDescriptor);
            textureViewMap.set(cacheKey, cachedView);
        }
        return cachedView;
    }

    /**
     * [KO] 외부 저수준 파서 등에서 생성된 기존 `GPUTexture`를 중앙 Allocation Tracker에 편입합니다.
     * [EN] Registers an existing `GPUTexture` created by low-level parsers into the central Allocation Tracker.
     *
     * @param texture -
     * [KO] 추적할 GPUTexture 인스턴스
     * [EN] Target GPUTexture instance to track
     * @param category -
     * [KO] GPU 메모리 할당 카테고리 (기본값: `GPU_ALLOCATION_CATEGORY.TEXTURE`)
     * [EN] GPU memory allocation category (default: `GPU_ALLOCATION_CATEGORY.TEXTURE`)
     * @returns
     * [KO] 추적 래핑된 GPUTexture 인스턴스
     * [EN] Tracked GPUTexture instance
     */
    trackExistingTexture(
        texture: GPUTexture,
        category: GPUAllocationCategory = GPU_ALLOCATION_CATEGORY.TEXTURE
    ): GPUTexture {
        if (!texture || this.#trackedResources.has(texture)) {
            return texture;
        }
        const bytes = calculateTextureByteSize(texture);
        this.#trackedResources.add(texture);
        this.#gpuMemoryStats.totalBytes += bytes;
        this.#gpuMemoryStats.textureBytes += bytes;
        this.#gpuMemoryStats.byCategory[category] += bytes;

        const originalDestroy = texture.destroy.bind(texture);
        let destroyed = false;
        texture.destroy = (): undefined => {
            if (!destroyed) {
                destroyed = true;
                this.#gpuMemoryStats.totalBytes = Math.max(0, this.#gpuMemoryStats.totalBytes - bytes);
                this.#gpuMemoryStats.textureBytes = Math.max(0, this.#gpuMemoryStats.textureBytes - bytes);
                this.#gpuMemoryStats.byCategory[category] = Math.max(0, this.#gpuMemoryStats.byCategory[category] - bytes);
                this.#clearTextureCache(texture);
                originalDestroy();
            }
        };
        return texture;
    }

    /**
     * [KO] 관리형 GPU 버퍼를 생성하고 중앙 Allocation Tracker에 등록합니다.
     * [EN] Creates a managed GPU buffer and registers it in the central Allocation Tracker.
     *
     * @param desc -
     * [KO] 버퍼 디스크립터
     * [EN] Buffer descriptor
     * @param category -
     * [KO] GPU 메모리 할당 카테고리 (기본값: `GPU_ALLOCATION_CATEGORY.BUFFER`)
     * [EN] GPU memory allocation category (default: `GPU_ALLOCATION_CATEGORY.BUFFER`)
     * @returns
     * [KO] 생성된 GPUBuffer 인스턴스
     * [EN] Created GPUBuffer instance
     */
    createManagedBuffer(
        desc: GPUBufferDescriptor,
        category: GPUAllocationCategory = GPU_ALLOCATION_CATEGORY.BUFFER
    ): GPUBuffer {
        const buffer = this.gpuDevice.createBuffer(desc);
        const bytes = buffer.size ?? desc.size ?? 0;
        this.#trackedResources.add(buffer);
        this.#gpuMemoryStats.totalBytes += bytes;
        this.#gpuMemoryStats.bufferBytes += bytes;
        this.#gpuMemoryStats.byCategory[category] += bytes;

        const originalDestroy = buffer.destroy.bind(buffer);
        let destroyed = false;
        buffer.destroy = (): undefined => {
            if (!destroyed) {
                destroyed = true;
                this.#gpuMemoryStats.totalBytes = Math.max(0, this.#gpuMemoryStats.totalBytes - bytes);
                this.#gpuMemoryStats.bufferBytes = Math.max(0, this.#gpuMemoryStats.bufferBytes - bytes);
                this.#gpuMemoryStats.byCategory[category] = Math.max(0, this.#gpuMemoryStats.byCategory[category] - bytes);
                originalDestroy();
            }
        };
        return buffer;
    }

    /**
     * [KO] GPUBuffer를 생성하고 캐싱합니다.
     * [EN] Creates and caches a GPUBuffer.
     *
     * @param name -
     * [KO] 버퍼 이름
     * [EN] Buffer name
     * @param gpuBufferDescriptor -
     * [KO] 버퍼 디스크립터
     * [EN] Buffer descriptor
     * @returns
     * [KO] 생성된 GPUBuffer
     * [EN] Created GPUBuffer
     */
    createGPUBuffer(name: string, gpuBufferDescriptor: GPUBufferDescriptor): GPUBuffer {
        return this.#createResource(name, gpuBufferDescriptor,
            descriptor => {
                if (!descriptor.label) descriptor.label = name;
                return this.createManagedBuffer(descriptor, GPU_ALLOCATION_CATEGORY.BUFFER);
            }, this.#gpuBufferMap);
    }

    /**
     * [KO] 큐브 텍스처의 뷰를 캐시에서 가져오거나 새로 생성하여 반환합니다.
     * [EN] Retrieves or creates a view for a cube texture from cache.
     *
     * @param cubeTexture -
     * [KO] 대상 큐브 텍스처 (CubeTexture, DirectCubeTexture 또는 GPUTexture)
     * [EN] Target cube texture (CubeTexture, DirectCubeTexture, or GPUTexture)
     * @param viewDescriptor -
     * [KO] 뷰 디스크립터 (선택)
     * [EN] View descriptor (optional)
     * @returns
     * [KO] GPUTextureView 인스턴스 또는 null
     * [EN] GPUTextureView instance or null
     */
    getGPUResourceCubeTextureView(
        cubeTexture?: GPUTexture | { gpuTexture?: GPUTexture | null; viewDescriptor?: GPUTextureViewDescriptor } | null,
        viewDescriptor?: GPUTextureViewDescriptor
    ): GPUTextureView | null {
        const targetGPUTexture = cubeTexture instanceof GPUTexture ? cubeTexture : cubeTexture?.gpuTexture;
        if (!targetGPUTexture) {
            return this.#emptyCubeTextureView;
        }
        let textureViewMap = this.#cubeTextureViewCache.get(targetGPUTexture);
        if (!textureViewMap) {
            textureViewMap = new Map();
            this.#cubeTextureViewCache.set(targetGPUTexture, textureViewMap);
        }
        const effectiveDescriptor: GPUTextureViewDescriptor = viewDescriptor || (
            cubeTexture instanceof GPUTexture
                ? CubeTexture.defaultViewDescriptor
                : (cubeTexture?.viewDescriptor || CubeTexture.defaultViewDescriptor)
        );
        const cacheKey = this.#createDescriptorKey(effectiveDescriptor);
        let cachedView = textureViewMap.get(cacheKey);
        if (!cachedView) {
            const targetDescriptor = {
                ...effectiveDescriptor,
                label: targetGPUTexture.label
            };
            cachedView = targetGPUTexture.createView(targetDescriptor);
            if (cachedView) textureViewMap.set(cacheKey, cachedView);
        }
        return cachedView ?? null;
    }

    #requireInitialized<T>(value: T | null, name: string): T {
        if (value === null) {
            consoleAndThrowError(`ResourceManager.${name} is not initialized or already destroyed.`);
        }
        return value;
    }

    /**
     * [KO] GPUShaderModule을 생성하고 캐싱합니다.
     * [EN] Creates and caches a GPUShaderModule.
     *
     * @param name -
     * [KO] 셰이더 모듈 이름
     * [EN] Shader module name
     * @param gpuShaderModuleDescriptor -
     * [KO] 셰이더 모듈 디스크립터
     * [EN] Shader module descriptor
     * @returns
     * [KO] 생성된 GPUShaderModule
     * [EN] Created GPUShaderModule
     */
    createGPUShaderModule(name: string, gpuShaderModuleDescriptor: GPUShaderModuleDescriptor): GPUShaderModule {
        return this.#createResource(name, gpuShaderModuleDescriptor,
            descriptor => this.#createAndCacheModule(name, descriptor),
            this.#shaderModuleMap);
    }

    /**
     * [KO] 캐싱된 GPUShaderModule을 반환합니다.
     * [EN] Returns the cached GPUShaderModule.
     *
     * @param name -
     * [KO] 셰이더 모듈 이름
     * [EN] Shader module name
     * @returns
     * [KO] 캐싱된 GPUShaderModule
     * [EN] Cached GPUShaderModule
     */
    getGPUShaderModule(name: string): GPUShaderModule | undefined {
        return this.#getResource(name, this.#shaderModuleMap);
    }

    /**
     * [KO] 캐싱된 GPUShaderModule을 삭제합니다.
     * [EN] Deletes a cached GPUShaderModule.
     *
     * @param name -
     * [KO] 셰이더 모듈 이름
     * [EN] Shader module name
     */
    deleteGPUShaderModule(name: string) {
        this.#deleteResource(name, this.#shaderModuleMap, ResourceType.GPUShaderModule);
    }

    /**
     * [KO] GPUBindGroupLayout을 생성하고 캐싱합니다.
     * [EN] Creates and caches a GPUBindGroupLayout.
     *
     * @param name -
     * [KO] 레이아웃 이름
     * [EN] Layout name
     * @param bindGroupLayoutDescriptor -
     * [KO] 바인드 그룹 레이아웃 디스크립터
     * [EN] Bind group layout descriptor
     * @returns
     * [KO] 생성된 GPUBindGroupLayout
     * [EN] Created GPUBindGroupLayout
     */
    createBindGroupLayout(name: string, bindGroupLayoutDescriptor: GPUBindGroupLayoutDescriptor): GPUBindGroupLayout {
        return this.#createResource(name, bindGroupLayoutDescriptor,
            descriptor => {
                if (!descriptor.label) descriptor.label = name;
                return this.redGPUContext.gpuDevice.createBindGroupLayout(descriptor);
            }, this.#bindGroupLayoutMap);
    }

    /**
     * [KO] 캐싱된 GPUBindGroupLayout을 반환합니다.
     * [EN] Returns the cached GPUBindGroupLayout.
     *
     * @param name -
     * [KO] 레이아웃 이름
     * [EN] Layout name
     * @returns
     * [KO] 캐싱된 GPUBindGroupLayout
     * [EN] Cached GPUBindGroupLayout
     */
    getGPUBindGroupLayout(name: string): GPUBindGroupLayout {
        const layout = this.#getResource(name, this.#bindGroupLayoutMap);
        if (!layout) {
            consoleAndThrowError(`GPUBindGroupLayout with name ${name} doesn't exist.`);
        }
        return layout;
    }

    /**
     * [KO] 캐싱된 GPUBindGroupLayout을 삭제합니다.
     * [EN] Deletes a cached GPUBindGroupLayout.
     *
     * @param name -
     * [KO] 레이아웃 이름
     * [EN] Layout name
     */
    deleteGPUBindGroupLayout(name: string) {
        this.#deleteResource(name, this.#bindGroupLayoutMap, ResourceType.GPUBindGroupLayout);
    }

    /**
     * [KO] GPUPipelineLayout을 생성하고 캐싱합니다.
     * [EN] Creates and caches a GPUPipelineLayout.
     *
     * @param name -
     * [KO] 파이프라인 레이아웃 이름
     * [EN] Pipeline layout name
     * @param gpuPipelineLayoutDescriptor -
     * [KO] 파이프라인 레이아웃 디스크립터
     * [EN] Pipeline layout descriptor
     * @returns
     * [KO] 생성된 GPUPipelineLayout
     * [EN] Created GPUPipelineLayout
     */
    createGPUPipelineLayout(name: string, gpuPipelineLayoutDescriptor: GPUPipelineLayoutDescriptor): GPUPipelineLayout {
        return this.#createResource(name, gpuPipelineLayoutDescriptor,
            descriptor => {
                if (!descriptor.label) descriptor.label = name;
                return this.redGPUContext.gpuDevice.createPipelineLayout(descriptor);
            }, this.#pipelineLayoutMap);
    }

    /**
     * [KO] 시스템 프리셋 리소스들을 초기화합니다.
     * [EN] Initializes system preset resources.
     */
    initPresets() {
        const redGPUContext = this.redGPUContext;
        this.#mipmapGenerator = new MipmapGenerator(redGPUContext)
        this.#downSampleCubeMapGenerator = new DownSampleCubeMapGenerator(redGPUContext)
        this.#brdfGenerator = new BRDFGenerator(redGPUContext)
        this.#irradianceGenerator = new IrradianceGenerator(redGPUContext)
        this.#prefilterGenerator = new PrefilterGenerator(redGPUContext)
        this.#equirectangularToCubeGenerator = new EquirectangularToCubeGenerator(redGPUContext)
        this.#packedTextureManager = new PackedTextureManager(redGPUContext)
        this.#gltfCacheManager = new GLTFCacheManager(redGPUContext)

        const {gpuDevice} = redGPUContext
        {
            const emptyBitmapTexture = this.createManagedTexture({
                size: {width: 1, height: 1, depthOrArrayLayers: 1},
                format: 'rgba8unorm',
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
                label: 'EMPTY_BITMAP_TEXTURE',
            }, GPU_ALLOCATION_CATEGORY.OTHER);
            this.#emptyTextures.push(emptyBitmapTexture);
            this.#emptyBitmapTextureView = emptyBitmapTexture.createView({label: emptyBitmapTexture.label});
            const transparentPixel = new Uint8Array([0, 0, 0, 0]);
            gpuDevice.queue.writeTexture(
                {texture: emptyBitmapTexture},
                transparentPixel,
                {bytesPerRow: 4, rowsPerImage: 1},
                {width: 1, height: 1, depthOrArrayLayers: 1}
            );

            const emptyTexture2DArray = this.createManagedTexture({
                size: {width: 1, height: 1, depthOrArrayLayers: 1},
                format: 'rgba8unorm',
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
                label: 'EMPTY_TEXTURE_2D_ARRAY',
            }, GPU_ALLOCATION_CATEGORY.OTHER);
            this.#emptyTextures.push(emptyTexture2DArray);
            this.#emptyTexture2DArrayView = emptyTexture2DArray.createView({
                label: emptyTexture2DArray.label,
                dimension: '2d-array'
            });
            gpuDevice.queue.writeTexture(
                {texture: emptyTexture2DArray},
                transparentPixel,
                {bytesPerRow: 4, rowsPerImage: 1},
                {width: 1, height: 1, depthOrArrayLayers: 1}
            );
            const emptyCubeTexture = this.createManagedTexture({
                size: {width: 1, height: 1, depthOrArrayLayers: 6},
                format: 'rgba8unorm',
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
                label: 'EMPTY_CUBE_TEXTURE',
            }, GPU_ALLOCATION_CATEGORY.OTHER);
            this.#emptyTextures.push(emptyCubeTexture);
            this.#emptyCubeTextureView = emptyCubeTexture.createView(CubeTexture.defaultViewDescriptor);
            const cubeTransparentPixels = new Uint8Array([0, 0, 0, 0]);
            for (let i = 0; i < 6; i++) {
                gpuDevice.queue.writeTexture(
                    {texture: emptyCubeTexture, origin: {x: 0, y: 0, z: i}},
                    cubeTransparentPixels,
                    {bytesPerRow: 4, rowsPerImage: 1},
                    {width: 1, height: 1, depthOrArrayLayers: 1}
                );
            }

            const emptyTexture3D = this.createManagedTexture({
                size: {width: 1, height: 1, depthOrArrayLayers: 1},
                dimension: '3d',
                format: 'rgba8unorm',
                usage: GPUTextureUsage.TEXTURE_BINDING,
                label: 'EMPTY_TEXTURE_3D',
            }, GPU_ALLOCATION_CATEGORY.OTHER);
            this.#emptyTextures.push(emptyTexture3D);
            this.#emptyTexture3DView = emptyTexture3D.createView({
                label: emptyTexture3D.label,
                dimension: '3d'
            });

            const emptyDepthTexture = this.createManagedTexture({
                size: {width: 1, height: 1, depthOrArrayLayers: 1},
                format: 'depth32float',
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
                label: 'EMPTY_DEPTH_TEXTURE',
            }, GPU_ALLOCATION_CATEGORY.OTHER);
            this.#emptyTextures.push(emptyDepthTexture);
            this.#emptyDepthTextureView = emptyDepthTexture.createView({label: emptyDepthTexture.label});

            const emptyR32FloatTexture = this.createManagedTexture({
                size: {width: 1, height: 1, depthOrArrayLayers: 1},
                format: 'r32float',
                usage: GPUTextureUsage.TEXTURE_BINDING,
                label: 'EMPTY_R32FLOAT_TEXTURE',
            }, GPU_ALLOCATION_CATEGORY.OTHER);
            this.#emptyTextures.push(emptyR32FloatTexture);
            this.#emptyR32FloatTextureView = emptyR32FloatTexture.createView({label: emptyR32FloatTexture.label});

            this.#basicSampler = new Sampler(this.redGPUContext)
            this.#basicDisplacementSampler = new Sampler(this.redGPUContext, {
                magFilter: 'linear',
                minFilter: 'linear',
                mipmapFilter: 'linear',
                addressModeU: 'repeat',
                addressModeV: 'repeat',
                addressModeW: 'repeat',
            })
        }
        {
            this.createBindGroupLayout(
                ResourceManager.PRESET_GPUBindGroupLayout_System,
                {
                    entries: [
                        {
                            binding: 0,
                            visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,
                            buffer: {type: 'uniform',}
                        },
                        {
                            binding: 1,
                            visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT,
                            sampler: {type: 'comparison'}
                        },
                        {
                            binding: 2,
                            visibility: GPUShaderStage.FRAGMENT,
                            texture: {sampleType: "depth", viewDimension: "2d-array"}
                        },
                        {binding: 3, visibility: GPUShaderStage.FRAGMENT, sampler: {type: 'filtering'}},
                        {
                            binding: 5,
                            visibility: GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,
                            buffer: {type: 'read-only-storage',}
                        },
                        {
                            binding: 6,
                            visibility: GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,
                            buffer: {type: 'storage',}
                        },
                        {binding: 7, visibility: GPUShaderStage.FRAGMENT, sampler: {type: 'filtering'}},
                        {binding: 8, visibility: GPUShaderStage.FRAGMENT, texture: {}},
                        {binding: 9, visibility: GPUShaderStage.FRAGMENT, sampler: {type: 'filtering'}},
                        {binding: 10, visibility: GPUShaderStage.FRAGMENT, texture: {viewDimension: "cube"}},
                        {binding: 11, visibility: GPUShaderStage.FRAGMENT, texture: {viewDimension: "cube"}},
                        {binding: 12, visibility: GPUShaderStage.FRAGMENT, texture: {}},
                        {binding: 13, visibility: GPUShaderStage.FRAGMENT, sampler: {type: 'filtering'}},
                        {binding: 14, visibility: GPUShaderStage.FRAGMENT, texture: {}},
                        {binding: 15, visibility: GPUShaderStage.FRAGMENT, texture: {viewDimension: "cube-array"}},

                        {
                            binding: 17,
                            visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,
                            buffer: {type: 'read-only-storage'}
                        },
                        {
                            binding: 18,
                            visibility: GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,
                            buffer: {type: 'read-only-storage'}
                        },
                        {
                            binding: 19,
                            visibility: GPUShaderStage.FRAGMENT | GPUShaderStage.COMPUTE,
                            buffer: {type: 'read-only-storage'}
                        },
                        {
                            binding: 20,
                            visibility: GPUShaderStage.FRAGMENT,
                            texture: {sampleType: "depth"}
                        },
                    ],
                }
            )
            this.createBindGroupLayout(
                ResourceManager.PRESET_GLOBAL_VERTEX_GPUBindGroupLayout,
                {
                    entries: [

                        {binding: 1, visibility: GPUShaderStage.VERTEX, sampler: {type: 'filtering'}},
                        {binding: 2, visibility: GPUShaderStage.VERTEX, texture: {}}
                    ],
                }
            )
            this.createBindGroupLayout(
                ResourceManager.PRESET_VERTEX_GPUBindGroupLayout,
                {
                    entries: [
                        {binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {type: 'uniform'}},
                        {binding: 1, visibility: GPUShaderStage.VERTEX, sampler: {type: 'filtering'}},
                        {binding: 2, visibility: GPUShaderStage.VERTEX, texture: {}}
                    ],
                }
            )
            this.createBindGroupLayout(
                ResourceManager.PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_SKIN,
                {
                    entries: [
                        {binding: 1, visibility: GPUShaderStage.VERTEX, sampler: {type: 'filtering'}},
                        {binding: 2, visibility: GPUShaderStage.VERTEX, texture: {}},
                        {binding: 3, visibility: GPUShaderStage.VERTEX, buffer: {type: 'read-only-storage'}},
                        {binding: 4, visibility: GPUShaderStage.VERTEX, buffer: {type: 'read-only-storage'}},
                    ],
                }
            )
            this.createBindGroupLayout(
                ResourceManager.PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_Instancing,
                {
                    entries: [
                        {binding: 0, visibility: GPUShaderStage.VERTEX, buffer: {type: 'read-only-storage'}},
                        {binding: 1, visibility: GPUShaderStage.VERTEX, sampler: {type: 'filtering'}},
                        {binding: 2, visibility: GPUShaderStage.VERTEX, texture: {}},
                        {binding: 3, visibility: GPUShaderStage.VERTEX, buffer: {type: 'read-only-storage'}},
                    ],
                }
            )
        }
    }

    #resetGPUMemoryStats(): void {
        this.#gpuMemoryStats.totalBytes = 0;
        this.#gpuMemoryStats.textureBytes = 0;
        this.#gpuMemoryStats.bufferBytes = 0;
        const byCategory = this.#gpuMemoryStats.byCategory;
        byCategory.TEXTURE = 0;
        byCategory.GBUFFER = 0;
        byCategory.SHADOW = 0;
        byCategory.POST_EFFECT = 0;
        byCategory.PICKING = 0;
        byCategory.HZB = 0;
        byCategory.BUFFER = 0;
        byCategory.PROFILER = 0;
        byCategory.OTHER = 0;
    }

    #clearTextureCache(texture: GPUTexture): void {
        this.#bitmapTextureViewCache.get(texture)?.clear();
        this.#bitmapTextureViewCache.delete(texture);
        this.#cubeTextureViewCache.get(texture)?.clear();
        this.#cubeTextureViewCache.delete(texture);
    }

    #createDescriptorKey(viewDescriptor?: GPUTextureViewDescriptor): string {
        if (!viewDescriptor) return 'default';
        return `${viewDescriptor.format ?? ''}|${viewDescriptor.dimension ?? ''}|${viewDescriptor.usage ?? ''}|${viewDescriptor.aspect ?? ''}|${viewDescriptor.baseMipLevel ?? ''}|${viewDescriptor.mipLevelCount ?? ''}|${viewDescriptor.baseArrayLayer ?? ''}|${viewDescriptor.arrayLayerCount ?? ''}`;
    }

    #createAndCacheModule(name: string, gpuShaderModuleDescriptor: GPUShaderModuleDescriptor): GPUShaderModule {
        const {code} = gpuShaderModuleDescriptor
        const newCode = this.wgslParser.parse(name, code).defaultSource
        const newModule: GPUShaderModule = this.redGPUContext.gpuDevice.createShaderModule({
            ...gpuShaderModuleDescriptor,
            code: newCode,
        })
        this.#shaderModuleMap.set(name, newModule)
        return newModule
    }

    #verifyResourceName(name: string): void {
        if (!name) throw new Error('Name is required');
    }

    #createResource<TDescriptor extends { label?: string }, TResource>(
        name: string,
        descriptor: TDescriptor,
        createFn: (descriptor: TDescriptor) => TResource,
        targetMap: Map<string, TResource>
    ): TResource {
        this.#verifyResourceName(name);
        const existing = targetMap.get(name);
        if (existing !== undefined) {
            return existing;
        }
        if (!descriptor.label) descriptor.label = name;
        const resource = createFn(descriptor);
        targetMap.set(name, resource);
        return resource;
    }

    #getResource<TResource>(name: string, targetMap: Map<string, TResource>): TResource | undefined {
        this.#verifyResourceName(name);
        return targetMap.get(name);
    }

    #deleteResource<TResource>(name: string, targetMap: Map<string, TResource>, resourceType: ResourceType): void {
        this.#verifyResourceName(name);
        if (!targetMap.has(name)) {
            throw new Error(`${resourceType} with name ${name} doesn't exist.`);
        }
        targetMap.delete(name);
    }
}

Object.freeze(ResourceManager)
export default ResourceManager
