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
import ShaderLibrary from "../../../systemCodeManager/ShaderLibrary";
import PackedTextureManager from "../../texture/packedTexture/PackedTextureManager";
import GLTFCacheManager from "../../../loader/gltf/core/GLTFCacheManager";
import WGSLParser from "../../wgslParser/WGSLParser";
import vertexSourcePbrInput from "../../../display/mesh/shader/meshVertexPbr_input.wgsl";
import vertexSourcePbrOutput from "../../../display/mesh/shader/meshVertexPbr_output.wgsl";
import vertexSourcePbr from "../../../display/mesh/shader/meshVertexPbr.wgsl";
import vertexSourceInput from "../../../display/mesh/shader/meshVertex_input.wgsl";
import vertexSourceOutput from "../../../display/mesh/shader/meshVertex_output.wgsl";
import vertexSource from "../../../display/mesh/shader/meshVertex.wgsl";
import {GPU_ALLOCATION_CATEGORY, type GPUAllocationCategory, type GPUAllocationStats} from "./GPU_ALLOCATION_CATEGORY";


const ResourceType = {
    GPUShaderModule: 'GPUShaderModule',
    GPUBindGroupLayout: 'GPUBindGroupLayout',
    GPUPipelineLayout: 'GPUPipelineLayout',
    GPUBuffer: 'GPUBuffer',
} as const;
type ResourceType = typeof ResourceType[keyof typeof ResourceType];
Object.freeze(ResourceType);

