import validateUintRange from "../../../../runtimeChecker/validateFunc/validateUintRange";

const FLOATS_PER_VERTEX = 12; // pos(3) + normal(3) + uv(2) + tangent(4)
const VERTICES_PER_POINT = 2;
const FLOATS_PER_POINT = FLOATS_PER_VERTEX * VERTICES_PER_POINT; // 24

/**
 * [KO] `RibbonTrail`의 Zero-GC 링 버퍼 포인트 관리 및 리본 정점 생성을 담당하는 순수 상태/연산 버퍼 클래스입니다.
 * [EN] Pure state/math buffer class handling Zero-GC ring-buffer point management and ribbon vertex generation for `RibbonTrail`.
 * @category Particle
 */
class RibbonTrailRingBuffer {
    #maxPoints: number;
    #pointPositions: Float32Array;
    #pointBirthTimes: Float32Array;
    #vertexData: Float32Array;
    #head: number = 0;
    #count: number = 0;
    #gpuDirtyEndCount: number = 0;

    /**
     * [KO] `RibbonTrailRingBuffer` 인스턴스를 생성합니다.
     * [EN] Creates a `RibbonTrailRingBuffer` instance.
     *
     * @param maxPoints -
     * [KO] 링 버퍼에 저장할 최대 포인트 개수 (`2 ~ 1024`)
     * [EN] Maximum number of points stored in the ring buffer (`2 ~ 1024`)
     */
    constructor(maxPoints: number) {
        validateUintRange(maxPoints, 2, 1024);
        this.#maxPoints = maxPoints;
        this.#pointPositions = new Float32Array(maxPoints * 3);
        this.#pointBirthTimes = new Float32Array(maxPoints);
        this.#vertexData = new Float32Array(maxPoints * FLOATS_PER_POINT);
    }

    /**
     * [KO] 링 버퍼의 최대 포인트 용량을 반환합니다.
     * [EN] Returns the maximum point capacity of the ring buffer.
     *
     * @returns
     * [KO] 최대 포인트 개수
     * [EN] Maximum point count
     */
    get maxPoints(): number {
        return this.#maxPoints;
    }

    /**
     * [KO] 현재 활성화된 트레일 포인트 개수를 반환합니다.
     * [EN] Returns the current number of active trail points.
     *
     * @returns
     * [KO] 활성 포인트 개수
     * [EN] Active point count
     */
    get count(): number {
        return this.#count;
    }

    /**
     * [KO] 생성된 리본 정점 데이터가 기록된 `Float32Array` 버퍼를 반환합니다.
     * [EN] Returns the `Float32Array` buffer containing generated ribbon vertex data.
     *
     * @returns
     * [KO] 정점 데이터 배열
     * [EN] Vertex data array
     */
    get vertexData(): Float32Array {
        return this.#vertexData;
    }

    /**
     * [KO] GPU 버퍼로 업로드가 필요한 끝 포인트 인덱스 범위를 반환합니다.
     * [EN] Returns the end point count requiring GPU buffer upload.
     *
     * @returns
     * [KO] 직전 프레임 기준 유효 포인트 개수
     * [EN] Valid point count from the previous frame
     */
    get gpuDirtyEndCount(): number {
        return this.#gpuDirtyEndCount;
    }

    /**
     * [KO] 링 버퍼의 모든 포인트를 즉시 비웁니다. (`#gpuDirtyEndCount`는 유지해 재활성화 시 유령 꼬리를 방지합니다.)
     * [EN] Immediately clears all points in the ring buffer while keeping `#gpuDirtyEndCount` to prevent ghost tails on reactivation.
     */
    clear(): void {
        this.#head = 0;
        this.#count = 0;
    }

