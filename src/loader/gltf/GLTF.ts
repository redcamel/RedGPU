/**
 * [KO] glTF 에셋 내 객체를 참조하기 위한 0 기반 인덱스 식별자입니다.
 * [EN] Zero-based index identifier used to reference objects within a glTF asset.
 *
 * @category Loader
 */
export type GlTfId = number;

/**
 * [KO] glTF 접근자(`Accessor`) 컴포넌트의 공식 스펙 데이터 타입 상수 유니온입니다.
 * [EN] Official glTF specification component data type constant union for `Accessor`.
 *
 * @category Loader
 */
export type GLTFComponentType = 5120 | 5121 | 5122 | 5123 | 5125 | 5126;

/**
 * [KO] glTF 희소 접근자 인덱스(`AccessorSparseIndices`)의 공식 스펙 컴포넌트 타입 유니온입니다.
 * [EN] Official glTF specification component type union for `AccessorSparseIndices`.
 *
 * @category Loader
 */
export type GLTFAccessorSparseIndicesComponentType = 5121 | 5123 | 5125;

/**
 * [KO] glTF 접근자(`Accessor`) 요소의 공식 스펙 데이터 구조 유형입니다.
 * [EN] Official glTF specification element data structure type for `Accessor`.
 *
 * @category Loader
 */
export type GLTFAccessorType = 'SCALAR' | 'VEC2' | 'VEC3' | 'VEC4' | 'MAT2' | 'MAT3' | 'MAT4';

/**
 * [KO] glTF 애니메이션 채널 대상(`AnimationChannelTarget`)의 공식 속성 경로 유니온입니다.
 * [EN] Official property path union for `AnimationChannelTarget` (including `KHR_animation_pointer`).
 *
 * @category Loader
 */
export type GLTFAnimationChannelTargetPath = 'translation' | 'rotation' | 'scale' | 'weights' | 'pointer';

/**
 * [KO] glTF 애니메이션 샘플러(`AnimationSampler`)의 공식 보간 알고리즘 유니온입니다.
 * [EN] Official interpolation algorithm union for `AnimationSampler`.
 *
 * @category Loader
 */
export type GLTFAnimationSamplerInterpolation = 'LINEAR' | 'STEP' | 'CUBICSPLINE';

/**
 * [KO] glTF 버퍼 뷰(`BufferView`)의 공식 GPU 버퍼 타겟 힌트 상수 유니온입니다 (`34962` ARRAY_BUFFER, `34963` ELEMENT_ARRAY_BUFFER).
 * [EN] Official GPU buffer target hint constant union for `BufferView` (`34962` ARRAY_BUFFER, `34963` ELEMENT_ARRAY_BUFFER).
 *
 * @category Loader
 */
export type GLTFBufferViewTarget = 34962 | 34963;

/**
 * [KO] glTF 카메라(`Camera`)의 공식 투영 방식 유니온입니다.
 * [EN] Official projection type union for `Camera`.
 *
 * @category Loader
 */
export type GLTFCameraType = 'perspective' | 'orthographic';

/**
 * [KO] glTF 이미지(`Image`)의 미디어 타입 유니온입니다.
 * [EN] Media type union for `Image`.
 *
 * @category Loader
 */
export type GLTFImageMimeType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/ktx2' | (string & {});

/**
 * [KO] glTF 재질(`Material`)의 공식 알파 렌더링 모드 유니온입니다.
 * [EN] Official alpha rendering mode union for `Material`.
 *
 * @category Loader
 */
export type GLTFAlphaMode = 'OPAQUE' | 'MASK' | 'BLEND';

/**
 * [KO] glTF 메쉬 프리미티브(`MeshPrimitive`)의 공식 토폴로지 모드 상수 유니온입니다 (`0` POINTS ~ `6` TRIANGLE_FAN).
 * [EN] Official topology mode constant union for `MeshPrimitive` (`0` POINTS through `6` TRIANGLE_FAN).
 *
 * @category Loader
 */
export type GLTFPrimitiveMode = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/**
 * [KO] glTF 샘플러(`Sampler`) 확대 필터 상수 유니온입니다 (`9728` NEAREST, `9729` LINEAR).
 * [EN] Official magnification filter constant union for `Sampler` (`9728` NEAREST, `9729` LINEAR).
 *
 * @category Loader
 */
export type GLTFSamplerMagFilter = 9728 | 9729;

/**
 * [KO] glTF 샘플러(`Sampler`) 축소 필터 상수 유니온입니다.
 * [EN] Official minification filter constant union for `Sampler`.
 *
 * @category Loader
 */
export type GLTFSamplerMinFilter = 9728 | 9729 | 9984 | 9985 | 9986 | 9987;

/**
 * [KO] glTF 샘플러(`Sampler`) 래핑 모드 상수 유니온입니다 (`33071` CLAMP_TO_EDGE, `33648` MIRRORED_REPEAT, `10497` REPEAT).
 * [EN] Official wrapping mode constant union for `Sampler` (`33071` CLAMP_TO_EDGE, `33648` MIRRORED_REPEAT, `10497` REPEAT).
 *
 * @category Loader
 */
export type GLTFSamplerWrapMode = 33071 | 33648 | 10497;

/**
 * [KO] `KHR_meshopt_compression` / `EXT_meshopt_compression` 버퍼 뷰 압축 모드 유니온입니다.
 * [EN] Compression mode union for `KHR_meshopt_compression` / `EXT_meshopt_compression` buffer views.
 *
 * @category Loader
 */
export type MeshoptCompressionMode = 'ATTRIBUTES' | 'TRIANGLES' | 'INDICES';

/**
 * [KO] `KHR_meshopt_compression` / `EXT_meshopt_compression` 버퍼 뷰 후처리 필터 유니온입니다.
 * [EN] Post-processing filter union for `KHR_meshopt_compression` / `EXT_meshopt_compression` buffer views.
 *
 * @category Loader
 */
export type MeshoptCompressionFilter = 'NONE' | 'OCTAHEDRAL' | 'QUATERNION' | 'EXPONENTIAL' | 'COLOR';

/**
 * [KO] glTF 확장(Extension) 딕셔너리의 기본 타입입니다.
 * [EN] Base dictionary type for glTF extensions.
 *
 * @category Loader
 */
export type GlTfExtensions = Record<string, unknown>;

/**
 * [KO] 모든 glTF 2.0 객체가 공통으로 상속하는 기본 속성 인터페이스입니다 (`glTFProperty.schema.json`).
 * [EN] Base property interface inherited by all glTF 2.0 objects (`glTFProperty.schema.json`).
 *
 * @category Loader
 */
export interface GlTfProperty<TExtensions extends GlTfExtensions = GlTfExtensions> {
    /**
     * [KO] glTF 확장(Extension) 데이터 객체
     * [EN] glTF extension data object
     */
    extensions?: TExtensions;
    /**
     * [KO] 애플리케이션별 추가 사용자 정의 데이터
     * [EN] Application-specific extra custom data
     */
    extras?: unknown;
}

/**
 * [KO] 최상위 glTF 배열 요소들이 공통으로 상속하는 이름 포함 기본 속성 인터페이스입니다 (`glTFChildOfRootProperty.schema.json`).
 * [EN] Base property interface with an optional `name` inherited by root-level glTF objects (`glTFChildOfRootProperty.schema.json`).
 *
 * @category Loader
 */
export interface GlTfChildOfRootProperty<TExtensions extends GlTfExtensions = GlTfExtensions>
    extends GlTfProperty<TExtensions> {
    /**
     * [KO] 객체의 사용자 정의 이름
     * [EN] User-defined name of this object
     */
    name?: string;
}

/* ============================================================================
 * Official Khronos / EXT Extension Schemas Supported by RedGPU
 * ============================================================================ */

/**
 * [KO] `KHR_texture_transform` 텍스처 정보 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_texture_transform` texture info extension.
 *
 * @category Loader
 */
