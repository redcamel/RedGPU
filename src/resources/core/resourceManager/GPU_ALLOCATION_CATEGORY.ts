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
export type GPUAllocationCategory = typeof GPU_ALLOCATION_CATEGORY[keyof typeof GPU_ALLOCATION_CATEGORY];
Object.freeze(GPU_ALLOCATION_CATEGORY);

/**
 * [KO] 중앙 GPU Allocation Tracker의 실시간 메모리 통계 구조체입니다.
 * [EN] Real-time memory statistics structure for the central GPU Allocation Tracker.
 *
 * @category Resource
 */
export interface GPUAllocationStats {
    totalBytes: number;
    textureBytes: number;
    bufferBytes: number;
    byCategory: Record<GPUAllocationCategory, number>;
}