export {GPU_ALLOCATION_CATEGORY};
export type {GPUAllocationCategory, GPUAllocationStats};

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


    #resources = new ImmutableKeyMap([
        [ResourceType.GPUShaderModule, new Map()],
        [ResourceType.GPUBindGroupLayout, new Map()],
        [ResourceType.GPUPipelineLayout, new Map()],
        [ResourceType.GPUBuffer, new MemoryTrackingMap<string, GPUBuffer>()]
    ])
    #managedBitmapTextureState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedTextureArrayState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedCubeTextureState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedHDRTextureState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedUniformBufferState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedVertexBufferState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedIndexBufferState: ResourceStatusInfo = new ResourceStatusInfo()
    #managedStorageBufferState: ResourceStatusInfo = new ResourceStatusInfo()
    #cachedBufferState: any = {}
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

    #MESH_SHADER_INFO_PBR: any
    #MESH_SHADER_INFO_BASIC: any
    #MESH_SHADER_INFO_ONLY_FRAGMENT_PBR: any
    #MESH_SHADER_INFO_ONLY_VERTEX_PBR: any

    #GLOBAL_VERTEX_STRUCT: any
    #GLOBAL_FRAGMENT_STRUCT_PBR: any
    #GLOBAL_FRAGMENT_STRUCT_BUILT_IN: any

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

        this.#MESH_SHADER_INFO_PBR = this.#wgslParser.parse('MESH_PBR', [
            vertexSourcePbrInput, vertexSourcePbrOutput, vertexSourcePbr,].join("\n"));

        this.#MESH_SHADER_INFO_BASIC = this.#wgslParser.parse('MESH_BASIC', [
            vertexSourceInput, vertexSourceOutput, vertexSource
        ].join("\n"));

        const vertexSourceOnlyFragmentPbr = vertexSource.replace(
            'return output;',
            `    output.uv1 = transformedUV;

    // Scale calculations (KHR_materials_volume thickness/attenuation scaling)
    let gu_localMatrix = gu_matrixList.localMatrix;
    let nodeScaleX = length(gu_localMatrix[0].xyz);
    let nodeScaleY = length(gu_localMatrix[1].xyz);
    let nodeScaleZ = length(gu_localMatrix[2].xyz);
    let volumeScaleX = length(gu_modelMatrix[0].xyz);
    let volumeScaleY = length(gu_modelMatrix[1].xyz);
    let volumeScaleZ = length(gu_modelMatrix[2].xyz);
    output.localNodeScale_volumeScale = vec2<f32>(
        pow(nodeScaleX * nodeScaleY * nodeScaleZ, 1.0 / 3.0),
        pow(volumeScaleX * volumeScaleY * volumeScaleZ, 1.0 / 3.0)
    );

    return output;`
        );

        this.#MESH_SHADER_INFO_ONLY_FRAGMENT_PBR = this.#wgslParser.parse('MESH_ONLY_FRAGMENT_PBR', [
            vertexSourceInput, vertexSourcePbrOutput, vertexSourceOnlyFragmentPbr,].join("\n"));

        this.#MESH_SHADER_INFO_ONLY_VERTEX_PBR = this.#wgslParser.parse('MESH_ONLY_VERTEX_PBR', [
            vertexSourcePbrInput, vertexSourceOutput, vertexSource,].join("\n"));

        const SHADER_INFO = this.#wgslParser.parse('VIEW3D_SYSTEM_UNIFORM', ShaderLibrary.SYSTEM_UNIFORM)
        this.#GLOBAL_VERTEX_STRUCT = SHADER_INFO.storage.globalVertexSSBO.type.format;
        this.#GLOBAL_FRAGMENT_STRUCT_PBR = SHADER_INFO.storage.globalFragmentSSBO_PBR.type.format;
        this.#GLOBAL_FRAGMENT_STRUCT_BUILT_IN = SHADER_INFO.storage.globalFragmentSSBO_BuiltIn.type.format;
    }

    /**
     * [KO] PBR 전역 프래그먼트 구조체 포맷 정보를 반환합니다.
     * [EN] Returns the PBR global fragment struct format information.
     *
     * @returns
     * [KO] PBR 전역 프래그먼트 구조체 포맷 정보
     * [EN] PBR global fragment struct format information
     */
    get GLOBAL_FRAGMENT_STRUCT_PBR(): any {
        return this.#GLOBAL_FRAGMENT_STRUCT_PBR;
    }

    /**
     * [KO] 빌트인 전역 프래그먼트 구조체 포맷 정보를 반환합니다.
     * [EN] Returns the built-in global fragment struct format information.
     *
     * @returns
     * [KO] 빌트인 전역 프래그먼트 구조체 포맷 정보
     * [EN] Built-in global fragment struct format information
     */
    get GLOBAL_FRAGMENT_STRUCT_BUILT_IN(): any {
        return this.#GLOBAL_FRAGMENT_STRUCT_BUILT_IN;
    }

    /**
     * [KO] 전역 정점 구조체 포맷 정보를 반환합니다.
     * [EN] Returns the global vertex struct format information.
     *
     * @returns
     * [KO] 전역 정점 구조체 포맷 정보
     * [EN] Global vertex struct format information
     */
    get GLOBAL_VERTEX_STRUCT(): any {
        return this.#GLOBAL_VERTEX_STRUCT;
    }

    /**
     * [KO] PBR 메시 셰이더 파싱 정보를 반환합니다.
     * [EN] Returns the PBR mesh shader parsing information.
     *
     * @returns
     * [KO] PBR 메시 셰이더 정보
     * [EN] PBR mesh shader information
     */
    get SHADER_INFO_PBR(): any {
        return this.#MESH_SHADER_INFO_PBR;
    }

    /**
     * [KO] 기본 메시 셰이더 파싱 정보를 반환합니다.
     * [EN] Returns the basic mesh shader parsing information.
     *
     * @returns
     * [KO] 기본 메시 셰이더 정보
     * [EN] Basic mesh shader information
     */
    get SHADER_INFO_BASIC(): any {
        return this.#MESH_SHADER_INFO_BASIC;
    }

    /**
     * [KO] 프래그먼트 전용 PBR 메시 셰이더 파싱 정보를 반환합니다.
     * [EN] Returns the fragment-only PBR mesh shader parsing information.
     *
     * @returns
     * [KO] 프래그먼트 전용 PBR 메시 셰이더 정보
     * [EN] Fragment-only PBR mesh shader information
     */
    get SHADER_INFO_ONLY_FRAGMENT_PBR(): any {
        return this.#MESH_SHADER_INFO_ONLY_FRAGMENT_PBR;
    }

    /**
     * [KO] 정점 전용 PBR 메시 셰이더 파싱 정보를 반환합니다.
     * [EN] Returns the vertex-only PBR mesh shader parsing information.
     *
     * @returns
     * [KO] 정점 전용 PBR 메시 셰이더 정보
     * [EN] Vertex-only PBR mesh shader information
     */
    get SHADER_INFO_ONLY_VERTEX_PBR(): any {
        return this.#MESH_SHADER_INFO_ONLY_VERTEX_PBR;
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
     * [KO] 캐시된 버퍼 상태 객체를 반환합니다.
     * [EN] Returns the cached buffer state object.
     *
     * @returns
     * [KO] 캐시된 버퍼 상태 객체
     * [EN] Cached buffer state object
     */
    get cachedBufferState(): any {
        return this.#cachedBufferState;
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
     * [KO] ResourceManager 인스턴스를 파기하고 캐싱된 모든 WebGPU 자원들을 해제합니다.
     * [EN] Destroys the ResourceManager instance and releases all cached WebGPU resources.
     */
    destroy(): void {
        const bufferMap = this.#resources.get(ResourceType.GPUBuffer);
        if (bufferMap) {
            for (const buffer of bufferMap.values()) {
                try {
                    buffer.destroy();
                } catch (e) {
                }
            }
            bufferMap.clear();
        }

        this.#resources.get(ResourceType.GPUShaderModule)?.clear();
        this.#resources.get(ResourceType.GPUBindGroupLayout)?.clear();
        this.#resources.get(ResourceType.GPUPipelineLayout)?.clear();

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
                this.#clearTextureCache(texture, desc);
                originalDestroy();
            }
        };
        return texture;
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
     * [KO] 내부 리소스 맵을 반환합니다.
     * [EN] Returns the internal resource map.
     *
     * @returns
     * [KO] `ImmutableKeyMap` 기반 리소스 맵
     * [EN] `ImmutableKeyMap` based resource map
     */
    get resources(): ImmutableKeyMap {
        return this.#resources;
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
                this.#bitmapTextureViewCache.delete(texture);
                this.#cubeTextureViewCache.delete(texture);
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
    createGPUBuffer(name: string, gpuBufferDescriptor: GPUBufferDescriptor) {
        return this.#createResource(name, gpuBufferDescriptor,
            descriptor => {
                if (!descriptor.label) descriptor.label = name;
                return this.createManagedBuffer(descriptor, GPU_ALLOCATION_CATEGORY.BUFFER);
            }, ResourceType.GPUBuffer);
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
        cubeTexture: any,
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
        const effectiveDescriptor: GPUTextureViewDescriptor = viewDescriptor || (cubeTexture instanceof GPUTexture ? CubeTexture.defaultViewDescriptor : cubeTexture.viewDescriptor);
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
    createGPUShaderModule(name: string, gpuShaderModuleDescriptor: GPUShaderModuleDescriptor) {
        return this.#createResource(name, gpuShaderModuleDescriptor,
            descriptor => this.#createAndCacheModule(name, descriptor),
            ResourceType.GPUShaderModule);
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
    getGPUShaderModule(name: string): GPUShaderModule {
        return this.#getResource(name, ResourceType.GPUShaderModule);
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
        this.#deleteResource(name, ResourceType.GPUShaderModule);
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
            }, ResourceType.GPUBindGroupLayout);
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
        return this.#getResource(name, ResourceType.GPUBindGroupLayout);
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
        this.#deleteResource(name, ResourceType.GPUBindGroupLayout);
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
    createGPUPipelineLayout(name: string, gpuPipelineLayoutDescriptor: GPUPipelineLayoutDescriptor) {
        return this.#createResource(name, gpuPipelineLayoutDescriptor,
            descriptor => {
                if (!descriptor.label) descriptor.label = name;
                return this.redGPUContext.gpuDevice.createPipelineLayout(descriptor);
            }, ResourceType.GPUPipelineLayout);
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

    #clearTextureCache(texture: GPUTexture, desc: GPUTextureDescriptor) {
        const cache = desc.dimension === '3d' ?
            this.#cubeTextureViewCache :
            this.#bitmapTextureViewCache;
        cache.get(texture)?.clear();
        if (cache.delete(texture)) {
        }
    }

    #createDescriptorKey(viewDescriptor?: GPUTextureViewDescriptor): string {
        return viewDescriptor ? JSON.stringify(viewDescriptor) : 'default';
    }

    #getTargetMap(key: ResourceType) {
        return this.#resources.get(key);
    }

    #createAndCacheModule(name: string, gpuShaderModuleDescriptor: GPUShaderModuleDescriptor) {
        const {code} = gpuShaderModuleDescriptor
        const newCode = this.wgslParser.parse(name, code).defaultSource
        const newModule: GPUShaderModule = this.redGPUContext.gpuDevice.createShaderModule({
            ...gpuShaderModuleDescriptor,
            code: newCode,
        })
        const targetMap = this.#getTargetMap(ResourceType.GPUShaderModule);
        targetMap.set(name, newModule)
        return newModule
    }

    #getTargetMapAndVerifyName(name: string, resourceType: ResourceType): ImmutableKeyMap {
        if (!name) throw new Error('Name is required');
        return this.#getTargetMap(resourceType);
    }

    #createResource(name: string, descriptor: any, createFn: (descriptor: any) => any, resourceType: ResourceType) {
        const targetMap = this.#getTargetMapAndVerifyName(name, resourceType);
        if (targetMap.has(name)) {
            return targetMap.get(name);
        }
        if (!descriptor.label) descriptor.label = name
        const resource = createFn(descriptor);
        targetMap.set(name, resource);
        return resource;
    }

    #getResource(name: string, resourceType: ResourceType) {
        const targetMap = this.#getTargetMapAndVerifyName(name, resourceType);
        return targetMap.get(name);
    }

    #deleteResource(name: string, resourceType: ResourceType) {
        const targetMap = this.#getTargetMapAndVerifyName(name, resourceType);
        if (!targetMap.has(name)) {
            throw new Error(`${resourceType} with name ${name} doesn't exist.`);
        }
        targetMap.delete(name);
    }
}