export interface KHRTextureTransform extends GlTfProperty {
    /**
     * [KO] UV 좌표 오프셋 (`[u, v]`, 기본값: `[0, 0]`)
     * [EN] Offset of the UV coordinate origin (`[u, v]`, default: `[0, 0]`)
     */
    offset?: number[];
    /**
     * [KO] UV 좌표 반시계 방향 회전 각도 (라디안, 기본값: `0`)
     * [EN] Counter-clockwise rotation of the UVs in radians (default: `0`)
     */
    rotation?: number;
    /**
     * [KO] UV 좌표 스케일 (`[u, v]`, 기본값: `[1, 1]`)
     * [EN] Scale factor applied to the UV coordinates (`[u, v]`, default: `[1, 1]`)
     */
    scale?: number[];
    /**
     * [KO] 재정의할 `TEXCOORD` 세트 인덱스
     * [EN] Overrides the `texCoord` value if supplied
     */
    texCoord?: number;
}

/**
 * [KO] `TextureInfo` 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on `TextureInfo` objects.
 *
 * @category Loader
 */
export interface TextureInfoExtensions extends GlTfExtensions {
    /**
     * [KO] UV 좌표 변환 확장(`KHR_texture_transform`) 데이터
     * [EN] UV coordinate transform extension (`KHR_texture_transform`) data
     */
    KHR_texture_transform?: KHRTextureTransform;
}

/**
 * [KO] `KHR_texture_basisu` 텍스처 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_texture_basisu` texture extension.
 *
 * @category Loader
 */
export interface KHRTextureBasisu extends GlTfProperty {
    /**
     * [KO] KTX2/BasisU 이미지(`Image`)의 인덱스
     * [EN] Index of the KTX2/BasisU `Image`
     */
    source?: GlTfId;
}

/**
 * [KO] `EXT_texture_webp` 텍스처 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `EXT_texture_webp` texture extension.
 *
 * @category Loader
 */
export interface EXTTextureWebp extends GlTfProperty {
    /**
     * [KO] WebP 이미지(`Image`)의 인덱스
     * [EN] Index of the WebP `Image`
     */
    source?: GlTfId;
}

/**
 * [KO] `Texture` 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on `Texture` objects.
 *
 * @category Loader
 */
export interface TextureExtensions extends GlTfExtensions {
    /**
     * [KO] KTX2/BasisU 텍스처 확장(`KHR_texture_basisu`) 데이터
     * [EN] KTX2/BasisU texture extension (`KHR_texture_basisu`) data
     */
    KHR_texture_basisu?: KHRTextureBasisu;
    /**
     * [KO] WebP 텍스처 확장(`EXT_texture_webp`) 데이터
     * [EN] WebP texture extension (`EXT_texture_webp`) data
     */
    EXT_texture_webp?: EXTTextureWebp;
}

/**
 * [KO] `KHR_materials_pbrSpecularGlossiness` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_pbrSpecularGlossiness` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsPbrSpecularGlossiness extends GlTfProperty {
    /**
     * [KO] 반사된 디퓨즈 색상 배율 (`[r, g, b, a]`)
     * [EN] Reflected diffuse color factor (`[r, g, b, a]`)
     */
    diffuseFactor?: number[];
    /**
     * [KO] 디퓨즈 텍스처 참조 정보
     * [EN] Diffuse texture reference descriptor
     */
    diffuseTexture?: TextureInfo;
    /**
     * [KO] 스페큘러 RGB 색상 배율 (`[r, g, b]`)
     * [EN] Specular RGB color factor (`[r, g, b]`)
     */
    specularFactor?: number[];
    /**
     * [KO] 표면 광택도 계수 (`0.0` ~ `1.0`)
     * [EN] Glossiness factor of the surface (`0.0` to `1.0`)
     */
    glossinessFactor?: number;
    /**
     * [KO] 스페큘러-광택도 텍스처 참조 정보
     * [EN] Specular-glossiness texture reference descriptor
     */
    specularGlossinessTexture?: TextureInfo;
}

/**
 * [KO] `KHR_materials_unlit` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_unlit` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsUnlit extends GlTfProperty {
}

/**
 * [KO] `KHR_materials_clearcoat` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_clearcoat` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsClearcoat extends GlTfProperty {
    /**
     * [KO] 클리어코트 레이어 강도 계수 (`0.0` ~ `1.0`)
     * [EN] Clearcoat layer intensity factor (`0.0` to `1.0`)
     */
    clearcoatFactor?: number;
    /**
     * [KO] 클리어코트 강도 텍스처 참조 정보
     * [EN] Clearcoat intensity texture reference descriptor
     */
    clearcoatTexture?: TextureInfo;
    /**
     * [KO] 클리어코트 레이어 거칠기 계수 (`0.0` ~ `1.0`)
     * [EN] Clearcoat layer roughness factor (`0.0` to `1.0`)
     */
    clearcoatRoughnessFactor?: number;
    /**
     * [KO] 클리어코트 거칠기 텍스처 참조 정보
     * [EN] Clearcoat roughness texture reference descriptor
     */
    clearcoatRoughnessTexture?: TextureInfo;
    /**
     * [KO] 클리어코트 노멀 텍스처 참조 정보
     * [EN] Clearcoat normal texture reference descriptor
     */
    clearcoatNormalTexture?: MaterialNormalTextureInfo;
}

/**
 * [KO] `KHR_materials_transmission` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_transmission` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsTransmission extends GlTfProperty {
    /**
     * [KO] 빛 투과율 계수 (`0.0` ~ `1.0`)
     * [EN] Light transmission factor (`0.0` to `1.0`)
     */
    transmissionFactor?: number;
    /**
     * [KO] 투과율 텍스처 참조 정보
     * [EN] Transmission texture reference descriptor
     */
    transmissionTexture?: TextureInfo;
}

/**
 * [KO] `KHR_materials_diffuse_transmission` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_diffuse_transmission` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsDiffuseTransmission extends GlTfProperty {
    /**
     * [KO] 확산 투과율 계수 (`0.0` ~ `1.0`)
     * [EN] Diffuse transmission factor (`0.0` to `1.0`)
     */
    diffuseTransmissionFactor?: number;
    /**
     * [KO] 확산 투과율 텍스처 참조 정보
     * [EN] Diffuse transmission texture reference descriptor
     */
    diffuseTransmissionTexture?: TextureInfo;
    /**
     * [KO] 투과되는 확산광 색상 배율 (`[r, g, b]`)
     * [EN] Transmitted diffuse light color factor (`[r, g, b]`)
     */
    diffuseTransmissionColorFactor?: [number, number, number];
    /**
     * [KO] 확산 투과 색상 텍스처 참조 정보
     * [EN] Diffuse transmission color texture reference descriptor
     */
    diffuseTransmissionColorTexture?: TextureInfo;
}

/**
 * [KO] `KHR_materials_volume` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_volume` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsVolume extends GlTfProperty {
    /**
     * [KO] 볼륨 두께 계수
     * [EN] Volume thickness factor
     */
    thicknessFactor?: number;
    /**
     * [KO] 두께 텍스처 참조 정보
     * [EN] Thickness texture reference descriptor
     */
    thicknessTexture?: TextureInfo;
    /**
     * [KO] 빛 감쇠 거리
     * [EN] Light attenuation distance
     */
    attenuationDistance?: number;
    /**
     * [KO] 매질 내부 빛 감쇠 색상 (`[r, g, b]`)
     * [EN] Light attenuation color inside the medium (`[r, g, b]`)
     */
    attenuationColor?: number[];
}

/**
 * [KO] `KHR_materials_ior` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_ior` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsIor extends GlTfProperty {
    /**
     * [KO] 재질의 굴절률(Index of Refraction)
     * [EN] Index of refraction of the material
     */
    ior?: number;
}

/**
 * [KO] `KHR_materials_specular` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_specular` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsSpecular extends GlTfProperty {
    /**
     * [KO] 스페큘러 반사 강도 계수 (`0.0` ~ `1.0`)
     * [EN] Specular reflection strength factor (`0.0` to `1.0`)
     */
    specularFactor?: number;
    /**
     * [KO] 스페큘러 강도 텍스처 참조 정보
     * [EN] Specular strength texture reference descriptor
     */
    specularTexture?: TextureInfo;
    /**
     * [KO] 유전체 F0 스페큘러 색상 배율 (`[r, g, b]`)
     * [EN] Dielectric F0 specular color factor (`[r, g, b]`)
     */
    specularColorFactor?: [number, number, number];
    /**
     * [KO] 스페큘러 색상 텍스처 참조 정보
     * [EN] Specular color texture reference descriptor
     */
    specularColorTexture?: TextureInfo;
}

