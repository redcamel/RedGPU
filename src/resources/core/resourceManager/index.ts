/**
 * [KO] GPU 리소스를 통합 관리하는 `ResourceManager` 및 리소스별 상태 클래스를 제공합니다.
 * [EN] Provides `ResourceManager` for integrated GPU resource management and resource-specific state classes.
 * @packageDocumentation
 */
import ResourceManager, {
    CachedBufferValue,
    GPU_ALLOCATION_CATEGORY,
    GPUAllocationCategory,
    GPUAllocationStats,
    ImmutableKeyMap,
    PruneUnusedResourcesOptions,
    PruneUnusedResourcesResult,
    ResourceState,
    ResourceStateBitmapTexture,
    ResourceStateCubeTexture,
    ResourceStateHDRTexture,
    ResourceStateIndexBuffer,
    ResourceStateStorageBuffer,
    ResourceStateUniformBuffer,
    ResourceStateVertexBuffer,
    WGSLParsedResult,
    WGSLStructFormat,
    WGSLStructMemberInfo
} from "./ResourceManager";
import ResourceStatusInfo from "./resourceState/ResourceStatusInfo";

export {
    ResourceManager,
    ResourceStatusInfo,
    GPU_ALLOCATION_CATEGORY,
    ImmutableKeyMap,
    ResourceState,
    ResourceStateIndexBuffer,
    ResourceStateStorageBuffer,
    ResourceStateUniformBuffer,
    ResourceStateVertexBuffer,
    ResourceStateBitmapTexture,
    ResourceStateCubeTexture,
    ResourceStateHDRTexture
}
export type {
    CachedBufferValue,
    GPUAllocationCategory,
    GPUAllocationStats,
    PruneUnusedResourcesOptions,
    PruneUnusedResourcesResult,
    WGSLParsedResult,
    WGSLStructFormat,
    WGSLStructMemberInfo
}