import {vec3} from "gl-matrix";

/**
 * [KO] 3D 점과 축 정렬 경계 상자(AABB) 사이의 최소 제곱 거리를 계산합니다. 점이 내부에 있으면 `0`을 반환합니다.
 * [EN] Computes the minimum squared distance between a 3D point and an AABB. Returns `0` if the point is inside.
 *
 * @param px -
 * [KO] 점의 X 좌표
 * [EN] Point X coordinate
 * @param py -
 * [KO] 점의 Y 좌표
 * [EN] Point Y coordinate
 * @param pz -
 * [KO] 점의 Z 좌표
 * [EN] Point Z coordinate
 * @param minX -
 * [KO] AABB 최소 X 좌표
 * [EN] AABB minimum X coordinate
 * @param minY -
 * [KO] AABB 최소 Y 좌표
 * [EN] AABB minimum Y coordinate
 * @param minZ -
 * [KO] AABB 최소 Z 좌표
 * [EN] AABB minimum Z coordinate
 * @param maxX -
 * [KO] AABB 최대 X 좌표
 * [EN] AABB maximum X coordinate
 * @param maxY -
 * [KO] AABB 최대 Y 좌표
 * [EN] AABB maximum Y coordinate
 * @param maxZ -
 * [KO] AABB 최대 Z 좌표
 * [EN] AABB maximum Z coordinate
 * @returns
 * [KO] 점과 AABB 사이의 최소 제곱 거리
 * [EN] Minimum squared distance between the point and the AABB
 * @category Geometry
 */
export function distSqPointToAABB(
    px: number, py: number, pz: number,
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number
): number {
    const dx = px < minX ? minX - px : (px > maxX ? px - maxX : 0);
    const dy = py < minY ? minY - py : (py > maxY ? py - maxY : 0);
    const dz = pz < minZ ? minZ - pz : (pz > maxZ ? pz - maxZ : 0);
    return dx * dx + dy * dy + dz * dz;
}

/**
 * [KO] 3D 점 `(px, py, pz)`에서 삼각형 `(a, b, c)` 위의 가장 가까운 점을 계산해 `outPoint`에 기록하고 제곱 거리를 반환합니다.
 * [KO] Christer Ericson, *Real-Time Collision Detection* (Section 5.1.5) 표준 7-보로노이 영역 Zero-GC 구현입니다.
 * [EN] Computes the closest point on triangle `(a, b, c)` to point `(px, py, pz)`, writes it to `outPoint`, and returns the squared distance.
 * [EN] Zero-GC implementation of Ericson Section 5.1.5.
 *
 * @param px -
 * [KO] 질의 점 X 좌표
 * [EN] Query point X coordinate
 * @param py -
 * [KO] 질의 점 Y 좌표
 * [EN] Query point Y coordinate
 * @param pz -
 * [KO] 질의 점 Z 좌표
 * [EN] Query point Z coordinate
 * @param ax -
 * [KO] 삼각형 꼭짓점 A의 X 좌표
 * [EN] Triangle vertex A X coordinate
 * @param ay -
 * [KO] 삼각형 꼭짓점 A의 Y 좌표
 * [EN] Triangle vertex A Y coordinate
 * @param az -
 * [KO] 삼각형 꼭짓점 A의 Z 좌표
 * [EN] Triangle vertex A Z coordinate
 * @param bx -
 * [KO] 삼각형 꼭짓점 B의 X 좌표
 * [EN] Triangle vertex B X coordinate
 * @param by -
 * [KO] 삼각형 꼭짓점 B의 Y 좌표
 * [EN] Triangle vertex B Y coordinate
 * @param bz -
 * [KO] 삼각형 꼭짓점 B의 Z 좌표
 * [EN] Triangle vertex B Z coordinate
 * @param cx -
 * [KO] 삼각형 꼭짓점 C의 X 좌표
 * [EN] Triangle vertex C X coordinate
 * @param cy -
 * [KO] 삼각형 꼭짓점 C의 Y 좌표
 * [EN] Triangle vertex C Y coordinate
 * @param cz -
 * [KO] 삼각형 꼭짓점 C의 Z 좌표
 * [EN] Triangle vertex C Z coordinate
 * @param outPoint -
 * [KO] 삼각형 위 최근접점을 기록할 출력 `vec3` 버퍼
 * [EN] Output `vec3` buffer to write the closest point on the triangle
 * @returns
 * [KO] 점과 삼각형 사이의 최소 제곱 거리
 * [EN] Minimum squared distance between the point and the triangle
 * @category Geometry
 */