/**
 * [KO] `KHR_materials_sheen` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_sheen` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsSheen extends GlTfProperty {
    /**
     * [KO] 시어(Sheen) 색상 배율 (`[r, g, b]`)
     * [EN] Sheen color factor (`[r, g, b]`)
     */
    sheenColorFactor?: [number, number, number];
    /**
     * [KO] 시어 색상 텍스처 참조 정보
     * [EN] Sheen color texture reference descriptor
     */
    sheenColorTexture?: TextureInfo;
    /**
     * [KO] 시어 거칠기 계수 (`0.0` ~ `1.0`)
     * [EN] Sheen roughness factor (`0.0` to `1.0`)
     */
    sheenRoughnessFactor?: number;
    /**
     * [KO] 시어 거칠기 텍스처 참조 정보
     * [EN] Sheen roughness texture reference descriptor
     */
    sheenRoughnessTexture?: TextureInfo;
}

/**
 * [KO] `KHR_materials_iridescence` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_iridescence` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsIridescence extends GlTfProperty {
    /**
     * [KO] 박막 간섭(Iridescence) 강도 계수 (`0.0` ~ `1.0`)
     * [EN] Iridescence intensity factor (`0.0` to `1.0`)
     */
    iridescenceFactor?: number;
    /**
     * [KO] 박막 간섭 강도 텍스처 참조 정보
     * [EN] Iridescence intensity texture reference descriptor
     */
    iridescenceTexture?: TextureInfo;
    /**
     * [KO] 박막층의 굴절률(IOR)
     * [EN] Index of refraction of the thin-film layer
     */
    iridescenceIor?: number;
    /**
     * [KO] 박막 최소 두께 (nm 단위)
     * [EN] Minimum thickness of the thin-film layer (in nm)
     */
    iridescenceThicknessMinimum?: number;
    /**
     * [KO] 박막 최대 두께 (nm 단위)
     * [EN] Maximum thickness of the thin-film layer (in nm)
     */
    iridescenceThicknessMaximum?: number;
    /**
     * [KO] 박막 두께 텍스처 참조 정보
     * [EN] Thin-film thickness texture reference descriptor
     */
    iridescenceThicknessTexture?: TextureInfo;
}

/**
 * [KO] `KHR_materials_anisotropy` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_anisotropy` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsAnisotropy extends GlTfProperty {
    /**
     * [KO] 이방성(Anisotropy) 강도 계수 (`0.0` ~ `1.0`)
     * [EN] Anisotropy strength factor (`0.0` to `1.0`)
     */
    anisotropyStrength?: number;
    /**
     * [KO] 이방성 방향 회전 각도 (라디안)
     * [EN] Anisotropy direction rotation angle (in radians)
     */
    anisotropyRotation?: number;
    /**
     * [KO] 이방성 방향 및 강도 텍스처 참조 정보
     * [EN] Anisotropy direction and strength texture reference descriptor
     */
    anisotropyTexture?: TextureInfo;
}

/**
 * [KO] `KHR_materials_dispersion` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_dispersion` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsDispersion extends GlTfProperty {
    /**
     * [KO] 색 분산(Dispersion) 강도 계수 (아베 수의 역수 기반)
     * [EN] Chromatic dispersion strength factor
     */
    dispersion?: number;
}

/**
 * [KO] `KHR_materials_emissive_strength` 재질 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_emissive_strength` material extension.
 *
 * @category Loader
 */
export interface KHRMaterialsEmissiveStrength extends GlTfProperty {
    /**
     * [KO] 자체 발광 강도 배율 (`>= 0.0`)
     * [EN] Emissive strength multiplier (`>= 0.0`)
     */
    emissiveStrength?: number;
}

/**
 * [KO] `Material` 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on `Material` objects.
 *
 * @category Loader
 */
export interface MaterialExtensions extends GlTfExtensions {
    /**
     * [KO] Specular-Glossiness 재질 확장
     * [EN] Specular-glossiness material extension
     */
    KHR_materials_pbrSpecularGlossiness?: KHRMaterialsPbrSpecularGlossiness;
    /**
     * [KO] 비조명(Unlit) 재질 확장
     * [EN] Unlit material extension
     */
    KHR_materials_unlit?: KHRMaterialsUnlit;
    /**
     * [KO] 클리어코트 재질 확장
     * [EN] Clearcoat material extension
     */
    KHR_materials_clearcoat?: KHRMaterialsClearcoat;
    /**
     * [KO] 투과(Transmission) 재질 확장
     * [EN] Transmission material extension
     */
    KHR_materials_transmission?: KHRMaterialsTransmission;
    /**
     * [KO] 확산 투과(Diffuse Transmission) 재질 확장
     * [EN] Diffuse transmission material extension
     */
    KHR_materials_diffuse_transmission?: KHRMaterialsDiffuseTransmission;
    /**
     * [KO] 볼륨(Volume) 재질 확장
     * [EN] Volume material extension
     */
    KHR_materials_volume?: KHRMaterialsVolume;
    /**
     * [KO] 굴절률(IOR) 재질 확장
     * [EN] Index of refraction (IOR) material extension
     */
    KHR_materials_ior?: KHRMaterialsIor;
    /**
     * [KO] 스페큘러(Specular) 재질 확장
     * [EN] Specular material extension
     */
    KHR_materials_specular?: KHRMaterialsSpecular;
    /**
     * [KO] 시어(Sheen) 재질 확장
     * [EN] Sheen material extension
     */
    KHR_materials_sheen?: KHRMaterialsSheen;
    /**
     * [KO] 박막 간섭(Iridescence) 재질 확장
     * [EN] Iridescence material extension
     */
    KHR_materials_iridescence?: KHRMaterialsIridescence;
    /**
     * [KO] 이방성(Anisotropy) 재질 확장
     * [EN] Anisotropy material extension
     */
    KHR_materials_anisotropy?: KHRMaterialsAnisotropy;
    /**
     * [KO] 분산(Dispersion) 재질 확장
     * [EN] Dispersion material extension
     */
    KHR_materials_dispersion?: KHRMaterialsDispersion;
    /**
     * [KO] 발광 강도(Emissive Strength) 재질 확장
     * [EN] Emissive strength material extension
     */
    KHR_materials_emissive_strength?: KHRMaterialsEmissiveStrength;
}

/**
 * [KO] `KHR_draco_mesh_compression` 프리미티브 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_draco_mesh_compression` mesh primitive extension.
 *
 * @category Loader
 */
export interface KHRDracoMeshCompression extends GlTfProperty {
    /**
     * [KO] Draco 압축 비트스트림이 저장된 `BufferView` 인덱스
     * [EN] Index of the `BufferView` containing the Draco compressed bitstream
     */
    bufferView: GlTfId;
    /**
     * [KO] 정점 속성 시맨틱을 Draco 고유 속성 ID에 매핑하는 딕셔너리
     * [EN] Dictionary mapping vertex attribute semantics to Draco unique attribute IDs
     */
    attributes: Record<string, number>;
}

/**
 * [KO] `KHR_materials_variants` 프리미티브 매핑 항목 인터페이스입니다.
 * [EN] Primitive material-to-variants mapping entry for `KHR_materials_variants`.
 *
 * @category Loader
 */
export interface KHRMaterialsVariantsMapping extends GlTfProperty {
    /**
     * [KO] 해당 바리에이션에 적용할 `Material` 인덱스
     * [EN] Index of the `Material` to apply for the listed variants
     */
    material: GlTfId;
    /**
     * [KO] 루트 `KHR_materials_variants.variants` 배열의 인덱스 목록
     * [EN] Array of indices into the root `KHR_materials_variants.variants` array
     */
    variants: GlTfId[];
}

/**
 * [KO] `KHR_materials_variants` 프리미티브 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_materials_variants` mesh primitive extension.
 *
 * @category Loader
 */
export interface KHRMaterialsVariantsPrimitive extends GlTfProperty {
    /**
     * [KO] 프리미티브의 재질-바리에이션 매핑 배열
     * [EN] Array of material-to-variant mappings for the primitive
     */
    mappings: KHRMaterialsVariantsMapping[];
}

