import {mat4} from "gl-matrix";
import consoleAndThrowError from "../utils/consoleAndThrowError";

const SAT_EPSILON = 1e-6;

/**
 * [KO] 3차원 방향성 경계 상자(Oriented Bounding Box) 클래스입니다.
 * [EN] 3D Oriented Bounding Box (OBB) class.
 *
 * [KO] 중심 좌표, 세 축의 반치수(Half Extents), 방향 행렬(`mat4`)을 기반으로 회전된 경계 상자를 정의하며 분리축 정리(SAT) 기반 교차 판정 및 점 포함 여부를 검사합니다.
 * [EN] Defines an oriented bounding box using center coordinates, half-extents along three axes, and an orientation matrix (`mat4`), providing Separating Axis Theorem (SAT) intersection and point containment tests.
 *
 * ### Example
 * ```typescript
 * const obb = new RedGPU.Bound.OBB([0, 0, 0], [1, 1, 1], orientationMatrix);
 * const intersects = obb.intersects(otherOBB);
 * ```
 *
 * @see [Mesh BoundBox example](/RedGPU/examples/3d/mesh/boundBox/meshBoundBox/)
 * @see [Mesh OBB Intersects example](/RedGPU/examples/3d/mesh/boundBox/meshOBBIntersects/)
 * @category Bound
 */
class OBB {
    /**
     * [KO] X축 중심 좌표입니다.
     * [EN] Center X coordinate.
     */
    readonly centerX: number;
    /**
     * [KO] Y축 중심 좌표입니다.
     * [EN] Center Y coordinate.
     */
    readonly centerY: number;
    /**
     * [KO] Z축 중심 좌표입니다.
     * [EN] Center Z coordinate.
     */
    readonly centerZ: number;
    /**
     * [KO] 로컬 X축 방향의 반치수(Half Extent)입니다.
     * [EN] Half extent along the local X-axis.
     */
    readonly halfExtentX: number;
    /**
     * [KO] 로컬 Y축 방향의 반치수(Half Extent)입니다.
     * [EN] Half extent along the local Y-axis.
     */
    readonly halfExtentY: number;
    /**
     * [KO] 로컬 Z축 방향의 반치수(Half Extent)입니다.
     * [EN] Half extent along the local Z-axis.
     */
    readonly halfExtentZ: number;
    /**
     * [KO] 경계 상자의 회전 방향을 나타내는 4x4 행렬(`mat4`)입니다.
     * [EN] 4x4 matrix (`mat4`) representing the rotational orientation of the bounding box.
     */
    readonly orientation: mat4;
    /**
     * [KO] 경계 상자의 중심 좌표 `[x, y, z]` 튜플입니다.
     * [EN] Center coordinates `[x, y, z]` tuple of the bounding box.
     */
    readonly center: [number, number, number];
    /**
     * [KO] 경계 상자의 세 축 반치수 `[x, y, z]` 튜플입니다.
     * [EN] Half extents `[x, y, z]` tuple along the three axes of the bounding box.
     */
    readonly halfExtents: [number, number, number];
    /**
     * [KO] 경계 상자의 중심에서 꼭짓점까지의 유클리드 거리(외접 구 반지름)입니다.
     * [EN] Euclidean distance from the center of the bounding box to a corner vertex (bounding sphere radius).
     */
    readonly geometryRadius: number;

    /**
     * [KO] `OBB` 인스턴스를 생성합니다.
     * [EN] Creates an `OBB` instance.
     *
     * ### Example
     * ```typescript
     * const obb = new RedGPU.Bound.OBB([0, 0, 0], [1, 2, 1], orientationMatrix);
     * ```
     *
     * @param center -
     * [KO] 중심 좌표 `[x, y, z]`
     * [EN] Center coordinates `[x, y, z]`
     * @param halfExtents -
     * [KO] 각 축의 반치수 `[x, y, z]`
     * [EN] Half extents `[x, y, z]` along each axis
     * @param orientation -
     * [KO] 4x4 방향 행렬(`mat4`)
     * [EN] 4x4 orientation matrix (`mat4`)
     */
    constructor(
        center: [number, number, number],
        halfExtents: [number, number, number],
        orientation: mat4
    ) {
        this.centerX = center[0];
        this.centerY = center[1];
        this.centerZ = center[2];
        this.halfExtentX = halfExtents[0];
        this.halfExtentY = halfExtents[1];
        this.halfExtentZ = halfExtents[2];
        this.center = [this.centerX, this.centerY, this.centerZ];
        this.halfExtents = [this.halfExtentX, this.halfExtentY, this.halfExtentZ];
        this.orientation = mat4.clone(orientation);
        this.geometryRadius = Math.sqrt(
            this.halfExtentX ** 2 +
            this.halfExtentY ** 2 +
            this.halfExtentZ ** 2
        );
    }