export function closestPointOnTriangle(
    px: number, py: number, pz: number,
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number,
    outPoint: vec3
): number {
    const abx = bx - ax;
    const aby = by - ay;
    const abz = bz - az;

    const acx = cx - ax;
    const acy = cy - ay;
    const acz = cz - az;

    const apx = px - ax;
    const apy = py - ay;
    const apz = pz - az;

    const d1 = abx * apx + aby * apy + abz * apz;
    const d2 = acx * apx + acy * apy + acz * apz;

    // Region A (vertex A)
    if (d1 <= 0 && d2 <= 0) {
        outPoint[0] = ax;
        outPoint[1] = ay;
        outPoint[2] = az;
        return apx * apx + apy * apy + apz * apz;
    }

    const bpx = px - bx;
    const bpy = py - by;
    const bpz = pz - bz;
    const d3 = abx * bpx + aby * bpy + abz * bpz;
    const d4 = acx * bpx + acy * bpy + acz * bpz;

    // Region B (vertex B)
    if (d3 >= 0 && d4 <= d3) {
        outPoint[0] = bx;
        outPoint[1] = by;
        outPoint[2] = bz;
        return bpx * bpx + bpy * bpy + bpz * bpz;
    }

    // Region AB (edge AB)
    const vc = d1 * d4 - d3 * d2;
    if (vc <= 0 && d1 >= 0 && d3 <= 0) {
        const denom = d1 - d3;
        const v = denom > 0 ? d1 / denom : 0;
        const qx = ax + v * abx;
        const qy = ay + v * aby;
        const qz = az + v * abz;
        outPoint[0] = qx;
        outPoint[1] = qy;
        outPoint[2] = qz;
        const dx = px - qx;
        const dy = py - qy;
        const dz = pz - qz;
        return dx * dx + dy * dy + dz * dz;
    }

    const cpx = px - cx;
    const cpy = py - cy;
    const cpz = pz - cz;
    const d5 = abx * cpx + aby * cpy + abz * cpz;
    const d6 = acx * cpx + acy * cpy + acz * cpz;

    // Region C (vertex C)
    if (d6 >= 0 && d5 <= d6) {
        outPoint[0] = cx;
        outPoint[1] = cy;
        outPoint[2] = cz;
        return cpx * cpx + cpy * cpy + cpz * cpz;
    }

    // Region AC (edge AC)
    const vb = d5 * d2 - d1 * d6;
    if (vb <= 0 && d2 >= 0 && d6 <= 0) {
        const denom = d2 - d6;
        const w = denom > 0 ? d2 / denom : 0;
        const qx = ax + w * acx;
        const qy = ay + w * acy;
        const qz = az + w * acz;
        outPoint[0] = qx;
        outPoint[1] = qy;
        outPoint[2] = qz;
        const dx = px - qx;
        const dy = py - qy;
        const dz = pz - qz;
        return dx * dx + dy * dy + dz * dz;
    }

    // Region BC (edge BC)
    const va = d3 * d6 - d5 * d4;
    if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
        const e1 = d4 - d3;
        const e2 = d5 - d6;
        const denom = e1 + e2;
        const w = denom > 0 ? e1 / denom : 0;
        const qx = bx + w * (cx - bx);
        const qy = by + w * (cy - by);
        const qz = bz + w * (cz - bz);
        outPoint[0] = qx;
        outPoint[1] = qy;
        outPoint[2] = qz;
        const dx = px - qx;
        const dy = py - qy;
        const dz = pz - qz;
        return dx * dx + dy * dy + dz * dz;
    }

    // Region inside triangle face ABC
    const sum = va + vb + vc;
    if (sum <= 1e-12) {
        outPoint[0] = ax;
        outPoint[1] = ay;
        outPoint[2] = az;
        return apx * apx + apy * apy + apz * apz;
    }
    const denom = 1.0 / sum;
    const v = vb * denom;
    const w = vc * denom;
    const qx = ax + abx * v + acx * w;
    const qy = ay + aby * v + acy * w;
    const qz = az + abz * v + acz * w;
    outPoint[0] = qx;
    outPoint[1] = qy;
    outPoint[2] = qz;
    const dx = px - qx;
    const dy = py - qy;
    const dz = pz - qz;
    return dx * dx + dy * dy + dz * dz;
}