/**
 * [KO] `MeshPrimitive` 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on `MeshPrimitive` objects.
 *
 * @category Loader
 */
export interface MeshPrimitiveExtensions extends GlTfExtensions {
    /**
     * [KO] Draco 메쉬 압축 확장(`KHR_draco_mesh_compression`) 데이터
     * [EN] Draco mesh compression extension (`KHR_draco_mesh_compression`) data
     */
    KHR_draco_mesh_compression?: KHRDracoMeshCompression;
    /**
     * [KO] 재질 바리에이션 확장(`KHR_materials_variants`) 매핑 데이터
     * [EN] Material variants extension (`KHR_materials_variants`) mapping data
     */
    KHR_materials_variants?: KHRMaterialsVariantsPrimitive;
}

/**
 * [KO] `KHR_meshopt_compression` / `EXT_meshopt_compression` 버퍼 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_meshopt_compression` / `EXT_meshopt_compression` buffer extension.
 *
 * @category Loader
 */
export interface KHRMeshoptCompressionBuffer extends GlTfProperty {
    /**
     * [KO] 압축 해제용 더미 폴백 버퍼 여부
     * [EN] Whether this buffer is a fallback placeholder buffer for compressed data
     */
    fallback?: boolean;
}

/**
 * [KO] `Buffer` 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on `Buffer` objects.
 *
 * @category Loader
 */
export interface BufferExtensions extends GlTfExtensions {
    /**
     * [KO] Meshopt 압축 버퍼 확장(`KHR_meshopt_compression`)
     * [EN] Meshopt compression buffer extension (`KHR_meshopt_compression`)
     */
    KHR_meshopt_compression?: KHRMeshoptCompressionBuffer;
    /**
     * [KO] Meshopt 압축 버퍼 확장(`EXT_meshopt_compression`)
     * [EN] Meshopt compression buffer extension (`EXT_meshopt_compression`)
     */
    EXT_meshopt_compression?: KHRMeshoptCompressionBuffer;
}

/**
 * [KO] `KHR_meshopt_compression` / `EXT_meshopt_compression` 버퍼 뷰 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_meshopt_compression` / `EXT_meshopt_compression` buffer view extension.
 *
 * @category Loader
 */
export interface KHRMeshoptCompressionBufferView extends GlTfProperty {
    /**
     * [KO] 압축 데이터가 저장된 `Buffer` 인덱스
     * [EN] Index of the `Buffer` containing compressed data
     */
    buffer: GlTfId;
    /**
     * [KO] 버퍼 내 압축 데이터 시작 바이트 오프셋
     * [EN] Byte offset into the buffer for compressed data
     */
    byteOffset?: number;
    /**
     * [KO] 압축된 데이터의 바이트 길이
     * [EN] Byte length of the compressed data
     */
    byteLength: number;
    /**
     * [KO] 디코딩 후 요소당 바이트 스트라이드
     * [EN] Byte stride per element after decoding
     */
    byteStride: number;
    /**
     * [KO] 디코딩될 요소 개수
     * [EN] Number of elements to decode
     */
    count: number;
    /**
     * [KO] Meshopt 압축 모드 (`'ATTRIBUTES'`, `'TRIANGLES'`, `'INDICES'`)
     * [EN] Meshopt compression mode (`'ATTRIBUTES'`, `'TRIANGLES'`, `'INDICES'`)
     */
    mode: MeshoptCompressionMode;
    /**
     * [KO] 디코딩 후 적용할 후처리 필터
     * [EN] Post-processing filter applied after decoding
     */
    filter?: MeshoptCompressionFilter;
}

/**
 * [KO] `BufferView` 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on `BufferView` objects.
 *
 * @category Loader
 */
export interface BufferViewExtensions extends GlTfExtensions {
    /**
     * [KO] Meshopt 압축 버퍼 뷰 확장(`KHR_meshopt_compression`)
     * [EN] Meshopt compression buffer view extension (`KHR_meshopt_compression`)
     */
    KHR_meshopt_compression?: KHRMeshoptCompressionBufferView;
    /**
     * [KO] Meshopt 압축 버퍼 뷰 확장(`EXT_meshopt_compression`)
     * [EN] Meshopt compression buffer view extension (`EXT_meshopt_compression`)
     */
    EXT_meshopt_compression?: KHRMeshoptCompressionBufferView;
}

/**
 * [KO] `KHR_node_visibility` 노드 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_node_visibility` node extension.
 *
 * @category Loader
 */
export interface KHRNodeVisibility extends GlTfProperty {
    /**
     * [KO] 노드 초기 가시성 여부 (기본값: `true`)
     * [EN] Whether the node is initially visible (default: `true`)
     */
    visible?: boolean;
}

/**
 * [KO] `Node` 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on `Node` objects.
 *
 * @category Loader
 */
export interface NodeExtensions extends GlTfExtensions {
    /**
     * [KO] 노드 가시성 제어 확장(`KHR_node_visibility`) 데이터
     * [EN] Node visibility extension (`KHR_node_visibility`) data
     */
    KHR_node_visibility?: KHRNodeVisibility;
}

/**
 * [KO] `KHR_animation_pointer` 애니메이션 채널 대상 확장 스키마 인터페이스입니다.
 * [EN] Schema interface for the `KHR_animation_pointer` animation channel target extension.
 *
 * @category Loader
 */
export interface KHRAnimationPointer extends GlTfProperty {
    /**
     * [KO] 애니메이션 대상 속성을 가리키는 RFC 6901 JSON Pointer 문자열
     * [EN] RFC 6901 JSON Pointer string addressing the animated property
     */
    pointer: string;
}

/**
 * [KO] `AnimationChannelTarget` 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on `AnimationChannelTarget` objects.
 *
 * @category Loader
 */
export interface AnimationChannelTargetExtensions extends GlTfExtensions {
    /**
     * [KO] JSON Pointer 애니메이션 대상 확장(`KHR_animation_pointer`) 데이터
     * [EN] JSON Pointer animation target extension (`KHR_animation_pointer`) data
     */
    KHR_animation_pointer?: KHRAnimationPointer;
}

/**
 * [KO] `KHR_materials_variants` 루트 바리에이션 항목 인터페이스입니다.
 * [EN] Root variant entry interface for `KHR_materials_variants`.
 *
 * @category Loader
 */
export interface KHRMaterialsVariant extends GlTfChildOfRootProperty {
}

/**
 * [KO] `KHR_materials_variants` 루트 확장 스키마 인터페이스입니다.
 * [EN] Root extension schema interface for `KHR_materials_variants`.
 *
 * @category Loader
 */
export interface KHRMaterialsVariantsRoot extends GlTfProperty {
    /**
     * [KO] 에셋에 정의된 재질 바리에이션 목록
     * [EN] List of material variants defined in the asset
     */
    variants: KHRMaterialsVariant[];
}

/**
 * [KO] 최상위 `GLTF` 루트 객체에서 지원되는 확장 컨테이너 인터페이스입니다.
 * [EN] Extension container interface supported on the root `GLTF` object.
 *
 * @category Loader
 */
export interface GLTFExtensions extends GlTfExtensions {
    /**
     * [KO] 모델 전역 재질 바리에이션 목록 확장(`KHR_materials_variants`) 데이터
     * [EN] Model-wide material variants list extension (`KHR_materials_variants`) data
     */
    KHR_materials_variants?: KHRMaterialsVariantsRoot;
}

/* ============================================================================
 * Official Khronos glTF 2.0 Core Schema Interfaces
 * ============================================================================ */

/**
 * [KO] 기본값에서 벗어난 희소(Sparse) 접근자 요소의 인덱스 버퍼 뷰 정보를 정의하는 인터페이스입니다.
 * [EN] Interface defining buffer view information for indices of deviating sparse accessor elements.
 *
 * @category Loader
 */
export interface AccessorSparseIndices extends GlTfProperty {
    /**
     * [KO] 희소 인덱스가 저장된 버퍼 뷰(`BufferView`)의 인덱스
     * [EN] Index of the `BufferView` containing sparse indices
     */
    bufferView: GlTfId;
    /**
     * [KO] 버퍼 뷰 시작 위치로부터의 바이트 오프셋
     * [EN] Byte offset relative to the start of the buffer view
     */
    byteOffset?: number;
    /**
     * [KO] 인덱스 데이터의 컴포넌트 타입 (`5121` UNSIGNED_BYTE, `5123` UNSIGNED_SHORT, `5125` UNSIGNED_INT)
     * [EN] Component data type of the indices (`5121` UNSIGNED_BYTE, `5123` UNSIGNED_SHORT, `5125` UNSIGNED_INT)
     */
    componentType: GLTFAccessorSparseIndicesComponentType;
}