    /**
     * [KO] 분리축 정리(SAT)를 사용하여 다른 `OBB` 인스턴스와의 교차 여부를 판정합니다.
     * [EN] Determines whether this box intersects with another `OBB` instance using the Separating Axis Theorem (SAT).
     *
     * ### Example
     * ```typescript
     * const isIntersecting = obb.intersects(otherOBB);
     * ```
     *
     * @param other -
     * [KO] 교차 여부를 검사할 대상 `OBB` 인스턴스
     * [EN] Target `OBB` instance to test for intersection
     * @returns
     * [KO] 교차 시 `true`, 그렇지 않으면 `false`
     * [EN] `true` if intersecting, otherwise `false`
     */
    intersects(other: OBB): boolean {
        if (!(other instanceof OBB)) {
            consoleAndThrowError('allow only OBB instance');
        }
        const dx = other.centerX - this.centerX;
        const dy = other.centerY - this.centerY;
        const dz = other.centerZ - this.centerZ;
        const radiusSum = this.geometryRadius + other.geometryRadius;
        if (dx * dx + dy * dy + dz * dz > radiusSum * radiusSum) {
            return false;
        }

        const mA = this.orientation;
        const mB = other.orientation;
        const a0 = this.halfExtentX, a1 = this.halfExtentY, a2 = this.halfExtentZ;
        const b0 = other.halfExtentX, b1 = other.halfExtentY, b2 = other.halfExtentZ;

        const ax0 = mA[0], ay0 = mA[1], az0 = mA[2];
        const ax1 = mA[4], ay1 = mA[5], az1 = mA[6];
        const ax2 = mA[8], ay2 = mA[9], az2 = mA[10];

        const bx0 = mB[0], by0 = mB[1], bz0 = mB[2];
        const bx1 = mB[4], by1 = mB[5], bz1 = mB[6];
        const bx2 = mB[8], by2 = mB[9], bz2 = mB[10];

        const t0 = dx * ax0 + dy * ay0 + dz * az0;
        const t1 = dx * ax1 + dy * ay1 + dz * az1;
        const t2 = dx * ax2 + dy * ay2 + dz * az2;

        const r00 = ax0 * bx0 + ay0 * by0 + az0 * bz0;
        const r01 = ax0 * bx1 + ay0 * by1 + az0 * bz1;
        const r02 = ax0 * bx2 + ay0 * by2 + az0 * bz2;
        const r10 = ax1 * bx0 + ay1 * by0 + az1 * bz0;
        const r11 = ax1 * bx1 + ay1 * by1 + az1 * bz1;
        const r12 = ax1 * bx2 + ay1 * by2 + az1 * bz2;
        const r20 = ax2 * bx0 + ay2 * by0 + az2 * bz0;
        const r21 = ax2 * bx1 + ay2 * by1 + az2 * bz1;
        const r22 = ax2 * bx2 + ay2 * by2 + az2 * bz2;

        const ar00 = Math.abs(r00) + SAT_EPSILON;
        const ar01 = Math.abs(r01) + SAT_EPSILON;
        const ar02 = Math.abs(r02) + SAT_EPSILON;
        const ar10 = Math.abs(r10) + SAT_EPSILON;
        const ar11 = Math.abs(r11) + SAT_EPSILON;
        const ar12 = Math.abs(r12) + SAT_EPSILON;
        const ar20 = Math.abs(r20) + SAT_EPSILON;
        const ar21 = Math.abs(r21) + SAT_EPSILON;
        const ar22 = Math.abs(r22) + SAT_EPSILON;

        // A의 3개 로컬 축 (A0, A1, A2)
        if (Math.abs(t0) > a0 + b0 * ar00 + b1 * ar01 + b2 * ar02) return false;
        if (Math.abs(t1) > a1 + b0 * ar10 + b1 * ar11 + b2 * ar12) return false;
        if (Math.abs(t2) > a2 + b0 * ar20 + b1 * ar21 + b2 * ar22) return false;

        // B의 3개 로컬 축 (B0, B1, B2)
        if (Math.abs(t0 * r00 + t1 * r10 + t2 * r20) > a0 * ar00 + a1 * ar10 + a2 * ar20 + b0) return false;
        if (Math.abs(t0 * r01 + t1 * r11 + t2 * r21) > a0 * ar01 + a1 * ar11 + a2 * ar21 + b1) return false;
        if (Math.abs(t0 * r02 + t1 * r12 + t2 * r22) > a0 * ar02 + a1 * ar12 + a2 * ar22 + b2) return false;

        // 9개 모서리 외적 축 (A_i x B_j)
        if (Math.abs(t2 * r10 - t1 * r20) > a1 * ar20 + a2 * ar10 + b1 * ar02 + b2 * ar01) return false;
        if (Math.abs(t2 * r11 - t1 * r21) > a1 * ar21 + a2 * ar11 + b0 * ar02 + b2 * ar00) return false;
        if (Math.abs(t2 * r12 - t1 * r22) > a1 * ar22 + a2 * ar12 + b0 * ar01 + b1 * ar00) return false;

        if (Math.abs(t0 * r20 - t2 * r00) > a0 * ar20 + a2 * ar00 + b1 * ar12 + b2 * ar11) return false;
        if (Math.abs(t0 * r21 - t2 * r01) > a0 * ar21 + a2 * ar01 + b0 * ar12 + b2 * ar10) return false;
        if (Math.abs(t0 * r22 - t2 * r02) > a0 * ar22 + a2 * ar02 + b0 * ar11 + b1 * ar10) return false;

        if (Math.abs(t1 * r00 - t0 * r10) > a0 * ar10 + a1 * ar00 + b1 * ar22 + b2 * ar21) return false;
        if (Math.abs(t1 * r01 - t0 * r11) > a0 * ar11 + a1 * ar01 + b0 * ar22 + b2 * ar20) return false;
        if (Math.abs(t1 * r02 - t0 * r12) > a0 * ar12 + a1 * ar02 + b0 * ar21 + b1 * ar20) return false;

        return true;
    }

