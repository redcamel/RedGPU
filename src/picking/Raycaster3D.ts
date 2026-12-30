import {mat4, vec2, vec3, vec4} from "gl-matrix";
import OrthographicCamera from "../camera/camera/OrthographicCamera";
import Ray from "../math/Ray";
import type AView from "../display/view/core/AView";
import Mesh from "../display/mesh/Mesh";

interface PickableBillboardMesh extends Mesh {
    useBillboard?: boolean;
    usePixelSize?: boolean;
    pixelSize?: number;
    renderRatioX?: number;
    renderRatioY?: number;
}


/**
 * [KO] 3D 공간에서 카메라와 화면 좌표를 기반으로 광선(`Ray`)을 투사하여 메시와의 정밀한 삼각형 단위 교차를 검사하는 클래스입니다.
 * [EN] Class that casts a `Ray` in 3D space based on camera and screen coordinates to perform precise triangle-level intersection tests with meshes.
 *
 * ### Example
 * ```typescript
 * const raycaster = new RedGPU.Picking.Raycaster3D();
 * // [KO] 화면 좌표와 뷰를 기반으로 광선 설정 및 교차 검사 수행
 * // [EN] Set ray based on screen coordinates and view, then perform intersection test
 * raycaster.setFromCamera(mouseX, mouseY, view);
 * const intersects = raycaster.intersectObjects(scene.children);
 * ```
 *
 * @see [MouseEvent (Raycasting) example](/RedGPU/examples/3d/interaction/mouseEvent/raycasting/)
 * @see [MouseEvent (Raycasting BVH) example](/RedGPU/examples/3d/interaction/mouseEvent/raycastingBVH/)
 * @category Picking
 */
class Raycaster3D {
    /**
     * [KO] 내부적으로 관리되는 광선(`Ray`) 객체
     * [EN] Internally managed `Ray` object
     */
    readonly ray: Ray;

    /**
     * [KO] 교차 검사 시 고려할 카메라로부터의 최소 거리 (기본값: `0`)
     * [EN] Minimum distance from the camera to consider for intersection (default: `0`)
     */
    near: number = 0;

    /**
     * [KO] 교차 검사 시 고려할 카메라로부터의 최대 거리 (기본값: `Infinity`)
     * [EN] Maximum distance from the camera to consider for intersection (default: `Infinity`)
     */
    far: number = Infinity;

    /**
     * [KO] `true`로 설정하면 `GeometryBVH` 근거리 우선 가지치기를 활성화하여 가장 가까운 1건의 교차 결과만 반환합니다. (기본값: `false`)
     * [EN] When `true`, enables `GeometryBVH` near-first subtree pruning and returns only the closest hit. (default: `false`)
     */
    firstHitOnly: boolean = false;

    #tempMat4 = mat4.create();
    #tempMat4_2 = mat4.create();
    #tempMat4_3 = mat4.create();
    #tempVec3 = vec3.create();
    #tempVec4 = vec4.create();
    #tempVec4_2 = vec4.create();
    #localRay = new Ray();
    #v0 = vec3.create();
    #v1 = vec3.create();
    #v2 = vec3.create();
    #uv0 = vec2.create();
    #uv1 = vec2.create();
    #uv2 = vec2.create();
    #view: AView | null = null;
    #screenPoint: vec2 = vec2.create();

    /**
     * [KO] `Raycaster3D` 인스턴스를 생성합니다.
     * [EN] Creates a `Raycaster3D` instance.
     */
    constructor() {
        this.ray = new Ray();
    }

