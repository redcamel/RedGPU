import RedGPUContext from "../../context/RedGPUContext";
import View3D from "../../display/view/View3D";
import ColorRGB from "../../color/ColorRGB";
import validateNumberRange from "../../runtimeChecker/validateFunc/validateNumberRange";
import validatePositiveNumberRange from "../../runtimeChecker/validateFunc/validatePositiveNumberRange";
import TransmittanceGenerator from "./core/generator/transmittance/TransmittanceGenerator";
import MultiScatteringGenerator from "./core/generator/multiScattering/MultiScatteringGenerator";
import SkyViewGenerator from "./core/generator/skyView/SkyViewGenerator";
import AerialPerspectiveGenerator from "./core/generator/aerialPerspective/AerialPerspectiveGenerator";
import transmittanceShaderCode_wgsl from "./core/generator/transmittance/transmittanceShaderCode.wgsl";
import Sampler from "../../resources/sampler/Sampler";
import UniformBuffer from "../../resources/buffer/uniformBuffer/UniformBuffer";

import DirectCubeTexture from "../../resources/texture/DirectCubeTexture";
import DirectTexture from "../../resources/texture/DirectTexture";

import {mat4} from "gl-matrix";
import RenderViewStateData from "../../display/view/core/RenderViewStateData";
import DirectionalLight from "../../light/lights/DirectionalLight";
import SkyLight from "./core/skyLight/SkyLight";
import SkyAtmosphereBackground from "./core/skyAtmosphereBackground/SkyAtmosphereBackground";
import SkyAtmospherePostEffect from "./core/skyAtmospherePostEffect/SkyAtmospherePostEffect";
import {IPostEffectResult} from "../../postEffect/core/types";
import RedGPUObject from "../../base/RedGPUObject";


const EPSILON = 0.0001;

interface SkyAtmosphereParams {
    rayleighScattering: number[];
    rayleighExponentialDistribution: number;
    mieScattering: number[];
    mieAnisotropy: number;
    mieAbsorption: number[];
    mieExponentialDistribution: number;
    absorptionCoefficient: number[];
    absorptionTipAltitude: number;
    groundAlbedo: number[];
    absorptionTentWidth: number;
    skyLuminanceFactor: number[];
    multiScatteringFactor: number;
    sunDirection: Float32Array;
    groundRadius: number;
    atmosphereHeight: number;
    aerialPerspectiveDistanceScale: number;
    aerialPerspectiveStartDepth: number;
    sunIntensity: number;
    sunSize: number;
    sunLimbDarkening: number;
    cameraHeight: number;
    cloudTime: number;
    cloudTimeMultiplier: number;
    cloudCoverage: number;
    cloudDensity: number;
    cloudHeight: number;
}

type SkyAtmosphereParamKey = keyof SkyAtmosphereParams;

interface CachedUniformMember {
    key: SkyAtmosphereParamKey;
    offset: number;
}

/**
 * [KO] 레일리 산란(Rayleigh), 미 산란(Mie), 오존 흡수(Ozone)를 다단계 LUT로 사전 계산하여 실시간 하늘 배경, 대기 원근(Aerial Perspective) 및 간접 조명(IBL)을 생성하는 물리 기반 대기 시뮬레이션 클래스입니다.
 * [EN] Physically based atmospheric simulation class that precomputes Rayleigh scattering, Mie scattering, and Ozone absorption into multi-stage LUTs to generate real-time sky backgrounds, aerial perspective, and indirect lighting (IBL).
 *
 * ### Example
 * ```typescript
 * const skyAtmosphere = new RedGPU.Display.SkyAtmosphere(redGPUContext);
 * view.skyAtmosphere = skyAtmosphere;
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/skyAtmosphere/skyAtmosphere/"></iframe>
 *
 * @see [SkyAtmosphere Basic Example](/RedGPU/examples/3d/skyAtmosphere/skyAtmosphere/)
 * @see [SkyAtmosphere Scattering Test](/RedGPU/examples/3d/skyAtmosphere/scatteringTest/)
 * @see [SkyAtmosphere GLTF Example](/RedGPU/examples/3d/skyAtmosphere/gltf/)
 * @see [SkyAtmosphere LUT Generator Test](/RedGPU/examples/3d/skyAtmosphere/generator/)
 *
 * @category SkyAtmosphere
 */
class SkyAtmosphere extends RedGPUObject {

    #transmittanceGenerator: TransmittanceGenerator | null;
    #multiScatteringGenerator: MultiScatteringGenerator | null;
    #skyViewGenerator: SkyViewGenerator | null;
    #aerialPerspectiveGenerator: AerialPerspectiveGenerator | null;
    #sampler: Sampler | null;
    #sharedUniformBuffer: UniformBuffer | null;
    #skyLight: SkyLight | null;

    #backgroundRenderer: SkyAtmosphereBackground | null;
    #postEffect: SkyAtmospherePostEffect | null;

    #cachedUniformMembers: CachedUniformMember[] = [];