/**
 * [KO] 삼각형 `(a, b, c)`와 중심 `(bcx, bcy, bcz)` · 반치수 `(hx, hy, hz)` AABB의 교차 여부를 Tomas Akenine-Möller 13-축 SAT(JGT 2001)로 Zero-GC 판정합니다.
 * [EN] Tests whether triangle `(a, b, c)` overlaps an AABB centered at `(bcx, bcy, bcz)` with half-extents `(hx, hy, hz)` using Tomas Akenine-Möller's 13-axis SAT (JGT 2001), Zero-GC.
 *
 * @param bcx -
 * [KO] AABB 중심 X 좌표
 * [EN] AABB center X coordinate
 * @param bcy -
 * [KO] AABB 중심 Y 좌표
 * [EN] AABB center Y coordinate
 * @param bcz -
 * [KO] AABB 중심 Z 좌표
 * [EN] AABB center Z coordinate
 * @param hx -
 * [KO] AABB X축 반치수
 * [EN] AABB half-extent along X
 * @param hy -
 * [KO] AABB Y축 반치수
 * [EN] AABB half-extent along Y
 * @param hz -
 * [KO] AABB Z축 반치수
 * [EN] AABB half-extent along Z
 * @param ax -
 * [KO] 삼각형 꼭짓점 A의 X 좌표
 * [EN] Triangle vertex A X coordinate
 * @param ay -
 * [KO] 삼각형 꼭짓점 A의 Y 좌표
 * [EN] Triangle vertex A Y coordinate
 * @param az -
 * [KO] 삼각형 꼭짓점 A의 Z 좌표
 * [EN] Triangle vertex A Z coordinate
 * @param bx -
 * [KO] 삼각형 꼭짓점 B의 X 좌표
 * [EN] Triangle vertex B X coordinate
 * @param by -
 * [KO] 삼각형 꼭짓점 B의 Y 좌표
 * [EN] Triangle vertex B Y coordinate
 * @param bz -
 * [KO] 삼각형 꼭짓점 B의 Z 좌표
 * [EN] Triangle vertex B Z coordinate
 * @param cx -
 * [KO] 삼각형 꼭짓점 C의 X 좌표
 * [EN] Triangle vertex C X coordinate
 * @param cy -
 * [KO] 삼각형 꼭짓점 C의 Y 좌표
 * [EN] Triangle vertex C Y coordinate
 * @param cz -
 * [KO] 삼각형 꼭짓점 C의 Z 좌표
 * [EN] Triangle vertex C Z coordinate
 * @returns
 * [KO] 삼각형과 AABB가 교차하면 `true`, 아니면 `false`
 * [EN] `true` if the triangle overlaps the AABB, otherwise `false`
 * @category Geometry
 */
