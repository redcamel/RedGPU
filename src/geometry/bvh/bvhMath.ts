import {vec3} from "gl-matrix";

/**
 * [KO] 3D 점과 축 정렬 경계 상자(AABB) 사이의 최소 제곱 거리를 계산합니다. 점이 내부에 있으면 `0`을 반환합니다.
 * [EN] Computes the minimum squared distance between a 3D point and an AABB. Returns `0` if the point is inside.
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
 *      Christer Ericson, *Real-Time Collision Detection* (Section 5.1.5) 표준 7-보로노이 영역 Zero-GC 구현입니다.
 * [EN] Computes the closest point on triangle `(a, b, c)` to point `(px, py, pz)`, writes it to `outPoint`,
 *      and returns the squared distance. Zero-GC implementation of Ericson Section 5.1.5.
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
 * [KO] 삼각형 `(a, b, c)`와 중심 `(bcx, bcy, bcz)` · 반치수 `(hx, hy, hz)` AABB의 교차 여부를
 *      Tomas Akenine-Möller 13-축 SAT(JGT 2001)로 Zero-GC 판정합니다.
 * [EN] Tests whether triangle `(a, b, c)` overlaps an AABB centered at `(bcx, bcy, bcz)` with half-extents `(hx, hy, hz)`
 *      using Tomas Akenine-Möller's 13-axis SAT (JGT 2001), Zero-GC.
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