    /**
     * [KO] 지정한 3차원 좌표 또는 점이 `OBB` 내부에 포함되는지 확인합니다.
     * [EN] Checks whether the specified 3D coordinate or point is contained within the `OBB`.
     *
     * ### Example
     * ```typescript
     * const isInside = obb.contains(0, 0, 0);
     * const isPointInside = obb.contains([0, 0, 0]);
     * ```
     *
     * @param pointOrX -
     * [KO] `[x, y, z]` 좌표 튜플 배열 또는 X축 좌표
     * [EN] `[x, y, z]` coordinate tuple array or X-axis coordinate
     * @param y -
     * [KO] Y축 좌표 (`pointOrX`가 숫자인 경우 사용)
     * [EN] Y-axis coordinate (used when `pointOrX` is a number)
     * @param z -
     * [KO] Z축 좌표 (`pointOrX`가 숫자인 경우 사용)
     * [EN] Z-axis coordinate (used when `pointOrX` is a number)
     * @returns
     * [KO] 포함 시 `true`, 그렇지 않으면 `false`
     * [EN] `true` if contained, otherwise `false`
     */
    contains(pointOrX: [number, number, number] | number, y?: number, z?: number): boolean {
        let px: number;
        let py: number;
        let pz: number;
        if (Array.isArray(pointOrX)) {
            px = pointOrX[0];
            py = pointOrX[1];
            pz = pointOrX[2];
        } else {
            if (y === undefined || z === undefined) return false;
            px = pointOrX;
            py = y;
            pz = z;
        }
        const dx = px - this.centerX;
        const dy = py - this.centerY;
        const dz = pz - this.centerZ;
        const m = this.orientation;

        const projX = dx * m[0] + dy * m[1] + dz * m[2];
        if (!(Math.abs(projX) <= this.halfExtentX)) return false;
        const projY = dx * m[4] + dy * m[5] + dz * m[6];
        if (!(Math.abs(projY) <= this.halfExtentY)) return false;
        const projZ = dx * m[8] + dy * m[9] + dz * m[10];
        return Math.abs(projZ) <= this.halfExtentZ;
    }

    /**
     * [KO] 현재 `OBB`와 동일한 속성을 가진 새 `OBB` 인스턴스를 복제하여 반환합니다.
     * [EN] Clones and returns a new `OBB` instance with the same properties as the current `OBB`.
     *
     * ### Example
     * ```typescript
     * const clonedOBB = obb.clone();
     * ```
     *
     * @returns
     * [KO] 복제된 `OBB` 인스턴스
     * [EN] Cloned `OBB` instance
     */
    clone(): OBB {
        return new OBB(
            [this.centerX, this.centerY, this.centerZ],
            [this.halfExtentX, this.halfExtentY, this.halfExtentZ],
            this.orientation
        );
    }
}

Object.freeze(OBB);
export default OBB;
