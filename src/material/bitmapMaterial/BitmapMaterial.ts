import RedGPUContext from "../../context/RedGPUContext";
import Sampler from "../../resources/sampler/Sampler";
import fragmentModuleSource from './fragment.wgsl';
import AUVTransformBaseMaterial from "../core/AUVTransformBaseMaterial";
import defineSampler from "../../defineProperty/funcs/texture/defineSampler";
import defineTexture, {Texture2DSource} from "../../defineProperty/funcs/texture/defineTexture";
import definePositiveNumber from "../../defineProperty/funcs/number/definePositiveNumber";

/**
 * [KO] BitmapMaterial의 동적 텍스처 및 샘플러 속성 인터페이스입니다.
 * [EN] Dynamic texture and sampler property interface for BitmapMaterial.
 * @category Material
 */
interface BitmapMaterial {
    /**
     * [KO] 머티리얼에 적용할 디퓨즈 2D 텍스처
     * [EN] Diffuse 2D texture to apply to the material
     */
    diffuseTexture: Texture2DSource | null
    /**
     * [KO] 디퓨즈 텍스처 샘플러
     * [EN] Diffuse texture sampler
     */
    diffuseTextureSampler: Sampler;
    /**
     * [KO] 알파 컷아웃 임계값 (`0.0 ~ 1.0`, 기본값: `0`). `0`보다 크면 최종 알파가 `cutOff` 미만인 프래그먼트를 폐기(`discard`)하고 생존 픽셀의 알파를 불투명도로 복원합니다.
     * [EN] Alpha cutout threshold (`0.0` to `1.0`, default: `0`). When greater than `0`, fragments with final alpha below `cutOff` are discarded and surviving pixels restore base opacity.
     */
    cutOff: number;
}

/**
 * [KO] 단일 비트맵 텍스처를 사용하여 조명 연산 없이 표면을 렌더링하는 머티리얼 클래스입니다.
 * [EN] Material class that renders surfaces using a single bitmap texture without lighting calculations.
 *
 * ### Example
 * ```typescript
 * const sourceTexture = new RedGPU.Resource.BitmapTexture(
 *     redGPUContext,
 *     '/RedGPU/examples/assets/github.png'
 * );
 * const material = new RedGPU.Material.BitmapMaterial(redGPUContext, sourceTexture);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/material/bitmapMaterial/"></iframe>
 *
 * @see [BitmapMaterial example](/RedGPU/examples/3d/material/bitmapMaterial/)
 * @see [Material Opacity example](/RedGPU/examples/3d/material/opacity/)
 * @see [UV Transform example](/RedGPU/examples/3d/material/uvTransform/)
 * @category Material
 */
class BitmapMaterial extends AUVTransformBaseMaterial {

    /**
     * [KO] BitmapMaterial 인스턴스를 생성합니다.
     * [EN] Creates a BitmapMaterial instance.
     *
     * ### Example
     * ```typescript
     * const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, '/RedGPU/examples/assets/github.png');
     * const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture, 'myBitmapMaterial');
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param diffuseTexture -
     * [KO] 적용할 비트맵 텍스처 (선택)
     * [EN] Bitmap texture to apply (optional)
     * @param name -
     * [KO] 머티리얼 이름 (선택)
     * [EN] Material name (optional)
     */
    constructor(redGPUContext: RedGPUContext, diffuseTexture?: Texture2DSource | null, name?: string) {
        super(
            redGPUContext,
            'BITMAP_MATERIAL',
            fragmentModuleSource,
            2
        )
        if (name) this.name = name
        this.diffuseTexture = diffuseTexture ?? null
        this.diffuseTextureSampler = new Sampler(this.redGPUContext)
        this.initGPURenderInfos()
    }

}

defineSampler(BitmapMaterial, [
    {key: 'diffuseTextureSampler'}
])
defineTexture(BitmapMaterial, [
    {key: 'diffuseTexture'}
])
definePositiveNumber(BitmapMaterial, [
    {key: 'cutOff', value: 0, min: 0, max: 1}
])
Object.defineProperty(BitmapMaterial.prototype, 'isBuiltInMaterial', {
    value: true,
    writable: false
});
Object.freeze(BitmapMaterial)
export default BitmapMaterial
