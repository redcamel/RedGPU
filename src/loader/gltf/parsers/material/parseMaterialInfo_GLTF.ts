import GPU_BLEND_FACTOR from "../../../../gpuConst/GPU_BLEND_FACTOR";
import PBRMaterial from "../../../../material/pbrMaterial/PBRMaterial";
import GLTFParseContext from "../../core/GLTFParseContext";
import {GLTF, GlTfId, MeshPrimitive} from "../../GLTF";
import GLTFLoader from "../../GLTFLoader";
import parse_KHR_materials_anisotropy from "./extensions/parse_KHR_materials_anisotropy";
import parse_KHR_materials_clearcoat from "./extensions/parse_KHR_materials_clearcoat";
import parse_KHR_materials_diffuse_transmission from "./extensions/parse_KHR_materials_diffuse_transmission";
import parse_KHR_materials_iridescence from "./extensions/parse_KHR_materials_iridescence";
import parse_KHR_materials_pbrSpecularGlossiness from "./extensions/parse_KHR_materials_pbrSpecularGlossiness";
import parse_KHR_materials_sheen from "./extensions/parse_KHR_materials_sheen";
import parse_KHR_materials_specular from "./extensions/parse_KHR_materials_specular";
import parse_KHR_materials_transmission from "./extensions/parse_KHR_materials_transmission";
import parse_KHR_materials_volume from "./extensions/parse_KHR_materials_volume";
import parseMaterialTexture, {getSRGBTextureFormat} from "./parseMaterialTexture";

/**
 * [KO] `parseMaterialInfo_GLTF` 호출 시 머티리얼 오버라이드·캐시·셰이더 변형을 제어하는 옵션 인터페이스입니다.
 * [EN] Options interface controlling material overrides, caching, and shader variants in `parseMaterialInfo_GLTF`.
 *
 * @category GLTF
 */
export interface MaterialParseOptions {
    /**
     * [KO] 프리미티브 기본 재질 ID를 대체할 glTF 재질 ID (선택)
     * [EN] Optional glTF material ID overriding the primitive's default material ID
     */
    overrideMaterialId?: GlTfId;
    /**
     * [KO] 현재 파싱 세션의 `GLTFParseContext` 인스턴스 (선택)
     * [EN] Optional `GLTFParseContext` instance for the current parse session
     */
    parseContext?: GLTFParseContext;
    /**
     * [KO] 정점 색상(`COLOR_0`) 사용 여부 (선택)
     * [EN] Optional flag indicating vertex color (`COLOR_0`) usage
     */
    useVertexColor?: boolean;
    /**
     * [KO] 정점 탄젠트(`TANGENT`) 사용 여부 (선택)
     * [EN] Optional flag indicating vertex tangent (`TANGENT`) usage
     */
    useVertexTangent?: boolean;
    /**
     * [KO] 스키닝 메쉬 적용 여부 (선택)
     * [EN] Optional flag indicating whether the material is used on a skinned mesh
     */
    isSkinned?: boolean;
    /**
     * [KO] 비조명(`KHR_materials_unlit`) 강제 적용 여부 (선택)
     * [EN] Optional flag forcing unlit shading (`KHR_materials_unlit`)
     */
    forceUnlit?: boolean;
    /**
     * [KO] 5-튜플 재질 캐시 우회 여부 (선택)
     * [EN] Optional flag to bypass the 5-tuple material cache
     */
    bypassCache?: boolean;
}

/**
 * [KO] glTF 메쉬 프리미티브의 재질 정보 및 확장을 파싱하여 `PBRMaterial` 인스턴스를 생성하거나 5-튜플 캐시에서 공유 반환합니다.
 * [EN] Parses material information and extensions of a glTF mesh primitive, creating or sharing a `PBRMaterial` instance via a 5-tuple cache key.
 *
 * @param gltfLoader -
 * [KO] `GLTFLoader` 인스턴스
 * [EN] `GLTFLoader` instance
 * @param gltfData -
 * [KO] glTF 데이터 객체
 * [EN] glTF data object
 * @param meshPrimitive -
 * [KO] 대상 glTF 메쉬 프리미티브
 * [EN] Target glTF mesh primitive
 * @param options -
 * [KO] 머티리얼 오버라이드·캐시·셰이더 변형 옵션 (선택)
 * [EN] Optional material override, cache, and shader variant options
 * @returns
 * [KO] 파싱된 `PBRMaterial` 인스턴스
 * [EN] Parsed `PBRMaterial` instance
 * @category GLTF
 */