/**
 * [KO] 기본값에서 벗어난 희소(Sparse) 접근자 요소의 실제 값 버퍼 뷰 정보를 정의하는 인터페이스입니다.
 * [EN] Interface defining buffer view information for the actual values of deviating sparse accessor elements.
 *
 * @category Loader
 */
export interface AccessorSparseValues extends GlTfProperty {
    /**
     * [KO] 희소 값들이 저장된 버퍼 뷰(`BufferView`)의 인덱스
     * [EN] Index of the `BufferView` containing sparse values
     */
    bufferView: GlTfId;
    /**
     * [KO] 버퍼 뷰 시작 위치로부터의 바이트 오프셋
     * [EN] Byte offset relative to the start of the buffer view
     */
    byteOffset?: number;
}

/**
 * [KO] 초기값과 다른 접근자(Accessor) 요소들을 압축 저장하기 위한 희소(Sparse) 데이터 구조 인터페이스입니다.
 * [EN] Interface for sparse storage of accessor values that deviate from their initialization value.
 *
 * @category Loader
 */
export interface AccessorSparse extends GlTfProperty {
    /**
     * [KO] 희소 배열에 저장된 변경된 접근자 요소의 개수
     * [EN] Number of deviating accessor values stored in the sparse array
     */
    count: number;
    /**
     * [KO] 변경된 요소들의 인덱스를 가리키는 버퍼 뷰 정보
     * [EN] Buffer view descriptor pointing to the indices of deviating accessor values
     */
    indices: AccessorSparseIndices;
    /**
     * [KO] 변경된 요소들의 실제 데이터 값을 가리키는 버퍼 뷰 정보
     * [EN] Buffer view descriptor pointing to the deviating accessor values
     */
    values: AccessorSparseValues;
}

/**
 * [KO] 원시 바이너리 버퍼 뷰(`BufferView`)의 데이터를 타입화된 배열로 해석하는 접근자(Accessor) 인터페이스입니다.
 * [EN] Interface for an accessor that provides a typed view into raw binary data within a `BufferView`.
 *
 * @category Loader
 */
export interface Accessor extends GlTfChildOfRootProperty {
    /**
     * [KO] 참조할 버퍼 뷰(`BufferView`)의 인덱스
     * [EN] Index of the referenced `BufferView`
     */
    bufferView?: GlTfId;
    /**
     * [KO] 버퍼 뷰 시작점으로부터의 바이트 오프셋
     * [EN] Byte offset relative to the start of the buffer view
     */
    byteOffset?: number;
    /**
     * [KO] 접근자 컴포넌트의 데이터 타입 (예: `5126` FLOAT)
     * [EN] Data type of the accessor's components (e.g., `5126` FLOAT)
     */
    componentType: GLTFComponentType;
    /**
     * [KO] 정수 데이터 값을 사용 전 정규화(Normalize)할지 여부
     * [EN] Whether integer data values are normalized before usage
     */
    normalized?: boolean;
    /**
     * [KO] 이 접근자가 참조하는 데이터 요소(Element)의 총 개수
     * [EN] Total number of elements referenced by this accessor
     */
    count: number;
    /**
     * [KO] 요소의 데이터 구조 유형 (`"SCALAR"`, `"VEC2"`, `"VEC3"`, `"VEC4"`, `"MAT2"`, `"MAT3"`, `"MAT4"`)
     * [EN] Data structure type of the elements (`"SCALAR"`, `"VEC2"`, `"VEC3"`, `"VEC4"`, `"MAT2"`, `"MAT3"`, `"MAT4"`)
     */
    type: GLTFAccessorType;
    /**
     * [KO] 각 컴포넌트의 최댓값 배열
     * [EN] Array of maximum values for each component
     */
    max?: number[];
    /**
     * [KO] 각 컴포넌트의 최솟값 배열
     * [EN] Array of minimum values for each component
     */
    min?: number[];
    /**
     * [KO] 초기값에서 벗어난 요소들의 희소(Sparse) 저장 정보
     * [EN] Sparse storage information for elements that deviate from their initialization value
     */
    sparse?: AccessorSparse;
}

/**
 * [KO] 애니메이션이 적용될 대상 노드와 변환 속성을 지정하는 인터페이스입니다.
 * [EN] Interface specifying the target node and transformation property to be animated.
 *
 * @category Loader
 */
export interface AnimationChannelTarget extends GlTfProperty<AnimationChannelTargetExtensions> {
    /**
     * [KO] 애니메이션을 적용할 대상 노드(`Node`)의 인덱스
     * [EN] Index of the target `Node` to animate
     */
    node?: GlTfId;
    /**
     * [KO] 애니메이션할 노드의 속성 이름 (`"translation"`, `"rotation"`, `"scale"`, `"weights"`, `"pointer"`)
     * [EN] Name of the property to animate (`"translation"`, `"rotation"`, `"scale"`, `"weights"`, `"pointer"`)
     */
    path: GLTFAnimationChannelTargetPath;
}

/**
 * [KO] 애니메이션 샘플러(`AnimationSampler`)와 애니메이션 대상(`AnimationChannelTarget`)을 연결하는 채널 인터페이스입니다.
 * [EN] Interface for an animation channel that connects an `AnimationSampler` with an `AnimationChannelTarget`.
 *
 * @category Loader
 */
export interface AnimationChannel extends GlTfProperty {
    /**
     * [KO] 목표 값을 계산하는 데 사용할 애니메이션 내 샘플러(`AnimationSampler`)의 인덱스
     * [EN] Index of the `AnimationSampler` in this animation used to compute the target value
     */
    sampler: GlTfId;
    /**
     * [KO] 애니메이션이 적용될 대상 노드 및 속성 정보
     * [EN] Descriptor of the target node and property to animate
     */
    target: AnimationChannelTarget;
}

/**
 * [KO] 키프레임 타임스탬프 입력과 출력 값을 연결하고 보간 알고리즘을 정의하는 애니메이션 샘플러 인터페이스입니다.
 * [EN] Interface for an animation sampler that combines keyframe timestamps with output values and defines the interpolation algorithm.
 *
 * @category Loader
 */
export interface AnimationSampler extends GlTfProperty {
    /**
     * [KO] 키프레임 타임스탬프(초 단위)가 저장된 접근자(`Accessor`)의 인덱스
     * [EN] Index of the `Accessor` containing keyframe timestamps (in seconds)
     */
    input: GlTfId;
    /**
     * [KO] 키프레임 간 보간 알고리즘 (`"LINEAR"`, `"STEP"`, `"CUBICSPLINE"`)
     * [EN] Keyframe interpolation algorithm (`"LINEAR"`, `"STEP"`, `"CUBICSPLINE"`)
     */
    interpolation?: GLTFAnimationSamplerInterpolation;
    /**
     * [KO] 키프레임 출력 데이터 값이 저장된 접근자(`Accessor`)의 인덱스
     * [EN] Index of the `Accessor` containing keyframe output values
     */
    output: GlTfId;
}

/**
 * [KO] 채널 목록과 샘플러 목록으로 구성되는 키프레임 애니메이션 인터페이스입니다.
 * [EN] Keyframe animation interface composed of channels and samplers.
 *
 * @category Loader
 */
export interface Animation extends GlTfChildOfRootProperty {
    /**
     * [KO] 애니메이션 채널(`AnimationChannel`) 배열
     * [EN] Array of `AnimationChannel` objects
     */
    channels: AnimationChannel[];
    /**
     * [KO] 애니메이션 샘플러(`AnimationSampler`) 배열
     * [EN] Array of `AnimationSampler` objects
     */
    samplers: AnimationSampler[];
}

/**
 * [KO] glTF 에셋의 버전, 저작권, 생성 도구 등 메타데이터를 정의하는 인터페이스입니다.
 * [EN] Interface defining metadata about the glTF asset such as version, copyright, and generator tool.
 *
 * @category Loader
 */
