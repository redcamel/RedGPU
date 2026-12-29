import RedGPUContext from "../context/RedGPUContext";
import InstancingMesh from "../display/instancingMesh/InstancingMesh";
import Mesh from "../display/mesh/Mesh";
import PerspectiveCamera from "../camera/camera/PerspectiveCamera";
import View3D from "../display/view/View3D";
import validatePositiveNumberRange from "../runtimeChecker/validateFunc/validatePositiveNumberRange";
import validateUintRange from "../runtimeChecker/validateFunc/validateUintRange";
import calculateTextureByteSize from "../utils/texture/calculateTextureByteSize";
import {GPU_ALLOCATION_CATEGORY} from "../resources/core/resourceManager/ResourceManager";

import {mat4, vec3} from "gl-matrix";

const g_invVM = mat4.create();
const g_lightDir = vec3.create();
const g_lightPos = vec3.create();
const g_frustumCenter = vec3.create();
const g_snappedCenter = vec3.create();
const g_localCenter = vec3.create();
const g_up = vec3.create();
const g_p = vec3.create();
const g_zero = vec3.fromValues(0, 0, 0);

const g_lightRotMat = mat4.create();
const g_invLightRotMat = mat4.create();
const g_tempLightP = mat4.create();
const g_tempLightV = mat4.create();
const g_cascadeSplits = new Float32Array(5);

/**
 * [KO] 직사광(Directional Light)의 CSM (Cascaded Shadow Maps) 뎁스 텍스처 배열과 관련 설정을 총괄 관리하는 클래스입니다.
 * [EN] Class that manages CSM (Cascaded Shadow Maps) depth texture arrays and related settings for directional lights.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] 올바른 접근 방법
 * // [EN] Correct access method
 * const directionalShadowManager = view.directionalShadowManager;
 * ```
 *
 * @category Shadow
 */
class DirectionalShadowManager {
    #shadowDepthTextureSize: number = 2048;
    #bias: number = 0.00015;
    #strength: number = 0.9;
    #maxShadowDistance: number = 200;
    #cascadeCount: number = 4;

    #shadowDepthTexture: GPUTexture | null = null;
    #shadowDepthTextureView: GPUTextureView | null = null;
    #cascadeLayerViews: GPUTextureView[] = [];
    #shadowDepthTextureEmpty: GPUTexture | null = null;
    #shadowDepthTextureViewEmpty: GPUTextureView | null = null;

    #redGPUContext: RedGPUContext | null = null;
    #castingList: (Mesh | InstancingMesh)[] = [];
    #videoMemorySize: number = 0;

    #cascadeSplitDepths: Float32Array = new Float32Array(4);
    #cascadeBoundingSpheres: Float32Array = new Float32Array(16);
    #cascadeLightDistances: Float32Array = new Float32Array(4);
    #cascadeProjectionViewMatrices: mat4[] = [mat4.create(), mat4.create(), mat4.create(), mat4.create()];

    #casterAabbCenter: Float32Array = new Float32Array(3);
    #casterAabbRadius: number = -1;
    #casterBoundingCenter: Float32Array = new Float32Array(3);
    #casterBoundingRadiusSq: number = -1;
    #hasCastingListCycleStarted: boolean = false;

    /**
     * [KO] 각 캐스케이드의 월드 공간 외접구 정보 [center.x, center.y, center.z, radius] * 4 (길이 16 Float32Array)를 반환합니다.
     * [EN] Returns the world-space bounding sphere info [center.x, center.y, center.z, radius] * 4 (length 16 Float32Array) for each cascade.
     */
    get cascadeBoundingSpheres(): Float32Array {
        return this.#cascadeBoundingSpheres;
    }

    /**
     * [KO] 각 캐스케이드 중심으로부터 광원 역방향(-lightDir)으로 설정된 실제 직교 광원 거리 배열(길이 4 Float32Array)을 반환합니다.
     * [EN] Returns the array of orthographic light distances (length 4 Float32Array) along the inverse light direction (-lightDir) from each cascade center.
     */
    get cascadeLightDistances(): Float32Array {
        return this.#cascadeLightDistances;
    }