    /**
     * [KO] 수명이 만료된 꼬리 포인트를 O(1) 순환으로 제거합니다.
     * [EN] Expires aged tail points in O(1) per expired point.
     *
     * @param nowSec -
     * [KO] 현재 시간(초)
     * [EN] Current time in seconds
     * @param lifetime -
     * [KO] 포인트 수명(초)
     * [EN] Point lifetime in seconds
     */
    expire(nowSec: number, lifetime: number): void {
        const max = this.#maxPoints;
        while (this.#count > 0) {
            const oldestIdx = (this.#head - (this.#count - 1) + max) % max;
            if (nowSec - this.#pointBirthTimes[oldestIdx] > lifetime) {
                this.#count--;
            } else {
                break;
            }
        }
    }

    /**
     * [KO] 이전 헤드와의 거리가 `minVertexDistance` 이상이면 새 월드 좌표를 링 버퍼 헤드에 기록합니다.
     * [EN] Records a new world position at the ring buffer head if its distance from the previous head meets `minVertexDistance`.
     *
     * @param x -
     * [KO] 월드 X 좌표
     * [EN] World X coordinate
     * @param y -
     * [KO] 월드 Y 좌표
     * [EN] World Y coordinate
     * @param z -
     * [KO] 월드 Z 좌표
     * [EN] World Z coordinate
     * @param nowSec -
     * [KO] 기록 시간(초)
     * [EN] Recording timestamp in seconds
     * @param minVertexDistance -
     * [KO] 새 포인트를 기록하기 위한 최소 이동 거리
     * [EN] Minimum travel distance required to record a new point
     * @returns
     * [KO] 포인트 기록 성공 여부
     * [EN] Whether the point was recorded
     */
    pushPoint(x: number, y: number, z: number, nowSec: number, minVertexDistance: number): boolean {
        const max = this.#maxPoints;
        if (this.#count > 0) {
            const prevBase = this.#head * 3;
            const dx = x - this.#pointPositions[prevBase];
            const dy = y - this.#pointPositions[prevBase + 1];
            const dz = z - this.#pointPositions[prevBase + 2];
            const minSq = minVertexDistance * minVertexDistance;
            if (dx * dx + dy * dy + dz * dz < minSq) {
                return false;
            }
            this.#head = (this.#head + 1) % max;
        } else {
            this.#head = 0;
        }

        const base = this.#head * 3;
        this.#pointPositions[base] = x;
        this.#pointPositions[base + 1] = y;
        this.#pointPositions[base + 2] = z;
        this.#pointBirthTimes[this.#head] = nowSec;

        if (this.#count < max) {
            this.#count++;
        }
        return true;
    }

    /**
     * [KO] 활성 포인트들로부터 카메라 지향 또는 고정 축 리본 정점을 Zero-GC로 구축하고, GPU 업로드할 포인트 수를 반환합니다.
     * [EN] Builds camera-facing or fixed-axis ribbon vertices with Zero-GC and returns the point count to upload to GPU.
     *
     * @param nowSec -
     * [KO] 현재 시간(초)
     * [EN] Current time in seconds
     * @param lifetime -
     * [KO] 포인트 수명(초)
     * [EN] Point lifetime in seconds
     * @param startWidth -
     * [KO] 트레일 머리 폭
     * [EN] Width at the trail head
     * @param endWidth -
     * [KO] 트레일 꼬리 폭
     * [EN] Width at the trail tail
     * @param useCameraFacing -
     * [KO] 카메라 방향 빌보드 정렬 여부
     * [EN] Whether to orient the ribbon toward the camera
     * @param camX -
     * [KO] 카메라 월드 X 좌표
     * [EN] Camera world X coordinate
     * @param camY -
     * [KO] 카메라 월드 Y 좌표
     * [EN] Camera world Y coordinate
     * @param camZ -
     * [KO] 카메라 월드 Z 좌표
     * [EN] Camera world Z coordinate
     * @param upX -
     * [KO] 고정 축 모드 기준 벡터 X 성분
     * [EN] Fixed up axis vector X component
     * @param upY -
     * [KO] 고정 축 모드 기준 벡터 Y 성분
     * [EN] Fixed up axis vector Y component
     * @param upZ -
     * [KO] 고정 축 모드 기준 벡터 Z 성분
     * [EN] Fixed up axis vector Z component
     * @returns
     * [KO] GPU 버퍼로 업로드할 포인트 개수
     * [EN] Number of points to upload to the GPU buffer
     */
    buildVertices(
        nowSec: number,
        lifetime: number,
        startWidth: number,
        endWidth: number,
        useCameraFacing: boolean,
        camX: number,
        camY: number,
        camZ: number,
        upX: number,
        upY: number,
        upZ: number
    ): number {
        const activeCount = this.#count;
        if (activeCount < 2) {
            return 0;
        }

        const max = this.#maxPoints;
        const positions = this.#pointPositions;
        const birthTimes = this.#pointBirthTimes;
        const out = this.#vertexData;
        const invLife = lifetime > 1e-5 ? 1 / lifetime : 1;

        let lastSideX = 1;
        let lastSideY = 0;
        let lastSideZ = 0;
        let tailPx = 0;
        let tailPy = 0;
        let tailPz = 0;

        for (let i = 0; i < activeCount; i++) {
            const idx = (this.#head - i + max) % max;
            const pBase = idx * 3;
            const px = positions[pBase];
            const py = positions[pBase + 1];
            const pz = positions[pBase + 2];

            let tx = 0;
            let ty = 0;
            let tz = 0;
            if (i === 0) {
                const nextIdx = (this.#head - 1 + max) % max;
                const nBase = nextIdx * 3;
                tx = px - positions[nBase];
                ty = py - positions[nBase + 1];
                tz = pz - positions[nBase + 2];
            } else if (i === activeCount - 1) {
                const prevIdx = (this.#head - (i - 1) + max) % max;
                const prBase = prevIdx * 3;
                tx = positions[prBase] - px;
                ty = positions[prBase + 1] - py;
                tz = positions[prBase + 2] - pz;
            } else {
                const prevIdx = (this.#head - (i - 1) + max) % max;
                const nextIdx = (this.#head - (i + 1) + max) % max;
                const prBase = prevIdx * 3;
                const nBase = nextIdx * 3;
                tx = positions[prBase] - positions[nBase];
                ty = positions[prBase + 1] - positions[nBase + 1];
                tz = positions[prBase + 2] - positions[nBase + 2];
            }

            const tLenSq = tx * tx + ty * ty + tz * tz;
            if (tLenSq > 1e-10) {
                const invTLen = 1 / Math.sqrt(tLenSq);
                tx *= invTLen;
                ty *= invTLen;
                tz *= invTLen;
            } else {
                tx = 0;
                ty = 0;
                tz = 1;
            }

            let cx = upX;
            let cy = upY;
            let cz = upZ;
            if (useCameraFacing) {
                cx = camX - px;
                cy = camY - py;
                cz = camZ - pz;
                const cLenSq = cx * cx + cy * cy + cz * cz;
                if (cLenSq > 1e-10) {
                    const invCLen = 1 / Math.sqrt(cLenSq);
                    cx *= invCLen;
                    cy *= invCLen;
                    cz *= invCLen;
                } else {
                    cx = 0;
                    cy = 0;
                    cz = 1;
                }
            }

            let sx = ty * cz - tz * cy;
            let sy = tz * cx - tx * cz;
            let sz = tx * cy - ty * cx;
            const sLenSq = sx * sx + sy * sy + sz * sz;
            if (sLenSq > 1e-8) {
                const invSLen = 1 / Math.sqrt(sLenSq);
                sx *= invSLen;
                sy *= invSLen;
                sz *= invSLen;
                lastSideX = sx;
                lastSideY = sy;
                lastSideZ = sz;
            } else {
                sx = lastSideX;
                sy = lastSideY;
                sz = lastSideZ;
            }

            let nx = sy * tz - sz * ty;
            let ny = sz * tx - sx * tz;
            let nz = sx * ty - sy * tx;
            const nLenSq = nx * nx + ny * ny + nz * nz;
            if (nLenSq > 1e-8) {
                const invNLen = 1 / Math.sqrt(nLenSq);
                nx *= invNLen;
                ny *= invNLen;
                nz *= invNLen;
            } else {
                nx = 0;
                ny = 1;
                nz = 0;
            }

            let lifeRatio = (nowSec - birthTimes[idx]) * invLife;
            if (lifeRatio < 0) lifeRatio = 0;
            else if (lifeRatio > 1) lifeRatio = 1;

            const halfWidth = 0.5 * (startWidth + (endWidth - startWidth) * lifeRatio);
            const ox = sx * halfWidth;
            const oy = sy * halfWidth;
            const oz = sz * halfWidth;

            const vBase = i * FLOATS_PER_POINT;
            out[vBase] = px - ox;
            out[vBase + 1] = py - oy;
            out[vBase + 2] = pz - oz;
            out[vBase + 3] = nx;
            out[vBase + 4] = ny;
            out[vBase + 5] = nz;
            out[vBase + 6] = lifeRatio;
            out[vBase + 7] = 0;
            out[vBase + 8] = tx;
            out[vBase + 9] = ty;
            out[vBase + 10] = tz;
            out[vBase + 11] = 1;

            const rBase = vBase + FLOATS_PER_VERTEX;
            out[rBase] = px + ox;
            out[rBase + 1] = py + oy;
            out[rBase + 2] = pz + oz;
            out[rBase + 3] = nx;
            out[rBase + 4] = ny;
            out[rBase + 5] = nz;
            out[rBase + 6] = lifeRatio;
            out[rBase + 7] = 1;
            out[rBase + 8] = tx;
            out[rBase + 9] = ty;
            out[rBase + 10] = tz;
            out[rBase + 11] = 1;

            tailPx = px;
            tailPy = py;
            tailPz = pz;
        }

        const uploadCount = activeCount > this.#gpuDirtyEndCount ? activeCount : this.#gpuDirtyEndCount;
        for (let i = activeCount; i < uploadCount; i++) {
            const vBase = i * FLOATS_PER_POINT;
            out[vBase] = tailPx;
            out[vBase + 1] = tailPy;
            out[vBase + 2] = tailPz;
            out[vBase + 6] = 1;
            out[vBase + 7] = 0;

            const rBase = vBase + FLOATS_PER_VERTEX;
            out[rBase] = tailPx;
            out[rBase + 1] = tailPy;
            out[rBase + 2] = tailPz;
            out[rBase + 6] = 1;
            out[rBase + 7] = 1;
        }

        this.#gpuDirtyEndCount = activeCount;
        return uploadCount;
    }
}

Object.freeze(RibbonTrailRingBuffer);
export {FLOATS_PER_POINT};
export default RibbonTrailRingBuffer;
