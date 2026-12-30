import {mat4, vec3} from "gl-matrix";
import Mesh from "../../display/mesh/Mesh";
import Object3DContainer from "../../display/mesh/core/Object3DContainer";
import {BVH_SHAPECAST_RESULT, BVHShapecastResult} from "../../geometry/bvh/GeometryBVH";
import {closestPointSegmentTriangle} from "../../geometry/bvh/bvhMath";

const DEG_TO_RAD = Math.PI / 180;
const EPSILON_DIST = 1e-6;
const CEILING_NORMAL_Y = -0.5;

/**
 * [KO] 캡슐-BVH 충돌 해소 결과 구조체 (Zero-GC 재사용 대상)
 * [EN] Capsule-BVH collision resolution result struct (Zero-GC reusable target)
 *
 * @category Controller
 */
export interface CapsuleCollisionResult {
    /**
     * [KO] 충돌 발생 여부
     * [EN] Whether any collision occurred
     */
    collided: boolean;
    /**
     * [KO] 바닥 또는 오를 수 있는 경사면 접촉 여부
     * [EN] Whether a walkable floor/slope was contacted
     */
    hitFloor: boolean;
    /**
     * [KO] 벽 또는 가파른 경사면 접촉 여부
     * [EN] Whether a wall or steep slope was contacted
     */
    hitWall: boolean;
    /**
     * [KO] 천장 접촉 여부
     * [EN] Whether a ceiling was contacted
     */
    hitCeiling: boolean;
    /**
     * [KO] 해소 후 캡슐 하단 구 중심 X 좌표
     * [EN] Resolved capsule bottom sphere center X coordinate
     */
    segAX: number;
    /**
     * [KO] 해소 후 캡슐 하단 구 중심 Y 좌표
     * [EN] Resolved capsule bottom sphere center Y coordinate
     */
    segAY: number;
    /**
     * [KO] 해소 후 캡슐 하단 구 중심 Z 좌표
     * [EN] Resolved capsule bottom sphere center Z coordinate
     */
    segAZ: number;
    /**
     * [KO] 해소 후 캡슐 상단 구 중심 X 좌표
     * [EN] Resolved capsule top sphere center X coordinate
     */
    segBX: number;
    /**
     * [KO] 해소 후 캡슐 상단 구 중심 Y 좌표
     * [EN] Resolved capsule top sphere center Y coordinate
     */
    segBY: number;
    /**
     * [KO] 해소 후 캡슐 상단 구 중심 Z 좌표
     * [EN] Resolved capsule top sphere center Z coordinate
     */
    segBZ: number;
    /**
     * [KO] 벽 충돌 시 감지된 최고 접촉점 월드 Y 좌표 (`-Infinity`이면 미접촉)
     * [EN] Highest world Y of wall contact points (`-Infinity` if none)
     */
    maxWallContactY: number;
}

// ============================================================================
// 모듈 스코프 Zero-GC 정적 작업 버퍼 & 정적 shapecast 컨텍스트
// ============================================================================
const g_worldMatrix = mat4.create();
const g_localMatrix = mat4.create();
const g_invModelMatrix = mat4.create();
const g_ancestorChain: Object3DContainer[] = [];

const g_closestSeg = vec3.create();
const g_closestTri = vec3.create();

// 현재 shapecast 순회 중인 활성 상태 (클로저 할당 0 B)
let g_activeVertexData: Float32Array | null = null;
let g_activeStride = 0;
let g_activeWorldMat: Float32Array | mat4 = g_worldMatrix;

let g_localMinX = 0;
let g_localMinY = 0;
let g_localMinZ = 0;
let g_localMaxX = 0;
let g_localMaxY = 0;
let g_localMaxZ = 0;

let g_segAX = 0;
let g_segAY = 0;
let g_segAZ = 0;
let g_segBX = 0;
let g_segBY = 0;
let g_segBZ = 0;
let g_prevCenterX = 0;
let g_prevCenterY = 0;
let g_prevCenterZ = 0;
let g_radius = 0.35;
let g_radiusSq = 0.35 * 0.35;
let g_slopeCos = Math.cos(45 * DEG_TO_RAD);

let g_collided = false;
let g_hitFloor = false;
let g_hitWall = false;
let g_hitCeiling = false;
let g_maxWallContactY = -Infinity;

interface TransformNodeLike {
    x?: number;
    y?: number;
    z?: number;
    rotationX?: number;
    rotationY?: number;
    rotationZ?: number;
    scaleX?: number;
    scaleY?: number;
    scaleZ?: number;
    pivotX?: number;
    pivotY?: number;
    pivotZ?: number;
    dirtyTransform?: boolean;
    modelMatrix?: mat4;
    parent?: Object3DContainer;
}