export function triangleIntersectsAABB(
    bcx: number, bcy: number, bcz: number,
    hx: number, hy: number, hz: number,
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number
): boolean {
    const EPS = 1e-6;

    // 1. 박스 중심을 원점으로 삼각형 평행이동
    const v0x = ax - bcx;
    const v0y = ay - bcy;
    const v0z = az - bcz;

    const v1x = bx - bcx;
    const v1y = by - bcy;
    const v1z = bz - bcz;

    const v2x = cx - bcx;
    const v2y = cy - bcy;
    const v2z = cz - bcz;

    // 2. 박스 3축 (X, Y, Z) AABB 겹침 검사
    let min = v0x < v1x ? (v0x < v2x ? v0x : v2x) : (v1x < v2x ? v1x : v2x);
    let max = v0x > v1x ? (v0x > v2x ? v0x : v2x) : (v1x > v2x ? v1x : v2x);
    if (min > hx + EPS || max < -hx - EPS) return false;

    min = v0y < v1y ? (v0y < v2y ? v0y : v2y) : (v1y < v2y ? v1y : v2y);
    max = v0y > v1y ? (v0y > v2y ? v0y : v2y) : (v1y > v2y ? v1y : v2y);
    if (min > hy + EPS || max < -hy - EPS) return false;

    min = v0z < v1z ? (v0z < v2z ? v0z : v2z) : (v1z < v2z ? v1z : v2z);
    max = v0z > v1z ? (v0z > v2z ? v0z : v2z) : (v1z > v2z ? v1z : v2z);
    if (min > hz + EPS || max < -hz - EPS) return false;

    // 3. 삼각형 변 벡터
    const e0x = v1x - v0x;
    const e0y = v1y - v0y;
    const e0z = v1z - v0z;

    const e1x = v2x - v1x;
    const e1y = v2y - v1y;
    const e1z = v2z - v1z;

    const e2x = v0x - v2x;
    const e2y = v0y - v2y;
    const e2z = v0z - v2z;

    // 4. 9개 외적 분리축 (3 edges x 3 box axes)
    let p0: number;
    let p1: number;
    let p2: number;
    let r: number;
    let fex: number;
    let fey: number;
    let fez: number;

    // Edge e0
    fex = e0x < 0 ? -e0x : e0x;
    fey = e0y < 0 ? -e0y : e0y;
    fez = e0z < 0 ? -e0z : e0z;

    // a00 = (0, -e0z, e0y)
    p0 = -e0z * v0y + e0y * v0z;
    p2 = -e0z * v2y + e0y * v2z;
    r = fez * hy + fey * hz + EPS;
    if ((p0 < p2 ? p0 : p2) > r || (p0 > p2 ? p0 : p2) < -r) return false;

    // a01 = (e0z, 0, -e0x)
    p0 = e0z * v0x - e0x * v0z;
    p2 = e0z * v2x - e0x * v2z;
    r = fez * hx + fex * hz + EPS;
    if ((p0 < p2 ? p0 : p2) > r || (p0 > p2 ? p0 : p2) < -r) return false;

    // a02 = (-e0y, e0x, 0)
    p1 = -e0y * v1x + e0x * v1y;
    p2 = -e0y * v2x + e0x * v2y;
    r = fey * hx + fex * hy + EPS;
    if ((p1 < p2 ? p1 : p2) > r || (p1 > p2 ? p1 : p2) < -r) return false;

    // Edge e1
    fex = e1x < 0 ? -e1x : e1x;
    fey = e1y < 0 ? -e1y : e1y;
    fez = e1z < 0 ? -e1z : e1z;

    // a10 = (0, -e1z, e1y)
    p0 = -e1z * v0y + e1y * v0z;
    p2 = -e1z * v2y + e1y * v2z;
    r = fez * hy + fey * hz + EPS;
    if ((p0 < p2 ? p0 : p2) > r || (p0 > p2 ? p0 : p2) < -r) return false;

    // a11 = (e1z, 0, -e1x)
    p0 = e1z * v0x - e1x * v0z;
    p2 = e1z * v2x - e1x * v2z;
    r = fez * hx + fex * hz + EPS;
    if ((p0 < p2 ? p0 : p2) > r || (p0 > p2 ? p0 : p2) < -r) return false;

    // a12 = (-e1y, e1x, 0)
    p0 = -e1y * v0x + e1x * v0y;
    p1 = -e1y * v1x + e1x * v1y;
    r = fey * hx + fex * hy + EPS;
    if ((p0 < p1 ? p0 : p1) > r || (p0 > p1 ? p0 : p1) < -r) return false;

    // Edge e2
    fex = e2x < 0 ? -e2x : e2x;
    fey = e2y < 0 ? -e2y : e2y;
    fez = e2z < 0 ? -e2z : e2z;

    // a20 = (0, -e2z, e2y)
    p0 = -e2z * v0y + e2y * v0z;
    p1 = -e2z * v1y + e2y * v1z;
    r = fez * hy + fey * hz + EPS;
    if ((p0 < p1 ? p0 : p1) > r || (p0 > p1 ? p0 : p1) < -r) return false;

    // a21 = (e2z, 0, -e2x)
    p0 = e2z * v0x - e2x * v0z;
    p1 = e2z * v1x - e2x * v1z;
    r = fez * hx + fex * hz + EPS;
    if ((p0 < p1 ? p0 : p1) > r || (p0 > p1 ? p0 : p1) < -r) return false;

    // a22 = (-e2y, e2x, 0)
    p1 = -e2y * v1x + e2x * v1y;
    p2 = -e2y * v2x + e2x * v2y;
    r = fey * hx + fex * hy + EPS;
    if ((p1 < p2 ? p1 : p2) > r || (p1 > p2 ? p1 : p2) < -r) return false;

    // 5. 삼각형 법선 1축 검사 (Plane-Box overlap)
    const nx = e0y * e1z - e0z * e1y;
    const ny = e0z * e1x - e0x * e1z;
    const nz = e0x * e1y - e0y * e1x;
    const fnx = nx < 0 ? -nx : nx;
    const fny = ny < 0 ? -ny : ny;
    const fnz = nz < 0 ? -nz : nz;
    const planeR = hx * fnx + hy * fny + hz * fnz + EPS;
    const planeD = nx * v0x + ny * v0y + nz * v0z;
    if (planeD > planeR || planeD < -planeR) return false;

    return true;
}

