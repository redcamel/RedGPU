import {vec3} from "gl-matrix";
import AABB from "../../bound/AABB";
import Ray from "../../math/Ray";
import {closestPointOnTriangle, distSqPointToAABB, triangleIntersectsAABB} from "./bvhMath";

const FLOATS_PER_NODE = 8; // 6 f32 (min/max) + 2 u32 (leftOrTriOffset, triCount) = 32 bytes
const BYTES_PER_NODE = FLOATS_PER_NODE * 4;
const MAX_DEPTH = 64;
const SAH_BINS = 8;
const DEFAULT_MAX_LEAF_TRIS = 6;

// 빌드 단계에서만 동기적으로 재사용되는 Binned SAH 작업 버퍼 (Zero-GC)
const g_binCount = new Int32Array(SAH_BINS);
const g_binMinX = new Float32Array(SAH_BINS);
const g_binMinY = new Float32Array(SAH_BINS);
const g_binMinZ = new Float32Array(SAH_BINS);
const g_binMaxX = new Float32Array(SAH_BINS);
const g_binMaxY = new Float32Array(SAH_BINS);
const g_binMaxZ = new Float32Array(SAH_BINS);
const g_leftArea = new Float32Array(SAH_BINS - 1);
const g_leftCount = new Int32Array(SAH_BINS - 1);
const g_tempClosestPoint = vec3.create();

/**
 * [KO] `GeometryBVH.shapecast()`의 경계 박스(`intersectsBounds`) 판정 결과 상수입니다.
 * [EN] Result constants for the `intersectsBounds` callback in `GeometryBVH.shapecast()`.
 * @category Geometry
 */
export const BVH_SHAPECAST_RESULT = Object.freeze({
    /**
     * [KO] 미교차 — 해당 노드와 하위 서브트리를 건너뜁니다.
     * [EN] Not intersected — skips this node and its subtree.
     */
    NOT_INTERSECTED: 0,
    /**
     * [KO] 경계 교차 — 자식 노드로 계속 탐색합니다.
     * [EN] Intersected — continues traversal into child nodes.
     */
    INTERSECTED: 1,
    /**
     * [KO] 완전 포함 — 하위 박스 검사를 생략하고 모든 리프 삼각형을 즉시 순회합니다.
     * [EN] Fully contained — skips child bounds tests and visits all descendant triangles directly.
     */
    CONTAINED: 2,
} as const);

/**
 * [KO] `BVH_SHAPECAST_RESULT`의 값 유니언 타입입니다.
 * [EN] Union type of `BVH_SHAPECAST_RESULT` values.
 * @category Geometry
 */
export type BVHShapecastResult = (typeof BVH_SHAPECAST_RESULT)[keyof typeof BVH_SHAPECAST_RESULT];

/**
 * [KO] `GeometryBVH.closestPointToPoint()`의 탐색 결과 인터페이스입니다.
 * [EN] Result interface returned by `GeometryBVH.closestPointToPoint()`.
 * @category Geometry
 */
export interface BVHClosestPointResult {
    /**
     * [KO] 지오메트리 로컬 공간 상의 메쉬 표면 최근접 좌표
     * [EN] Closest point on the mesh surface in geometry local space
     */
    point: vec3;
    /**
     * [KO] 기준점(`targetPoint`)과 최근접 표면 점 사이의 유클리드 거리
     * [EN] Euclidean distance between `targetPoint` and the closest surface point
     */
    distance: number;
    /**
     * [KO] 최근접 점이 속한 삼각형의 인덱스
     * [EN] Index of the triangle containing the closest point
     */
    faceIndex: number;
}

/**
 * [KO] `GeometryBVH` 생성 옵션 인터페이스입니다.
 * [EN] Options interface for constructing a `GeometryBVH`.
 * @category Geometry
 */
export interface GeometryBVHOptions {
    /**
     * [KO] 리프 노드당 최대 삼각형 개수 (기본값: `6`)
     * [EN] Maximum number of triangles per leaf node (default: `6`)
     */
    maxLeafTriangles?: number;
}

/**
 * [KO] 로컬 공간 지오메트리의 삼각형을 플랫 32바이트 `ArrayBuffer` 계층 바운딩 박스(BVH)로 분할해 레이캐스팅을 `O(N)`에서 `O(log N)`으로 가속하는 Zero-GC 공간 자료구조입니다.
 * [EN] Zero-GC local-space Bounding Volume Hierarchy stored in a flat 32-byte-per-node `ArrayBuffer`, accelerating raycasting from `O(N)` to `O(log N)`.
 *
 * ### Example
 * ```typescript
 * const bvh = mesh.geometry.computeBVH();
 * const closest = bvh?.closestPointToPoint([0, 1, 0]);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/interaction/mouseEvent/raycastingBVH/"></iframe>
 *
 * @see [MouseEvent (Raycasting BVH) example](/RedGPU/examples/3d/interaction/mouseEvent/raycastingBVH/)
 * @see [Closest Point BVH example](/RedGPU/examples/3d/interaction/closestPointBVH/)
 * @see [Collision BVH example](/RedGPU/examples/3d/interaction/collisionBVH/)
 * @category Geometry
 */
class GeometryBVH {
    #nodesBuffer: ArrayBuffer;
    #nodesF32: Float32Array;
    #nodesU32: Uint32Array;
    #triIndices: Uint32Array;
    #nodeCount: number;
    #triangleCount: number;
    #vertexData: Float32Array;
    #stride: number;
    #indexData: ArrayLike<number> | null;
    #stack: Int32Array = new Int32Array(MAX_DEPTH);
    #stackDist: Float32Array = new Float32Array(MAX_DEPTH);