    /**
     * [KO] 캐스터들의 그림자 유효 영역 중심 좌표(vec3)를 반환합니다.
     * [EN] Returns the center coordinates (vec3) of the casters' effective shadow volume.
     */
    get casterBoundingCenter(): Float32Array {
        return this.#casterBoundingCenter;
    }

    /**
     * [KO] 캐스터들의 그림자 유효 영역 반경 제곱값을 반환합니다. (0.0: 캐스터 없음, <0.0: 전역 캐스터 존재로 가드 우회, >0.0: 유효 반경 제곱)
     * [EN] Returns the squared radius of the casters' effective shadow volume (0.0: no casters, <0.0: global casters bypass, >0.0: valid squared radius).
     */
    get casterBoundingRadiusSq(): number {
        return this.#casterBoundingRadiusSq;
    }

    /**
     * [KO] 현재 섀도우 맵이 사용하는 비디오 메모리 크기(Bytes)를 반환합니다.
     * [EN] Returns the video memory size (Bytes) used by the current shadow map.
     *
     * @returns
     * [KO] 비디오 메모리 사용량 (Bytes)
     * [EN] Video memory usage in bytes
     */
    get videoMemorySize(): number {
        return this.#videoMemorySize;
    }

    /**
     * [KO] 그림자를 생성할 대상 객체 리스트를 반환합니다.
     * [EN] Returns the list of objects that will cast shadows.
     *
     * @returns
     * [KO] 섀도우 캐스팅 대상 배열
     * [EN] Array of shadow casting objects
     */
    get castingList(): (Mesh | InstancingMesh)[] {
        return this.#castingList;
    }

    /**
     * [KO] 전체 2D Texture Array 형태의 섀도우 뎁스 텍스처 뷰를 반환합니다. (메인 렌더링 셰이더 바인딩용)
     * [EN] Returns the shadow depth texture view in 2D Texture Array dimension. (For main rendering shader binding)
     *
     * @returns
     * [KO] 2D Array 섀도우 뎁스 GPUTextureView
     * [EN] 2D Array Shadow depth GPUTextureView
     */
    get shadowDepthTextureView(): GPUTextureView | null {
        return this.#shadowDepthTextureView;
    }

    /**
     * [KO] 그림자가 없는 상태를 위한 빈(1x1x4) 2D Array 뎁스 텍스처 뷰를 반환합니다.
     * [EN] Returns an empty (1x1x4) 2D Array depth texture view for non-shadow states.
     *
     * @returns
     * [KO] 빈 뎁스 GPUTextureView
     * [EN] Empty depth GPUTextureView
     */
    get shadowDepthTextureViewEmpty(): GPUTextureView | null {
        return this.#shadowDepthTextureViewEmpty;
    }

    /**
     * [KO] 그림자 바이어스(Bias) 값을 설정합니다. (0.0 ~ 1.0)
     * [EN] Sets the shadow bias value. (0.0 to 1.0)
     *
     * @param value -
     * [KO] 바이어스 값
     * [EN] Bias value
     */
    set bias(value: number) {
        validatePositiveNumberRange(value, 0, 1);
        this.#bias = value;
    }

    /**
     * [KO] 그림자 바이어스(Bias) 값을 반환합니다.
     * [EN] Returns the shadow bias value.
     *
     * @returns
     * [KO] 바이어스 값
     * [EN] Bias value
     */
    get bias(): number {
        return this.#bias;
    }

    /**
     * [KO] 그림자의 세기(Strength) 값을 설정합니다. (0.0 ~ 1.0)
     * [EN] Sets the shadow strength value. (0.0 to 1.0)
     *
     * @param value -
     * [KO] 세기 값
     * [EN] Strength value
     */
    set strength(value: number) {
        validatePositiveNumberRange(value, 0, 1);
        this.#strength = value;
    }