const g_tmpSegPt = vec3.create();
const g_tmpTriPt = vec3.create();

/**
 * [KO] 두 3D 선분 `P1Q1`과 `P2Q2` 사이의 최단 제곱 거리를 계산하고 최근접점을 `outP1`, `outP2`에 기록합니다.
 * [KO] Christer Ericson, *Real-Time Collision Detection* (Section 5.1.9) 표준 Zero-GC 구현입니다.
 * [EN] Computes the minimum squared distance between two 3D segments `P1Q1` and `P2Q2`, writing closest points to `outP1` and `outP2`.
 * [EN] Zero-GC implementation of Ericson Section 5.1.9.
 *
 * @param p1x -
 * [KO] 선분 1 시작점 `P1`의 X 좌표
 * [EN] Segment 1 start point `P1` X coordinate
 * @param p1y -
 * [KO] 선분 1 시작점 `P1`의 Y 좌표
 * [EN] Segment 1 start point `P1` Y coordinate
 * @param p1z -
 * [KO] 선분 1 시작점 `P1`의 Z 좌표
 * [EN] Segment 1 start point `P1` Z coordinate
 * @param q1x -
 * [KO] 선분 1 끝점 `Q1`의 X 좌표
 * [EN] Segment 1 end point `Q1` X coordinate
 * @param q1y -
 * [KO] 선분 1 끝점 `Q1`의 Y 좌표
 * [EN] Segment 1 end point `Q1` Y coordinate
 * @param q1z -
 * [KO] 선분 1 끝점 `Q1`의 Z 좌표
 * [EN] Segment 1 end point `Q1` Z coordinate
 * @param p2x -
 * [KO] 선분 2 시작점 `P2`의 X 좌표
 * [EN] Segment 2 start point `P2` X coordinate
 * @param p2y -
 * [KO] 선분 2 시작점 `P2`의 Y 좌표
 * [EN] Segment 2 start point `P2` Y coordinate
 * @param p2z -
 * [KO] 선분 2 시작점 `P2`의 Z 좌표
 * [EN] Segment 2 start point `P2` Z coordinate
 * @param q2x -
 * [KO] 선분 2 끝점 `Q2`의 X 좌표
 * [EN] Segment 2 end point `Q2` X coordinate
 * @param q2y -
 * [KO] 선분 2 끝점 `Q2`의 Y 좌표
 * [EN] Segment 2 end point `Q2` Y coordinate
 * @param q2z -
 * [KO] 선분 2 끝점 `Q2`의 Z 좌표
 * [EN] Segment 2 end point `Q2` Z coordinate
 * @param outP1 -
 * [KO] 선분 1 위의 최근접점을 기록할 출력 `vec3` 버퍼
 * [EN] Output `vec3` buffer to write the closest point on segment 1
 * @param outP2 -
 * [KO] 선분 2 위의 최근접점을 기록할 출력 `vec3` 버퍼
 * [EN] Output `vec3` buffer to write the closest point on segment 2
 * @returns
 * [KO] 두 선분 사이의 최단 제곱 거리
 * [EN] Minimum squared distance between the two segments
 * @category Geometry
 */