    /**
     * [KO] `GeometryBVH` 인스턴스를 생성하고 Binned SAH 기반으로 트리를 구축합니다.
     * [EN] Creates a `GeometryBVH` instance and builds the hierarchy using Binned SAH.
     *
     * @param vertexData -
     * [KO] 인터리브 정점 데이터 버퍼 (`Float32Array`)
     * [EN] Interleaved vertex data buffer (`Float32Array`)
     * @param stride -
     * [KO] 정점 1개당 `float32` 요소 개수
     * [EN] Number of `float32` elements per vertex
     * @param indexData -
     * [KO] 삼각형 인덱스 데이터 배열 (비인덱스 지오메트리는 `null`)
     * [EN] Triangle index data array (`null` for non-indexed geometry)
     * @param vertexCount -
     * [KO] 총 정점 개수
     * [EN] Total vertex count
     * @param options -
     * [KO] BVH 구축 옵션 (`GeometryBVHOptions`, 선택)
     * [EN] Optional BVH build options (`GeometryBVHOptions`)
     */
    constructor(
        vertexData: Float32Array,
        stride: number,
        indexData: ArrayLike<number> | null,
        vertexCount: number,
        options?: GeometryBVHOptions
    ) {
        const rawCount = indexData ? indexData.length : vertexCount;
        const triCount = Math.floor(rawCount / 3);
        const maxLeafTris = Math.max(1, options?.maxLeafTriangles ?? DEFAULT_MAX_LEAF_TRIS);

        this.#vertexData = vertexData;
        this.#stride = stride;
        this.#indexData = indexData;
        this.#triangleCount = triCount;
        this.#triIndices = new Uint32Array(triCount);

        if (triCount === 0) {
            this.#nodesBuffer = new ArrayBuffer(0);
            this.#nodesF32 = new Float32Array(this.#nodesBuffer);
            this.#nodesU32 = new Uint32Array(this.#nodesBuffer);
            this.#nodeCount = 0;
            return;
        }

        // 삼각형별 AABB 및 Centroid 사전 계산 (빌드 1회용)
        const triMinX = new Float32Array(triCount);
        const triMinY = new Float32Array(triCount);
        const triMinZ = new Float32Array(triCount);
        const triMaxX = new Float32Array(triCount);
        const triMaxY = new Float32Array(triCount);
        const triMaxZ = new Float32Array(triCount);
        const centX = new Float32Array(triCount);
        const centY = new Float32Array(triCount);
        const centZ = new Float32Array(triCount);

        for (let t = 0; t < triCount; t++) {
            this.#triIndices[t] = t;
            const base = t * 3;
            const i0 = (indexData ? indexData[base] : base) * stride;
            const i1 = (indexData ? indexData[base + 1] : base + 1) * stride;
            const i2 = (indexData ? indexData[base + 2] : base + 2) * stride;

            const x0 = vertexData[i0];
            const y0 = vertexData[i0 + 1];
            const z0 = vertexData[i0 + 2];
            const x1 = vertexData[i1];
            const y1 = vertexData[i1 + 1];
            const z1 = vertexData[i1 + 2];
            const x2 = vertexData[i2];
            const y2 = vertexData[i2 + 1];
            const z2 = vertexData[i2 + 2];

            const minX = x0 < x1 ? (x0 < x2 ? x0 : x2) : (x1 < x2 ? x1 : x2);
            const minY = y0 < y1 ? (y0 < y2 ? y0 : y2) : (y1 < y2 ? y1 : y2);
            const minZ = z0 < z1 ? (z0 < z2 ? z0 : z2) : (z1 < z2 ? z1 : z2);
            const maxX = x0 > x1 ? (x0 > x2 ? x0 : x2) : (x1 > x2 ? x1 : x2);
            const maxY = y0 > y1 ? (y0 > y2 ? y0 : y2) : (y1 > y2 ? y1 : y2);
            const maxZ = z0 > z1 ? (z0 > z2 ? z0 : z2) : (z1 > z2 ? z1 : z2);

            triMinX[t] = minX;
            triMinY[t] = minY;
            triMinZ[t] = minZ;
            triMaxX[t] = maxX;
            triMaxY[t] = maxY;
            triMaxZ[t] = maxZ;

            centX[t] = (minX + maxX) * 0.5;
            centY[t] = (minY + maxY) * 0.5;
            centZ[t] = (minZ + maxZ) * 0.5;
        }

        const maxNodes = Math.max(1, triCount * 2 - 1);
        const tempBuffer = new ArrayBuffer(maxNodes * BYTES_PER_NODE);
        const tempF32 = new Float32Array(tempBuffer);
        const tempU32 = new Uint32Array(tempBuffer);
        const triIndices = this.#triIndices;

        let usedNodes = 0;

        const buildNode = (start: number, count: number, depth: number): number => {
            const nodeIdx = usedNodes++;
            const nodeOff = nodeIdx * FLOATS_PER_NODE;

            let bMinX = Infinity;
            let bMinY = Infinity;
            let bMinZ = Infinity;
            let bMaxX = -Infinity;
            let bMaxY = -Infinity;
            let bMaxZ = -Infinity;
            let cMinX = Infinity;
            let cMinY = Infinity;
            let cMinZ = Infinity;
            let cMaxX = -Infinity;
            let cMaxY = -Infinity;
            let cMaxZ = -Infinity;

            const end = start + count;
            for (let i = start; i < end; i++) {
                const t = triIndices[i];
                if (triMinX[t] < bMinX) bMinX = triMinX[t];
                if (triMinY[t] < bMinY) bMinY = triMinY[t];
                if (triMinZ[t] < bMinZ) bMinZ = triMinZ[t];
                if (triMaxX[t] > bMaxX) bMaxX = triMaxX[t];
                if (triMaxY[t] > bMaxY) bMaxY = triMaxY[t];
                if (triMaxZ[t] > bMaxZ) bMaxZ = triMaxZ[t];

                const cx = centX[t];
                const cy = centY[t];
                const cz = centZ[t];
                if (cx < cMinX) cMinX = cx;
                if (cy < cMinY) cMinY = cy;
                if (cz < cMinZ) cMinZ = cz;
                if (cx > cMaxX) cMaxX = cx;
                if (cy > cMaxY) cMaxY = cy;
                if (cz > cMaxZ) cMaxZ = cz;
            }

            tempF32[nodeOff] = bMinX;
            tempF32[nodeOff + 1] = bMinY;
            tempF32[nodeOff + 2] = bMinZ;
            tempF32[nodeOff + 3] = bMaxX;
            tempF32[nodeOff + 4] = bMaxY;
            tempF32[nodeOff + 5] = bMaxZ;

            const extX = cMaxX - cMinX;
            const extY = cMaxY - cMinY;
            const extZ = cMaxZ - cMinZ;
            const maxExt = extX > extY ? (extX > extZ ? extX : extZ) : (extY > extZ ? extY : extZ);

            // 리프 종료 조건: 삼각형 수 이하, 최대 깊이 도달, 또는 모든 중심점이 동일(퇴화)
            if (count <= maxLeafTris || depth >= MAX_DEPTH - 1 || maxExt < 1e-6) {
                tempU32[nodeOff + 6] = start;
                tempU32[nodeOff + 7] = count;
                return nodeIdx;
            }

            // Binned SAH (8-Bin, 3축 평가)
            let bestAxis = -1;
            let bestSplitPos = 0;
            let bestCost = Infinity;

            for (let axis = 0; axis < 3; axis++) {
                const cMin = axis === 0 ? cMinX : (axis === 1 ? cMinY : cMinZ);
                const cMax = axis === 0 ? cMaxX : (axis === 1 ? cMaxY : cMaxZ);
                const extent = cMax - cMin;
                if (extent < 1e-6) continue;

                const cents = axis === 0 ? centX : (axis === 1 ? centY : centZ);
                const invExtent = SAH_BINS / extent;

                for (let b = 0; b < SAH_BINS; b++) {
                    g_binCount[b] = 0;
                    g_binMinX[b] = Infinity;
                    g_binMinY[b] = Infinity;
                    g_binMinZ[b] = Infinity;
                    g_binMaxX[b] = -Infinity;
                    g_binMaxY[b] = -Infinity;
                    g_binMaxZ[b] = -Infinity;
                }

                for (let i = start; i < end; i++) {
                    const t = triIndices[i];
                    let bin = ((cents[t] - cMin) * invExtent) | 0;
                    if (bin >= SAH_BINS) bin = SAH_BINS - 1;
                    else if (bin < 0) bin = 0;
                    g_binCount[bin]++;
                    if (triMinX[t] < g_binMinX[bin]) g_binMinX[bin] = triMinX[t];
                    if (triMinY[t] < g_binMinY[bin]) g_binMinY[bin] = triMinY[t];
                    if (triMinZ[t] < g_binMinZ[bin]) g_binMinZ[bin] = triMinZ[t];
                    if (triMaxX[t] > g_binMaxX[bin]) g_binMaxX[bin] = triMaxX[t];
                    if (triMaxY[t] > g_binMaxY[bin]) g_binMaxY[bin] = triMaxY[t];
                    if (triMaxZ[t] > g_binMaxZ[bin]) g_binMaxZ[bin] = triMaxZ[t];
                }

                // 좌 -> 우 누적 표면적
                let lMinX = Infinity, lMinY = Infinity, lMinZ = Infinity;
                let lMaxX = -Infinity, lMaxY = -Infinity, lMaxZ = -Infinity;
                let lSum = 0;
                for (let b = 0; b < SAH_BINS - 1; b++) {
                    lSum += g_binCount[b];
                    g_leftCount[b] = lSum;
                    if (g_binCount[b] > 0) {
                        if (g_binMinX[b] < lMinX) lMinX = g_binMinX[b];
                        if (g_binMinY[b] < lMinY) lMinY = g_binMinY[b];
                        if (g_binMinZ[b] < lMinZ) lMinZ = g_binMinZ[b];
                        if (g_binMaxX[b] > lMaxX) lMaxX = g_binMaxX[b];
                        if (g_binMaxY[b] > lMaxY) lMaxY = g_binMaxY[b];
                        if (g_binMaxZ[b] > lMaxZ) lMaxZ = g_binMaxZ[b];
                    }
                    if (lSum > 0) {
                        const dx = lMaxX - lMinX;
                        const dy = lMaxY - lMinY;
                        const dz = lMaxZ - lMinZ;
                        g_leftArea[b] = dx * dy + dy * dz + dz * dx;
                    } else {
                        g_leftArea[b] = 0;
                    }
                }

                // 우 -> 좌 누적 표면적 + SAH 비용 평가
                let rMinX = Infinity, rMinY = Infinity, rMinZ = Infinity;
                let rMaxX = -Infinity, rMaxY = -Infinity, rMaxZ = -Infinity;
                let rSum = 0;
                const binWidth = extent / SAH_BINS;
                for (let b = SAH_BINS - 1; b > 0; b--) {
                    rSum += g_binCount[b];
                    if (g_binCount[b] > 0) {
                        if (g_binMinX[b] < rMinX) rMinX = g_binMinX[b];
                        if (g_binMinY[b] < rMinY) rMinY = g_binMinY[b];
                        if (g_binMinZ[b] < rMinZ) rMinZ = g_binMinZ[b];
                        if (g_binMaxX[b] > rMaxX) rMaxX = g_binMaxX[b];
                        if (g_binMaxY[b] > rMaxY) rMaxY = g_binMaxY[b];
                        if (g_binMaxZ[b] > rMaxZ) rMaxZ = g_binMaxZ[b];
                    }
                    const lCnt = g_leftCount[b - 1];
                    if (lCnt > 0 && rSum > 0) {
                        const dx = rMaxX - rMinX;
                        const dy = rMaxY - rMinY;
                        const dz = rMaxZ - rMinZ;
                        const rArea = dx * dy + dy * dz + dz * dx;
                        const cost = g_leftArea[b - 1] * lCnt + rArea * rSum;
                        if (cost < bestCost) {
                            bestCost = cost;
                            bestAxis = axis;
                            bestSplitPos = cMin + b * binWidth;
                        }
                    }
                }
            }

            // In-Place 파티셔닝
            let mid = start;
            if (bestAxis !== -1) {
                const cents = bestAxis === 0 ? centX : (bestAxis === 1 ? centY : centZ);
                let left = start;
                let right = end - 1;
                while (left <= right) {
                    if (cents[triIndices[left]] < bestSplitPos) {
                        left++;
                    } else {
                        const tmp = triIndices[left];
                        triIndices[left] = triIndices[right];
                        triIndices[right] = tmp;
                        right--;
                    }
                }
                mid = left;
            }

            const leftCount = mid - start;
            if (leftCount === 0 || leftCount === count) {
                // SAH 분할 실패 시 강제 이등분으로 무한 재귀 방지
                mid = start + (count >>> 1);
            }

            // 좌측 자식은 항상 nodeIdx + 1 위치에 배치
            buildNode(start, mid - start, depth + 1);
            const rightChildIdx = buildNode(mid, end - mid, depth + 1);

            tempU32[nodeOff + 6] = rightChildIdx;
            tempU32[nodeOff + 7] = 0; // 내부 노드 표시
            return nodeIdx;
        };

        buildNode(0, triCount, 0);

        // 실제 사용된 노드 수만큼 버퍼 Trim (메모리 절감)
        this.#nodeCount = usedNodes;
        this.#nodesBuffer = tempBuffer.slice(0, usedNodes * BYTES_PER_NODE);
        this.#nodesF32 = new Float32Array(this.#nodesBuffer);
        this.#nodesU32 = new Uint32Array(this.#nodesBuffer);
    }

