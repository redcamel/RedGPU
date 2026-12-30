import {mat4} from "gl-matrix";
import Camera2D from "../../camera/camera/Camera2D";
import PerspectiveCamera from "../../camera/camera/PerspectiveCamera";
import OrthographicCamera from "../../camera/camera/OrthographicCamera";
import {writeSystemUniformArray, writeSystemUniformScalar} from "./updateSystemUniformData";
import DirectionalLight from "../../light/lights/DirectionalLight";
import AmbientLight from "../../light/lights/AmbientLight";
import HemisphereLight from "../../light/lights/HemisphereLight";
import RenderViewStateData from "../../display/view/core/RenderViewStateData";
import SkyAtmosphere from "../../display/skyAtmosphere/SkyAtmosphere";
import WindManager from "../../wind/WindManager";
import type ShadowManager from "../../shadow/ShadowManager";
import type {WGSLStructMemberInfo} from "../../resources/wgslParser/core/WGSLParserTypes";

type WGSLMemberMap = Record<string, WGSLStructMemberInfo>;

const temp3 = mat4.create();
const tempCascadeTexelSizes = new Float32Array(4);
const IDENTITY_MAT4 = mat4.create();
const ZERO_VEC3 = new Float32Array([0, 0, 0]);
const ONE_VEC3 = new Float32Array([1, 1, 1]);
const UP_VEC3 = new Float32Array([0, 1, 0]);
const tempHemiDir = new Float32Array(3);

/**
 * [KO] 카메라, 조명, 그림자, 대기 산란, 바람 등 시스템 전역 WGSL 유니폼 구조체 데이터를 `Float32Array`/`Uint32Array` 버퍼에 업데이트하는 유틸리티 클래스입니다.
 * [EN] Utility class that updates system-wide WGSL uniform structure data such as camera, lights, shadows, sky atmosphere, and wind to `Float32Array`/`Uint32Array` buffers.
 *
 * @category Renderer
 */