export function closestPointSegmentSegment(
    p1x: number, p1y: number, p1z: number,
    q1x: number, q1y: number, q1z: number,
    p2x: number, p2y: number, p2z: number,
    q2x: number, q2y: number, q2z: number,
    outP1: vec3,
    outP2: vec3
): number {
    const EPS = 1e-12;
    const d1x = q1x - p1x;
    const d1y = q1y - p1y;
    const d1z = q1z - p1z;
    const d2x = q2x - p2x;
    const d2y = q2y - p2y;
    const d2z = q2z - p2z;
    const rx = p1x - p2x;
    const ry = p1y - p2y;
    const rz = p1z - p2z;

    const a = d1x * d1x + d1y * d1y + d1z * d1z;
    const e = d2x * d2x + d2y * d2y + d2z * d2z;
    const f = d2x * rx + d2y * ry + d2z * rz;

    let s = 0;
    let t = 0;

    if (a <= EPS && e <= EPS) {
        outP1[0] = p1x;
        outP1[1] = p1y;
        outP1[2] = p1z;
        outP2[0] = p2x;
        outP2[1] = p2y;
        outP2[2] = p2z;
        return rx * rx + ry * ry + rz * rz;
    }

    if (a <= EPS) {
        s = 0;
        t = f / e;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
    } else {
        const c = d1x * rx + d1y * ry + d1z * rz;
        if (e <= EPS) {
            t = 0;
            s = -c / a;
            if (s < 0) s = 0;
            else if (s > 1) s = 1;
        } else {
            const b = d1x * d2x + d1y * d2y + d1z * d2z;
            const denom = a * e - b * b;
            if (denom > EPS) {
                s = (b * f - c * e) / denom;
                if (s < 0) s = 0;
                else if (s > 1) s = 1;
            } else {
                s = 0;
            }

            t = (b * s + f) / e;
            if (t < 0) {
                t = 0;
                s = -c / a;
                if (s < 0) s = 0;
                else if (s > 1) s = 1;
            } else if (t > 1) {
                t = 1;
                s = (b - c) / a;
                if (s < 0) s = 0;
                else if (s > 1) s = 1;
            }
        }
    }

    const c1x = p1x + d1x * s;
    const c1y = p1y + d1y * s;
    const c1z = p1z + d1z * s;
    const c2x = p2x + d2x * t;
    const c2y = p2y + d2y * t;
    const c2z = p2z + d2z * t;

    outP1[0] = c1x;
    outP1[1] = c1y;
    outP1[2] = c1z;
    outP2[0] = c2x;
    outP2[1] = c2y;
    outP2[2] = c2z;

    const dx = c1x - c2x;
    const dy = c1y - c2y;
    const dz = c1z - c2z;
    return dx * dx + dy * dy + dz * dz;
}