    /**
     * [KO] 화면 좌표와 `View3D`의 카메라 정보를 기반으로 광선을 설정합니다.
     * [EN] Sets the ray based on screen coordinates and camera information of `View3D`.
     *
     * ### Example
     * ```typescript
     * raycaster.setFromCamera(mouseX, mouseY, view);
     * ```
     *
     * @param screenX -
     * [KO] 화면 X 좌표
     * [EN] Screen X coordinate
     * @param screenY -
     * [KO] 화면 Y 좌표
     * [EN] Screen Y coordinate
     * @param view -
     * [KO] 대상 `AView` (예: `View3D`) 인스턴스
     * [EN] Target `AView` (e.g., `View3D`) instance
     */
    setFromCamera(screenX: number, screenY: number, view: AView): void {
        const {rawCamera, redGPUContext, pixelRectArray} = view;
        const width = pixelRectArray[2];
        const height = pixelRectArray[3];
        const dpr = window.devicePixelRatio || 1;
        const renderScale = redGPUContext.renderScale || 1;

        const physicalX = screenX * dpr * renderScale;
        const physicalY = screenY * dpr * renderScale;

        const ndcX = width > 0 ? (physicalX / width) * 2 - 1 : 0;
        const ndcY = height > 0 ? -(physicalY / height) * 2 + 1 : 0;
        vec2.set(this.#screenPoint, ndcX, ndcY);

        this.#view = view;

        const pvMatrix = mat4.multiply(this.#tempMat4, view.noneJitterProjectionMatrix, rawCamera.viewMatrix);
        const invPV = mat4.invert(this.#tempMat4_2, pvMatrix);

        if (invPV) {
            if (rawCamera instanceof OrthographicCamera) {
                const nearClip = this.#tempVec4;
                const farClip = this.#tempVec4_2;
                vec4.set(nearClip, ndcX, ndcY, 0, 1);
                vec4.set(farClip, ndcX, ndcY, 1, 1);
                vec4.transformMat4(nearClip, nearClip, invPV);
                vec4.transformMat4(farClip, farClip, invPV);

                const invNearW = nearClip[3] !== 0 ? 1 / nearClip[3] : 1;
                const invFarW = farClip[3] !== 0 ? 1 / farClip[3] : 1;

                vec3.set(
                    this.ray.origin,
                    nearClip[0] * invNearW,
                    nearClip[1] * invNearW,
                    nearClip[2] * invNearW
                );
                vec3.set(
                    this.#tempVec3,
                    farClip[0] * invFarW,
                    farClip[1] * invFarW,
                    farClip[2] * invFarW
                );
                vec3.subtract(this.ray.direction, this.#tempVec3, this.ray.origin);
                vec3.normalize(this.ray.direction, this.ray.direction);

                this.near = 0;
                this.far = Math.max(0, rawCamera.farClipping - rawCamera.nearClipping);
            } else {
                const targetClip = this.#tempVec4;
                vec4.set(targetClip, ndcX, ndcY, 0.5, 1);
                vec4.transformMat4(targetClip, targetClip, invPV);

                const invW = targetClip[3] !== 0 ? 1 / targetClip[3] : 1;
                vec3.set(this.ray.origin, rawCamera.x, rawCamera.y, rawCamera.z);
                vec3.set(
                    this.#tempVec3,
                    targetClip[0] * invW,
                    targetClip[1] * invW,
                    targetClip[2] * invW
                );
                vec3.subtract(this.ray.direction, this.#tempVec3, this.ray.origin);
                vec3.normalize(this.ray.direction, this.ray.direction);

                if ('nearClipping' in rawCamera) this.near = rawCamera.nearClipping;
                if ('farClipping' in rawCamera) this.far = rawCamera.farClipping;
            }
        } else {
            vec3.set(this.ray.origin, rawCamera.x, rawCamera.y, rawCamera.z);
            vec3.set(this.ray.direction, 0, 0, -1);
            if ('nearClipping' in rawCamera) this.near = rawCamera.nearClipping;
            if ('farClipping' in rawCamera) this.far = rawCamera.farClipping;
        }
    }

    /**
     * [KO] 단일 메시 객체와의 교차 여부를 검사합니다.
     * [EN] Checks for intersection with a single mesh object.
     *
     * ### Example
     * ```typescript
     * const result = raycaster.intersectObject(mesh);
     * ```
     *
     * @param mesh -
     * [KO] 검사할 메시 객체
     * [EN] Mesh object to check
     * @param recursive -
     * [KO] 자식 객체도 포함할지 여부 (기본값: `true`)
     * [EN] Whether to include child objects (default: `true`)
     * @returns
     * [KO] 거리순으로 정렬된 교차 결과 배열 (`RayIntersectResult[]`)
     * [EN] Array of intersection results sorted by distance (`RayIntersectResult[]`)
     */
    intersectObject(mesh: Mesh, recursive: boolean = true): RayIntersectResult[] {
        const intersects: RayIntersectResult[] = [];
        this.#intersectObject(mesh, recursive, intersects);
        intersects.sort((a, b) => a.distance - b.distance);
        if (this.firstHitOnly && intersects.length > 1) {
            intersects.length = 1;
        }
        return intersects;
    }

    /**
     * [KO] 여러 메시 객체와의 교차 여부를 검사합니다.
     * [EN] Checks for intersections with multiple mesh objects.
     *
     * ### Example
     * ```typescript
     * const results = raycaster.intersectObjects(scene.children);
     * ```
     *
     * @param meshes -
     * [KO] 검사할 메시 객체 배열
     * [EN] Array of mesh objects to check
     * @param recursive -
     * [KO] 자식 객체도 포함할지 여부 (기본값: `true`)
     * [EN] Whether to include child objects (default: `true`)
     * @returns
     * [KO] 거리순으로 정렬된 교차 결과 배열 (`RayIntersectResult[]`)
     * [EN] Array of intersection results sorted by distance (`RayIntersectResult[]`)
     */
    intersectObjects(meshes: Mesh[], recursive: boolean = true): RayIntersectResult[] {
        const intersects: RayIntersectResult[] = [];
        for (const mesh of meshes) {
            this.#intersectObject(mesh, recursive, intersects);
        }
        intersects.sort((a, b) => a.distance - b.distance);
        if (this.firstHitOnly && intersects.length > 1) {
            intersects.length = 1;
        }
        return intersects;
    }

    #intersectObject(mesh: PickableBillboardMesh, recursive: boolean, intersects: RayIntersectResult[]): void {
        const isBillboard = mesh.useBillboard;
        const rx = mesh.renderRatioX || 1;
        const ry = mesh.renderRatioY || 1;

        if (isBillboard && this.#view) {
            const usePixelSize = mesh.usePixelSize;
            if (usePixelSize) {
                this.#intersectPixelBillboard(mesh, intersects);
            } else {
                this.#intersectWorldBillboard(mesh, intersects);
            }
        } else if (mesh.geometry) {
            const usePixelSize = mesh.usePixelSize;
            const effectiveModelMatrix = this.#tempMat4_2;
            mat4.copy(effectiveModelMatrix, mesh.modelMatrix);

            if (usePixelSize && this.#view) {
                const {rawCamera, projectionMatrix, pixelRectObject} = this.#view;
                const m = mesh.modelMatrix;
                const centerWorld = vec3.fromValues(m[12], m[13], m[14]);
                const centerView = vec3.transformMat4(this.#tempVec3, centerWorld, rawCamera.viewMatrix);
                const centerClip = vec4.transformMat4(this.#tempMat4, vec4.fromValues(centerView[0], centerView[1], centerView[2], 1.0), projectionMatrix);
                if (centerClip[3] > 0) {
                    const physicalPixelSize = (mesh.pixelSize || 1) * window.devicePixelRatio;
                    const pixelWorldScale = (physicalPixelSize / pixelRectObject.height) * (2.0 * centerClip[3] / Math.abs(projectionMatrix[5]));
                    mat4.scale(effectiveModelMatrix, effectiveModelMatrix, [rx * pixelWorldScale, ry * pixelWorldScale, 1]);
                    this.#intersectNarrowPhase(mesh, effectiveModelMatrix, intersects, true);
                }
            } else if (rx !== 1 || ry !== 1) {
                mat4.scale(effectiveModelMatrix, effectiveModelMatrix, [rx, ry, 1]);
                this.#intersectNarrowPhase(mesh, effectiveModelMatrix, intersects, true);
            } else {
                const worldAABB = mesh.boundingAABB;
                if (this.ray.intersectBox(worldAABB)) {
                    this.#intersectNarrowPhase(mesh, mesh.modelMatrix, intersects, true);
                }
            }
        }

        if (recursive && mesh.children) {
            for (const child of mesh.children) {
                this.#intersectObject(child, recursive, intersects);
            }
        }
    }

    #intersectPixelBillboard(mesh: PickableBillboardMesh, intersects: RayIntersectResult[]) {
        const view = this.#view;
        if (!view) return;
        const m = mesh.modelMatrix;
        const pixelSize = mesh.pixelSize ?? 1;

        const rx = mesh.renderRatioX || 1;
        const ry = mesh.renderRatioY || 1;

        const {rawCamera, projectionMatrix, pixelRectObject} = view;

        const centerWorld = vec3.fromValues(m[12], m[13], m[14]);
        const centerView = vec3.transformMat4(this.#tempVec3, centerWorld, rawCamera.viewMatrix);
        const centerClip = vec4.transformMat4(this.#tempMat4, vec4.fromValues(centerView[0], centerView[1], centerView[2], 1.0), projectionMatrix);

        if (centerClip[3] <= 0) return;

        const ndcX = centerClip[0] / centerClip[3];
        const ndcY = centerClip[1] / centerClip[3];

        const mouseX = this.#screenPoint[0];
        const mouseY = this.#screenPoint[1];

        const physicalPixelSize = pixelSize * window.devicePixelRatio;
        const scaleX = (physicalPixelSize / pixelRectObject.width) * 2.0 * (rx / ry);
        const scaleY = (physicalPixelSize / pixelRectObject.height) * 2.0;

        if (
            Math.abs(mouseX - ndcX) <= scaleX * 0.5 &&
            Math.abs(mouseY - ndcY) <= scaleY * 0.5
        ) {
            const dist = vec3.distance(this.ray.origin, centerWorld);
            if (dist >= this.near && dist <= this.far) {
                const u = (mouseX - ndcX) / scaleX + 0.5;
                const v = (mouseY - ndcY) / scaleY + 0.5;

                intersects.push({
                    distance: dist,
                    point: centerWorld,
                    localPoint: vec3.fromValues(0, 0, 0),
                    object: mesh,
                    faceIndex: 0,
                    uv: vec2.fromValues(u, 1.0 - v),
                    ray: this.ray.clone()
                });
            }
        }
    }

    #intersectWorldBillboard(mesh: PickableBillboardMesh, intersects: RayIntersectResult[]) {
        const view = this.#view;
        if (!view) return;
        const m = mesh.modelMatrix;
        const rx = mesh.renderRatioX || 1;
        const ry = mesh.renderRatioY || 1;

        const invView = mat4.invert(this.#tempMat4_2, view.rawCamera.viewMatrix);
        if (!invView) return;
        const billboardWorldMatrix = this.#tempMat4_3;
        mat4.copy(billboardWorldMatrix, invView);

        billboardWorldMatrix[12] = m[12];
        billboardWorldMatrix[13] = m[13];
        billboardWorldMatrix[14] = m[14];

        const sx = Math.hypot(m[0], m[1], m[2]);
        const sy = Math.hypot(m[4], m[5], m[6]);
        const sz = Math.hypot(m[8], m[9], m[10]);
        mat4.scale(billboardWorldMatrix, billboardWorldMatrix, [sx * rx, sy * ry, sz]);

        this.#intersectNarrowPhase(mesh, billboardWorldMatrix, intersects, false);
    }

    #intersectNarrowPhase(mesh: Mesh, modelMatrix: mat4, intersects: RayIntersectResult[], backfaceCulling: boolean): void {
        const localRay = this.#localRay;
        vec3.copy(localRay.origin, this.ray.origin);
        vec3.copy(localRay.direction, this.ray.direction);

        const invModelMatrix = mat4.invert(this.#tempMat4, modelMatrix);
        if (!invModelMatrix) return;

        localRay.applyMatrix4(invModelMatrix);

        const geometry = mesh.geometry;
        if (!geometry) return;
        const vertexBuffer = geometry.vertexBuffer;
        const indexBuffer = geometry.indexBuffer;
        const data = vertexBuffer.data;
        const stride = vertexBuffer.interleavedStruct.arrayStride / 4;
        const indices = indexBuffer ? indexBuffer.data : null;

        const bvh = typeof geometry.getOrBuildBVH === 'function' ? geometry.getOrBuildBVH() : null;
        if (bvh) {
            if (this.firstHitOnly) {
                let bestHit: RayIntersectResult | null = null;
                let bestDist = Infinity;
                bvh.raycast(localRay, (triIndex: number) => {
                    const base = triIndex * 3;
                    const i0 = indices ? indices[base] : base;
                    const i1 = indices ? indices[base + 1] : base + 1;
                    const i2 = indices ? indices[base + 2] : base + 2;
                    const hit = this.#testTriangle(localRay, mesh, modelMatrix, data, stride, i0, i1, i2, triIndex, backfaceCulling);
                    if (hit && hit.result.distance < bestDist) {
                        bestDist = hit.result.distance;
                        bestHit = hit.result;
                        return hit.localT;
                    }
                    return -1;
                }, true);
                if (bestHit) {
                    intersects.push(bestHit);
                }
            } else {
                bvh.raycast(localRay, (triIndex: number) => {
                    const base = triIndex * 3;
                    const i0 = indices ? indices[base] : base;
                    const i1 = indices ? indices[base + 1] : base + 1;
                    const i2 = indices ? indices[base + 2] : base + 2;
                    const hit = this.#testTriangle(localRay, mesh, modelMatrix, data, stride, i0, i1, i2, triIndex, backfaceCulling);
                    if (hit) {
                        intersects.push(hit.result);
                    }
                    return -1;
                }, false);
            }
            return;
        }

        if (indices) {
            const triCount = Math.floor(indices.length / 3);
            for (let triIndex = 0; triIndex < triCount; triIndex++) {
                const base = triIndex * 3;
                const hit = this.#testTriangle(localRay, mesh, modelMatrix, data, stride, indices[base], indices[base + 1], indices[base + 2], triIndex, backfaceCulling);
                if (hit) {
                    intersects.push(hit.result);
                }
            }
        } else {
            const triCount = Math.floor(vertexBuffer.vertexCount / 3);
            for (let triIndex = 0; triIndex < triCount; triIndex++) {
                const base = triIndex * 3;
                const hit = this.#testTriangle(localRay, mesh, modelMatrix, data, stride, base, base + 1, base + 2, triIndex, backfaceCulling);
                if (hit) {
                    intersects.push(hit.result);
                }
            }
        }
    }

    #testTriangle(
        localRay: Ray,
        mesh: Mesh,
        modelMatrix: mat4,
        data: Float32Array,
        stride: number,
        i0: number, i1: number, i2: number,
        triIndex: number,
        backfaceCulling: boolean
    ): { result: RayIntersectResult; localT: number } | null {
        const v0 = this.#v0;
        const v1 = this.#v1;
        const v2 = this.#v2;
        const o0 = i0 * stride;
        const o1 = i1 * stride;
        const o2 = i2 * stride;

        v0[0] = data[o0];
        v0[1] = data[o0 + 1];
        v0[2] = data[o0 + 2];
        v1[0] = data[o1];
        v1[1] = data[o1 + 1];
        v1[2] = data[o1 + 2];
        v2[0] = data[o2];
        v2[1] = data[o2 + 1];
        v2[2] = data[o2 + 2];

        const hit = localRay.intersectTriangleBarycentric(v0, v1, v2, backfaceCulling);
        if (!hit) return null;

        const {point: localIntersectPoint, t: localT, u, v} = hit;
        const worldIntersectPoint = vec3.create();
        vec3.transformMat4(worldIntersectPoint, localIntersectPoint, modelMatrix);

        const distance = vec3.distance(this.ray.origin, worldIntersectPoint);
        if (distance < this.near || distance > this.far) return null;

        let hitUV: vec2 | undefined;
        if (stride >= 8) {
            const uv0 = this.#uv0;
            const uv1 = this.#uv1;
            const uv2 = this.#uv2;
            uv0[0] = data[o0 + 6];
            uv0[1] = data[o0 + 7];
            uv1[0] = data[o1 + 6];
            uv1[1] = data[o1 + 7];
            uv2[0] = data[o2 + 6];
            uv2[1] = data[o2 + 7];

            hitUV = vec2.create();
            const w = 1 - u - v;
            vec2.scaleAndAdd(hitUV, hitUV, uv0, w);
            vec2.scaleAndAdd(hitUV, hitUV, uv1, u);
            vec2.scaleAndAdd(hitUV, hitUV, uv2, v);
        }

        return {
            localT,
            result: {
                distance,
                point: worldIntersectPoint,
                localPoint: localIntersectPoint,
                object: mesh,
                faceIndex: triIndex,
                uv: hitUV,
                ray: this.ray.clone()
            }
        };
    }
}

Object.freeze(Raycaster3D);
export default Raycaster3D

/**
 * [KO] 레이캐스팅 교차 검사 결과를 나타내는 인터페이스입니다.
 * [EN] Interface representing the result of a raycasting intersection test.
 * @category Picking
 */
export interface RayIntersectResult {
    /**
     * [KO] 광선 시작점부터 교차 지점까지의 거리
     * [EN] Distance from ray origin to intersection point
     */
    distance: number;
    /**
     * [KO] 월드 공간상의 교차 지점 좌표 (`vec3`)
     * [EN] Intersection point coordinates in world space (`vec3`)
     */
    point: vec3;
    /**
     * [KO] 객체의 로컬 공간상의 교차 지점 좌표 (`vec3`)
     * [EN] Intersection point coordinates in the object's local space (`vec3`)
     */
    localPoint: vec3;
    /**
     * [KO] 교차된 메시(`Mesh`) 객체
     * [EN] Intersected `Mesh` object
     */
    object: Mesh;
    /**
     * [KO] 교차된 삼각형의 면 인덱스
     * [EN] Face index of the intersected triangle
     */
    faceIndex?: number;
    /**
     * [KO] 교차 지점의 보간된 UV 텍스처 좌표 (`vec2`)
     * [EN] Interpolated UV texture coordinates at the intersection point (`vec2`)
     */
    uv?: vec2;
    /**
     * [KO] 교차 검사에 사용된 월드 광선 (`Ray`)
     * [EN] World `Ray` used for the intersection test
     */
    ray: Ray;
}