export interface Asset extends GlTfProperty {
    /**
     * [KO] 콘텐츠 제작자 표기를 위한 저작권 메시지
     * [EN] Copyright message for crediting the content creator
     */
    copyright?: string;
    /**
     * [KO] 이 glTF 모델을 생성한 툴 이름
     * [EN] Name of the tool that generated this glTF model
     */
    generator?: string;
    /**
     * [KO] 이 에셋이 대상으로 하는 glTF 스펙 버전 (`"<major>.<minor>"` 형식)
     * [EN] Target glTF specification version in `"<major>.<minor>"` format
     */
    version: string;
    /**
     * [KO] 이 에셋을 로드하기 위해 요구되는 최소 glTF 스펙 버전 (`"<major>.<minor>"` 형식)
     * [EN] Minimum glTF specification version required to load this asset in `"<major>.<minor>"` format
     */
    minVersion?: string;
}

/**
 * [KO] 바이너리 지오메트리, 애니메이션 또는 스킨 데이터를 담고 있는 원시 버퍼 인터페이스입니다.
 * [EN] Raw buffer interface pointing to binary geometry, animation, or skin data.
 *
 * @category Loader
 */
export interface Buffer extends GlTfChildOfRootProperty<BufferExtensions> {
    /**
     * [KO] 버퍼 리소스의 URI 경로 (GLB/런타임 파싱 과정에서 디코딩된 `ArrayBuffer` 또는 `ArrayBufferView`가 주입될 수 있음)
     * [EN] URI path of the buffer resource (may hold a decoded `ArrayBuffer` or `ArrayBufferView` injected during GLB/runtime parsing)
     */
    uri?: string | ArrayBuffer | ArrayBufferView;
    /**
     * [KO] 버퍼의 총 바이트 길이
     * [EN] Total byte length of the buffer
     */
    byteLength: number;
}

/**
 * [KO] 버퍼(`Buffer`)의 특정 부분 영역(Subset)을 나타내는 버퍼 뷰 인터페이스입니다.
 * [EN] Buffer view interface representing a contiguous subset of a `Buffer`.
 *
 * @category Loader
 */
export interface BufferView extends GlTfChildOfRootProperty<BufferViewExtensions> {
    /**
     * [KO] 참조할 원본 버퍼(`Buffer`)의 인덱스
     * [EN] Index of the referenced `Buffer`
     */
    buffer: GlTfId;
    /**
     * [KO] 버퍼 시작 위치로부터의 바이트 오프셋
     * [EN] Byte offset into the buffer
     */
    byteOffset?: number;
    /**
     * [KO] 버퍼 뷰의 총 바이트 길이
     * [EN] Total byte length of the buffer view
     */
    byteLength: number;
    /**
     * [KO] 정점 속성 간 바이트 스트라이드(Stride)
     * [EN] Stride in bytes between vertex attributes
     */
    byteStride?: number;
    /**
     * [KO] 이 버퍼 뷰가 사용될 GPU 버퍼 타겟 힌트 (`34962` ARRAY_BUFFER, `34963` ELEMENT_ARRAY_BUFFER)
     * [EN] Hint representing the intended GPU buffer type for this buffer view (`34962` ARRAY_BUFFER, `34963` ELEMENT_ARRAY_BUFFER)
     */
    target?: GLTFBufferViewTarget;
}

/**
 * [KO] 직교 투영(Orthographic Projection) 행렬 생성을 위한 카메라 속성 인터페이스입니다.
 * [EN] Camera property interface for creating an orthographic projection matrix.
 *
 * @category Loader
 */
export interface CameraOrthographic extends GlTfProperty {
    /**
     * [KO] 뷰의 수평 배율 (`0`이 아니어야 하며 음수가 아니어야 함)
     * [EN] Horizontal magnification of the view (must not be `0` or negative)
     */
    xmag: number;
    /**
     * [KO] 뷰의 수직 배율 (`0`이 아니어야 하며 음수가 아니어야 함)
     * [EN] Vertical magnification of the view (must not be `0` or negative)
     */
    ymag: number;
    /**
     * [KO] 원거리 클리핑 평면(Far Clipping Plane)까지의 거리 (`znear`보다 커야 함)
     * [EN] Distance to the far clipping plane (must be greater than `znear`)
     */
    zfar: number;
    /**
     * [KO] 근거리 클리핑 평면(Near Clipping Plane)까지의 거리
     * [EN] Distance to the near clipping plane
     */
    znear: number;
}

/**
 * [KO] 원근 투영(Perspective Projection) 행렬 생성을 위한 카메라 속성 인터페이스입니다.
 * [EN] Camera property interface for creating a perspective projection matrix.
 *
 * @category Loader
 */
export interface CameraPerspective extends GlTfProperty {
    /**
     * [KO] 시야각(FOV)의 가로세로 종횡비(Aspect Ratio)
     * [EN] Aspect ratio of the field of view
     */
    aspectRatio?: number;
    /**
     * [KO] 수직 시야각 (라디안 단위, glTF 2.0 스펙 필수 항목)
     * [EN] Vertical field of view in radians (required by the glTF 2.0 specification)
     */
    yfov: number;
    /**
     * [KO] 원거리 클리핑 평면(Far Clipping Plane)까지의 거리
     * [EN] Distance to the far clipping plane
     */
    zfar?: number;
    /**
     * [KO] 근거리 클리핑 평면(Near Clipping Plane)까지의 거리
     * [EN] Distance to the near clipping plane
     */
    znear: number;
}

/**
 * [KO] glTF 카메라의 투영(Projection) 설정을 정의하는 인터페이스입니다.
 * [EN] Interface defining a glTF camera's projection settings.
 *
 * @category Loader
 */
export interface Camera extends GlTfChildOfRootProperty {
    /**
     * [KO] 직교 투영 카메라 속성 (`perspective`가 정의된 경우 정의하지 않음)
     * [EN] Orthographic camera properties (must not be defined when `perspective` is defined)
     */
    orthographic?: CameraOrthographic;
    /**
     * [KO] 원근 투영 카메라 속성 (`orthographic`이 정의된 경우 정의하지 않음)
     * [EN] Perspective camera properties (must not be defined when `orthographic` is defined)
     */
    perspective?: CameraPerspective;
    /**
     * [KO] 카메라 투영 방식 (`"perspective"` 또는 `"orthographic"`)
     * [EN] Camera projection type (`"perspective"` or `"orthographic"`)
     */
    type: GLTFCameraType;
}

/**
 * [KO] 텍스처 생성에 사용되는 이미지 데이터(URI 또는 버퍼 뷰 참조) 인터페이스입니다.
 * [EN] Interface for image data (referenced by URI or buffer view index) used to create a texture.
 *
 * @category Loader
 */
export interface Image extends GlTfChildOfRootProperty {
    /**
     * [KO] 이미지 리소스의 URI 경로
     * [EN] URI path of the image resource
     */
    uri?: string;
    /**
     * [KO] 이미지의 미디어 타입 (`"image/jpeg"`, `"image/png"` 등, `bufferView` 사용 시 필수)
     * [EN] Media type of the image (`"image/jpeg"`, `"image/png"`, etc., required when `bufferView` is defined)
     */
    mimeType?: GLTFImageMimeType;
    /**
     * [KO] 이미지 바이너리 데이터가 저장된 버퍼 뷰(`BufferView`)의 인덱스 (`uri` 사용 시 정의하지 않음)
     * [EN] Index of the `BufferView` containing image binary data (must not be defined when `uri` is defined)
     */
    bufferView?: GlTfId;
}

/**
 * [KO] 재질에서 참조하는 텍스처 인덱스 및 UV 좌표 세트 정보를 정의하는 인터페이스입니다.
 * [EN] Interface defining the texture index and UV coordinate set referenced by a material.
 *
 * @category Loader
 */
export interface TextureInfo extends GlTfProperty<TextureInfoExtensions> {
    /**
     * [KO] 참조할 텍스처(`Texture`)의 인덱스
     * [EN] Index of the referenced `Texture`
     */
    index: GlTfId;
    /**
     * [KO] 텍스처 좌표 매핑에 사용할 정점의 `TEXCOORD` 속성 세트 인덱스 (기본값: `0`)
     * [EN] Set index of the mesh's `TEXCOORD` attribute used for texture coordinate mapping (default: `0`)
     */
    texCoord?: number;
}