/**
 * [KO] 3D 선분 `AB`와 삼각형 `(v0, v1, v2)` 사이의 최단 제곱 거리를 계산하고 최근접점을 `outSegPoint`, `outTriPoint`에 기록합니다.
 * [KO] 선분이 삼각형 내부를 관통하면 `0`을 반환하고 교차점을 양쪽 버퍼에 기록합니다. (Zero-GC)
 * [EN] Computes the minimum squared distance between 3D segment `AB` and triangle `(v0, v1, v2)`, writing closest points to `outSegPoint` and `outTriPoint`.
 * [EN] Returns `0` if the segment pierces the triangle interior. (Zero-GC)
 *
 * @param ax -
 * [KO] 선분 끝점 `A`의 X 좌표
 * [EN] Segment endpoint `A` X coordinate
 * @param ay -
 * [KO] 선분 끝점 `A`의 Y 좌표
 * [EN] Segment endpoint `A` Y coordinate
 * @param az -
 * [KO] 선분 끝점 `A`의 Z 좌표
 * [EN] Segment endpoint `A` Z coordinate
 * @param bx -
 * [KO] 선분 끝점 `B`의 X 좌표
 * [EN] Segment endpoint `B` X coordinate
 * @param by -
 * [KO] 선분 끝점 `B`의 Y 좌표
 * [EN] Segment endpoint `B` Y coordinate
 * @param bz -
 * [KO] 선분 끝점 `B`의 Z 좌표
 * [EN] Segment endpoint `B` Z coordinate
 * @param v0x -
 * [KO] 삼각형 꼭짓점 `v0`의 X 좌표
 * [EN] Triangle vertex `v0` X coordinate
 * @param v0y -
 * [KO] 삼각형 꼭짓점 `v0`의 Y 좌표
 * [EN] Triangle vertex `v0` Y coordinate
 * @param v0z -
 * [KO] 삼각형 꼭짓점 `v0`의 Z 좌표
 * [EN] Triangle vertex `v0` Z coordinate
 * @param v1x -
 * [KO] 삼각형 꼭짓점 `v1`의 X 좌표
 * [EN] Triangle vertex `v1` X coordinate
 * @param v1y -
 * [KO] 삼각형 꼭짓점 `v1`의 Y 좌표
 * [EN] Triangle vertex `v1` Y coordinate
 * @param v1z -
 * [KO] 삼각형 꼭짓점 `v1`의 Z 좌표
 * [EN] Triangle vertex `v1` Z coordinate
 * @param v2x -
 * [KO] 삼각형 꼭짓점 `v2`의 X 좌표
 * [EN] Triangle vertex `v2` X coordinate
 * @param v2y -
 * [KO] 삼각형 꼭짓점 `v2`의 Y 좌표
 * [EN] Triangle vertex `v2` Y coordinate
 * @param v2z -
 * [KO] 삼각형 꼭짓점 `v2`의 Z 좌표
 * [EN] Triangle vertex `v2` Z coordinate
 * @param outSegPoint -
 * [KO] 선분 위의 최근접점을 기록할 출력 `vec3` 버퍼
 * [EN] Output `vec3` buffer to write the closest point on the segment
 * @param outTriPoint -
 * [KO] 삼각형 위의 최근접점을 기록할 출력 `vec3` 버퍼
 * [EN] Output `vec3` buffer to write the closest point on the triangle
 * @returns
 * [KO] 선분과 삼각형 사이의 최단 제곱 거리 (관통 시 `0`)
 * [EN] Minimum squared distance between the segment and the triangle (`0` if piercing)
 * @category Geometry
 */