    /**
     * [KO] 그림자의 세기(Strength) 값을 반환합니다.
     * [EN] Returns the shadow strength value.
     *
     * @returns
     * [KO] 세기 값 (0.0 ~ 1.0)
     * [EN] Strength value (0.0 to 1.0)
     */
    get strength(): number {
        return this.#strength;
    }

    /**
     * [KO] CSM(Cascaded Shadow Maps)의 캐스케이드 분할 수(1 ~ 4, 기본값: 3)를 반환합니다.
     * [EN] Returns the number of cascade splits for CSM (Cascaded Shadow Maps) (1 to 4, default: 3).
     *
     * @returns
     * [KO] 캐스케이드 개수
     * [EN] Cascade count
     */
    get cascadeCount(): number {
        return this.#cascadeCount;
    }

    /**
     * [KO] 직사광 그림자가 도달할 수 있는 최대 가시거리(기본값: 200m)를 반환합니다.
     * [EN] Returns the maximum shadow distance (default: 200m).
     */
    get maxShadowDistance(): number {
        return this.#maxShadowDistance;
    }

    /**
     * [KO] 직사광 그림자가 도달할 수 있는 최대 가시거리(기본값: 200m)를 설정합니다.
     * [EN] Sets the maximum shadow distance (default: 200m).
     *
     * @param value -
     * [KO] 최대 그림자 가시거리 (m)
     * [EN] Maximum shadow distance in meters
     */
    set maxShadowDistance(value: number) {
        validatePositiveNumberRange(value, 1);
        this.#maxShadowDistance = value;
    }

    /**
     * [KO] CSM(Cascaded Shadow Maps)의 캐스케이드 분할 수(1 ~ 4)를 설정합니다.
     * [EN] Sets the number of cascade splits for CSM (Cascaded Shadow Maps) (1 to 4).
     *
     * @param value -
     * [KO] 캐스케이드 개수 (1 ~ 4)
     * [EN] Cascade count (1 to 4)
     */
    set cascadeCount(value: number) {
        validateUintRange(value, 1, 4);
        this.#cascadeCount = value;
    }

    /**
     * [KO] 각 캐스케이드의 분할 깊이(Split Depth) 배열(길이 4)을 반환합니다.
     * [EN] Returns the array of split depths for each cascade (length 4).
     *
     * @returns
     * [KO] 분할 깊이 Float32Array
     * [EN] Split depth Float32Array
     */
    get cascadeSplitDepths(): Float32Array {
        return this.#cascadeSplitDepths;
    }

    /**
     * [KO] 각 캐스케이드의 투영-뷰(Projection-View) 행렬 배열(길이 4)을 반환합니다.
     * [EN] Returns the array of projection-view matrices for each cascade (length 4).
     *
     * @returns
     * [KO] 투영-뷰 행렬 배열
     * [EN] Array of projection-view matrices
     */
    get cascadeProjectionViewMatrices(): mat4[] {
        return this.#cascadeProjectionViewMatrices;
    }

    /**
     * [KO] 섀도우 뎁스 텍스처의 크기(해상도, 기본값: 2048)를 반환합니다.
     * [EN] Returns the size (resolution, default: 2048) of the shadow depth texture.
     *
     * @returns
     * [KO] 해상도 값
     * [EN] Resolution value
     */
    get shadowDepthTextureSize(): number {
        return this.#shadowDepthTextureSize;
    }

    /**
     * [KO] 섀도우 뎁스 텍스처의 크기(해상도, 기본값: 2048)를 설정합니다. (정수)
     * [EN] Sets the size (resolution, default: 2048) of the shadow depth texture. (Integer)
     *
     * @param value -
     * [KO] 해상도 값 (기본값: 2048)
     * [EN] Resolution value (default: 2048)
     */
    set shadowDepthTextureSize(value: number) {
        validateUintRange(value, 1);
        this.#shadowDepthTextureSize = value;
    }

