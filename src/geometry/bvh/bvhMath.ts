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