const isTransformDirtyInHierarchy = (mesh: Mesh): boolean => {
    let curr: Object3DContainer | undefined = mesh;
    while (curr) {
        const node: TransformNodeLike = curr;
        if (node.dirtyTransform) return true;
        curr = node.parent;
    }
    return false;
};

const buildLocalMatrix = (node: TransformNodeLike, out: mat4): void => {
    const rx = (node.rotationX ?? 0) * DEG_TO_RAD;
    const ry = (node.rotationY ?? 0) * DEG_TO_RAD;
    const rz = (node.rotationZ ?? 0) * DEG_TO_RAD;
    const sX = node.scaleX ?? 1;
    const sY = node.scaleY ?? 1;
    const sZ = node.scaleZ ?? 1;

    const aSx = Math.sin(rx);
    const aCx = Math.cos(rx);
    const aSy = Math.sin(ry);
    const aCy = Math.cos(ry);
    const aSz = Math.sin(rz);
    const aCz = Math.cos(rz);

    const b00 = aCy * aCz;
    const b01 = aCx * aSz + aSx * aSy * aCz;
    const b02 = aSx * aSz - aCx * aSy * aCz;

    const b10 = -aCy * aSz;
    const b11 = aCx * aCz - aSx * aSy * aSz;
    const b12 = aSx * aCz + aCx * aSy * aSz;

    const b20 = aSy;
    const b21 = -aSx * aCy;
    const b22 = aCx * aCy;

    out[0] = b00 * sX;
    out[1] = b01 * sX;
    out[2] = b02 * sX;
    out[3] = 0;

    out[4] = b10 * sY;
    out[5] = b11 * sY;
    out[6] = b12 * sY;
    out[7] = 0;

    out[8] = b20 * sZ;
    out[9] = b21 * sZ;
    out[10] = b22 * sZ;
    out[11] = 0;

    const tx = node.x ?? 0;
    const ty = node.y ?? 0;
    const tz = node.z ?? 0;
    const px = node.pivotX ?? 0;
    const py = node.pivotY ?? 0;
    const pz = node.pivotZ ?? 0;

    if (px || py || pz) {
        out[12] = -px * out[0] - py * out[4] - pz * out[8] + tx;
        out[13] = -px * out[1] - py * out[5] - pz * out[9] + ty;
        out[14] = -px * out[2] - py * out[6] - pz * out[10] + tz;
    } else {
        out[12] = tx;
        out[13] = ty;
        out[14] = tz;
    }
    out[15] = 1;
};

const resolveWorldMatrix = (mesh: Mesh): mat4 => {
    if (!isTransformDirtyInHierarchy(mesh)) {
        return mesh.modelMatrix;
    }

    g_ancestorChain.length = 0;
    let curr: Object3DContainer | undefined = mesh;
    while (curr) {
        g_ancestorChain.push(curr);
        const node: TransformNodeLike = curr;
        curr = node.parent;
    }

    mat4.identity(g_worldMatrix);
    for (let i = g_ancestorChain.length - 1; i >= 0; i--) {
        const node: TransformNodeLike = g_ancestorChain[i];
        if (
            node.x !== undefined ||
            node.rotationX !== undefined ||
            node.scaleX !== undefined
        ) {
            buildLocalMatrix(node, g_localMatrix);
            mat4.multiply(g_worldMatrix, g_worldMatrix, g_localMatrix);
        }
    }
    g_ancestorChain.length = 0;
    return g_worldMatrix;
};

const transformWorldAABBToLocal = (
    wMinX: number, wMinY: number, wMinZ: number,
    wMaxX: number, wMaxY: number, wMaxZ: number,
    invMat: mat4
): void => {
    const m0 = invMat[0], m1 = invMat[1], m2 = invMat[2];
    const m4 = invMat[4], m5 = invMat[5], m6 = invMat[6];
    const m8 = invMat[8], m9 = invMat[9], m10 = invMat[10];
    const m12 = invMat[12], m13 = invMat[13], m14 = invMat[14];

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (let i = 0; i < 8; i++) {
        const cx = (i & 1) ? wMaxX : wMinX;
        const cy = (i & 2) ? wMaxY : wMinY;
        const cz = (i & 4) ? wMaxZ : wMinZ;

        const lx = m0 * cx + m4 * cy + m8 * cz + m12;
        const ly = m1 * cx + m5 * cy + m9 * cz + m13;
        const lz = m2 * cx + m6 * cy + m10 * cz + m14;

        if (lx < minX) minX = lx;
        if (ly < minY) minY = ly;
        if (lz < minZ) minZ = lz;
        if (lx > maxX) maxX = lx;
        if (ly > maxY) maxY = ly;
        if (lz > maxZ) maxZ = lz;
    }

    g_localMinX = minX;
    g_localMinY = minY;
    g_localMinZ = minZ;
    g_localMaxX = maxX;
    g_localMaxY = maxY;
    g_localMaxZ = maxZ;
};