export function closestPointSegmentTriangle(
    ax: number, ay: number, az: number,
    bx: number, by: number, bz: number,
    v0x: number, v0y: number, v0z: number,
    v1x: number, v1y: number, v1z: number,
    v2x: number, v2y: number, v2z: number,
    outSegPoint: vec3,
    outTriPoint: vec3
): number {
    // 1. 선분 AB가 삼각형 내부를 직접 관통하는지 Möller-Trumbore 검사
    const dirX = bx - ax;
    const dirY = by - ay;
    const dirZ = bz - az;
    const e1x = v1x - v0x;
    const e1y = v1y - v0y;
    const e1z = v1z - v0z;
    const e2x = v2x - v0x;
    const e2y = v2y - v0y;
    const e2z = v2z - v0z;

    const px = dirY * e2z - dirZ * e2y;
    const py = dirZ * e2x - dirX * e2z;
    const pz = dirX * e2y - dirY * e2x;
    const det = e1x * px + e1y * py + e1z * pz;

    if (det > 1e-12 || det < -1e-12) {
        const invDet = 1 / det;
        const tx = ax - v0x;
        const ty = ay - v0y;
        const tz = az - v0z;
        const u = (tx * px + ty * py + tz * pz) * invDet;
        if (u >= 0 && u <= 1) {
            const qx = ty * e1z - tz * e1y;
            const qy = tz * e1x - tx * e1z;
            const qz = tx * e1y - ty * e1x;
            const v = (dirX * qx + dirY * qy + dirZ * qz) * invDet;
            if (v >= 0 && u + v <= 1) {
                const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
                if (t >= 0 && t <= 1) {
                    const ix = ax + dirX * t;
                    const iy = ay + dirY * t;
                    const iz = az + dirZ * t;
                    outSegPoint[0] = ix;
                    outSegPoint[1] = iy;
                    outSegPoint[2] = iz;
                    outTriPoint[0] = ix;
                    outTriPoint[1] = iy;
                    outTriPoint[2] = iz;
                    return 0;
                }
            }
        }
    }

    // 2. 끝점 A vs 삼각형
    let bestDistSq = closestPointOnTriangle(
        ax, ay, az,
        v0x, v0y, v0z, v1x, v1y, v1z, v2x, v2y, v2z,
        outTriPoint
    );
    outSegPoint[0] = ax;
    outSegPoint[1] = ay;
    outSegPoint[2] = az;

    // 3. 끝점 B vs 삼각형
    let d = closestPointOnTriangle(
        bx, by, bz,
        v0x, v0y, v0z, v1x, v1y, v1z, v2x, v2y, v2z,
        g_tmpTriPt
    );
    if (d < bestDistSq) {
        bestDistSq = d;
        outSegPoint[0] = bx;
        outSegPoint[1] = by;
        outSegPoint[2] = bz;
        outTriPoint[0] = g_tmpTriPt[0];
        outTriPoint[1] = g_tmpTriPt[1];
        outTriPoint[2] = g_tmpTriPt[2];
    }

    // 4. 선분 AB vs 삼각형 3변 (v0-v1, v1-v2, v2-v0)
    d = closestPointSegmentSegment(
        ax, ay, az, bx, by, bz,
        v0x, v0y, v0z, v1x, v1y, v1z,
        g_tmpSegPt, g_tmpTriPt
    );
    if (d < bestDistSq) {
        bestDistSq = d;
        outSegPoint[0] = g_tmpSegPt[0];
        outSegPoint[1] = g_tmpSegPt[1];
        outSegPoint[2] = g_tmpSegPt[2];
        outTriPoint[0] = g_tmpTriPt[0];
        outTriPoint[1] = g_tmpTriPt[1];
        outTriPoint[2] = g_tmpTriPt[2];
    }

    d = closestPointSegmentSegment(
        ax, ay, az, bx, by, bz,
        v1x, v1y, v1z, v2x, v2y, v2z,
        g_tmpSegPt, g_tmpTriPt
    );
    if (d < bestDistSq) {
        bestDistSq = d;
        outSegPoint[0] = g_tmpSegPt[0];
        outSegPoint[1] = g_tmpSegPt[1];
        outSegPoint[2] = g_tmpSegPt[2];
        outTriPoint[0] = g_tmpTriPt[0];
        outTriPoint[1] = g_tmpTriPt[1];
        outTriPoint[2] = g_tmpTriPt[2];
    }

    d = closestPointSegmentSegment(
        ax, ay, az, bx, by, bz,
        v2x, v2y, v2z, v0x, v0y, v0z,
        g_tmpSegPt, g_tmpTriPt
    );
    if (d < bestDistSq) {
        bestDistSq = d;
        outSegPoint[0] = g_tmpSegPt[0];
        outSegPoint[1] = g_tmpSegPt[1];
        outSegPoint[2] = g_tmpSegPt[2];
        outTriPoint[0] = g_tmpTriPt[0];
        outTriPoint[1] = g_tmpTriPt[1];
        outTriPoint[2] = g_tmpTriPt[2];
    }

    return bestDistSq;
}