const parseMaterialInfo_GLTF = (
    gltfLoader: GLTFLoader,
    gltfData: GLTF,
    meshPrimitive: MeshPrimitive,
    options?: MaterialParseOptions
) => {
    const {redGPUContext} = gltfLoader;
    const materialGlTfId = options?.overrideMaterialId !== undefined ? options.overrideMaterialId : meshPrimitive.material;
    const hasVertexColor = options?.useVertexColor ?? Object.hasOwn(meshPrimitive.attributes, 'COLOR_0');
    const hasVertexTangent = options?.useVertexTangent ?? false;
    const isSkinned = options?.isSkinned ?? false;
    const forceUnlit = options?.forceUnlit ?? false;
    const parseContext = options?.parseContext;
    const useCache = Boolean(parseContext && !options?.bypassCache);
    const cacheKey = useCache
        ? `${materialGlTfId ?? 'default'}_${hasVertexColor ? 1 : 0}_${hasVertexTangent ? 1 : 0}_${isSkinned ? 1 : 0}_${forceUnlit ? 1 : 0}`
        : '';

    if (useCache && parseContext) {
        const cached = parseContext.materialCache.get(cacheKey);
        if (cached) {
            return cached;
        }
    }

    let currentMaterial: PBRMaterial;
    let doubleSided = false;
    let alphaMode = 'OPAQUE'
    let alphaCutoff = 0.5;
    if (materialGlTfId !== undefined && gltfData.materials) {
        currentMaterial = new PBRMaterial(redGPUContext);
        currentMaterial.metallicFactor = 1;
        currentMaterial.roughnessFactor = 1;
        const materialInfo = gltfData.materials[materialGlTfId];
        if (materialInfo.name) currentMaterial.name = materialInfo.name;
        doubleSided = !!materialInfo.doubleSided;
        alphaMode = materialInfo.alphaMode ?? alphaMode;
        alphaCutoff = materialInfo.alphaCutoff ?? alphaCutoff;
        const {
            pbrMetallicRoughness: pbrMetallicRoughnessInfo,
            normalTexture: normalTextureInfo,
            emissiveTexture: emissiveTextureInfo,
            occlusionTexture: occlusionTextureInfo
        } = materialInfo
        currentMaterial.emissiveFactor = materialInfo.emissiveFactor || [0, 0, 0];
        if (pbrMetallicRoughnessInfo) {
            const {
                metallicRoughnessTexture: metallicRoughnessTextureInfo,
                baseColorTexture: baseColorTextureInfo,
            } = pbrMetallicRoughnessInfo
            currentMaterial.baseColorFactor = pbrMetallicRoughnessInfo.baseColorFactor || [1, 1, 1, 1];
            let metallicFactor, roughnessFactor;
            if ('metallicFactor' in pbrMetallicRoughnessInfo) {
                metallicFactor = pbrMetallicRoughnessInfo.metallicFactor;
            }
            if ('roughnessFactor' in pbrMetallicRoughnessInfo) {
                roughnessFactor = pbrMetallicRoughnessInfo.roughnessFactor;
            }
            currentMaterial.metallicFactor = metallicFactor ?? 1;
            currentMaterial.roughnessFactor = roughnessFactor ?? 1;
            if (baseColorTextureInfo) {
                parseMaterialTexture(
                    gltfLoader,
                    currentMaterial,
                    baseColorTextureInfo,
                    'baseColorTexture',
                    getSRGBTextureFormat(),
                )
            }
            if (metallicRoughnessTextureInfo) {
                parseMaterialTexture(
                    gltfLoader,
                    currentMaterial,
                    metallicRoughnessTextureInfo,
                    'metallicRoughnessTexture',
                    null,
                    false
                )
            }
        }
        if (normalTextureInfo) {
            parseMaterialTexture(
                gltfLoader,
                currentMaterial,
                normalTextureInfo,
                'normalTexture',
            )
            const {scale} = normalTextureInfo
            currentMaterial.normalScale = scale ?? 1;
        }
        if (emissiveTextureInfo) {
            parseMaterialTexture(
                gltfLoader,
                currentMaterial,
                emissiveTextureInfo,
                'emissiveTexture',
                getSRGBTextureFormat()
            )
        }
        if (occlusionTextureInfo) {
            parseMaterialTexture(
                gltfLoader,
                currentMaterial,
                occlusionTextureInfo,
                'occlusionTexture',
                null,
                false
            )
            currentMaterial.occlusionStrength = occlusionTextureInfo.strength || 1;
        }
        if (materialInfo.extensions) {
            const {extensions} = materialInfo
            const {
                KHR_materials_clearcoat,
                KHR_materials_emissive_strength,
                KHR_materials_transmission,
                KHR_materials_diffuse_transmission,
                KHR_materials_volume,
                KHR_materials_unlit,
                KHR_materials_ior,
                KHR_materials_sheen,
                KHR_materials_specular,
                KHR_materials_dispersion,
                KHR_materials_anisotropy,
                KHR_materials_iridescence,
                KHR_materials_pbrSpecularGlossiness
            } = extensions
            if (KHR_materials_pbrSpecularGlossiness) {
                parse_KHR_materials_pbrSpecularGlossiness(currentMaterial, KHR_materials_pbrSpecularGlossiness, gltfLoader)
            }
            if (KHR_materials_iridescence) {
                parse_KHR_materials_iridescence(currentMaterial, KHR_materials_iridescence, gltfLoader)
            }
            if (KHR_materials_anisotropy) {
                parse_KHR_materials_anisotropy(currentMaterial, KHR_materials_anisotropy, gltfLoader)
            }
            if (KHR_materials_clearcoat) {
                parse_KHR_materials_clearcoat(currentMaterial, KHR_materials_clearcoat, gltfLoader)
            }
            if (KHR_materials_emissive_strength) {
                const {emissiveStrength} = KHR_materials_emissive_strength
                currentMaterial.emissiveStrength = emissiveStrength ?? 1;
            }
            if (KHR_materials_transmission) {
                parse_KHR_materials_transmission(currentMaterial, KHR_materials_transmission, gltfLoader)
                currentMaterial.transparent = alphaMode === 'BLEND'
            }
            if (KHR_materials_diffuse_transmission) {
                parse_KHR_materials_diffuse_transmission(currentMaterial, KHR_materials_diffuse_transmission, gltfLoader)
            }
            if (KHR_materials_volume) {
                parse_KHR_materials_volume(currentMaterial, KHR_materials_volume, gltfLoader)
                alphaMode = 'BLEND'
            }
            if (KHR_materials_unlit) {
                currentMaterial.useKHR_materials_unlit = true
            }
            if (KHR_materials_ior) {
                const {ior} = KHR_materials_ior
                currentMaterial.KHR_materials_ior = ior ?? 1.5;
                currentMaterial.use2PathRender = true
                currentMaterial.transparent = true
            }
            if (KHR_materials_dispersion) {
                const {dispersion} = KHR_materials_dispersion
                currentMaterial.KHR_dispersion = dispersion || 0;
                currentMaterial.use2PathRender = true
                currentMaterial.transparent = true
            }
            if (KHR_materials_sheen) {
                parse_KHR_materials_sheen(currentMaterial, KHR_materials_sheen, gltfLoader)
            }
            if (KHR_materials_specular) {
                parse_KHR_materials_specular(currentMaterial, KHR_materials_specular, gltfLoader)
            }
        }
    } else {
        currentMaterial = new PBRMaterial(redGPUContext);
        currentMaterial.metallicFactor = 1;
        currentMaterial.roughnessFactor = 1;
    }
    if (hasVertexColor) {
        currentMaterial.useVertexColor = true;
    }
    if (hasVertexTangent) {
        currentMaterial.useVertexTangent = true;
    }
    currentMaterial.doubleSided = doubleSided
    currentMaterial.cutOff = alphaCutoff;
    const {blendColorState, blendAlphaState} = currentMaterial
    switch (alphaMode) {
        case 'BLEND' :
            currentMaterial.alphaBlend = 2;
            blendColorState.srcFactor = GPU_BLEND_FACTOR.SRC_ALPHA
            blendColorState.dstFactor = GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA
            blendAlphaState.srcFactor = GPU_BLEND_FACTOR.ONE
            blendAlphaState.dstFactor = GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA
            currentMaterial.transparent = true
            break;
        case 'MASK' :
            currentMaterial.alphaBlend = 1;
            currentMaterial.useCutOff = true;
            blendColorState.srcFactor = GPU_BLEND_FACTOR.ONE
            blendColorState.dstFactor = GPU_BLEND_FACTOR.ZERO
            blendAlphaState.srcFactor = GPU_BLEND_FACTOR.ONE
            blendAlphaState.dstFactor = GPU_BLEND_FACTOR.ZERO
            break;
        default :
            blendColorState.srcFactor = GPU_BLEND_FACTOR.ONE
            blendColorState.dstFactor = GPU_BLEND_FACTOR.ZERO
            blendAlphaState.srcFactor = GPU_BLEND_FACTOR.ONE
            blendAlphaState.dstFactor = GPU_BLEND_FACTOR.ZERO
            currentMaterial.alphaBlend = 0;
    }
    if (forceUnlit) {
        currentMaterial.useKHR_materials_unlit = true;
    }
    if (materialGlTfId !== undefined && parseContext) {
        const {materialsById} = parseContext;
        let list = materialsById.get(materialGlTfId);
        if (!list) {
            list = [];
            materialsById.set(materialGlTfId, list);
        }
        list.push(currentMaterial);
    }
    if (useCache && parseContext) {
        parseContext.materialCache.set(cacheKey, currentMaterial);
    }
    return currentMaterial;
};
export default parseMaterialInfo_GLTF;