    #params: SkyAtmosphereParams = {
        rayleighScattering: [0.005802, 0.013558, 0.033100],
        rayleighExponentialDistribution: 8.0,
        mieScattering: [0.003996, 0.003996, 0.003996],
        mieAnisotropy: 0.8,
        mieAbsorption: [0.000444, 0.000444, 0.000444],
        mieExponentialDistribution: 1.2,
        absorptionCoefficient: [0.000650, 0.001881, 0.000085],
        absorptionTipAltitude: 25.0,
        groundAlbedo: [0.4, 0.4, 0.4],
        absorptionTentWidth: 15.0,
        skyLuminanceFactor: [1.0, 1.0, 1.0],
        multiScatteringFactor: 1.0,
        sunDirection: new Float32Array([0, 1, 0]),
        groundRadius: 6360.0,
        atmosphereHeight: 60.0,
        aerialPerspectiveDistanceScale: 100.0,
        aerialPerspectiveStartDepth: 0.0,
        sunIntensity: 100000.0,
        sunSize: 0.533,
        sunLimbDarkening: 0.5,
        cameraHeight: 0.001,
        cloudTime: 0.0,
        cloudTimeMultiplier: 0.0,
        cloudCoverage: 0.4,
        cloudDensity: 0.7,
        cloudHeight: 5.0
    };

    #prevSunSource: DirectionalLight | null = null;
    #isDirtyOpticalLUT: boolean = true;
    #isDirtySkyView: boolean = true;
    #isDirtyAerialPerspective: boolean = true;
    #isDirtySkyLight: boolean = true;
    #isDirtyUniformBuffer: boolean = true;

    #lastUpdateFrame: number = -1;
    #prevCameraMatrix: mat4 = mat4.create();

    #rayleighScatteringScale: number = 0.0331;
    #rayleighScattering: ColorRGB = new ColorRGB(45, 104, 255, () => {
        this.#updateVec3FromColorAndScale('rayleighScattering', this.#rayleighScattering, this.#rayleighScatteringScale);
    });

    #mieScatteringScale: number = 0.003996;
    #mieScattering: ColorRGB = new ColorRGB(255, 255, 255, () => {
        this.#updateVec3FromColorAndScale('mieScattering', this.#mieScattering, this.#mieScatteringScale);
    });

    #mieAbsorptionScale: number = 0.000444;
    #mieAbsorption: ColorRGB = new ColorRGB(255, 255, 255, () => {
        this.#updateVec3FromColorAndScale('mieAbsorption', this.#mieAbsorption, this.#mieAbsorptionScale);
    });

    #absorptionScale: number = 0.001881;
    #absorption: ColorRGB = new ColorRGB(88, 255, 12, () => {
        this.#updateVec3FromColorAndScale('absorptionCoefficient', this.#absorption, this.#absorptionScale);
    });

    #groundAlbedo: ColorRGB = new ColorRGB(102, 102, 102, () => {
        this.#updateVec3FromColorAndScale('groundAlbedo', this.#groundAlbedo, 1.0);
    });

    #skyLuminanceFactor: ColorRGB = new ColorRGB(255, 255, 255, () => {
        this.#updateVec3FromColorAndScale('skyLuminanceFactor', this.#skyLuminanceFactor, 1.0);
    });

    /**
     * [KO] SkyAtmosphere 인스턴스를 생성합니다.
     * [EN] Creates a SkyAtmosphere instance.
     *
     * ### Example
     * ```typescript
     * const skyAtmosphere = new RedGPU.Display.SkyAtmosphere(redGPUContext);
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    constructor(redGPUContext: RedGPUContext) {
        super(redGPUContext);
        const SHADER_INFO = redGPUContext.resourceManager.wgslParser.parse('SkyAtmosphere_Transmittance_Generator', transmittanceShaderCode_wgsl);
        const uniformStruct = SHADER_INFO.uniforms.params;
        this.#sharedUniformBuffer = new UniformBuffer(this.redGPUContext, new ArrayBuffer(uniformStruct.arrayBufferByteLength), 'SkyAtmosphere_Shared_UniformBuffer');

        this.#sampler = new Sampler(redGPUContext, {
            magFilter: 'linear',
            minFilter: 'linear',
            mipmapFilter: 'linear',
            addressModeU: 'clamp-to-edge',
            addressModeV: 'clamp-to-edge'
        });

        this.#transmittanceGenerator = new TransmittanceGenerator(redGPUContext, this.#sharedUniformBuffer);
        this.#multiScatteringGenerator = new MultiScatteringGenerator(redGPUContext, this.#sharedUniformBuffer, this.#sampler);
        this.#skyViewGenerator = new SkyViewGenerator(redGPUContext, this.#sharedUniformBuffer, this.#sampler);
        this.#aerialPerspectiveGenerator = new AerialPerspectiveGenerator(redGPUContext, this.#sharedUniformBuffer, this.#sampler);

        this.#skyLight = new SkyLight(redGPUContext, this.#sharedUniformBuffer, this.#sampler);
        this.#backgroundRenderer = new SkyAtmosphereBackground(redGPUContext);
        this.#postEffect = new SkyAtmospherePostEffect(redGPUContext, this);

        this.#initCachedUniformMembers(uniformStruct);
    }


    /**
     * [KO] 대기 물리 시뮬레이션 파라미터 객체를 반환합니다.
     * [EN] Returns the atmospheric physical simulation parameters object.
     *
     * ::: warning
     * [KO] 이 속성은 시스템 유니폼 업데이트를 위한 내부 전용입니다.<br/>반환된 객체의 내부 속성을 직접 수정하지 마십시오.
     * [EN] This property is for internal system uniform updates only.<br/>Do not directly modify properties of the returned object.
     * :::
     *
     * @returns
     * [KO] 시뮬레이션 파라미터 객체
     * [EN] Simulation parameters object
     */
    get params() {
        return this.#params;
    }

    /**
     * [KO] 구름 애니메이션 시간 진행 배수를 가져오거나 설정합니다. (기본값: 0.0)
     * [EN] Gets or sets the cloud animation time multiplier. (Default: 0.0)
     *
     * @returns
     * [KO] 구름 시간 배수
     * [EN] Cloud time multiplier
     */
    get cloudTimeMultiplier(): number {
        return this.#params.cloudTimeMultiplier;
    }

    set cloudTimeMultiplier(value: number) {
        this.#setParam('cloudTimeMultiplier', value, false, false, false, validateNumberRange);
    }

    /**
     * [KO] 하늘을 덮는 구름의 범위(0.0 ~ 1.0)를 가져오거나 설정합니다. (기본값: 0.4)
     * [EN] Gets or sets the cloud coverage across the sky (0.0 to 1.0). (Default: 0.4)
     *
     * @returns
     * [KO] 구름 커버리지 (0.0 ~ 1.0)
     * [EN] Cloud coverage (0.0 to 1.0)
     */
    get cloudCoverage(): number {
        return this.#params.cloudCoverage;
    }

    set cloudCoverage(value: number) {
        this.#setParam('cloudCoverage', value, false, false, false, (value) => validateNumberRange(value, 0, 1.0));
    }

    /**
     * [KO] 구름의 밀도(0.0 ~ 1.0)를 가져오거나 설정합니다. (기본값: 0.7)
     * [EN] Gets or sets the cloud density (0.0 to 1.0). (Default: 0.7)
     *
     * @returns
     * [KO] 구름 밀도 (0.0 ~ 1.0)
     * [EN] Cloud density (0.0 to 1.0)
     */
    get cloudDensity(): number {
        return this.#params.cloudDensity;
    }

    set cloudDensity(value: number) {
        this.#setParam('cloudDensity', value, false, false, false, (value) => validateNumberRange(value, 0, 1.0));
    }

    /**
     * [KO] 구름이 형성되는 고도(단위: km, 범위: 0.1 ~ 20.0)를 가져오거나 설정합니다. (기본값: 5.0)
     * [EN] Gets or sets the altitude at which clouds form (unit: km, range: 0.1 to 20.0). (Default: 5.0)
     *
     * @returns
     * [KO] 구름 고도 (km)
     * [EN] Cloud altitude (km)
     */
    get cloudHeight(): number {
        return this.#params.cloudHeight;
    }

    set cloudHeight(value: number) {
        this.#setParam('cloudHeight', value, false, false, false, (value) => validatePositiveNumberRange(value, 0.1, 20.0));
    }

    /**
     * [KO] 대기 원근(Aerial Perspective) 효과의 거리 스케일(범위: 1 ~ 1000)을 가져오거나 설정합니다. (기본값: 100.0)
     * [EN] Gets or sets the distance scale for the aerial perspective effect (range: 1 to 1000). (Default: 100.0)
     *
     * @returns
     * [KO] 거리 스케일
     * [EN] Distance scale
     */
    get aerialPerspectiveDistanceScale(): number {
        return this.#params.aerialPerspectiveDistanceScale;
    }

    set aerialPerspectiveDistanceScale(value: number) {
        this.#setParam('aerialPerspectiveDistanceScale', value, false, true, true, (value) => validatePositiveNumberRange(value, 1, 1000));
    }

    /**
     * [KO] 대기 원근(Aerial Perspective) 효과가 시작되는 깊이(범위: 0 ~ 100)를 가져오거나 설정합니다. (기본값: 0.0)
     * [EN] Gets or sets the starting depth for the aerial perspective effect (range: 0 to 100). (Default: 0.0)
     *
     * @returns
     * [KO] 시작 깊이
     * [EN] Start depth
     */
    get aerialPerspectiveStartDepth(): number {
        return this.#params.aerialPerspectiveStartDepth;
    }

    set aerialPerspectiveStartDepth(value: number) {
        this.#setParam('aerialPerspectiveStartDepth', value, false, true, true, (value) => validatePositiveNumberRange(value, 0, 100));
    }

    /**
     * [KO] 행성의 반경(단위: km)을 가져오거나 설정합니다. (기본값: 6360.0)
     * [EN] Gets or sets the planet radius (unit: km). (Default: 6360.0)
     *
     * @returns
     * [KO] 행성 반경 (km)
     * [EN] Planet radius (km)
     */
    get groundRadius(): number {
        return this.#params.groundRadius;
    }

    set groundRadius(value: number) {
        this.#setParam('groundRadius', value, true, false, true, (value) => validatePositiveNumberRange(value, 1));
    }

    /**
     * [KO] 대기권의 두께(단위: km)를 가져오거나 설정합니다. (기본값: 60.0)
     * [EN] Gets or sets the atmosphere thickness (unit: km). (Default: 60.0)
     *
     * @returns
     * [KO] 대기권 높이 (km)
     * [EN] Atmosphere height (km)
     */
    get atmosphereHeight(): number {
        return this.#params.atmosphereHeight;
    }

    set atmosphereHeight(value: number) {
        this.#setParam('atmosphereHeight', value, true, false, true, (value) => validatePositiveNumberRange(value, 1));
    }

    /**
     * [KO] 미 산란(Mie Scattering)의 RGB 색상(`ColorRGB`) 객체를 반환합니다. (기본값: `ColorRGB(255, 255, 255)`)
     * [EN] Returns the Mie scattering RGB color (`ColorRGB`) object. (Default: `ColorRGB(255, 255, 255)`)
     *
     * @returns
     * [KO] 미 산란 `ColorRGB` 인스턴스
     * [EN] Mie scattering `ColorRGB` instance
     */
    get mieScattering(): ColorRGB {
        return this.#mieScattering;
    }

    /**
     * [KO] 미 산란(Mie Scattering) 계수 배율(단위: km⁻¹, 0 이상)을 가져오거나 설정합니다. (기본값: 0.003996)
     * [EN] Gets or sets the Mie scattering coefficient scale (unit: km⁻¹, 0 or greater). (Default: 0.003996)
     *
     * @returns
     * [KO] 미 산란 계수 배율 (km⁻¹)
     * [EN] Mie scattering coefficient scale (km⁻¹)
     */
    get mieScatteringScale(): number {
        return this.#mieScatteringScale;
    }

    set mieScatteringScale(value: number) {
        validatePositiveNumberRange(value, 0);
        this.#mieScatteringScale = value;
        this.#updateVec3FromColorAndScale('mieScattering', this.#mieScattering, value);
    }

    /**
     * [KO] 미 흡수(Mie Absorption)의 RGB 색상(`ColorRGB`) 객체를 반환합니다. (기본값: `ColorRGB(255, 255, 255)`)
     * [EN] Returns the Mie absorption RGB color (`ColorRGB`) object. (Default: `ColorRGB(255, 255, 255)`)
     *
     * @returns
     * [KO] 미 흡수 `ColorRGB` 인스턴스
     * [EN] Mie absorption `ColorRGB` instance
     */
    get mieAbsorption(): ColorRGB {
        return this.#mieAbsorption;
    }

    /**
     * [KO] 미 흡수(Mie Absorption) 계수 배율(단위: km⁻¹, 0 이상)을 가져오거나 설정합니다. (기본값: 0.000444)
     * [EN] Gets or sets the Mie absorption coefficient scale (unit: km⁻¹, 0 or greater). (Default: 0.000444)
     *
     * @returns
     * [KO] 미 흡수 계수 배율 (km⁻¹)
     * [EN] Mie absorption coefficient scale (km⁻¹)
     */
    get mieAbsorptionScale(): number {
        return this.#mieAbsorptionScale;
    }

    set mieAbsorptionScale(value: number) {
        validatePositiveNumberRange(value, 0);
        this.#mieAbsorptionScale = value;
        this.#updateVec3FromColorAndScale('mieAbsorption', this.#mieAbsorption, value);
    }

    /**
     * [KO] 레일리 산란(Rayleigh Scattering)의 RGB 색상(`ColorRGB`) 객체를 반환합니다. (기본값: `ColorRGB(45, 104, 255)`)
     * [EN] Returns the Rayleigh scattering RGB color (`ColorRGB`) object. (Default: `ColorRGB(45, 104, 255)`)
     *
     * @returns
     * [KO] 레일리 산란 `ColorRGB` 인스턴스
     * [EN] Rayleigh scattering `ColorRGB` instance
     */
    get rayleighScattering(): ColorRGB {
        return this.#rayleighScattering;
    }

    /**
     * [KO] 레일리 산란(Rayleigh Scattering) 계수 배율(단위: km⁻¹, 0 이상)을 가져오거나 설정합니다. (기본값: 0.0331)
     * [EN] Gets or sets the Rayleigh scattering coefficient scale (unit: km⁻¹, 0 or greater). (Default: 0.0331)
     *
     * @returns
     * [KO] 레일리 산란 계수 배율 (km⁻¹)
     * [EN] Rayleigh scattering coefficient scale (km⁻¹)
     */
    get rayleighScatteringScale(): number {
        return this.#rayleighScatteringScale;
    }

    set rayleighScatteringScale(value: number) {
        validatePositiveNumberRange(value, 0);
        this.#rayleighScatteringScale = value;
        this.#updateVec3FromColorAndScale('rayleighScattering', this.#rayleighScattering, value);
    }

    /**
     * [KO] 레일리 산란 입자의 지수 분포 고도(단위: km, 범위: 0.1 ~ 100)를 가져오거나 설정합니다. (기본값: 8.0)
     * [EN] Gets or sets the exponential distribution altitude for Rayleigh scattering particles (unit: km, range: 0.1 to 100). (Default: 8.0)
     *
     * @returns
     * [KO] 레일리 분포 고도 (km)
     * [EN] Rayleigh distribution altitude (km)
     */
    get rayleighExponentialDistribution(): number {
        return this.#params.rayleighExponentialDistribution;
    }

    set rayleighExponentialDistribution(value: number) {
        this.#setParam('rayleighExponentialDistribution', value, true, false, true, (value) => validatePositiveNumberRange(value, 0.1, 100));
    }

    /**
     * [KO] 미 산란 입자의 지수 분포 고도(단위: km, 범위: 0.1 ~ 100)를 가져오거나 설정합니다. (기본값: 1.2)
     * [EN] Gets or sets the exponential distribution altitude for Mie scattering particles (unit: km, range: 0.1 to 100). (Default: 1.2)
     *
     * @returns
     * [KO] 미 분포 고도 (km)
     * [EN] Mie distribution altitude (km)
     */
    get mieExponentialDistribution(): number {
        return this.#params.mieExponentialDistribution;
    }

    set mieExponentialDistribution(value: number) {
        this.#setParam('mieExponentialDistribution', value, true, false, true, (value) => validatePositiveNumberRange(value, 0.1, 100));
    }

    /**
     * [KO] 미 산란의 비등방성 계수(범위: 0 ~ 0.999)를 가져오거나 설정합니다. (기본값: 0.8)
     * [EN] Gets or sets the Mie scattering anisotropy factor (range: 0 to 0.999). (Default: 0.8)
     *
     * @returns
     * [KO] 미 비등방성 계수
     * [EN] Mie anisotropy factor
     */
    get mieAnisotropy(): number {
        return this.#params.mieAnisotropy;
    }

    set mieAnisotropy(value: number) {
        this.#setParam('mieAnisotropy', value, true, false, true, (value) => validateNumberRange(value, 0, 0.999));
    }

    /**
     * [KO] 지표면의 반사율(Albedo) RGB 색상(`ColorRGB`) 객체를 반환합니다. (기본값: `ColorRGB(102, 102, 102)`)
     * [EN] Returns the ground albedo RGB color (`ColorRGB`) object. (Default: `ColorRGB(102, 102, 102)`)
     *
     * @returns
     * [KO] 지표면 반사율 `ColorRGB` 인스턴스
     * [EN] Ground albedo `ColorRGB` instance
     */
    get groundAlbedo(): ColorRGB {
        return this.#groundAlbedo;
    }

    /**
     * [KO] 오존층의 빛 흡수 RGB 색상(`ColorRGB`) 객체를 반환합니다. (기본값: `ColorRGB(88, 255, 12)`)
     * [EN] Returns the Ozone layer light absorption RGB color (`ColorRGB`) object. (Default: `ColorRGB(88, 255, 12)`)
     *
     * @returns
     * [KO] 오존 흡수 `ColorRGB` 인스턴스
     * [EN] Ozone absorption `ColorRGB` instance
     */
    get absorption(): ColorRGB {
        return this.#absorption;
    }

    /**
     * [KO] 오존층의 빛 흡수 계수 배율(단위: km⁻¹, 0 이상)을 가져오거나 설정합니다. (기본값: 0.001881)
     * [EN] Gets or sets the Ozone layer absorption coefficient scale (unit: km⁻¹, 0 or greater). (Default: 0.001881)
     *
     * @returns
     * [KO] 오존 흡수 계수 배율 (km⁻¹)
     * [EN] Ozone absorption coefficient scale (km⁻¹)
     */
    get absorptionScale(): number {
        return this.#absorptionScale;
    }

    set absorptionScale(value: number) {
        validatePositiveNumberRange(value, 0);
        this.#absorptionScale = value;
        this.#updateVec3FromColorAndScale('absorptionCoefficient', this.#absorption, value);
    }

    /**
     * [KO] 오존 밀도가 최대가 되는 고도(단위: km, 범위: 0 ~ 100)를 가져오거나 설정합니다. (기본값: 25.0)
     * [EN] Gets or sets the altitude where Ozone density peaks (unit: km, range: 0 to 100). (Default: 25.0)
     *
     * @returns
     * [KO] 오존 최대 밀도 고도 (km)
     * [EN] Ozone peak density altitude (km)
     */
    get absorptionTipAltitude(): number {
        return this.#params.absorptionTipAltitude;
    }

    set absorptionTipAltitude(value: number) {
        this.#setParam('absorptionTipAltitude', value, true, false, true, (value) => validatePositiveNumberRange(value, 0, 100));
    }

    /**
     * [KO] 오존층 분포의 두께(단위: km, 범위: 1 ~ 50)를 가져오거나 설정합니다. (기본값: 15.0)
     * [EN] Gets or sets the distribution width of the Ozone layer (unit: km, range: 1 to 50). (Default: 15.0)
     *
     * @returns
     * [KO] 오존 분포 두께 (km)
     * [EN] Ozone distribution width (km)
     */
    get absorptionTentWidth(): number {
        return this.#params.absorptionTentWidth;
    }

    set absorptionTentWidth(value: number) {
        this.#setParam('absorptionTentWidth', value, true, false, true, (value) => validatePositiveNumberRange(value, 1, 50));
    }

    /**
     * [KO] 다중 산란(Multi-Scattering) 기여도 배율(범위: 0 ~ 10)을 가져오거나 설정합니다. (기본값: 1.0)
     * [EN] Gets or sets the multi-scattering contribution factor (range: 0 to 10). (Default: 1.0)
     *
     * @returns
     * [KO] 다중 산란 배율
     * [EN] Multi-scattering factor
     */
    get multiScatteringFactor(): number {
        return this.#params.multiScatteringFactor;
    }

    set multiScatteringFactor(value: number) {
        this.#setParam('multiScatteringFactor', value, true, false, true, (value) => validatePositiveNumberRange(value, 0, 10));
    }

    /**
     * [KO] 태양 디스크의 시각적 각크기(범위: 0.01 ~ 10.0)를 가져오거나 설정합니다. (기본값: 0.533)
     * [EN] Gets or sets the visual angular size of the sun disk (range: 0.01 to 10.0). (Default: 0.533)
     *
     * @returns
     * [KO] 태양 시각적 크기
     * [EN] Visual sun size
     */
    get sunSize(): number {
        return this.#params.sunSize;
    }

    set sunSize(value: number) {
        this.#setParam('sunSize', value, false, true, true, (value) => validatePositiveNumberRange(value, 0.01, 10.0));
    }

    /**
     * [KO] 태양 가장자리 어두워짐(Limb Darkening) 강도(범위: 0 ~ 10.0)를 가져오거나 설정합니다. (기본값: 0.5)
     * [EN] Gets or sets the sun limb darkening intensity (range: 0 to 10.0). (Default: 0.5)
     *
     * @returns
     * [KO] 태양 주변 감쇠 강도
     * [EN] Sun limb darkening intensity
     */
    get sunLimbDarkening(): number {
        return this.#params.sunLimbDarkening;
    }

    set sunLimbDarkening(value: number) {
        this.#setParam('sunLimbDarkening', value, false, false, true, (value) => validateNumberRange(value, 0, 10.0));
    }

    /**
     * [KO] 하늘 전체의 RGB 휘도 배율 색상(`ColorRGB`) 객체를 반환합니다. (기본값: `ColorRGB(255, 255, 255)`)
     * [EN] Returns the overall sky RGB luminance factor color (`ColorRGB`) object. (Default: `ColorRGB(255, 255, 255)`)
     *
     * @returns
     * [KO] 하늘 휘도 배율 `ColorRGB` 인스턴스
     * [EN] Sky luminance factor `ColorRGB` instance
     */
    get skyLuminanceFactor(): ColorRGB {
        return this.#skyLuminanceFactor;
    }

    /**
     * [KO] 대기 투과율(Transmittance) 2D LUT 텍스처를 반환합니다.
     * [EN] Returns the Transmittance 2D LUT texture.
     *
     * @returns
     * [KO] Transmittance LUT 텍스처
     * [EN] Transmittance LUT texture
     */
    get transmittanceLUT(): DirectTexture {
        if (!this.#transmittanceGenerator) throw new Error('SkyAtmosphere has been destroyed.');
        return this.#transmittanceGenerator.lutTexture;
    }

    /**
     * [KO] 다중 산란(Multi-Scattering) 2D LUT 텍스처를 반환합니다.
     * [EN] Returns the Multi-Scattering 2D LUT texture.
     *
     * @returns
     * [KO] Multi-Scattering LUT 텍스처
     * [EN] Multi-Scattering LUT texture
     */
    get multiScatteringLUT(): DirectTexture {
        if (!this.#multiScatteringGenerator) throw new Error('SkyAtmosphere has been destroyed.');
        return this.#multiScatteringGenerator.lutTexture;
    }

    /**
     * [KO] 스카이 뷰(Sky View) 2D LUT 텍스처를 반환합니다.
     * [EN] Returns the Sky View 2D LUT texture.
     *
     * @returns
     * [KO] Sky View LUT 텍스처
     * [EN] Sky View LUT texture
     */
    get skyViewLUT(): DirectTexture {
        if (!this.#skyViewGenerator) throw new Error('SkyAtmosphere has been destroyed.');
        return this.#skyViewGenerator.lutTexture;
    }

    /**
     * [KO] 거리별 대기 산란을 저장한 대기 원근(Aerial Perspective) 볼륨 LUT 텍스처를 반환합니다.
     * [EN] Returns the Aerial Perspective volume LUT texture storing distance-based atmospheric scattering.
     *
     * @returns
     * [KO] Aerial Perspective LUT 텍스처
     * [EN] Aerial Perspective LUT texture
     */
    get aerialPerspectiveLUT(): DirectCubeTexture {
        if (!this.#aerialPerspectiveGenerator) throw new Error('SkyAtmosphere has been destroyed.');
        return this.#aerialPerspectiveGenerator.lutTexture;
    }

    /**
     * [KO] 간접 정반사(Cube 0) 및 간접 난반사(Cube 1, Mip 3) 조명이 통합된 스카이 라이트 큐브맵 배열 텍스처를 반환합니다.
     * [EN] Returns the sky light cubemap array texture integrating indirect specular (Cube 0) and indirect diffuse (Cube 1, Mip 3) lighting.
     *
     * @returns
     * [KO] 통합 스카이 라이트 큐브맵 배열 텍스처
     * [EN] Integrated sky light cubemap array texture
     */
    get skyLightLUTTextureArray(): DirectCubeTexture {
        if (!this.#skyLight) throw new Error('SkyAtmosphere has been destroyed.');
        return this.#skyLight.lutTexture;
    }

    /**
     * [KO] 대기 LUT 샘플링에 사용되는 선형 샘플러를 반환합니다.
     * [EN] Returns the linear sampler used for atmospheric LUT sampling.
     *
     * @returns
     * [KO] Sampler 인스턴스
     * [EN] Sampler instance
     */
    get atmosphereSampler(): Sampler {
        if (!this.#sampler) throw new Error('SkyAtmosphere has been destroyed.');
        return this.#sampler;
    }

    /**
     * [KO] 무한 거리의 하늘 배경을 렌더링합니다.
     * [EN] Renders the sky background at infinite distance.
     *
     * @param renderViewStateData -
     * [KO] 현재 뷰의 렌더링 상태 데이터
     * [EN] Render state data of the current view
     */
    renderBackground(renderViewStateData: RenderViewStateData) {
        if (
            !this.#backgroundRenderer ||
            !this.#transmittanceGenerator ||
            !this.#multiScatteringGenerator ||
            !this.#skyViewGenerator ||
            !this.#sampler
        ) return;
        this.#backgroundRenderer.render(
            renderViewStateData,
            this.#transmittanceGenerator.lutTexture,
            this.#multiScatteringGenerator.lutTexture,
            this.#skyViewGenerator.lutTexture,
            this.#sampler
        );
    }

    /**
     * [KO] 대기 상태 및 LUT를 갱신하고 씬 오브젝트 영역에 대기 원근(Aerial Perspective) 포스트 이펙트를 적용합니다.
     * [EN] Updates the atmospheric state and LUTs, and applies the aerial perspective post-effect to scene object regions.
     *
     * @param view -
     * [KO] 렌더링 대상 View3D 인스턴스
     * [EN] Target View3D instance for rendering
     * @param width -
     * [KO] 렌더 타겟 너비
     * [EN] Render target width
     * @param height -
     * [KO] 렌더 타겟 높이
     * [EN] Render target height
     * @param sourceTextureInfo -
     * [KO] 입력 소스 텍스처 정보
     * [EN] Input source texture information
     * @returns
     * [KO] 대기 효과가 적용된 포스트 이펙트 결과
     * [EN] Post-effect result with atmospheric effects applied
     */
    render(view: View3D, width: number, height: number, sourceTextureInfo: IPostEffectResult): IPostEffectResult {
        if (!this.#postEffect) return sourceTextureInfo;
        this.update(view);
        return this.#postEffect.render(view, width, height, sourceTextureInfo);
    }

    /**
     * [KO] 태양 광원 방향, 카메라 고도 및 구름 시간 변화를 감지하여 대기 파라미터와 공유 유니폼 버퍼를 갱신합니다.
     * [EN] Detects changes in sun light direction, camera altitude, and cloud time to update atmospheric parameters and the shared uniform buffer.
     *
     * @param view -
     * [KO] 기준 View3D 인스턴스
     * [EN] Reference View3D instance
     */
    updateUniformParams(view: View3D) {
        const currentFrame = view.renderViewStateData.frameIndex;
        if (this.#lastUpdateFrame === currentFrame) return;

        if (this.#params.cloudTimeMultiplier !== 0) {
            const newCloudTime = view.renderViewStateData.time * 0.001 * this.#params.cloudTimeMultiplier;
            if (Math.abs(this.#params.cloudTime - newCloudTime) > EPSILON) {
                this.#params.cloudTime = newCloudTime;
                this.#isDirtyUniformBuffer = true;
            }
        }

        this.#updateSunInfo(view);

        const {rawCamera} = view;
        const currentHeightKm = Math.max(0.001, (rawCamera.y / 1000.0));
        if (Math.abs(this.#params.cameraHeight - currentHeightKm) > EPSILON) {
            this.#params.cameraHeight = currentHeightKm;
            this.#isDirtyUniformBuffer = true;
            this.#isDirtySkyView = true;
            this.#isDirtyAerialPerspective = true;
        }

        if (this.#isDirtyUniformBuffer) {
            this.#updateSharedUniformBuffer();
            this.#isDirtyUniformBuffer = false;
        }
    }

    /**
     * [KO] 최신 시스템 유니폼 및 대기 파라미터를 바탕으로 대기 산란 LUT들을 베이킹합니다.
     * [EN] Bakes atmospheric scattering LUTs based on the latest system uniforms and atmospheric parameters.
     *
     * @param view -
     * [KO] 기준 View3D 인스턴스
     * [EN] Reference View3D instance
     */
    updateLUTs(view: View3D) {
        const currentFrame = view.renderViewStateData.frameIndex;
        if (this.#lastUpdateFrame === currentFrame) return;
        this.#lastUpdateFrame = currentFrame;
        this.#updateLUTs(view);
    }

    /**
     * [KO] 태양 광원 방향, 카메라 고도 및 뷰 행렬 변화를 감지하여 대기 유니폼 버퍼와 LUT들을 갱신합니다.
     * [EN] Detects changes in sun light direction, camera altitude, and view matrix to update the atmospheric uniform buffer and LUTs.
     *
     * @param view -
     * [KO] 기준 View3D 인스턴스
     * [EN] Reference View3D instance
     */
    update(view: View3D) {
        const currentFrame = view.renderViewStateData.frameIndex;
        if (this.#lastUpdateFrame === currentFrame) return;
        this.updateUniformParams(view);
        this.updateLUTs(view);
    }

    /**
     * [KO] SkyAtmosphere 인스턴스와 내부 생성기, 버퍼 및 리소스를 모두 해제합니다.
     * [EN] Releases the SkyAtmosphere instance along with all internal generators, buffers, and resources.
     */
    destroy() {
        if (this.#sharedUniformBuffer) {
            this.#sharedUniformBuffer.destroy();
        }
        if (this.#transmittanceGenerator) {
            this.#transmittanceGenerator.destroy();
        }
        if (this.#multiScatteringGenerator) {
            this.#multiScatteringGenerator.destroy();
        }
        if (this.#skyViewGenerator) {
            this.#skyViewGenerator.destroy();
        }
        if (this.#aerialPerspectiveGenerator) {
            this.#aerialPerspectiveGenerator.destroy();
        }
        if (this.#skyLight) {
            this.#skyLight.destroy();
        }
        if (this.#backgroundRenderer) {
            this.#backgroundRenderer.destroy();
        }
        if (this.#postEffect) {
            this.#postEffect.destroy();
        }

        this.#sharedUniformBuffer = null;
        this.#sampler = null;
        this.#transmittanceGenerator = null;
        this.#multiScatteringGenerator = null;
        this.#skyViewGenerator = null;
        this.#aerialPerspectiveGenerator = null;
        this.#skyLight = null;
        this.#backgroundRenderer = null;
        this.#postEffect = null;
        this.#prevSunSource = null;
    }

    #markDirty(isDirtyOpticalLUT: boolean, isDirtySkyView: boolean, isDirtySkyLight: boolean): void {
        this.#isDirtyUniformBuffer = true;
        if (isDirtyOpticalLUT) this.#isDirtyOpticalLUT = true;
        if (isDirtySkyView) {
            this.#isDirtySkyView = true;
            this.#isDirtyAerialPerspective = true;
        }
        if (isDirtySkyLight) this.#isDirtySkyLight = true;
    }

    #updateSunInfo(view: View3D): void {
        const lights = view.scene.lightManager.directionalLights;
        const source = lights[0] || null;
        const isSourceChanged = this.#prevSunSource !== source;
        if (isSourceChanged) {
            this.#prevSunSource = source;
        }

        if (source) {
            const direction = source.direction;
            const currentDirection = this.#params.sunDirection;
            const directionLength = Math.sqrt(direction[0] * direction[0] + direction[1] * direction[1] + direction[2] * direction[2]);
            const inverseLength = directionLength > EPSILON ? -1 / directionLength : -1;

            const targetDirectionX = direction[0] * inverseLength;
            const targetDirectionY = direction[1] * inverseLength;
            const targetDirectionZ = direction[2] * inverseLength;

            const isDirectionChanged =
                Math.abs(targetDirectionX - currentDirection[0]) > EPSILON ||
                Math.abs(targetDirectionY - currentDirection[1]) > EPSILON ||
                Math.abs(targetDirectionZ - currentDirection[2]) > EPSILON;

            if (isSourceChanged || isDirectionChanged) {
                currentDirection[0] = targetDirectionX;
                currentDirection[1] = targetDirectionY;
                currentDirection[2] = targetDirectionZ;
                this.#markDirty(false, true, true);
            }

            const currentSunIntensity = source.lux * source.intensityMultiplier;
            if (Math.abs(this.#params.sunIntensity - currentSunIntensity) > EPSILON) {
                this.#params.sunIntensity = currentSunIntensity;
                this.#markDirty(false, false, true);
            }
        }
    }

    #updateLUTs(view: View3D) {
        const {rawCamera} = view;
        const currentHeightKm = Math.max(0.001, (rawCamera.y / 1000.0));

        if (Math.abs(this.#params.cameraHeight - currentHeightKm) > EPSILON) {
            this.#params.cameraHeight = currentHeightKm;
            this.#isDirtyUniformBuffer = true;
            this.#isDirtySkyView = true;
            this.#isDirtyAerialPerspective = true;
        }

        const cameraMatrix = rawCamera.viewMatrix;
        if (this.#isDirtyAerialPerspective || this.#isDirtyOpticalLUT) {
            mat4.copy(this.#prevCameraMatrix, cameraMatrix);
        } else {
            for (let i = 0; i < 16; i++) {
                if (Math.abs(cameraMatrix[i] - this.#prevCameraMatrix[i]) > EPSILON) {
                    mat4.copy(this.#prevCameraMatrix, cameraMatrix);
                    this.#isDirtyAerialPerspective = true;
                    break;
                }
            }
        }

        if (this.#isDirtyUniformBuffer) {
            this.#updateSharedUniformBuffer();
            this.#isDirtyUniformBuffer = false;
        }

        if (
            !this.#transmittanceGenerator ||
            !this.#multiScatteringGenerator ||
            !this.#skyViewGenerator ||
            !this.#aerialPerspectiveGenerator ||
            !this.#skyLight
        ) return;

        const transmittanceLUT = this.#transmittanceGenerator.lutTexture;
        const multiScatteringLUT = this.#multiScatteringGenerator.lutTexture;

        if (this.#isDirtyOpticalLUT) {
            this.#transmittanceGenerator.render();
            this.#multiScatteringGenerator.render(transmittanceLUT);
            this.#isDirtyOpticalLUT = false;
            this.#isDirtySkyView = true;
            this.#isDirtyAerialPerspective = true;
            this.#isDirtySkyLight = true;
        }

        if (this.#isDirtySkyView) {
            this.#skyViewGenerator.render(transmittanceLUT, multiScatteringLUT);
            this.#isDirtySkyView = false;
        }

        if (this.#isDirtyAerialPerspective) {
            this.#aerialPerspectiveGenerator.render(view, transmittanceLUT, multiScatteringLUT);
            this.#isDirtyAerialPerspective = false;
        }

        if (this.#isDirtySkyLight) {
            this.#skyLight.update(this);
            this.#isDirtySkyLight = false;
        }
    }

    #setParam<K extends SkyAtmosphereParamKey>(
        key: K,
        value: SkyAtmosphereParams[K],
        isDirtyOpticalLUT: boolean,
        isDirtySkyView: boolean,
        isDirtySkyLight: boolean,
        validator?: (value: SkyAtmosphereParams[K]) => void
    ): void {
        if (validator) validator(value);
        this.#params[key] = value;
        this.#markDirty(isDirtyOpticalLUT, isDirtySkyView, isDirtySkyLight);
    }

    #updateVec3FromColorAndScale(
        key: 'rayleighScattering' | 'mieScattering' | 'mieAbsorption' | 'absorptionCoefficient' | 'groundAlbedo' | 'skyLuminanceFactor',
        color: ColorRGB,
        scale: number = 1.0
    ): void {
        const factor = scale / 255;
        const target = this.#params[key];
        target[0] = color.r * factor;
        target[1] = color.g * factor;
        target[2] = color.b * factor;
        this.#markDirty(true, false, true);
    }

    #isParamKey(key: string): key is SkyAtmosphereParamKey {
        return key in this.#params;
    }

    #initCachedUniformMembers(uniformStruct: { members: Record<string, { uniformOffset: number }> }): void {
        const {members} = uniformStruct;
        for (const [key, member] of Object.entries(members)) {
            if (this.#isParamKey(key)) {
                this.#cachedUniformMembers.push({
                    key,
                    offset: member.uniformOffset / 4
                });
            }
        }
    }

    #updateSharedUniformBuffer(): void {
        if (!this.#sharedUniformBuffer) return;
        const dataViewF32 = this.#sharedUniformBuffer.dataViewF32;
        const members = this.#cachedUniformMembers;
        const params = this.#params;
        const length = members.length;

        for (let i = 0; i < length; i++) {
            const item = members[i];
            const value = params[item.key];
            const offset = item.offset;
            if (typeof value === 'number') {
                dataViewF32[offset] = value;
            } else {
                dataViewF32[offset] = value[0];
                dataViewF32[offset + 1] = value[1];
                dataViewF32[offset + 2] = value[2];
            }
        }
        this.redGPUContext.gpuDevice.queue.writeBuffer(this.#sharedUniformBuffer.gpuBuffer, 0, this.#sharedUniformBuffer.data);
    }
}

Object.freeze(SkyAtmosphere);
export default SkyAtmosphere;
