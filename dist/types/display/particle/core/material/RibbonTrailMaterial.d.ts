import RedGPUContext from "../../../../context/RedGPUContext";
import { Texture2DSource } from "../../../../defineProperty/funcs/texture/defineTexture";
import AUVTransformBaseMaterial from "../../../../material/core/AUVTransformBaseMaterial";
import Sampler from "../../../../resources/sampler/Sampler";
import PARTICLE_BLEND_MODE from "../../PARTICLE_BLEND_MODE";
interface RibbonTrailMaterial {
    /**
     * [KO] 리본 트레일에 적용할 디퓨즈 2D 텍스처
     * [EN] Diffuse 2D texture applied to the ribbon trail
     */
    diffuseTexture: Texture2DSource;
    /**
     * [KO] 디퓨즈 텍스처 샘플러 (`repeat` 기본값으로 UV 스크롤 지원)
     * [EN] Diffuse texture sampler (defaults to `repeat` for UV scrolling)
     */
    diffuseTextureSampler: Sampler;
    /**
     * [KO] 머리→꼬리 색상/알파 보간용 1D LUT 텍스처 (`DataTexture`)
     * [EN] 1D LUT texture (`DataTexture`) for head-to-tail color/alpha interpolation
     */
    colorLutTexture: Texture2DSource;
    /**
     * [KO] 1D LUT 텍스처 샘플러
     * [EN] 1D LUT texture sampler
     */
    colorLutTextureSampler: Sampler;
    /**
     * [KO] 궤적 길이 방향(U축) 텍스처 UV 스크롤 속도 (기본값: `0`)
     * [EN] Texture UV scroll speed along the trail length (U axis, default: `0`)
     */
    uvScrollSpeed: number;
    /**
     * [KO] 궤적 길이 방향(U축) 텍스처 반복 횟수 (기본값: `1`)
     * [EN] Texture repeat count along the trail length (U axis, default: `1`)
     */
    uvTileX: number;
}
/**
 * [KO] 동적 리본 트레일(`RibbonTrail`) 렌더링에 최적화된 기본 머티리얼 클래스입니다.
 * [EN] Default material class optimized for dynamic `RibbonTrail` rendering.
 *
 * [KO] 머리→꼬리 1D 색상/알파 LUT, UV 스크롤/타일링, 3종 블렌드 프리셋(`additive`, `alpha`, `premultiplied`)을 지원합니다.
 * [EN] Supports head-to-tail 1D color/alpha LUT, UV scroll/tiling, and 3 blend presets (`additive`, `alpha`, `premultiplied`).
 * @category Particle
 */
declare class RibbonTrailMaterial extends AUVTransformBaseMaterial {
    #private;
    /**
     * [KO] `RibbonTrailMaterial` 인스턴스를 생성합니다.
     * [EN] Creates a `RibbonTrailMaterial` instance.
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
    constructor(redGPUContext: RedGPUContext, diffuseTexture?: Texture2DSource, name?: string);
    /**
     * [KO] 리본 트레일 블렌드 모드(`'additive'` | `'alpha'` | `'premultiplied'`, 기본값: `'additive'`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the ribbon trail blend mode (`'additive'` | `'alpha'` | `'premultiplied'`, default: `'additive'`).
     */
    get blendMode(): PARTICLE_BLEND_MODE;
    set blendMode(value: PARTICLE_BLEND_MODE);
}
export default RibbonTrailMaterial;
