declare const FLOATS_PER_POINT: number;
/**
 * [KO] `RibbonTrail`의 Zero-GC 링 버퍼 포인트 관리 및 리본 정점 생성을 담당하는 순수 상태/연산 버퍼 클래스입니다.
 * [EN] Pure state/math buffer class handling Zero-GC ring-buffer point management and ribbon vertex generation for `RibbonTrail`.
 * @category Particle
 */
declare class RibbonTrailRingBuffer {
    #private;
    constructor(maxPoints: number);
    get maxPoints(): number;
    get count(): number;
    get vertexData(): Float32Array;
    get gpuDirtyEndCount(): number;
    /**
     * [KO] 링 버퍼의 모든 포인트를 즉시 비웁니다. (`#gpuDirtyEndCount`는 유지해 재활성화 시 유령 꼬리를 방지합니다.)
     * [EN] Immediately clears all points in the ring buffer while keeping `#gpuDirtyEndCount` to prevent ghost tails on reactivation.
     */
    clear(): void;
    /**
     * [KO] 수명이 만료된 꼬리 포인트를 O(1) 순환으로 제거합니다.
     * [EN] Expires aged tail points in O(1) per expired point.
     */
    expire(nowSec: number, lifetime: number): void;
    /**
     * [KO] 이전 헤드와의 거리가 `minVertexDistance` 이상이면 새 월드 좌표를 링 버퍼 헤드에 기록합니다.
     * [EN] Records a new world position at the ring buffer head if its distance from the previous head meets `minVertexDistance`.
     */
    pushPoint(x: number, y: number, z: number, nowSec: number, minVertexDistance: number): boolean;
    /**
     * [KO] 활성 포인트들로부터 카메라 지향 또는 고정 축 리본 정점을 Zero-GC로 구축하고, GPU 업로드할 포인트 수를 반환합니다.
     * [EN] Builds camera-facing or fixed-axis ribbon vertices with Zero-GC and returns the point count to upload to GPU.
     */
    buildVertices(nowSec: number, lifetime: number, startWidth: number, endWidth: number, useCameraFacing: boolean, camX: number, camY: number, camZ: number, upX: number, upY: number, upZ: number): number;
}
export { FLOATS_PER_POINT };
export default RibbonTrailRingBuffer;