Object.freeze(ResourceManager)
export default ResourceManager

/**
 * [KO] 한 번 등록된 키의 값을 변경할 수 없는 불변 키 맵 클래스입니다.
 * [EN] Map class with immutable keys whose values cannot be changed once set.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Resource
 */
export class ImmutableKeyMap extends Map {
    /**
     * [KO] ImmutableKeyMap 인스턴스를 생성합니다.
     * [EN] Creates an ImmutableKeyMap instance.
     *
     * @param initValues -
     * [KO] 초기 `[key, value]` 엔트리 배열
     * [EN] Initial `[key, value]` entry array
     */
    constructor(initValues: [any, any][] = []) {
        super();
        initValues?.forEach(([key, value]) => super.set(key, value));
    }

    /**
     * [KO] 새로운 키와 값을 등록합니다. 이미 존재하는 키의 값은 변경할 수 없습니다.
     * [EN] Sets a new key and value. Values of existing keys cannot be modified.
     *
     * @param key -
     * [KO] 등록할 키
     * [EN] Key to register
     * @param value -
     * [KO] 등록할 값
     * [EN] Value to register
     * @returns
     * [KO] 현재 `ImmutableKeyMap` 인스턴스
     * [EN] Current `ImmutableKeyMap` instance
     * @throws
     * [KO] 이미 존재하는 키에 값을 설정하려 할 때 Error 발생
     * [EN] Throws Error when attempting to change the value of an existing key
     */
    set(key: any, value: any): this {
        if (this.has(key)) {
            throw new Error("Cannot change the value of an existing key");
        } else {
            return super.set(key, value);
        }
    }
}