// 모듈 스코프 정적 shapecast 콜백 (클로저 할당 0 B)
const g_intersectsBounds = (
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number
): BVHShapecastResult => {
    if (
        maxX < g_localMinX || minX > g_localMaxX ||
        maxY < g_localMinY || minY > g_localMaxY ||
        maxZ < g_localMinZ || minZ > g_localMaxZ
    ) {
        return BVH_SHAPECAST_RESULT.NOT_INTERSECTED;
    }
    if (
        minX >= g_localMinX && maxX <= g_localMaxX &&
        minY >= g_localMinY && maxY <= g_localMaxY &&
        minZ >= g_localMinZ && maxZ <= g_localMaxZ
    ) {
        return BVH_SHAPECAST_RESULT.CONTAINED;
    }
    return BVH_SHAPECAST_RESULT.INTERSECTED;
};

const g_intersectsTriangle = (_triIndex: number, i0: number, i1: number, i2: number): boolean => {
    const vd = g_activeVertexData;
    if (!vd) return false;
    const stride = g_activeStride;
    const m = g_activeWorldMat;

    const o0 = i0 * stride;
    const o1 = i1 * stride;
    const o2 = i2 * stride;

    const l0x = vd[o0], l0y = vd[o0 + 1], l0z = vd[o0 + 2];
    const l1x = vd[o1], l1y = vd[o1 + 1], l1z = vd[o1 + 2];
    const l2x = vd[o2], l2y = vd[o2 + 1], l2z = vd[o2 + 2];

    const m0 = m[0], m1 = m[1], m2 = m[2];
    const m4 = m[4], m5 = m[5], m6 = m[6];
    const m8 = m[8], m9 = m[9], m10 = m[10];
    const m12 = m[12], m13 = m[13], m14 = m[14];

    const v0x = m0 * l0x + m4 * l0y + m8 * l0z + m12;
    const v0y = m1 * l0x + m5 * l0y + m9 * l0z + m13;
    const v0z = m2 * l0x + m6 * l0y + m10 * l0z + m14;

    const v1x = m0 * l1x + m4 * l1y + m8 * l1z + m12;
    const v1y = m1 * l1x + m5 * l1y + m9 * l1z + m13;
    const v1z = m2 * l1x + m6 * l1y + m10 * l1z + m14;

    const v2x = m0 * l2x + m4 * l2y + m8 * l2z + m12;
    const v2y = m1 * l2x + m5 * l2y + m9 * l2z + m13;
    const v2z = m2 * l2x + m6 * l2y + m10 * l2z + m14;

    const distSq = closestPointSegmentTriangle(
        g_segAX, g_segAY, g_segAZ,
        g_segBX, g_segBY, g_segBZ,
        v0x, v0y, v0z,
        v1x, v1y, v1z,
        v2x, v2y, v2z,
        g_closestSeg,
        g_closestTri
    );

    if (distSq >= g_radiusSq) return false;

    let nx: number;
    let ny: number;
    let nz: number;
    let depth: number;

    if (distSq > EPSILON_DIST * EPSILON_DIST) {
        const dist = Math.sqrt(distSq);
        const invDist = 1 / dist;
        nx = (g_closestSeg[0] - g_closestTri[0]) * invDist;
        ny = (g_closestSeg[1] - g_closestTri[1]) * invDist;
        nz = (g_closestSeg[2] - g_closestTri[2]) * invDist;
        depth = g_radius - dist;
    } else {
        // 선분이 얇은 벽/바닥 삼각형을 관통한 경우: 삼각형 면 법선 폴백 + 진입 반대 방향 보정
        const e1x = v1x - v0x, e1y = v1y - v0y, e1z = v1z - v0z;
        const e2x = v2x - v0x, e2y = v2y - v0y, e2z = v2z - v0z;
        let fnx = e1y * e2z - e1z * e2y;
        let fny = e1z * e2x - e1x * e2z;
        let fnz = e1x * e2y - e1y * e2x;
        const len = Math.sqrt(fnx * fnx + fny * fny + fnz * fnz);
        if (len <= EPSILON_DIST) return false;
        fnx /= len;
        fny /= len;
        fnz /= len;

        const currCenterX = (g_segAX + g_segBX) * 0.5;
        const currCenterY = (g_segAY + g_segBY) * 0.5;
        const currCenterZ = (g_segAZ + g_segBZ) * 0.5;
        const backX = g_prevCenterX - currCenterX;
        const backY = g_prevCenterY - currCenterY;
        const backZ = g_prevCenterZ - currCenterZ;
        if (fnx * backX + fny * backY + fnz * backZ < 0) {
            fnx = -fnx;
            fny = -fny;
            fnz = -fnz;
        }
        nx = fnx;
        ny = fny;
        nz = fnz;
        depth = g_radius;
    }

    // 삼각형 실제 면 법선 Y 성분 계산 (60° 급경사·수직 벽의 모서리 스침으로 인한 hitFloor 오판 방지)
    const te1x = v1x - v0x, te1y = v1y - v0y, te1z = v1z - v0z;
    const te2x = v2x - v0x, te2y = v2y - v0y, te2z = v2z - v0z;
    const tfnx = te1y * te2z - te1z * te2y;
    const tfny = te1z * te2x - te1x * te2z;
    const tfnz = te1x * te2y - te1y * te2x;
    const tfnLen = Math.sqrt(tfnx * tfnx + tfny * tfny + tfnz * tfnz);
    const absFaceNormalY = tfnLen > EPSILON_DIST ? Math.abs(tfny) / tfnLen : Math.abs(ny);

    const isWalkableFloor = ny >= g_slopeCos && absFaceNormalY >= g_slopeCos;
    const isCeiling = !isWalkableFloor && ny <= CEILING_NORMAL_Y;
    const isWall = !isWalkableFloor && !isCeiling;

    // 캡슐 위치 즉시 밀어내기 (벽/급경사 충돌 시 위쪽으로 타고 오르는 현상 차단: 수평 방향으로만 밀어냄)
    let pushX = nx * depth;
    let pushY = ny * depth;
    let pushZ = nz * depth;
    if (isWall && ny > 0) {
        const horizLen = Math.sqrt(nx * nx + nz * nz);
        if (horizLen > EPSILON_DIST) {
            const invHoriz = 1 / horizLen;
            pushX = nx * invHoriz * depth;
            pushY = 0;
            pushZ = nz * invHoriz * depth;
        } else {
            pushY = 0;
        }
    }
    g_segAX += pushX;
    g_segAY += pushY;
    g_segAZ += pushZ;
    g_segBX += pushX;
    g_segBY += pushY;
    g_segBZ += pushZ;

    g_collided = true;
    if (isWalkableFloor) {
        g_hitFloor = true;
    } else if (isCeiling) {
        g_hitCeiling = true;
    } else {
        g_hitWall = true;
        if (g_closestTri[1] > g_maxWallContactY) {
            g_maxWallContactY = g_closestTri[1];
        }
    }

    return false;
};