    /**
     * [KO] 특정 캐스케이드 레이어의 단일 2D 뎁스 텍스처 뷰를 반환합니다.
     * [EN] Returns a single 2D depth texture view for a specific cascade layer.
     *
     * @param index -
     * [KO] 캐스케이드 인덱스 (0 ~ 3)
     * [EN] Cascade index (0 to 3)
     * @returns
     * [KO] 해당 레이어의 2D GPUTextureView
     * [EN] 2D GPUTextureView of the layer
     */
    getCascadeLayerView(index: number): GPUTextureView {
        return this.#cascadeLayerViews[index] || this.#shadowDepthTextureViewEmpty;
    }

    /**
     * [KO] 섀도우 캐스팅 대상 리스트를 초기화합니다.
     * [EN] Resets the list of shadow casting objects.
     */
    resetCastingList() {
        this.#castingList.length = 0;
        this.#hasCastingListCycleStarted = true;
    }

    /**
     * [KO] Auto-CSM 물리 기반 텍셀 밀도 역산 모델 및 절두체 8정점 완전 포섭 대칭 외접구(Symmetric Bounding Sphere)
     *      알고리즘을 적용하여 CSM 행렬과 분할 깊이를 직접(In-Place) 계산합니다.
     * [EN] In-place calculates jitter-free high-precision CSM matrices and split depths directly into member buffers
     *      using the Auto-CSM physical texel density inversion model and symmetric bounding sphere algorithm.
     *
     * @param view - 대상 View3D
     */
    calculateCSMMatrices(view: View3D): void {
        const rawCamera = view.rawCamera;
        const lightManager = view.scene?.lightManager;
        const directionalLights = lightManager?.directionalLights;

        const cascadeCount = Math.min(4, Math.max(1, this.#cascadeCount || 3));
        const maxDist = this.#maxShadowDistance ?? 200.0;
        const textureSize = this.#shadowDepthTextureSize || 2048;

        const splitDepths = this.#cascadeSplitDepths;
        const cascadePV = this.#cascadeProjectionViewMatrices;

        if (!directionalLights?.length || !(rawCamera instanceof PerspectiveCamera)) {
            splitDepths.fill(1000.0);
            this.#casterBoundingRadiusSq = 0.0;
            return;
        }

        const camViewMatrix = rawCamera.viewMatrix;
        if (!mat4.invert(g_invVM, camViewMatrix)) {
            splitDepths.fill(1000.0);
            this.#casterBoundingRadiusSq = 0.0;
            return;
        }

        const shadowFar = Math.min(rawCamera.farClipping, maxDist);
        const near = rawCamera.nearClipping;
        const fov = (Math.PI / 180) * rawCamera.fieldOfView;
        const aspect = view.aspect;

        const light = directionalLights[0];
        vec3.set(g_lightDir, light.direction[0], light.direction[1], light.direction[2]);
        vec3.normalize(g_lightDir, g_lightDir);

        this.#updateCasterBoundingVolume(view, g_lightDir);

        vec3.set(g_up, 0, 1, 0);
        if (Math.abs(vec3.dot(g_lightDir, g_up)) > 0.99) {
            vec3.set(g_up, 0, 0, 1);
        }

        mat4.lookAt(g_lightRotMat, g_zero, g_lightDir, g_up);
        mat4.invert(g_invLightRotMat, g_lightRotMat);

        g_cascadeSplits[0] = near;

        const tanHalfFov = Math.tan(fov * 0.5);
        const k = tanHalfFov * Math.sqrt(1.0 + aspect * aspect);
        const kSq = k * k;
        const cosTheta = 1.0 / Math.sqrt(1.0 + kSq);
        const sinTheta = k * cosTheta;

        if (cascadeCount === 1) {
            g_cascadeSplits[1] = shadowFar;
            splitDepths[0] = shadowFar;
            for (let i = 1; i < 4; i++) {
                splitDepths[i] = shadowFar * 2.0;
            }
        } else {
            const lambda = 0.75;
            const effectiveNear = Math.min(Math.max(near, 1.0), shadowFar * 0.25);
            const ratio = shadowFar / effectiveNear;
            const range = shadowFar - near;

            for (let i = 1; i <= cascadeCount; i++) {
                const p = i / cascadeCount;
                const logSplit = effectiveNear * Math.pow(ratio, p);
                const uniformSplit = near + range * p;
                const dist = (i === cascadeCount) ? shadowFar : (lambda * logSplit + (1.0 - lambda) * uniformSplit);
                g_cascadeSplits[i] = dist;
                splitDepths[i - 1] = dist;
            }

            for (let i = cascadeCount; i < 4; i++) {
                splitDepths[i] = shadowFar * 2.0;
            }
        }

        for (let c = 0; c < cascadeCount; c++) {
            const subNear = g_cascadeSplits[c];
            const subFar = g_cascadeSplits[c + 1];
            const prevSpan = c > 0 ? (subNear - g_cascadeSplits[c - 1]) : 0.0;
            const effNear = Math.max(near, subNear - prevSpan * 0.20);

            const farCornerZ = subFar * cosTheta;
            const farDiag = subFar * sinTheta;
            const cz = Math.min((effNear + subFar) * 0.5 / cosTheta, farCornerZ);
            const farDz = farCornerZ - cz;
            let sphereRadius = Math.sqrt(farDz * farDz + farDiag * farDiag);

            const rawWorldUnitsPerTexel = (sphereRadius * 2.0) / textureSize;
            sphereRadius += rawWorldUnitsPerTexel * 2.0;
            sphereRadius = Math.ceil(sphereRadius / rawWorldUnitsPerTexel) * rawWorldUnitsPerTexel;

            vec3.set(g_localCenter, 0, 0, -cz);
            vec3.transformMat4(g_frustumCenter, g_localCenter, g_invVM);

            const worldUnitsPerTexel = (sphereRadius * 2.0) / textureSize;
            vec3.transformMat4(g_p, g_frustumCenter, g_lightRotMat);
            g_p[0] = Math.floor(g_p[0] / worldUnitsPerTexel) * worldUnitsPerTexel;
            g_p[1] = Math.floor(g_p[1] / worldUnitsPerTexel) * worldUnitsPerTexel;
            vec3.transformMat4(g_snappedCenter, g_p, g_invLightRotMat);

            let lightDistance: number;
            if (this.#casterAabbRadius > 0) {
                const cdx = this.#casterAabbCenter[0] - g_snappedCenter[0];
                const cdy = this.#casterAabbCenter[1] - g_snappedCenter[1];
                const cdz = this.#casterAabbCenter[2] - g_snappedCenter[2];
                const upstreamCasterDist = -(cdx * g_lightDir[0] + cdy * g_lightDir[1] + cdz * g_lightDir[2]) + this.#casterAabbRadius;
                lightDistance = Math.max(sphereRadius, upstreamCasterDist);
            } else {
                lightDistance = Math.max(sphereRadius, shadowFar);
            }
            this.#cascadeLightDistances[c] = lightDistance;
            vec3.scaleAndAdd(g_lightPos, g_snappedCenter, g_lightDir, -lightDistance);

            mat4.lookAt(g_tempLightV, g_lightPos, g_snappedCenter, g_up);

            const left = -sphereRadius;
            const right = sphereRadius;
            const bottom = -sphereRadius;
            const top = sphereRadius;
            const nearPlane = 0.1;
            const farPlane = lightDistance + sphereRadius;

            mat4.orthoZO(g_tempLightP, left, right, bottom, top, nearPlane, farPlane);

            mat4.multiply(cascadePV[c], g_tempLightP, g_tempLightV);

            const sphereIdx = c * 4;
            this.#cascadeBoundingSpheres[sphereIdx] = g_snappedCenter[0];
            this.#cascadeBoundingSpheres[sphereIdx + 1] = g_snappedCenter[1];
            this.#cascadeBoundingSpheres[sphereIdx + 2] = g_snappedCenter[2];
            this.#cascadeBoundingSpheres[sphereIdx + 3] = sphereRadius;
        }

        for (let c = cascadeCount; c < 4; c++) {
            mat4.copy(cascadePV[c], cascadePV[cascadeCount - 1]);
            this.#cascadeLightDistances[c] = this.#cascadeLightDistances[cascadeCount - 1];
            const srcIdx = (cascadeCount - 1) * 4;
            const dstIdx = c * 4;
            this.#cascadeBoundingSpheres[dstIdx] = this.#cascadeBoundingSpheres[srcIdx];
            this.#cascadeBoundingSpheres[dstIdx + 1] = this.#cascadeBoundingSpheres[srcIdx + 1];
            this.#cascadeBoundingSpheres[dstIdx + 2] = this.#cascadeBoundingSpheres[srcIdx + 2];
            this.#cascadeBoundingSpheres[dstIdx + 3] = this.#cascadeBoundingSpheres[srcIdx + 3];
        }
    }

    /**
     * [KO] 사용 중인 GPU 리소스를 해제합니다.
     * [EN] Releases GPU resources in use.
     */
    destroy() {
        const {commandEncoderManager} = this.#redGPUContext || {};
        if (this.#shadowDepthTexture) {
            commandEncoderManager?.addDeferredDestroy(this.#shadowDepthTexture);
            this.#shadowDepthTexture = null;
            this.#shadowDepthTextureView = null;
            this.#cascadeLayerViews = [];
        }
        if (this.#shadowDepthTextureEmpty) {
            commandEncoderManager?.addDeferredDestroy(this.#shadowDepthTextureEmpty);
            this.#shadowDepthTextureEmpty = null;
            this.#shadowDepthTextureViewEmpty = null;
        }
        this.#hasCastingListCycleStarted = false;

    }

    /**
     * [KO] 내부 상태를 업데이트합니다. (주로 해상도 변경 체크)
     * [EN] Updates internal state. (Mainly checks for resolution changes)
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    update(redGPUContext: RedGPUContext): boolean {
        this.#redGPUContext = redGPUContext;
        return this.#checkDepthTexture();
    }

    #updateCasterBoundingVolume(view: View3D, lightDir: vec3): void {
        const landscape = view.scene?.landscape;
        if (landscape) {
            const foliageManager = landscape.foliageManager;
            if (foliageManager?.enabled) {
                const types = foliageManager.types;
                const len = types.length;
                for (let i = 0; i < len; i++) {
                    if (types[i].castShadow) {
                        this.#casterAabbRadius = -1.0;
                        this.#casterBoundingRadiusSq = -1.0;
                        return;
                    }
                }
            }
            const grassManager = landscape.grassManager;
            if (grassManager?.enabled) {
                const types = grassManager.types;
                const len = types.length;
                for (let i = 0; i < len; i++) {
                    if (types[i].castShadow) {
                        this.#casterAabbRadius = -1.0;
                        this.#casterBoundingRadiusSq = -1.0;
                        return;
                    }
                }
            }
        }

        const castingList = this.#castingList;
        const count = castingList.length;
        if (count === 0) {
            this.#casterAabbRadius = 0.0;
            this.#casterBoundingRadiusSq = this.#hasCastingListCycleStarted ? 0.0 : -1.0;
            return;
        }

        let minX = Infinity;
        let minY = Infinity;
        let minZ = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        let maxZ = -Infinity;

        for (let i = 0; i < count; i++) {
            const aabb = castingList[i].boundingAABB;
            if (aabb.minX < minX) minX = aabb.minX;
            if (aabb.maxX > maxX) maxX = aabb.maxX;
            if (aabb.minY < minY) minY = aabb.minY;
            if (aabb.maxY > maxY) maxY = aabb.maxY;
            if (aabb.minZ < minZ) minZ = aabb.minZ;
            if (aabb.maxZ > maxZ) maxZ = aabb.maxZ;
        }

        const cx = (minX + maxX) * 0.5;
        const cy = (minY + maxY) * 0.5;
        const cz = (minZ + maxZ) * 0.5;

        const dx = (maxX - minX) * 0.5;
        const dy = (maxY - minY) * 0.5;
        const dz = (maxZ - minZ) * 0.5;
        const casterRadius = Math.sqrt(dx * dx + dy * dy + dz * dz);

        this.#casterAabbCenter[0] = cx;
        this.#casterAabbCenter[1] = cy;
        this.#casterAabbCenter[2] = cz;
        this.#casterAabbRadius = casterRadius;

        const shadowDirX = lightDir[0];
        const shadowDirZ = lightDir[2];
        const horizLen = Math.sqrt(shadowDirX * shadowDirX + shadowDirZ * shadowDirZ);

        const clampedLy = Math.max(Math.abs(lightDir[1]), 0.15);
        const maxDist = this.#maxShadowDistance ?? 200.0;
        const shadowExtension = Math.min((2.0 * casterRadius) / clampedLy, maxDist);

        let normShadowDirX = 0;
        let normShadowDirZ = 0;
        if (horizLen > 0.0001) {
            const invLen = 1.0 / horizLen;
            normShadowDirX = shadowDirX * invLen;
            normShadowDirZ = shadowDirZ * invLen;
        }

        const halfExt = shadowExtension * 0.5;
        this.#casterBoundingCenter[0] = cx + normShadowDirX * halfExt;
        this.#casterBoundingCenter[1] = cy;
        this.#casterBoundingCenter[2] = cz + normShadowDirZ * halfExt;

        const shadowRadius = casterRadius + halfExt + 15.0;
        this.#casterBoundingRadiusSq = shadowRadius * shadowRadius;
    }

    #calcVideoMemory() {
        const texture = this.#shadowDepthTexture;
        if (!texture) return 0;
        this.#videoMemorySize = calculateTextureByteSize(texture);
    }

    #checkDepthTexture(): boolean {
        if (this.#shadowDepthTexture?.width !== this.#shadowDepthTextureSize) {
            this.destroy();
            this.#createDepthTexture();
            this.#calcVideoMemory();
            return true;
        }
        return false;
    }

    /**
     * [KO] 지정된 캐스케이드 인덱스에 대해 광원 방향 원통 컬링을 수행하고 그림자 깊이 맵을 렌더링합니다.
     * [EN] Performs light-axis cylinder culling and renders the shadow depth map for the specified cascade index.
     *
     * @param view -
     * [KO] 렌더링 대상 View3D 인스턴스
     * [EN] Target View3D instance
     * @param renderPassEncoder -
     * [KO] 그림자 렌더 패스 인코더
     * [EN] Shadow render pass encoder
     * @param cascadeIndex -
     * [KO] 렌더링할 캐스케이드 인덱스
     * [EN] Cascade index to render
     */
    render(view: View3D, renderPassEncoder: GPURenderPassEncoder, cascadeIndex: number): void {
        const {renderViewStateData, scene} = view;
        renderViewStateData.currentRenderPassEncoder = renderPassEncoder;
        const castingList = this.#castingList;
        const len = castingList.length;
        if (!len) return;

        const {renderResults} = renderViewStateData;
        renderPassEncoder.setBindGroup(0, view.getCascadeUniformBindGroup(cascadeIndex));

        const sphereIdx = cascadeIndex * 4;
        const cx = this.#cascadeBoundingSpheres[sphereIdx];
        const cy = this.#cascadeBoundingSpheres[sphereIdx + 1];
        const cz = this.#cascadeBoundingSpheres[sphereIdx + 2];
        const cr = this.#cascadeBoundingSpheres[sphereIdx + 3];
        const lightDistance = this.#cascadeLightDistances[cascadeIndex];

        const directionalLight = scene.lightManager?.directionalLights?.[0];
        let lx = 0;
        let ly = -1;
        let lz = 0;
        if (directionalLight) {
            const dir = directionalLight.direction;
            const d0 = dir[0];
            const d1 = dir[1];
            const d2 = dir[2];
            const invLen = 1.0 / (Math.sqrt(d0 * d0 + d1 * d1 + d2 * d2) || 1.0);
            lx = d0 * invLen;
            ly = d1 * invLen;
            lz = d2 * invLen;
        }

        for (let i = 0; i < len; i++) {
            const target = castingList[i];
            const {gpuRenderInfo} = target;
            if (!gpuRenderInfo || !gpuRenderInfo.shadowPipeline) continue;

            const currentGeometry = target.geometry;
            if (!currentGeometry) continue;

            const aabb = target.boundingAABB;
            if (aabb) {
                const mx = aabb.centerX;
                const my = aabb.centerY;
                const mz = aabb.centerZ;
                const mr = aabb.geometryRadius;

                const dx = mx - cx;
                const dy = my - cy;
                const dz = mz - cz;
                const maxDist = cr + mr;

                const alongLight = dx * lx + dy * ly + dz * lz;
                if (alongLight > maxDist || alongLight < -(lightDistance + mr)) {
                    continue;
                }

                const perpDistSq = (dx * dx + dy * dy + dz * dz) - (alongLight * alongLight);
                if (perpDistSq > (maxDist * maxDist)) {
                    continue;
                }
            }

            renderPassEncoder.setPipeline(gpuRenderInfo.shadowPipeline);
            const {gpuBuffer} = currentGeometry.vertexBuffer;
            renderPassEncoder.setVertexBuffer(0, gpuBuffer);
            renderPassEncoder.setBindGroup(1, gpuRenderInfo.vertexUniformBindGroup);

            renderResults.numDrawCalls++;

            if (currentGeometry.indexBuffer) {
                const {indexBuffer} = currentGeometry;
                const {indexCount, triangleCount, gpuBuffer: indexGPUBuffer, format} = indexBuffer;
                renderPassEncoder.setIndexBuffer(indexGPUBuffer, format);
                renderPassEncoder.drawIndexed(indexCount, 1, 0, 0, target.globalVertexSlotIndex);
                renderResults.numTriangles += triangleCount;
                renderResults.numPoints += indexCount;
            } else {
                const {vertexBuffer} = currentGeometry;
                const {vertexCount, triangleCount} = vertexBuffer;
                renderPassEncoder.draw(vertexCount, 1, 0, target.globalVertexSlotIndex);
                renderResults.numTriangles += triangleCount;
                renderResults.numPoints += vertexCount;
            }
        }
    }

    #createEmptyDepthTexture() {
        if (!this.#redGPUContext) return;
        this.#shadowDepthTextureEmpty = this.#redGPUContext.resourceManager.createManagedTexture({
            size: [1, 1, 4],
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
            format: 'depth32float',
            label: `DirectionalShadowManager_EmptyDepthTexture_1x1x4_${Date.now()}`,
        }, GPU_ALLOCATION_CATEGORY.SHADOW);
        this.#shadowDepthTextureViewEmpty = this.#shadowDepthTextureEmpty.createView({
            dimension: '2d-array',
            label: this.#shadowDepthTextureEmpty.label
        });
    }

