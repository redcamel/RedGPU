/**
 * [KO] GPU 메모리 할당 추적 카테고리 상수입니다.
 * [EN] Category constants for GPU memory allocation tracking.
 *
 * @category Resource
 */
export const GPU_ALLOCATION_CATEGORY = {
    TEXTURE: 'TEXTURE',
    GBUFFER: 'GBUFFER',
    SHADOW: 'SHADOW',
    POST_EFFECT: 'POST_EFFECT',
    PICKING: 'PICKING',
    HZB: 'HZB',
    BUFFER: 'BUFFER',
    PROFILER: 'PROFILER',
    OTHER: 'OTHER',
} as const;
/**
 * [KO] GPU 메모리 할당 추적 카테고리 값 유니온 타입입니다.
 * [EN] Union type of GPU memory allocation tracking category values.
 *
 * @category Resource
 */
export type GPUAllocationCategory = typeof GPU_ALLOCATION_CATEGORY[keyof typeof GPU_ALLOCATION_CATEGORY];
Object.freeze(GPU_ALLOCATION_CATEGORY);

/**
 * [KO] 중앙 GPU Allocation Tracker의 실시간 메모리 통계 구조체입니다.
 * [EN] Real-time memory statistics structure for the central GPU Allocation Tracker.
 *
 * @category Resource
 */
export interface GPUAllocationStats {
    /**
     * [KO] 추적 중인 전체 GPU 메모리 사용량 (바이트)
     * [EN] Total tracked GPU memory usage in bytes
     */
    totalBytes: number;
    /**
     * [KO] 텍스처 리소스 GPU 메모리 사용량 (바이트)
     * [EN] GPU memory usage for texture resources in bytes
     */
    textureBytes: number;
    /**
     * [KO] 버퍼 리소스 GPU 메모리 사용량 (바이트)
     * [EN] GPU memory usage for buffer resources in bytes
     */
    bufferBytes: number;
    /**
     * [KO] 할당 카테고리별 GPU 메모리 사용량 맵 (바이트)
     * [EN] GPU memory usage breakdown by allocation category in bytes
     */
    byCategory: Record<GPUAllocationCategory, number>;
}