/**
 * [KO] 월드 공간 캡슐 `(segA, segB, radius)`을 등록된 콜라이더 메시 목록의 `GeometryBVH`와 충돌 검사·해소하여 `outResult`에 기록합니다. (Zero-GC)
 * [EN] Tests and resolves a world-space capsule `(segA, segB, radius)` against the `GeometryBVH` of registered collider meshes, writing results to `outResult`. (Zero-GC)
 *
 * @param colliders -
 * [KO] 검사할 콜라이더 `Mesh` 목록 (`readonly Mesh[]`)
 * [EN] List of collider `Mesh` objects to test (`readonly Mesh[]`)
 * @param segAX -
 * [KO] 캡슐 하단 구 중심 X 좌표
 * [EN] Capsule bottom sphere center X coordinate
 * @param segAY -
 * [KO] 캡슐 하단 구 중심 Y 좌표
 * [EN] Capsule bottom sphere center Y coordinate
 * @param segAZ -
 * [KO] 캡슐 하단 구 중심 Z 좌표
 * [EN] Capsule bottom sphere center Z coordinate
 * @param segBX -
 * [KO] 캡슐 상단 구 중심 X 좌표
 * [EN] Capsule top sphere center X coordinate
 * @param segBY -
 * [KO] 캡슐 상단 구 중심 Y 좌표
 * [EN] Capsule top sphere center Y coordinate
 * @param segBZ -
 * [KO] 캡슐 상단 구 중심 Z 좌표
 * [EN] Capsule top sphere center Z coordinate
 * @param prevCenterX -
 * [KO] 직전 서브스텝 캡슐 중심 X 좌표 (관통 법선 보정용)
 * [EN] Previous sub-step capsule center X coordinate (for piercing normal resolution)
 * @param prevCenterY -
 * [KO] 직전 서브스텝 캡슐 중심 Y 좌표 (관통 법선 보정용)
 * [EN] Previous sub-step capsule center Y coordinate (for piercing normal resolution)
 * @param prevCenterZ -
 * [KO] 직전 서브스텝 캡슐 중심 Z 좌표 (관통 법선 보정용)
 * [EN] Previous sub-step capsule center Z coordinate (for piercing normal resolution)
 * @param radius -
 * [KO] 캡슐 충돌 반지름
 * [EN] Capsule collision radius
 * @param maxSlopeAngleDeg -
 * [KO] 걸어 올라갈 수 있는 최대 경사 각도 (단위: 도)
 * [EN] Maximum walkable slope angle in degrees
 * @param outResult -
 * [KO] 해소 결과를 기록할 재사용 `CapsuleCollisionResult` 객체
 * [EN] Reusable `CapsuleCollisionResult` object to record resolution results into
 * @returns
 * [KO] 해소 결과가 기록된 `outResult` 객체
 * [EN] The populated `outResult` object
 * @category Controller
 */