    /**
     * [KO] BVH에 포함된 총 노드 개수를 반환합니다.
     * [EN] Returns the total number of nodes in this BVH.
     */
    get nodeCount(): number {
        return this.#nodeCount;
    }

    /**
     * [KO] BVH에 색인된 총 삼각형 개수를 반환합니다.
     * [EN] Returns the total number of indexed triangles in this BVH.
     */
    get triangleCount(): number {
        return this.#triangleCount;
    }

    /**
     * [KO] BVH가 점유 중인 CPU 메모리 크기(Bytes)를 반환합니다.
     * [EN] Returns the CPU memory footprint of this BVH in bytes.
     */
    get byteLength(): number {
        return this.#nodesBuffer.byteLength + this.#triIndices.byteLength + this.#stack.byteLength + this.#stackDist.byteLength;
    }

    /**
     * [KO] 플랫 32B 노드 `ArrayBuffer`를 반환합니다. (추후 GPU Storage Buffer 업로드 확장용)
     * [EN] Returns the flat 32-byte-per-node `ArrayBuffer` (reusable for future GPU Storage Buffer upload).
     */
    get nodesBuffer(): ArrayBuffer {
        return this.#nodesBuffer;
    }

    /**
     * [KO] BVH 구축에 사용된 정점 데이터(`Float32Array`) 참조를 반환합니다.
     * [EN] Returns a reference to the vertex data (`Float32Array`) used to build this BVH.
     */
    get vertexData(): Float32Array {
        return this.#vertexData;
    }