    #createDepthTexture() {
        if (!this.#redGPUContext) return;
        const {resourceManager} = this.#redGPUContext;
        this.#shadowDepthTexture = resourceManager.createManagedTexture({
            size: [this.#shadowDepthTextureSize, this.#shadowDepthTextureSize, 4],
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
            format: 'depth32float',
            label: `DirectionalShadowManager_CSM_Array_${this.#shadowDepthTextureSize}x${this.#shadowDepthTextureSize}_4Layers_${Date.now()}`,
        }, GPU_ALLOCATION_CATEGORY.SHADOW);
        this.#shadowDepthTextureView = this.#shadowDepthTexture.createView({
            dimension: '2d-array',
            label: `${this.#shadowDepthTexture.label}_ArrayView`
        });

        this.#cascadeLayerViews.length = 0;
        for (let layerIndex = 0; layerIndex < 4; layerIndex++) {
            this.#cascadeLayerViews[layerIndex] = this.#shadowDepthTexture.createView({
                label: `${this.#shadowDepthTexture.label}_Layer_${layerIndex}`,
                dimension: '2d',
                baseArrayLayer: layerIndex,
                arrayLayerCount: 1
            });
        }

        if (!this.#shadowDepthTextureViewEmpty) this.#createEmptyDepthTexture();
    }
}

Object.freeze(DirectionalShadowManager);
export default DirectionalShadowManager;