/**
 * [KO] 등록된 리소스의 비디오 메모리 합계를 자동으로 추적하는 내부 `Map` 확장 클래스입니다.
 * [EN] Internal `Map` extension class that automatically tracks total video memory of registered resources.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Resource
 */
const getTrackedMemorySize = (value: unknown): number => {
    if (typeof value !== 'object' || value === null) return 0;
    if ('videoMemorySize' in value && typeof value.videoMemorySize === 'number') return value.videoMemorySize;
    if ('size' in value && typeof value.size === 'number') return value.size;
    return 0;
};

class MemoryTrackingMap<K, V> extends Map<K, V> {
    #videoMemory: number = 0;

    constructor() {
        super();
    }

    /**
     * [KO] 추적 중인 총 비디오 메모리 크기(바이트)를 반환합니다.
     * [EN] Returns the total tracked video memory size in bytes.
     *
     * @returns
     * [KO] 비디오 메모리 크기 (바이트)
     * [EN] Video memory size in bytes
     */
    get videoMemory(): number {
        return this.#videoMemory;
    }

    /**
     * [KO] 리소스를 맵에 등록하고 비디오 메모리 사용량을 갱신합니다.
     * [EN] Registers a resource in the map and updates video memory usage.
     *
     * @param key -
     * [KO] 리소스 키
     * [EN] Resource key
     * @param value -
     * [KO] 리소스 값
     * [EN] Resource value
     * @returns
     * [KO] 현재 맵 인스턴스
     * [EN] Current map instance
     */
    set(key: K, value: V): this {
        if (this.has(key)) {
            this.#videoMemory -= getTrackedMemorySize(this.get(key));
        }
        this.#videoMemory += getTrackedMemorySize(value);
        return super.set(key, value);
    }

    /**
     * [KO] 리소스를 맵에서 제거하고 비디오 메모리 사용량을 차감합니다.
     * [EN] Removes a resource from the map and subtracts its video memory usage.
     *
     * @param key -
     * [KO] 삭제할 리소스 키
     * [EN] Resource key to delete
     * @returns
     * [KO] 삭제 성공 여부
     * [EN] Whether deletion succeeded
     */
    delete(key: K): boolean {
        if (this.has(key)) {
            this.#videoMemory -= getTrackedMemorySize(this.get(key));
        }
        return super.delete(key);
    }

    /**
     * [KO] 모든 리소스를 제거하고 비디오 메모리 사용량을 초기화합니다.
     * [EN] Clears all resources and resets video memory usage to zero.
     */
    clear(): void {
        this.#videoMemory = 0;
        super.clear();
    }
}

Object.freeze(ImmutableKeyMap);
Object.freeze(MemoryTrackingMap);