/**
 * [KO] 물리 기반 렌더링(PBR)의 금속성-거칠기(Metallic-Roughness) 재질 모델을 정의하는 파라미터 인터페이스입니다.
 * [EN] Interface defining parameter values for the Physically-Based Rendering (PBR) metallic-roughness material model.
 *
 * @category Loader
 */
export interface MaterialPbrMetallicRoughness extends GlTfProperty {
    /**
     * [KO] 재질의 기본 색상(Base Color) 배율 배열 (`[r, g, b, a]`, 각 성분 `0.0` ~ `1.0`)
     * [EN] Base color factor array of the material (`[r, g, b, a]`, each component `0.0` to `1.0`)
     */
    baseColorFactor?: number[];
    /**
     * [KO] 기본 색상(Base Color) 텍스처 참조 정보
     * [EN] Base color texture reference descriptor
     */
    baseColorTexture?: TextureInfo;
    /**
     * [KO] 재질의 금속성(Metalness) 계수 (`0.0` ~ `1.0`)
     * [EN] Metalness factor of the material (`0.0` to `1.0`)
     */
    metallicFactor?: number;
    /**
     * [KO] 재질의 거칠기(Roughness) 계수 (`0.0` ~ `1.0`)
     * [EN] Roughness factor of the material (`0.0` to `1.0`)
     */
    roughnessFactor?: number;
    /**
     * [KO] 금속성-거칠기(Metallic-Roughness) 텍스처 참조 정보 (B 채널: 금속성, G 채널: 거칠기)
     * [EN] Metallic-roughness texture reference descriptor (B channel: metalness, G channel: roughness)
     */
    metallicRoughnessTexture?: TextureInfo;
}

/**
 * [KO] 재질의 탄젠트 공간 노멀 텍스처(Normal Texture) 참조 및 스케일 정보를 정의하는 인터페이스입니다.
 * [EN] Interface defining the tangent-space normal texture reference and scale factor for a material.
 *
 * @category Loader
 */
export interface MaterialNormalTextureInfo extends TextureInfo {
    /**
     * [KO] 노멀 텍스처의 X, Y 법선 성분에 곱해지는 스케일 계수
     * [EN] Scalar multiplier applied to the X and Y components of the normal texture
     */
    scale?: number;
}

/**
 * [KO] 재질의 오클루전 텍스처(Occlusion Texture) 참조 및 강도 정보를 정의하는 인터페이스입니다.
 * [EN] Interface defining the occlusion texture reference and strength factor for a material.
 *
 * @category Loader
 */
export interface MaterialOcclusionTextureInfo extends TextureInfo {
    /**
     * [KO] 적용되는 차폐(Occlusion) 강도를 조절하는 스칼라 계수 (`0.0` ~ `1.0`)
     * [EN] Scalar multiplier controlling the amount of occlusion applied (`0.0` to `1.0`)
     */
    strength?: number;
}

/**
 * [KO] 프리미티브(Primitive)의 표면 외형을 결정하는 glTF 재질(Material) 인터페이스입니다.
 * [EN] glTF material interface that defines the surface appearance of a primitive.
 *
 * @category Loader
 */
export interface Material extends GlTfChildOfRootProperty<MaterialExtensions> {
    /**
     * [KO] PBR 금속성-거칠기(Metallic-Roughness) 모델 속성
     * [EN] PBR metallic-roughness material model properties
     */
    pbrMetallicRoughness?: MaterialPbrMetallicRoughness;
    /**
     * [KO] 탄젠트 공간 법선(Normal) 텍스처 정보
     * [EN] Tangent-space normal texture descriptor
     */
    normalTexture?: MaterialNormalTextureInfo;
    /**
     * [KO] 환경 차폐(Ambient Occlusion) 텍스처 정보
     * [EN] Ambient occlusion texture descriptor
     */
    occlusionTexture?: MaterialOcclusionTextureInfo;
    /**
     * [KO] 자체 발광(Emissive) 텍스처 정보
     * [EN] Emissive texture descriptor
     */
    emissiveTexture?: TextureInfo;
    /**
     * [KO] 재질의 자체 발광 색상 배율 (`[r, g, b]`)
     * [EN] Emissive color factors of the material (`[r, g, b]`)
     */
    emissiveFactor?: number[];
    /**
     * [KO] 알파 렌더링 모드 (`"OPAQUE"`, `"MASK"`, `"BLEND"`)
     * [EN] Alpha rendering mode (`"OPAQUE"`, `"MASK"`, `"BLEND"`)
     */
    alphaMode?: GLTFAlphaMode;
    /**
     * [KO] `"MASK"` 알파 모드에서 사용되는 알파 컷오프 임계값
     * [EN] Alpha cutoff threshold used when `alphaMode` is `"MASK"`
     */
    alphaCutoff?: number;
    /**
     * [KO] 양면 렌더링(Double-Sided) 여부
     * [EN] Whether the material is double-sided
     */
    doubleSided?: boolean;
}

/**
 * [KO] 단일 재질로 렌더링되는 기하 구조 단위인 메쉬 프리미티브(Mesh Primitive) 인터페이스입니다.
 * [EN] Mesh primitive interface defining geometry to be rendered with a given material.
 *
 * @category Loader
 */
export interface MeshPrimitive extends GlTfProperty<MeshPrimitiveExtensions> {
    /**
     * [KO] 정점 속성 시맨틱(예: `"POSITION"`, `"NORMAL"`)을 해당 접근자(`Accessor`) 인덱스에 매핑하는 객체
     * [EN] Dictionary object mapping vertex attribute semantics (e.g., `"POSITION"`, `"NORMAL"`) to `Accessor` indices
     */
    attributes: Record<string, GlTfId>;
    /**
     * [KO] 정점 인덱스 데이터를 담고 있는 접근자(`Accessor`)의 인덱스
     * [EN] Index of the `Accessor` containing vertex indices
     */
    indices?: GlTfId;
    /**
     * [KO] 이 프리미티브에 적용할 재질(`Material`)의 인덱스
     * [EN] Index of the `Material` to apply to this primitive
     */
    material?: GlTfId;
    /**
     * [KO] 렌더링할 프리미티브의 토폴로지(Topology) 모드 (기본값: `4` TRIANGLES)
     * [EN] Topology type of primitives to render (default: `4` TRIANGLES)
     */
    mode?: GLTFPrimitiveMode;
    /**
     * [KO] 모프 타겟(Morph Targets) 정점 속성 매핑 배열
     * [EN] Array of morph target vertex attribute dictionaries
     */
    targets?: Record<string, GlTfId>[];
}

/**
 * [KO] 렌더링할 프리미티브(`MeshPrimitive`)들의 집합을 정의하는 glTF 메쉬 인터페이스입니다.
 * [EN] glTF mesh interface defining a set of `MeshPrimitive` objects to be rendered.
 *
 * @category Loader
 */
export interface Mesh extends GlTfChildOfRootProperty {
    /**
     * [KO] 렌더링될 기하 구조를 정의하는 프리미티브(`MeshPrimitive`) 배열
     * [EN] Array of `MeshPrimitive` objects defining geometry to be rendered
     */
    primitives: MeshPrimitive[];
    /**
     * [KO] 모프 타겟(Morph Targets)에 적용될 초기 가중치 배열
     * [EN] Array of initial weights to be applied to morph targets
     */
    weights?: number[];
}

/**
 * [KO] 씬 계층 구조를 구성하는 단일 노드(Node) 인터페이스입니다.
 * [EN] Interface representing a single node in the scene hierarchy.
 *
 * [KO] 노드는 열 우선(Column-major) 4x4 행렬(`matrix`) 또는 이동/회전/스케일(`translation`/`rotation`/`scale`) 속성을 가질 수 있으며, 메쉬, 카메라, 스킨을 참조할 수 있습니다.
 * [EN] A node can have either a column-major 4x4 transformation `matrix` or `translation`/`rotation`/`scale` (TRS) properties, and may reference a mesh, camera, or skin.
 *
 * @category Loader
 */
