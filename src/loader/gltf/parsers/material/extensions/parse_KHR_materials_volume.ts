import PBRMaterial from "../../../../../material/pbrMaterial/PBRMaterial";
import type {KHRMaterialsVolume} from "../../../GLTF";
import GLTFLoader from "../../../GLTFLoader";
import parseMaterialTexture from "../parseMaterialTexture";

/**
 * [KO] glTF의 `KHR_materials_volume` 확장을 파싱하여 재질에 적용합니다.
 * [EN] Parses the `KHR_materials_volume` glTF extension and applies it to the material.
 *
 * @param currentMaterial -
 * [KO] 확장 속성을 적용할 대상 PBR 재질
 * [EN] Target PBR material to apply extension properties
 * @param KHR_materials_volume -
 * [KO] `KHR_materials_volume` 확장 데이터 객체
 * [EN] `KHR_materials_volume` extension data object
 * @param gltfLoader -
 * [KO] 텍스처 로드를 수행할 GLTFLoader 인스턴스
 * [EN] GLTFLoader instance for loading textures
 * @category GLTF
 */
const parse_KHR_materials_volume = (currentMaterial: PBRMaterial, KHR_materials_volume: KHRMaterialsVolume, gltfLoader: GLTFLoader) => {
    currentMaterial.useKHR_materials_volume = true
    currentMaterial.KHR_thicknessFactor = KHR_materials_volume.thicknessFactor || 1.0
    currentMaterial.KHR_attenuationDistance = KHR_materials_volume.attenuationDistance || 1.0
    currentMaterial.KHR_attenuationColor = KHR_materials_volume.attenuationColor || [1, 1, 1]
    currentMaterial.use2PathRender = true
    currentMaterial.transparent = true
    const thicknessTextureInfo = KHR_materials_volume.thicknessTexture;
    if (thicknessTextureInfo) {
        parseMaterialTexture(
            gltfLoader,
            currentMaterial,
            thicknessTextureInfo,
            'KHR_thicknessTexture',
            null,
            false
        )
    }
}
export default parse_KHR_materials_volume