class SystemUniformUpdater {
    /**
     * [KO] 카메라 정보를 시스템 유니폼 버퍼에 업데이트합니다.
     * [EN] Updates camera information to the system uniform buffer.
     *
     * @param camera -
     * [KO] 업데이트할 카메라 인스턴스
     * [EN] Camera instance to update
     * @param cameraMembers -
     * [KO] WGSL 카메라 구조체 멤버 정보
     * [EN] WGSL camera structure member information
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateCamera(
        camera: PerspectiveCamera | Camera2D | OrthographicCamera,
        cameraMembers: WGSLMemberMap,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array
    ) {
        const {viewMatrix, position} = camera
        const camera2DYn = camera instanceof Camera2D;
        writeSystemUniformArray(cameraMembers.viewMatrix, uniformDataF32, uniformDataU32, viewMatrix);
        writeSystemUniformArray(cameraMembers.inverseViewMatrix, uniformDataF32, uniformDataU32, mat4.invert(temp3, viewMatrix) || IDENTITY_MAT4);
        writeSystemUniformArray(cameraMembers.cameraPosition, uniformDataF32, uniformDataU32, position);
        writeSystemUniformScalar(cameraMembers.nearClipping, uniformDataF32, uniformDataU32, camera2DYn ? 0 : camera.nearClipping);
        writeSystemUniformScalar(cameraMembers.farClipping, uniformDataF32, uniformDataU32, camera2DYn ? 0 : camera.farClipping);
        writeSystemUniformScalar(cameraMembers.fieldOfView, uniformDataF32, uniformDataU32, 'fieldOfView' in camera ? camera.fieldOfView * Math.PI / 180 : 0);
        writeSystemUniformScalar(cameraMembers.ev100, uniformDataF32, uniformDataU32, 'ev100' in camera ? camera.ev100 : 0);
        writeSystemUniformScalar(cameraMembers.aperture, uniformDataF32, uniformDataU32, 'aperture' in camera ? camera.aperture : 0);
        writeSystemUniformScalar(cameraMembers.shutterSpeed, uniformDataF32, uniformDataU32, 'shutterSpeed' in camera ? camera.shutterSpeed : 0);
        writeSystemUniformScalar(cameraMembers.iso, uniformDataF32, uniformDataU32, 'iso' in camera ? camera.iso : 0);
    }

    /**
     * [KO] 그림자 설정 및 캐스케이드 행렬 정보를 시스템 유니폼 버퍼에 업데이트합니다.
     * [EN] Updates shadow configuration and cascade matrix information to the system uniform buffer.
     *
     * @param shadowManager -
     * [KO] 섀도우 매니저 인스턴스
     * [EN] Shadow manager instance
     * @param shadowMembers -
     * [KO] WGSL 그림자 구조체 멤버 정보
     * [EN] WGSL shadow structure member information
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateShadow(
        shadowManager: ShadowManager,
        shadowMembers: WGSLMemberMap,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array
    ) {
        const directionalShadowManager = shadowManager.directionalShadowManager;
        const cascadePV = directionalShadowManager.cascadeProjectionViewMatrices;
        const cascadeSplits = directionalShadowManager.cascadeSplitDepths;
        const depthTexSize = directionalShadowManager.shadowDepthTextureSize;
        const oneOverTextureSize = 1.0 / Math.max(1, depthTexSize);

        for (let i = 0; i < 4; i++) {
            const mat = cascadePV[i];
            if (mat) {
                const m0 = mat[0];
                const m1 = mat[1];
                const m2 = mat[2];
                const orthoScaleSq = m0 * m0 + m1 * m1 + m2 * m2;
                const invOrthoScale = orthoScaleSq > 1e-8 ? 1.0 / Math.sqrt(orthoScaleSq) : 100.0;
                tempCascadeTexelSizes[i] = (orthoScaleSq > 1e-8 ? 2.0 * invOrthoScale : 0.01) * oneOverTextureSize;
            } else {
                tempCascadeTexelSizes[i] = 0.01 * oneOverTextureSize;
            }
        }

        writeSystemUniformScalar(shadowMembers.directionalShadowDepthTextureSize, uniformDataF32, uniformDataU32, directionalShadowManager.shadowDepthTextureSize);
        writeSystemUniformScalar(shadowMembers.directionalShadowBias, uniformDataF32, uniformDataU32, directionalShadowManager.bias);
        writeSystemUniformScalar(shadowMembers.directionalShadowStrength, uniformDataF32, uniformDataU32, directionalShadowManager.strength);
        writeSystemUniformScalar(shadowMembers.cascadeCount, uniformDataF32, uniformDataU32, directionalShadowManager.cascadeCount);
        writeSystemUniformArray(shadowMembers.cascadeSplitDepths, uniformDataF32, uniformDataU32, cascadeSplits);
        writeSystemUniformArray(shadowMembers.cascadeTexelSizes, uniformDataF32, uniformDataU32, tempCascadeTexelSizes);
        writeSystemUniformArray(shadowMembers.casterBoundingCenter, uniformDataF32, uniformDataU32, directionalShadowManager.casterBoundingCenter);
        writeSystemUniformScalar(shadowMembers.casterBoundingRadiusSq, uniformDataF32, uniformDataU32, directionalShadowManager.casterBoundingRadiusSq);

        const matricesInfo = shadowMembers.cascadeLightViewProjectionMatrices;
        if (matricesInfo) {
            const startOffset = matricesInfo.uniformOffset / Float32Array.BYTES_PER_ELEMENT;
            for (let i = 0; i < 4; i++) {
                uniformDataF32.set(cascadePV[i], startOffset + i * 16);
            }
        }
    }

    /**
     * [KO] 대기 산란(`SkyAtmosphere`) 정보를 시스템 유니폼 버퍼에 업데이트합니다.
     * [EN] Updates `SkyAtmosphere` information to the system uniform buffer.
     *
     * @param skyAtmosphere -
     * [KO] `SkyAtmosphere` 인스턴스
     * [EN] `SkyAtmosphere` instance
     * @param systemMembers -
     * [KO] WGSL 시스템 유니폼 구조체 멤버 정보
     * [EN] WGSL system uniform structure member information
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateSkyAtmosphere(
        skyAtmosphere: SkyAtmosphere | null | undefined,
        systemMembers: WGSLMemberMap,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array
    ) {
        const params = skyAtmosphere?.params;
        const skyAtmosphereMembers = systemMembers.skyAtmosphere.members;

        writeSystemUniformScalar(systemMembers.useSkyAtmosphere, uniformDataF32, uniformDataU32, skyAtmosphere ? 1 : 0);

        writeSystemUniformArray(skyAtmosphereMembers.rayleighScattering, uniformDataF32, uniformDataU32, params?.rayleighScattering || ZERO_VEC3);
        writeSystemUniformScalar(skyAtmosphereMembers.rayleighExponentialDistribution, uniformDataF32, uniformDataU32, params?.rayleighExponentialDistribution || 0);
        writeSystemUniformArray(skyAtmosphereMembers.mieScattering, uniformDataF32, uniformDataU32, params?.mieScattering || ZERO_VEC3);
        writeSystemUniformScalar(skyAtmosphereMembers.mieAnisotropy, uniformDataF32, uniformDataU32, params?.mieAnisotropy || 0);
        writeSystemUniformArray(skyAtmosphereMembers.mieAbsorption, uniformDataF32, uniformDataU32, params?.mieAbsorption || ZERO_VEC3);
        writeSystemUniformScalar(skyAtmosphereMembers.mieExponentialDistribution, uniformDataF32, uniformDataU32, params?.mieExponentialDistribution || 0);
        writeSystemUniformArray(skyAtmosphereMembers.absorptionCoefficient, uniformDataF32, uniformDataU32, params?.absorptionCoefficient || ZERO_VEC3);
        writeSystemUniformScalar(skyAtmosphereMembers.absorptionTipAltitude, uniformDataF32, uniformDataU32, params?.absorptionTipAltitude || 0);
        writeSystemUniformArray(skyAtmosphereMembers.groundAlbedo, uniformDataF32, uniformDataU32, params?.groundAlbedo || ZERO_VEC3);
        writeSystemUniformScalar(skyAtmosphereMembers.absorptionTentWidth, uniformDataF32, uniformDataU32, params?.absorptionTentWidth || 0);
        writeSystemUniformArray(skyAtmosphereMembers.skyLuminanceFactor, uniformDataF32, uniformDataU32, params?.skyLuminanceFactor || ONE_VEC3);
        writeSystemUniformScalar(skyAtmosphereMembers.multiScatteringFactor, uniformDataF32, uniformDataU32, params?.multiScatteringFactor || 0);
        writeSystemUniformArray(skyAtmosphereMembers.sunDirection, uniformDataF32, uniformDataU32, params?.sunDirection || ZERO_VEC3);
        writeSystemUniformScalar(skyAtmosphereMembers.groundRadius, uniformDataF32, uniformDataU32, params?.groundRadius || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.atmosphereHeight, uniformDataF32, uniformDataU32, params?.atmosphereHeight || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.aerialPerspectiveDistanceScale, uniformDataF32, uniformDataU32, params?.aerialPerspectiveDistanceScale || 100.0);
        writeSystemUniformScalar(skyAtmosphereMembers.aerialPerspectiveStartDepth, uniformDataF32, uniformDataU32, params?.aerialPerspectiveStartDepth || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.sunIntensity, uniformDataF32, uniformDataU32, params?.sunIntensity || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.sunSize, uniformDataF32, uniformDataU32, params?.sunSize || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.sunLimbDarkening, uniformDataF32, uniformDataU32, params?.sunLimbDarkening || 0.0);
        writeSystemUniformScalar(skyAtmosphereMembers.cameraHeight, uniformDataF32, uniformDataU32, params?.cameraHeight || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.cloudTime, uniformDataF32, uniformDataU32, params?.cloudTime || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.cloudCoverage, uniformDataF32, uniformDataU32, params?.cloudCoverage || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.cloudDensity, uniformDataF32, uniformDataU32, params?.cloudDensity || 0);
        writeSystemUniformScalar(skyAtmosphereMembers.cloudHeight, uniformDataF32, uniformDataU32, params?.cloudHeight || 0);
    }

    /**
     * [KO] 시간 및 프레임 관련 정보를 시스템 유니폼 버퍼에 업데이트합니다.
     * [EN] Updates time and frame-related information to the system uniform buffer.
     *
     * @param timeInfo -
     * [KO] 시간 정보 객체 또는 `RenderViewStateData` 인스턴스
     * [EN] Time information object or `RenderViewStateData` instance
     * @param timeMembers -
     * [KO] WGSL 시간 구조체 멤버 정보
     * [EN] WGSL time structure member information
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateTime(
        timeInfo: {
            time: number,
            deltaTime: number,
            frameIndex: number,
            sinTime: number,
        } | RenderViewStateData,
        timeMembers: WGSLMemberMap,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array
    ) {
        writeSystemUniformScalar(timeMembers.time, uniformDataF32, uniformDataU32, timeInfo.time);
        writeSystemUniformScalar(timeMembers.deltaTime, uniformDataF32, uniformDataU32, timeInfo.deltaTime);
        writeSystemUniformScalar(timeMembers.frameIndex, uniformDataF32, uniformDataU32, timeInfo.frameIndex);
        writeSystemUniformScalar(timeMembers.sinTime, uniformDataF32, uniformDataU32, timeInfo.sinTime);
    }

    /**
     * [KO] 투영 및 뷰-투영 행렬 정보를 시스템 유니폼 버퍼에 업데이트합니다.
     * [EN] Updates projection and view-projection matrix information to the system uniform buffer.
     *
     * @param projectionInfo -
     * [KO] 투영 행렬 정보 객체
     * [EN] Projection matrix information object
     * @param projectionMembers -
     * [KO] WGSL 투영 구조체 멤버 정보
     * [EN] WGSL projection structure member information
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateProjection(
        projectionInfo: {
            projectionMatrix: mat4,
            projectionViewMatrix: mat4,
            noneJitterProjectionMatrix: mat4,
            noneJitterProjectionViewMatrix: mat4,
            inverseProjectionMatrix: mat4,
            inverseProjectionViewMatrix?: mat4,
            prevNoneJitterProjectionViewMatrix: mat4,
        },
        projectionMembers: WGSLMemberMap,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array
    ) {
        writeSystemUniformArray(projectionMembers.projectionMatrix, uniformDataF32, uniformDataU32, projectionInfo.projectionMatrix);
        writeSystemUniformArray(projectionMembers.projectionViewMatrix, uniformDataF32, uniformDataU32, projectionInfo.projectionViewMatrix);
        writeSystemUniformArray(projectionMembers.noneJitterProjectionMatrix, uniformDataF32, uniformDataU32, projectionInfo.noneJitterProjectionMatrix);
        writeSystemUniformArray(projectionMembers.noneJitterProjectionViewMatrix, uniformDataF32, uniformDataU32, projectionInfo.noneJitterProjectionViewMatrix);
        writeSystemUniformArray(projectionMembers.inverseProjectionMatrix, uniformDataF32, uniformDataU32, projectionInfo.inverseProjectionMatrix);
        writeSystemUniformArray(projectionMembers.inverseProjectionViewMatrix, uniformDataF32, uniformDataU32, projectionInfo.inverseProjectionViewMatrix || IDENTITY_MAT4);
        writeSystemUniformArray(projectionMembers.prevNoneJitterProjectionViewMatrix, uniformDataF32, uniformDataU32, projectionInfo.prevNoneJitterProjectionViewMatrix);
    }

    /**
     * [KO] 직사광(`DirectionalLight`) 배열 정보를 시스템 유니폼 버퍼에 업데이트합니다.
     * [EN] Updates `DirectionalLight` array information to the system uniform buffer.
     *
     * @param directionalLights -
     * [KO] 업데이트할 직사광 배열 (`DirectionalLight[]`)
     * [EN] Array of directional lights to update (`DirectionalLight[]`)
     * @param directionalLightsMemberList -
     * [KO] WGSL 직사광 구조체 배열 멤버 리스트
     * [EN] Member list of WGSL `DirectionalLight` structure array
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateDirectionalLights(
        directionalLights: DirectionalLight[],
        directionalLightsMemberList: WGSLMemberMap[] | undefined,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array,
    ) {
        if (!directionalLightsMemberList) return;
        for (let index = 0, len = directionalLights.length; index < len; index++) {
            const light = directionalLights[index];
            const targetMembers = directionalLightsMemberList[index];
            if (!targetMembers) continue;
            writeSystemUniformArray(targetMembers.direction, uniformDataF32, uniformDataU32, light.direction);
            writeSystemUniformArray(targetMembers.color, uniformDataF32, uniformDataU32, light.color.rgbNormalLinear);
            writeSystemUniformScalar(targetMembers.intensity, uniformDataF32, uniformDataU32, light.intensityMultiplier * light.lux);
        }
    }

    /**
     * [KO] 환경광(`AmbientLight`) 정보를 시스템 유니폼 버퍼에 업데이트합니다.
     * [EN] Updates `AmbientLight` information to the system uniform buffer.
     *
     * @param ambientLight -
     * [KO] 업데이트할 환경광 인스턴스 (`AmbientLight`)
     * [EN] `AmbientLight` instance to update
     * @param ambientLightMembers -
     * [KO] WGSL 환경광 구조체 멤버 정보
     * [EN] WGSL `AmbientLight` structure member information
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateAmbientLight(
        ambientLight: AmbientLight | null | undefined,
        ambientLightMembers: WGSLMemberMap,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array
    ) {
        writeSystemUniformArray(ambientLightMembers.color, uniformDataF32, uniformDataU32, ambientLight ? ambientLight.color.rgbNormalLinear : ZERO_VEC3);
        writeSystemUniformScalar(ambientLightMembers.intensity, uniformDataF32, uniformDataU32, ambientLight ? ambientLight.intensityMultiplier * ambientLight.lux : 0);
    }

    /**
     * [KO] 반구 환경광(`HemisphereLight`) 정보를 시스템 유니폼 버퍼에 Zero-GC로 업데이트합니다.
     * [EN] Updates `HemisphereLight` information to the system uniform buffer (Zero-GC).
     *
     * @param hemisphereLight -
     * [KO] 업데이트할 반구 환경광 인스턴스 (`HemisphereLight` 또는 `null`/`undefined`)
     * [EN] `HemisphereLight` instance to update (or `null`/`undefined`)
     * @param hemisphereLightMembers -
     * [KO] WGSL `HemisphereLight` 구조체 멤버 정보
     * [EN] WGSL `HemisphereLight` structure member information
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateHemisphereLight(
        hemisphereLight: HemisphereLight | null | undefined,
        hemisphereLightMembers: WGSLMemberMap,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array
    ) {
        if (!hemisphereLight) {
            writeSystemUniformArray(hemisphereLightMembers.skyColor, uniformDataF32, uniformDataU32, ZERO_VEC3);
            writeSystemUniformScalar(hemisphereLightMembers.intensity, uniformDataF32, uniformDataU32, 0);
            writeSystemUniformArray(hemisphereLightMembers.groundColor, uniformDataF32, uniformDataU32, ZERO_VEC3);
            writeSystemUniformArray(hemisphereLightMembers.direction, uniformDataF32, uniformDataU32, UP_VEC3);
            return;
        }
        writeSystemUniformArray(hemisphereLightMembers.skyColor, uniformDataF32, uniformDataU32, hemisphereLight.skyColor.rgbNormalLinear);
        writeSystemUniformScalar(hemisphereLightMembers.intensity, uniformDataF32, uniformDataU32, hemisphereLight.intensityMultiplier * hemisphereLight.lux);
        writeSystemUniformArray(hemisphereLightMembers.groundColor, uniformDataF32, uniformDataU32, hemisphereLight.groundColor.rgbNormalLinear);

        const dx = hemisphereLight.directionX;
        const dy = hemisphereLight.directionY;
        const dz = hemisphereLight.directionZ;
        const lenSq = dx * dx + dy * dy + dz * dz;
        if (lenSq > 1e-12 && Number.isFinite(lenSq)) {
            const invLen = 1 / Math.sqrt(lenSq);
            tempHemiDir[0] = dx * invLen;
            tempHemiDir[1] = dy * invLen;
            tempHemiDir[2] = dz * invLen;
            writeSystemUniformArray(hemisphereLightMembers.direction, uniformDataF32, uniformDataU32, tempHemiDir);
        } else {
            writeSystemUniformArray(hemisphereLightMembers.direction, uniformDataF32, uniformDataU32, UP_VEC3);
        }
    }

    /**
     * [KO] 바람(`WindManager`) 환경 정보를 시스템 유니폼 버퍼에 직접 복사하여 업데이트합니다.
     * [EN] Updates `WindManager` environmental information by directly copying it into the system uniform buffer.
     *
     * @param windManager -
     * [KO] 업데이트할 `WindManager` 인스턴스
     * [EN] `WindManager` instance to update
     * @param windMembersInfo -
     * [KO] WGSL 바람 구조체 멤버 정보
     * [EN] WGSL wind structure member information
     * @param uniformDataF32 -
     * [KO] 대상 `Float32Array` 버퍼
     * [EN] Target `Float32Array` buffer
     * @param uniformDataU32 -
     * [KO] 대상 `Uint32Array` 버퍼
     * [EN] Target `Uint32Array` buffer
     */
    static updateWind(
        windManager: WindManager | null | undefined,
        windMembersInfo: WGSLStructMemberInfo | null | undefined,
        uniformDataF32: Float32Array,
        uniformDataU32: Uint32Array
    ) {
        if (!windMembersInfo) return;
        const members = windMembersInfo.members;
        const enabledInfo = members.enabled;
        if (!enabledInfo) return;

        const enabledIdx = enabledInfo.uniformOffset / 4;
        if (!windManager || !windManager.enabled) {
            uniformDataU32[enabledIdx] = 0;
            return;
        }

        const dirInfo = members.direction;
        if (dirInfo) {
            const dirIdx = dirInfo.uniformOffset / 4;
            uniformDataF32[dirIdx] = windManager.directionX;
            uniformDataF32[dirIdx + 1] = 0.0;
            uniformDataF32[dirIdx + 2] = windManager.directionZ;
        }

        const speedInfo = members.speed;
        if (speedInfo) {
            uniformDataF32[speedInfo.uniformOffset / 4] = windManager.speed;
        }

        const strengthInfo = members.strength;
        if (strengthInfo) {
            uniformDataF32[strengthInfo.uniformOffset / 4] = windManager.strength;
        }

        uniformDataU32[enabledIdx] = 1;
    }
}

Object.freeze(SystemUniformUpdater)
export default SystemUniformUpdater