export interface Node extends GlTfChildOfRootProperty<NodeExtensions> {
    /**
     * [KO] 이 노드가 참조하는 카메라(`Camera`)의 인덱스
     * [EN] Index of the `Camera` referenced by this node
     */
    camera?: GlTfId;
    /**
     * [KO] 이 노드의 자식 노드(`Node`) 인덱스 배열
     * [EN] Array of indices of this node's child `Node` objects
     */
    children?: GlTfId[];
    /**
     * [KO] 이 노드의 메쉬 스키닝에 사용되는 스킨(`Skin`)의 인덱스
     * [EN] Index of the `Skin` referenced by this node
     */
    skin?: GlTfId;
    /**
     * [KO] 열 우선(Column-major) 순서로 저장된 4x4 부동소수점 변환 행렬 (길이 16 배열)
     * [EN] Floating-point 4x4 transformation matrix stored in column-major order (16-element array)
     */
    matrix?: number[];
    /**
     * [KO] 이 노드에 배치할 메쉬(`Mesh`)의 인덱스
     * [EN] Index of the `Mesh` in this node
     */
    mesh?: GlTfId;
    /**
     * [KO] 노드의 단위 쿼터니언 회전 값 (`[x, y, z, w]`)
     * [EN] Node's unit quaternion rotation in `[x, y, z, w]` order
     */
    rotation?: number[];
    /**
     * [KO] 노드의 X, Y, Z축 스케일 배율 (`[x, y, z]`)
     * [EN] Node's scaling factors along the X, Y, and Z axes (`[x, y, z]`)
     */
    scale?: number[];
    /**
     * [KO] 노드의 X, Y, Z축 이동 좌표 (`[x, y, z]`)
     * [EN] Node's translation along the X, Y, and Z axes (`[x, y, z]`)
     */
    translation?: number[];
    /**
     * [KO] 인스턴스화된 모프 타겟(Morph Target)의 가중치 배열
     * [EN] Array of weights for the instantiated morph targets
     */
    weights?: number[];
}

/**
 * [KO] 텍스처의 필터링(Filtering) 및 래핑(Wrapping) 모드를 정의하는 샘플러 인터페이스입니다.
 * [EN] Sampler interface defining texture filtering and wrapping modes.
 *
 * @category Loader
 */
export interface Sampler extends GlTfChildOfRootProperty {
    /**
     * [KO] 확대 필터(Magnification Filter) 상수
     * [EN] Magnification filter constant
     */
    magFilter?: GLTFSamplerMagFilter;
    /**
     * [KO] 축소 필터(Minification Filter) 상수
     * [EN] Minification filter constant
     */
    minFilter?: GLTFSamplerMinFilter;
    /**
     * [KO] S(U)축 래핑 모드 상수
     * [EN] S (U) wrapping mode constant
     */
    wrapS?: GLTFSamplerWrapMode;
    /**
     * [KO] T(V)축 래핑 모드 상수
     * [EN] T (V) wrapping mode constant
     */
    wrapT?: GLTFSamplerWrapMode;
}

/**
 * [KO] 씬을 구성하는 최상위 루트 노드 목록을 정의하는 인터페이스입니다.
 * [EN] Interface defining the root nodes of a scene.
 *
 * @category Loader
 */
export interface Scene extends GlTfChildOfRootProperty {
    /**
     * [KO] 각 최상위 루트 노드(`Node`)의 인덱스 배열
     * [EN] Array of indices of each root `Node`
     */
    nodes?: GlTfId[];
}

/**
 * [KO] 버텍스 스키닝(Skinning)을 위한 조인트 노드 목록과 역바인드 행렬을 정의하는 인터페이스입니다.
 * [EN] Interface defining joint nodes and inverse-bind matrices for vertex skinning.
 *
 * @category Loader
 */
export interface Skin extends GlTfChildOfRootProperty {
    /**
     * [KO] 4x4 역바인드 행렬(Inverse-Bind Matrices) 데이터를 담고 있는 접근자(`Accessor`)의 인덱스
     * [EN] Index of the `Accessor` containing the 4x4 floating-point inverse-bind matrices
     */
    inverseBindMatrices?: GlTfId;
    /**
     * [KO] 스켈레톤 루트로 사용되는 노드(`Node`)의 인덱스
     * [EN] Index of the `Node` used as a skeleton root
     */
    skeleton?: GlTfId;
    /**
     * [KO] 이 스킨의 조인트(뼈대)로 사용되는 스켈레톤 노드(`Node`)들의 인덱스 배열
     * [EN] Array of indices of skeleton `Node` objects used as joints in this skin
     */
    joints: GlTfId[];
}

/**
 * [KO] 원본 이미지(`Image`)와 샘플러(`Sampler`)를 결합하는 glTF 텍스처 인터페이스입니다.
 * [EN] glTF texture interface combining a source `Image` and a `Sampler`.
 *
 * @category Loader
 */
export interface Texture extends GlTfChildOfRootProperty<TextureExtensions> {
    /**
     * [KO] 이 텍스처가 사용하는 샘플러(`Sampler`)의 인덱스
     * [EN] Index of the `Sampler` used by this texture
     */
    sampler?: GlTfId;
    /**
     * [KO] 이 텍스처가 사용하는 이미지(`Image`)의 인덱스
     * [EN] Index of the `Image` used by this texture
     */
    source?: GlTfId;
}

/**
 * [KO] glTF 2.0 에셋의 최상위 루트 JSON 구조를 정의하는 인터페이스입니다.
 * [EN] Interface defining the root JSON object structure for a glTF 2.0 asset.
 *
 * @category Loader
 */
export interface GLTF extends GlTfProperty<GLTFExtensions> {
    /**
     * [KO] 이 에셋에서 사용된 glTF 확장(Extension) 이름 배열
     * [EN] Names of glTF extensions used in this asset
     */
    extensionsUsed?: string[];
    /**
     * [KO] 이 에셋을 올바르게 로드하기 위해 필수로 요구되는 glTF 확장 이름 배열
     * [EN] Names of glTF extensions required to properly load this asset
     */
    extensionsRequired?: string[];
    /**
     * [KO] 접근자(`Accessor`) 배열
     * [EN] Array of `Accessor` objects
     */
    accessors?: Accessor[];
    /**
     * [KO] 키프레임 애니메이션(`Animation`) 배열
     * [EN] Array of keyframe `Animation` objects
     */
    animations?: Animation[];
    /**
     * [KO] glTF 에셋에 대한 메타데이터 정보
     * [EN] Metadata about the glTF asset
     */
    asset: Asset;
    /**
     * [KO] 원시 바이너리 버퍼(`Buffer`) 배열
     * [EN] Array of `Buffer` objects
     */
    buffers?: Buffer[];
    /**
     * [KO] 버퍼 뷰(`BufferView`) 배열
     * [EN] Array of `BufferView` objects
     */
    bufferViews?: BufferView[];
    /**
     * [KO] 카메라(`Camera`) 배열
     * [EN] Array of `Camera` objects
     */
    cameras?: Camera[];
    /**
     * [KO] 이미지(`Image`) 배열
     * [EN] Array of `Image` objects
     */
    images?: Image[];
    /**
     * [KO] 재질(`Material`) 배열
     * [EN] Array of `Material` objects
     */
    materials?: Material[];
    /**
     * [KO] 메쉬(`Mesh`) 배열
     * [EN] Array of `Mesh` objects
     */
    meshes?: Mesh[];
    /**
     * [KO] 노드(`Node`) 배열
     * [EN] Array of `Node` objects
     */
    nodes?: Node[];
    /**
     * [KO] 샘플러(`Sampler`) 배열
     * [EN] Array of `Sampler` objects
     */
    samplers?: Sampler[];
    /**
     * [KO] 기본 씬(`Scene`)의 인덱스
     * [EN] Index of the default `Scene`
     */
    scene?: GlTfId;
    /**
     * [KO] 씬(`Scene`) 배열
     * [EN] Array of `Scene` objects
     */
    scenes?: Scene[];
    /**
     * [KO] 스킨(`Skin`) 배열
     * [EN] Array of `Skin` objects
     */
    skins?: Skin[];
    /**
     * [KO] 텍스처(`Texture`) 배열
     * [EN] Array of `Texture` objects
     */
    textures?: Texture[];
}