export function resolveCapsuleBVHCollision(
    colliders: readonly Mesh[],
    segAX: number, segAY: number, segAZ: number,
    segBX: number, segBY: number, segBZ: number,
    prevCenterX: number, prevCenterY: number, prevCenterZ: number,
    radius: number,
    maxSlopeAngleDeg: number,
    outResult: CapsuleCollisionResult
): CapsuleCollisionResult {
    g_segAX = segAX;
    g_segAY = segAY;
    g_segAZ = segAZ;
    g_segBX = segBX;
    g_segBY = segBY;
    g_segBZ = segBZ;
    g_prevCenterX = prevCenterX;
    g_prevCenterY = prevCenterY;
    g_prevCenterZ = prevCenterZ;
    g_radius = radius;
    g_radiusSq = radius * radius;
    g_slopeCos = Math.cos(maxSlopeAngleDeg * DEG_TO_RAD);

    g_collided = false;
    g_hitFloor = false;
    g_hitWall = false;
    g_hitCeiling = false;
    g_maxWallContactY = -Infinity;

    for (let i = 0, len = colliders.length; i < len; i++) {
        const mesh = colliders[i];
        if (!mesh || !mesh.visible) continue;
        const geometry = mesh.geometry;
        if (!geometry) continue;
        const bvh = geometry.bvh;
        if (!bvh || bvh.nodeCount === 0) continue;

        const worldMat = resolveWorldMatrix(mesh);
        if (!mat4.invert(g_invModelMatrix, worldMat)) continue;

        // 현재 캡슐의 월드 AABB 계산 (이전 콜라이더 밀어내기 반영)
        const wMinX = (g_segAX < g_segBX ? g_segAX : g_segBX) - radius;
        const wMinY = (g_segAY < g_segBY ? g_segAY : g_segBY) - radius;
        const wMinZ = (g_segAZ < g_segBZ ? g_segAZ : g_segBZ) - radius;
        const wMaxX = (g_segAX > g_segBX ? g_segAX : g_segBX) + radius;
        const wMaxY = (g_segAY > g_segBY ? g_segAY : g_segBY) + radius;
        const wMaxZ = (g_segAZ > g_segBZ ? g_segAZ : g_segBZ) + radius;

        transformWorldAABBToLocal(wMinX, wMinY, wMinZ, wMaxX, wMaxY, wMaxZ, g_invModelMatrix);

        g_activeVertexData = bvh.vertexData;
        g_activeStride = bvh.stride;
        g_activeWorldMat = worldMat;

        bvh.shapecast(g_intersectsBounds, g_intersectsTriangle);
    }

    g_activeVertexData = null;

    outResult.collided = g_collided;
    outResult.hitFloor = g_hitFloor;
    outResult.hitWall = g_hitWall;
    outResult.hitCeiling = g_hitCeiling;
    outResult.segAX = g_segAX;
    outResult.segAY = g_segAY;
    outResult.segAZ = g_segAZ;
    outResult.segBX = g_segBX;
    outResult.segBY = g_segBY;
    outResult.segBZ = g_segBZ;
    outResult.maxWallContactY = g_maxWallContactY;

    return outResult;
}