    /**
     * [KO] 정점 1개당 `float32` 요소 수(Stride)를 반환합니다.
     * [EN] Returns the number of `float32` elements per vertex (stride).
     */
    get stride(): number {
        return this.#stride;
    }

    /**
     * [KO] BVH 구축에 사용된 인덱스 데이터 참조를 반환합니다. (비인덱스 지오메트리는 `null`)
     * [EN] Returns a reference to the index data used to build this BVH (`null` for non-indexed geometry).
     */
    get indexData(): ArrayLike<number> | null {
        return this.#indexData;
    }

    /**
     * [KO] 로컬 공간 광선(`localRay`)으로 BVH를 Zero-GC 비재귀 순회하며 후보 삼각형 인덱스를 콜백으로 전달합니다.
     * [EN] Traverses the BVH iteratively (Zero-GC) with a local-space ray and invokes the callback for candidate triangles.
     *
     * @param localRay -
     * [KO] 지오메트리 로컬 공간으로 변환된 광선
     * [EN] Ray transformed into geometry local space
     * @param onTriangle -
     * [KO] 후보 삼각형 인덱스(`triIndex`)를 받아 교차 시 양수 `localT`, 미교차 시 `-1`을 반환하는 콜백
     * [EN] Callback receiving `triIndex`; returns positive `localT` on hit or `-1` on miss
     * @param firstHitOnly -
     * [KO] `true`이면 가장 가까운 1건만 탐색하며 `maxT`를 즉시 축소해 먼 서브트리를 가지치기합니다.
     * [EN] If `true`, shrinks `maxT` on hit to prune farther subtrees and find only the closest hit.
     */
    raycast(
        localRay: Ray,
        onTriangle: (triIndex: number) => number,
        firstHitOnly: boolean = false
    ): void {
        if (this.#nodeCount === 0) return;

        const ox = localRay.origin[0];
        const oy = localRay.origin[1];
        const oz = localRay.origin[2];
        const dx = localRay.direction[0];
        const dy = localRay.direction[1];
        const dz = localRay.direction[2];

        const invX = Math.abs(dx) > 1e-12 ? 1.0 / dx : 0;
        const invY = Math.abs(dy) > 1e-12 ? 1.0 / dy : 0;
        const invZ = Math.abs(dz) > 1e-12 ? 1.0 / dz : 0;

        const nodesF32 = this.#nodesF32;
        const nodesU32 = this.#nodesU32;
        const triIndices = this.#triIndices;
        const stack = this.#stack;
        const stackDist = this.#stackDist;

        let maxT = Infinity;

        // 루트 박스 사전 교차 검사
        const rootT = intersectNodeAABB(nodesF32, 0, ox, oy, oz, invX, invY, invZ, maxT);
        if (rootT === Infinity) {
            return;
        }

        let sp = 0;
        stack[sp] = 0;
        stackDist[sp] = rootT;
        sp++;

        while (sp > 0) {
            sp--;
            if (firstHitOnly && stackDist[sp] > maxT + 1e-5) {
                continue;
            }
            const nodeIdx = stack[sp];
            const nodeOff = nodeIdx * FLOATS_PER_NODE;
            const triCount = nodesU32[nodeOff + 7];

            if (triCount > 0) {
                const triStart = nodesU32[nodeOff + 6];
                const triEnd = triStart + triCount;
                for (let i = triStart; i < triEnd; i++) {
                    const hitT = onTriangle(triIndices[i]);
                    if (firstHitOnly && hitT > 0 && hitT < maxT) {
                        maxT = hitT;
                    }
                }
            } else {
                const leftIdx = nodeIdx + 1;
                const rightIdx = nodesU32[nodeOff + 6];

                const leftT = intersectNodeAABB(
                    nodesF32,
                    leftIdx * FLOATS_PER_NODE,
                    ox, oy, oz, invX, invY, invZ, maxT
                );
                const rightT = intersectNodeAABB(
                    nodesF32,
                    rightIdx * FLOATS_PER_NODE,
                    ox, oy, oz, invX, invY, invZ, maxT
                );

                if (leftT < Infinity && rightT < Infinity) {
                    // 근거리 자식을 나중에 push -> 먼저 pop하여 가지치기 효율 극대화
                    if (leftT < rightT) {
                        stack[sp] = rightIdx;
                        stackDist[sp] = rightT;
                        sp++;
                        stack[sp] = leftIdx;
                        stackDist[sp] = leftT;
                        sp++;
                    } else {
                        stack[sp] = leftIdx;
                        stackDist[sp] = leftT;
                        sp++;
                        stack[sp] = rightIdx;
                        stackDist[sp] = rightT;
                        sp++;
                    }
                } else if (leftT < Infinity) {
                    stack[sp] = leftIdx;
                    stackDist[sp] = leftT;
                    sp++;
                } else if (rightT < Infinity) {
                    stack[sp] = rightIdx;
                    stackDist[sp] = rightT;
                    sp++;
                }
            }
        }
    }

    /**
     * [KO] 로컬 공간에서 임의의 도형(구체·박스·프러스텀·브러시 등)으로 BVH를 Zero-GC 비재귀 순회합니다.
     * [EN] Traverses the BVH iteratively (Zero-GC) in local space for arbitrary shapes (sphere, box, frustum, brush, etc.).
     *
     * @param intersectsBounds -
     * [KO] 노드의 로컬 AABB와 리프 여부를 받아 `BVH_SHAPECAST_RESULT` (`NOT_INTERSECTED` / `INTERSECTED` / `CONTAINED`) 또는 `boolean`을 반환하는 콜백
     * [EN] Callback receiving the node's local AABB and leaf flag; returns `BVH_SHAPECAST_RESULT` or `boolean`
     * @param intersectsTriangle -
     * [KO] 리프 삼각형 인덱스(`triIndex`)와 정점 인덱스(`i0, i1, i2`)를 받아 조기 종료 시 `true`를 반환하는 콜백
     * [EN] Callback receiving triangle index (`triIndex`) and vertex indices (`i0, i1, i2`); return `true` to terminate traversal early
     * @returns
     * [KO] `intersectsTriangle`이 `true`를 반환하여 조기 종료되었으면 `true`, 아니면 `false`
     * [EN] `true` if terminated early by `intersectsTriangle`, otherwise `false`
     */
    shapecast(
        intersectsBounds: (
            minX: number, minY: number, minZ: number,
            maxX: number, maxY: number, maxZ: number,
            isLeaf: boolean
        ) => BVHShapecastResult | boolean,
        intersectsTriangle: (triIndex: number, i0: number, i1: number, i2: number) => boolean
    ): boolean {
        if (this.#nodeCount === 0) return false;

        const nodesF32 = this.#nodesF32;
        const nodesU32 = this.#nodesU32;
        const triIndices = this.#triIndices;
        const indexData = this.#indexData;
        const stack = this.#stack;

        const rootIsLeaf = nodesU32[7] > 0;
        const rootRes = intersectsBounds(
            nodesF32[0], nodesF32[1], nodesF32[2],
            nodesF32[3], nodesF32[4], nodesF32[5],
            rootIsLeaf
        );
        if (!rootRes) return false;

        let sp = 0;
        stack[sp++] = rootRes === BVH_SHAPECAST_RESULT.CONTAINED ? ~0 : 0;

        while (sp > 0) {
            const raw = stack[--sp];
            const isContained = raw < 0;
            const nodeIdx = isContained ? ~raw : raw;
            const nodeOff = nodeIdx * FLOATS_PER_NODE;
            const triCount = nodesU32[nodeOff + 7];

            if (triCount > 0) {
                const triStart = nodesU32[nodeOff + 6];
                const triEnd = triStart + triCount;
                for (let i = triStart; i < triEnd; i++) {
                    const triIndex = triIndices[i];
                    const base = triIndex * 3;
                    const i0 = indexData ? indexData[base] : base;
                    const i1 = indexData ? indexData[base + 1] : base + 1;
                    const i2 = indexData ? indexData[base + 2] : base + 2;
                    if (intersectsTriangle(triIndex, i0, i1, i2)) {
                        return true;
                    }
                }
            } else {
                const leftIdx = nodeIdx + 1;
                const rightIdx = nodesU32[nodeOff + 6];

                if (isContained) {
                    stack[sp++] = ~rightIdx;
                    stack[sp++] = ~leftIdx;
                } else {
                    const rightOff = rightIdx * FLOATS_PER_NODE;
                    const rightRes = intersectsBounds(
                        nodesF32[rightOff], nodesF32[rightOff + 1], nodesF32[rightOff + 2],
                        nodesF32[rightOff + 3], nodesF32[rightOff + 4], nodesF32[rightOff + 5],
                        nodesU32[rightOff + 7] > 0
                    );
                    if (rightRes === BVH_SHAPECAST_RESULT.CONTAINED) {
                        stack[sp++] = ~rightIdx;
                    } else if (rightRes) {
                        stack[sp++] = rightIdx;
                    }

                    const leftOff = leftIdx * FLOATS_PER_NODE;
                    const leftRes = intersectsBounds(
                        nodesF32[leftOff], nodesF32[leftOff + 1], nodesF32[leftOff + 2],
                        nodesF32[leftOff + 3], nodesF32[leftOff + 4], nodesF32[leftOff + 5],
                        nodesU32[leftOff + 7] > 0
                    );
                    if (leftRes === BVH_SHAPECAST_RESULT.CONTAINED) {
                        stack[sp++] = ~leftIdx;
                    } else if (leftRes) {
                        stack[sp++] = leftIdx;
                    }
                }
            }
        }

        return false;
    }

    /**
     * [KO] 로컬 공간 좌표(`targetPoint`)에서 메쉬 표면 위 가장 가까운 점·거리·면 인덱스를 Branch-and-Bound로 탐색합니다.
     * [EN] Finds the closest point, distance, and triangle index on the mesh surface to a local-space `targetPoint` using Branch-and-Bound.
     *
     * @param targetPoint -
     * [KO] 지오메트리 로컬 공간 기준 질의 좌표
     * [EN] Query point in geometry local space
     * @param outResult -
     * [KO] 결과를 인플레이스 기록할 재사용 객체 (전달 시 Zero-GC)
     * [EN] Optional reusable result object written in-place (Zero-GC when provided)
     * @param maxDistance -
     * [KO] 탐색 최대 거리 상한 (기본값: `Infinity`). 이 거리보다 먼 서브트리는 즉시 가지치기합니다.
     * [EN] Maximum search distance threshold (default: `Infinity`). Subtrees farther than this are pruned immediately.
     * @returns
     * [KO] 최근접 표면 점 결과 객체, 또는 `maxDistance` 이내 후보가 없으면 `null`
     * [EN] Closest surface point result, or `null` if no triangle lies within `maxDistance`
     */
    closestPointToPoint(
        targetPoint: vec3 | [number, number, number],
        outResult?: BVHClosestPointResult,
        maxDistance: number = Infinity
    ): BVHClosestPointResult | null {
        if (this.#nodeCount === 0 || maxDistance < 0) return null;

        const px = targetPoint[0];
        const py = targetPoint[1];
        const pz = targetPoint[2];

        const nodesF32 = this.#nodesF32;
        const nodesU32 = this.#nodesU32;
        const triIndices = this.#triIndices;
        const vertexData = this.#vertexData;
        const stride = this.#stride;
        const indexData = this.#indexData;
        const stack = this.#stack;
        const stackDist = this.#stackDist;

        let bestDistSq = maxDistance === Infinity ? Infinity : maxDistance * maxDistance;

        const rootDistSq = distSqPointToAABB(
            px, py, pz,
            nodesF32[0], nodesF32[1], nodesF32[2],
            nodesF32[3], nodesF32[4], nodesF32[5]
        );
        if (rootDistSq > bestDistSq) return null;

        let bestFaceIndex = -1;
        let bestX = 0;
        let bestY = 0;
        let bestZ = 0;

        let sp = 0;
        stack[sp] = 0;
        stackDist[sp] = rootDistSq;
        sp++;

        while (sp > 0) {
            sp--;
            const nodeDistSq = stackDist[sp];
            if (bestFaceIndex !== -1 ? nodeDistSq >= bestDistSq : nodeDistSq > bestDistSq) {
                continue;
            }

            const nodeIdx = stack[sp];
            const nodeOff = nodeIdx * FLOATS_PER_NODE;
            const triCount = nodesU32[nodeOff + 7];

            if (triCount > 0) {
                const triStart = nodesU32[nodeOff + 6];
                const triEnd = triStart + triCount;
                for (let i = triStart; i < triEnd; i++) {
                    const triIndex = triIndices[i];
                    const base = triIndex * 3;
                    const o0 = (indexData ? indexData[base] : base) * stride;
                    const o1 = (indexData ? indexData[base + 1] : base + 1) * stride;
                    const o2 = (indexData ? indexData[base + 2] : base + 2) * stride;

                    const distSq = closestPointOnTriangle(
                        px, py, pz,
                        vertexData[o0], vertexData[o0 + 1], vertexData[o0 + 2],
                        vertexData[o1], vertexData[o1 + 1], vertexData[o1 + 2],
                        vertexData[o2], vertexData[o2 + 1], vertexData[o2 + 2],
                        g_tempClosestPoint
                    );

                    if (distSq < bestDistSq || (bestFaceIndex === -1 && distSq <= bestDistSq)) {
                        bestDistSq = distSq;
                        bestX = g_tempClosestPoint[0];
                        bestY = g_tempClosestPoint[1];
                        bestZ = g_tempClosestPoint[2];
                        bestFaceIndex = triIndex;
                    }
                }
            } else {
                const leftIdx = nodeIdx + 1;
                const rightIdx = nodesU32[nodeOff + 6];
                const leftOff = leftIdx * FLOATS_PER_NODE;
                const rightOff = rightIdx * FLOATS_PER_NODE;

                const leftDistSq = distSqPointToAABB(
                    px, py, pz,
                    nodesF32[leftOff], nodesF32[leftOff + 1], nodesF32[leftOff + 2],
                    nodesF32[leftOff + 3], nodesF32[leftOff + 4], nodesF32[leftOff + 5]
                );
                const rightDistSq = distSqPointToAABB(
                    px, py, pz,
                    nodesF32[rightOff], nodesF32[rightOff + 1], nodesF32[rightOff + 2],
                    nodesF32[rightOff + 3], nodesF32[rightOff + 4], nodesF32[rightOff + 5]
                );

                const checkLeft = bestFaceIndex !== -1 ? leftDistSq < bestDistSq : leftDistSq <= bestDistSq;
                const checkRight = bestFaceIndex !== -1 ? rightDistSq < bestDistSq : rightDistSq <= bestDistSq;

                if (checkLeft && checkRight) {
                    // 가까운 자식을 나중에 push -> 먼저 pop하여 bestDistSq를 빠르게 축소
                    if (leftDistSq < rightDistSq) {
                        stack[sp] = rightIdx;
                        stackDist[sp] = rightDistSq;
                        sp++;
                        stack[sp] = leftIdx;
                        stackDist[sp] = leftDistSq;
                        sp++;
                    } else {
                        stack[sp] = leftIdx;
                        stackDist[sp] = leftDistSq;
                        sp++;
                        stack[sp] = rightIdx;
                        stackDist[sp] = rightDistSq;
                        sp++;
                    }
                } else if (checkLeft) {
                    stack[sp] = leftIdx;
                    stackDist[sp] = leftDistSq;
                    sp++;
                } else if (checkRight) {
                    stack[sp] = rightIdx;
                    stackDist[sp] = rightDistSq;
                    sp++;
                }
            }
        }

        if (bestFaceIndex === -1) return null;

        const distance = Math.sqrt(bestDistSq);
        if (outResult) {
            vec3.set(outResult.point, bestX, bestY, bestZ);
            outResult.distance = distance;
            outResult.faceIndex = bestFaceIndex;
            return outResult;
        }
        return {
            point: vec3.fromValues(bestX, bestY, bestZ),
            distance,
            faceIndex: bestFaceIndex,
        };
    }

    /**
     * [KO] 로컬 공간 구체(`center`, `radius`)와 메쉬 삼각형의 정밀 교차 여부를 Zero-GC로 판정합니다.
     * [EN] Tests whether a local-space sphere (`center`, `radius`) intersects any triangle in this BVH (Zero-GC).
     *
     * @param center -
     * [KO] 지오메트리 로컬 공간 기준 구체 중심 좌표
     * [EN] Sphere center in geometry local space
     * @param radius -
     * [KO] 구체 반지름 (`0` 이상)
     * [EN] Sphere radius (`>= 0`)
     * @returns
     * [KO] 1개 이상의 삼각형과 교차하면 `true`, 아니면 `false`
     * [EN] `true` if intersecting at least one triangle, otherwise `false`
     */
    intersectsSphere(center: vec3 | [number, number, number], radius: number): boolean {
        if (this.#nodeCount === 0 || !(radius >= 0)) return false;

        const cx = center[0];
        const cy = center[1];
        const cz = center[2];
        const radiusSq = radius * radius;

        const nodesF32 = this.#nodesF32;
        const nodesU32 = this.#nodesU32;
        const triIndices = this.#triIndices;
        const vertexData = this.#vertexData;
        const stride = this.#stride;
        const indexData = this.#indexData;
        const stack = this.#stack;

        if (distSqPointToAABB(cx, cy, cz, nodesF32[0], nodesF32[1], nodesF32[2], nodesF32[3], nodesF32[4], nodesF32[5]) > radiusSq) {
            return false;
        }

        let sp = 0;
        stack[sp++] = 0;

        while (sp > 0) {
            const nodeIdx = stack[--sp];
            const nodeOff = nodeIdx * FLOATS_PER_NODE;
            const triCount = nodesU32[nodeOff + 7];

            if (triCount > 0) {
                const triStart = nodesU32[nodeOff + 6];
                const triEnd = triStart + triCount;
                for (let i = triStart; i < triEnd; i++) {
                    const triIndex = triIndices[i];
                    const base = triIndex * 3;
                    const o0 = (indexData ? indexData[base] : base) * stride;
                    const o1 = (indexData ? indexData[base + 1] : base + 1) * stride;
                    const o2 = (indexData ? indexData[base + 2] : base + 2) * stride;

                    const distSq = closestPointOnTriangle(
                        cx, cy, cz,
                        vertexData[o0], vertexData[o0 + 1], vertexData[o0 + 2],
                        vertexData[o1], vertexData[o1 + 1], vertexData[o1 + 2],
                        vertexData[o2], vertexData[o2 + 1], vertexData[o2 + 2],
                        g_tempClosestPoint
                    );
                    if (distSq <= radiusSq) {
                        return true;
                    }
                }
            } else {
                const leftIdx = nodeIdx + 1;
                const rightIdx = nodesU32[nodeOff + 6];
                const rightOff = rightIdx * FLOATS_PER_NODE;
                const leftOff = leftIdx * FLOATS_PER_NODE;

                if (distSqPointToAABB(
                    cx, cy, cz,
                    nodesF32[rightOff], nodesF32[rightOff + 1], nodesF32[rightOff + 2],
                    nodesF32[rightOff + 3], nodesF32[rightOff + 4], nodesF32[rightOff + 5]
                ) <= radiusSq) {
                    stack[sp++] = rightIdx;
                }

                if (distSqPointToAABB(
                    cx, cy, cz,
                    nodesF32[leftOff], nodesF32[leftOff + 1], nodesF32[leftOff + 2],
                    nodesF32[leftOff + 3], nodesF32[leftOff + 4], nodesF32[leftOff + 5]
                ) <= radiusSq) {
                    stack[sp++] = leftIdx;
                }
            }
        }

        return false;
    }

    /**
     * [KO] 로컬 공간 `AABB`와 메쉬 삼각형의 정밀 교차 여부를 Akenine-Möller 13-축 SAT로 Zero-GC 판정합니다.
     * [EN] Tests whether a local-space `AABB` intersects any triangle in this BVH using 13-axis SAT (Zero-GC).
     *
     * @param aabb -
     * [KO] 지오메트리 로컬 공간 기준 질의 `AABB`
     * [EN] Query `AABB` in geometry local space
     * @returns
     * [KO] 1개 이상의 삼각형과 교차하면 `true`, 아니면 `false`
     * [EN] `true` if intersecting at least one triangle, otherwise `false`
     */
    intersectsBox(aabb: AABB): boolean {
        const bMinX = aabb.minX;
        const bMaxX = aabb.maxX;
        const bMinY = aabb.minY;
        const bMaxY = aabb.maxY;
        const bMinZ = aabb.minZ;
        const bMaxZ = aabb.maxZ;
        if (this.#nodeCount === 0 || !(bMinX <= bMaxX && bMinY <= bMaxY && bMinZ <= bMaxZ)) {
            return false;
        }

        const nodesF32 = this.#nodesF32;
        const nodesU32 = this.#nodesU32;
        const triIndices = this.#triIndices;
        const vertexData = this.#vertexData;
        const stride = this.#stride;
        const indexData = this.#indexData;
        const stack = this.#stack;

        if (
            nodesF32[0] > bMaxX || nodesF32[3] < bMinX ||
            nodesF32[1] > bMaxY || nodesF32[4] < bMinY ||
            nodesF32[2] > bMaxZ || nodesF32[5] < bMinZ
        ) {
            return false;
        }

        const bcx = aabb.centerX;
        const bcy = aabb.centerY;
        const bcz = aabb.centerZ;
        const hx = aabb.xSize * 0.5;
        const hy = aabb.ySize * 0.5;
        const hz = aabb.zSize * 0.5;

        let sp = 0;
        stack[sp++] = 0;

        while (sp > 0) {
            const nodeIdx = stack[--sp];
            const nodeOff = nodeIdx * FLOATS_PER_NODE;
            const triCount = nodesU32[nodeOff + 7];

            if (triCount > 0) {
                const triStart = nodesU32[nodeOff + 6];
                const triEnd = triStart + triCount;
                for (let i = triStart; i < triEnd; i++) {
                    const triIndex = triIndices[i];
                    const base = triIndex * 3;
                    const o0 = (indexData ? indexData[base] : base) * stride;
                    const o1 = (indexData ? indexData[base + 1] : base + 1) * stride;
                    const o2 = (indexData ? indexData[base + 2] : base + 2) * stride;

                    if (triangleIntersectsAABB(
                        bcx, bcy, bcz, hx, hy, hz,
                        vertexData[o0], vertexData[o0 + 1], vertexData[o0 + 2],
                        vertexData[o1], vertexData[o1 + 1], vertexData[o1 + 2],
                        vertexData[o2], vertexData[o2 + 1], vertexData[o2 + 2]
                    )) {
                        return true;
                    }
                }
            } else {
                const leftIdx = nodeIdx + 1;
                const rightIdx = nodesU32[nodeOff + 6];
                const rightOff = rightIdx * FLOATS_PER_NODE;
                const leftOff = leftIdx * FLOATS_PER_NODE;

                if (
                    nodesF32[rightOff] <= bMaxX && nodesF32[rightOff + 3] >= bMinX &&
                    nodesF32[rightOff + 1] <= bMaxY && nodesF32[rightOff + 4] >= bMinY &&
                    nodesF32[rightOff + 2] <= bMaxZ && nodesF32[rightOff + 5] >= bMinZ
                ) {
                    stack[sp++] = rightIdx;
                }

                if (
                    nodesF32[leftOff] <= bMaxX && nodesF32[leftOff + 3] >= bMinX &&
                    nodesF32[leftOff + 1] <= bMaxY && nodesF32[leftOff + 4] >= bMinY &&
                    nodesF32[leftOff + 2] <= bMaxZ && nodesF32[leftOff + 5] >= bMinZ
                ) {
                    stack[sp++] = leftIdx;
                }
            }
        }

        return false;
    }
}

/**
 * [KO] NaN-Safe Slab Method로 광선과 BVH 노드 AABB의 교차를 판정합니다.
 * [EN] Tests intersection between a ray and a BVH node AABB using the NaN-safe slab method.
 *
 * @param nodesF32 -
 * [KO] 플랫 BVH 노드 `Float32Array` 뷰
 * [EN] Flat BVH node `Float32Array` view
 * @param off -
 * [KO] 대상 노드의 `Float32Array` 시작 오프셋
 * [EN] Starting `Float32Array` offset of the target node
 * @param ox -
 * [KO] 광선 원점 X 좌표
 * [EN] Ray origin X coordinate
 * @param oy -
 * [KO] 광선 원점 Y 좌표
 * [EN] Ray origin Y coordinate
 * @param oz -
 * [KO] 광선 원점 Z 좌표
 * [EN] Ray origin Z coordinate
 * @param invX -
 * [KO] 광선 방향 X 성분의 역수 (`0`이면 축 평행)
 * [EN] Reciprocal of ray direction X (`0` if parallel to axis)
 * @param invY -
 * [KO] 광선 방향 Y 성분의 역수 (`0`이면 축 평행)
 * [EN] Reciprocal of ray direction Y (`0` if parallel to axis)
 * @param invZ -
 * [KO] 광선 방향 Z 성분의 역수 (`0`이면 축 평행)
 * [EN] Reciprocal of ray direction Z (`0` if parallel to axis)
 * @param maxT -
 * [KO] 허용 최대 교차 거리 상한
 * [EN] Maximum intersection distance threshold
 * @returns
 * [KO] 교차 시 진입 거리 `tMin >= 0` (내부 시 `0`), 미교차 시 `Infinity`
 * [EN] Entry distance `tMin >= 0` (`0` if inside) on hit, or `Infinity` on miss
 */
function intersectNodeAABB(
    nodesF32: Float32Array,
    off: number,
    ox: number, oy: number, oz: number,
    invX: number, invY: number, invZ: number,
    maxT: number
): number {
    const EPS = 1e-5;
    let tmin = -Infinity;
    let tmax = Infinity;

    const minX = nodesF32[off];
    const maxX = nodesF32[off + 3];
    if (invX === 0) {
        if (ox < minX - EPS || ox > maxX + EPS) return Infinity;
    } else {
        const tx1 = (minX - ox) * invX;
        const tx2 = (maxX - ox) * invX;
        const txMin = tx1 < tx2 ? tx1 : tx2;
        const txMax = tx1 > tx2 ? tx1 : tx2;
        if (txMin > tmin) tmin = txMin;
        if (txMax < tmax) tmax = txMax;
    }

    const minY = nodesF32[off + 1];
    const maxY = nodesF32[off + 4];
    if (invY === 0) {
        if (oy < minY - EPS || oy > maxY + EPS) return Infinity;
    } else {
        const ty1 = (minY - oy) * invY;
        const ty2 = (maxY - oy) * invY;
        const tyMin = ty1 < ty2 ? ty1 : ty2;
        const tyMax = ty1 > ty2 ? ty1 : ty2;
        if (tyMin > tmin) tmin = tyMin;
        if (tyMax < tmax) tmax = tyMax;
    }

    const minZ = nodesF32[off + 2];
    const maxZ = nodesF32[off + 5];
    if (invZ === 0) {
        if (oz < minZ - EPS || oz > maxZ + EPS) return Infinity;
    } else {
        const tz1 = (minZ - oz) * invZ;
        const tz2 = (maxZ - oz) * invZ;
        const tzMin = tz1 < tz2 ? tz1 : tz2;
        const tzMax = tz1 > tz2 ? tz1 : tz2;
        if (tzMin > tmin) tmin = tzMin;
        if (tzMax < tmax) tmax = tzMax;
    }

    if (tmax + EPS >= tmin && tmax >= -EPS && tmin <= maxT + EPS) {
        return tmin > 0 ? tmin : 0;
    }
    return Infinity;
}

Object.freeze(GeometryBVH);
export default GeometryBVH;
