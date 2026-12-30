import RedGPUContext from "../../../../context/RedGPUContext";
import defineSampler from "../../../../defineProperty/funcs/texture/defineSampler";
import defineTexture, {Texture2DSource} from "../../../../defineProperty/funcs/texture/defineTexture";
import GPU_BLEND_FACTOR from "../../../../gpuConst/GPU_BLEND_FACTOR";
import AUVTransformBaseMaterial from "../../../../material/core/AUVTransformBaseMaterial";
import Sampler from "../../../../resources/sampler/Sampler";
import PARTICLE_BLEND_MODE from "../../PARTICLE_BLEND_MODE";
import fragmentModuleSource from "../../shader/particleFragment.wgsl";

/**
 * [KO] ParticleMaterial의 텍스처 및 샘플러 속성 인터페이스입니다.
 * [EN] Texture and sampler property interface for ParticleMaterial.
 *
 * @category Particle
 */
interface ParticleMaterial {
    /**
     * [KO] 파티클에 적용할 디퓨즈 2D 텍스처
     * [EN] Diffuse 2D texture applied to particles
     */
    diffuseTexture: Texture2DSource | null;
    /**
     * [KO] 디퓨즈 텍스처 샘플러
     * [EN] Diffuse texture sampler
     */
    diffuseTextureSampler: Sampler;
    /**
     * [KO] 수명별 색상/알파 보간용 1D LUT 텍스처 (`DataTexture`)
     * [EN] 1D LUT texture (`DataTexture`) for Color over Lifetime interpolation
     */
    colorLutTexture: Texture2DSource | null;
    /**
     * [KO] 1D LUT 텍스처 샘플러 (`clamp-to-edge`, `linear`)
     * [EN] 1D LUT texture sampler (`clamp-to-edge`, `linear`)
     */
    colorLutTextureSampler: Sampler;
}

/**
 * [KO] GPU 파티클 렌더링에 최적화된 기본 머티리얼 클래스입니다.
 * [EN] Default material class optimized for GPU particle rendering.
 *
 * [KO] `Color over Lifetime` 1D LUT 텍스처와 3종 블렌드 프리셋(`additive`, `alpha`, `premultiplied`)을 지원합니다.
 * [EN] Supports `Color over Lifetime` 1D LUT textures and 3 blend presets (`additive`, `alpha`, `premultiplied`).
 * @category Particle
 */
class ParticleMaterial extends AUVTransformBaseMaterial {
    #blendMode: PARTICLE_BLEND_MODE = PARTICLE_BLEND_MODE.ADDITIVE;
    #softParticleDistance: number = 0;

    /**
     * [KO] `ParticleMaterial` 인스턴스를 생성합니다.
     * [EN] Creates a `ParticleMaterial` instance.
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     * @param diffuseTexture -
     * [KO] 초기 디퓨즈 텍스처 (선택)
     * [EN] Initial diffuse texture (optional)
     * @param name -
     * [KO] 머티리얼 이름 (선택)
     * [EN] Material name (optional)
     */
    constructor(redGPUContext: RedGPUContext, diffuseTexture?: Texture2DSource | null, name?: string) {
        super(
            redGPUContext,
            'PARTICLE_MATERIAL',
            fragmentModuleSource,
            2
        );
        if (name) this.name = name;
        this.diffuseTexture = diffuseTexture ?? null;
        this.diffuseTextureSampler = new Sampler(this.redGPUContext);
        this.colorLutTextureSampler = new Sampler(this.redGPUContext);
        this.#applyBlendMode(this.#blendMode);
        this.initGPURenderInfos();
    }

    /**
     * [KO] 파티클 블렌드 모드(`'additive'` | `'alpha'` | `'premultiplied'`, 기본값: `'additive'`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the particle blend mode (`'additive'` | `'alpha'` | `'premultiplied'`, default: `'additive'`).
     */
    get blendMode(): PARTICLE_BLEND_MODE {
        return this.#blendMode;
    }

    set blendMode(value: PARTICLE_BLEND_MODE) {
        if (this.#blendMode === value) return;
        this.#blendMode = value;
        this.#applyBlendMode(value);
        this.dirtyPipeline = true;
    }

    /**
     * [KO] 지형·메쉬와의 교차 경계를 부드럽게 페이드할 선형 깊이 거리(월드 단위, `0`이면 비활성화)를 조회하거나 설정합니다.
     * [EN] Gets or sets the linear depth fade distance (in world units, `0` disables soft particles) for smooth intersection blending with scene geometry.
     */
    get softParticleDistance(): number {
        return this.#softParticleDistance;
    }

    set softParticleDistance(value: number) {
        const clamped = Number.isFinite(value) ? Math.max(0, value) : 0;
        if (this.#softParticleDistance === clamped) return;
        this.#softParticleDistance = clamped;
    }

    #applyBlendMode(mode: PARTICLE_BLEND_MODE): void {
        if (mode === PARTICLE_BLEND_MODE.ALPHA) {
            this.blendColorState.srcFactor = GPU_BLEND_FACTOR.SRC_ALPHA;
            this.blendColorState.dstFactor = GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA;
            this.blendAlphaState.srcFactor = GPU_BLEND_FACTOR.ONE;
            this.blendAlphaState.dstFactor = GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA;
        } else if (mode === PARTICLE_BLEND_MODE.PREMULTIPLIED) {
            this.blendColorState.srcFactor = GPU_BLEND_FACTOR.ONE;
            this.blendColorState.dstFactor = GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA;
            this.blendAlphaState.srcFactor = GPU_BLEND_FACTOR.ONE;
            this.blendAlphaState.dstFactor = GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA;
        } else {
            // ADDITIVE
            this.blendColorState.srcFactor = GPU_BLEND_FACTOR.SRC_ALPHA;
            this.blendColorState.dstFactor = GPU_BLEND_FACTOR.ONE;
            this.blendAlphaState.srcFactor = GPU_BLEND_FACTOR.ONE;
            this.blendAlphaState.dstFactor = GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA;
        }
    }
}

defineSampler(ParticleMaterial, [
    {key: 'diffuseTextureSampler'},
    {key: 'colorLutTextureSampler'},
]);
defineTexture(ParticleMaterial, [
    {key: 'diffuseTexture'},
    {key: 'colorLutTexture'},
]);
Object.defineProperty(ParticleMaterial.prototype, 'isBuiltInMaterial', {
    value: true,
    writable: false,
});
Object.freeze(ParticleMaterial);
export default ParticleMaterial;
