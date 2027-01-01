#redgpu_include SYSTEM_UNIFORM;
#redgpu_include shadow.getDirectionalShadowVisibility;
#redgpu_include shadow.getDirectionalShadowVisibilityFoliage;
#redgpu_include shadow.getLocalShadowVisibility;
#redgpu_include color.getTintBlendMode;
#redgpu_include systemStruct.OutputFragment;
#redgpu_include math.getMotionVector;
#redgpu_include math.getIsFinite;
#redgpu_include lighting.getLightDistanceAttenuation;
#redgpu_include lighting.getLightAngleAttenuation;
#redgpu_include math.PI
#redgpu_include math.PI2
#redgpu_include math.INV_PI
#redgpu_include math.EPSILON
#redgpu_include math.direction.getViewDirection
#redgpu_include math.direction.getReflectionVectorFromViewDirection
#redgpu_include math.tnb.getTBNFromVertexTangent
#redgpu_include math.tnb.getTBN
#redgpu_include math.tnb.getNormalFromNormalMap
#redgpu_include skyAtmosphere.skyAtmosphereFn

@group(2) @binding(1) var baseColorTextureSampler: sampler;
#redgpu_if baseColorTexture
@group(2) @binding(2) var baseColorTexture: texture_2d<f32>;
#redgpu_endIf
#redgpu_if emissiveTexture
@group(2) @binding(3) var emissiveTextureSampler: sampler;
@group(2) @binding(4) var emissiveTexture: texture_2d<f32>;
#redgpu_endIf
#redgpu_if normalTexture
@group(2) @binding(5) var normalTextureSampler: sampler;
@group(2) @binding(6) var normalTexture: texture_2d<f32>;
#redgpu_endIf
#redgpu_if packedORMTexture
@group(2) @binding(7) var packedORMTexture: texture_2d<f32>;
#redgpu_endIf
#redgpu_if useKHR_materials_specular
@group(2) @binding(8) var KHR_specularTextureSampler: sampler;
@group(2) @binding(9) var KHR_specularTexture: texture_2d<f32>;
@group(2) @binding(10) var KHR_specularColorTextureSampler: sampler;
@group(2) @binding(11) var KHR_specularColorTexture: texture_2d<f32>;
#redgpu_endIf
@group(2) @binding(12) var KHR_clearcoatNormalTexture: texture_2d<f32>;
@group(2) @binding(13) var packedKHR_clearcoatTexture_transmission: texture_2d<f32>;
#redgpu_if useKHR_materials_diffuse_transmission
@group(2) @binding(14) var packedKHR_diffuse_transmission: texture_2d<f32>;
#redgpu_endIf
#redgpu_if useKHR_materials_sheen
@group(2) @binding(15) var packedKHR_sheen: texture_2d<f32>;
#redgpu_endIf
#redgpu_if useKHR_materials_anisotropy
@group(2) @binding(16) var KHR_anisotropyTexture: texture_2d<f32>;
#redgpu_endIf
#redgpu_if useKHR_materials_iridescence
@group(2) @binding(17) var packedKHR_iridescence: texture_2d<f32>;
#redgpu_endIf

struct InputData {
    @builtin(position) position : vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,
    @location(3) uv1: vec2<f32>,
    @location(4) vertexColor_0: vec4<f32>,
    @location(5) vertexTangent: vec4<f32>,
    @location(7) currentClipPos: vec4<f32>,
    @location(8) prevClipPos: vec4<f32>,
    @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,
    @location(10) localNodeScale_volumeScale: vec2<f32>,
    @location(11) combinedOpacity: f32,

    #redgpu_if isFoliage
    @location(13) groundColor_blendFactor: vec4<f32>,
    #redgpu_endIf
    @location(14) @interpolate(flat) receiveShadow: f32,
    @location(15) @interpolate(flat) pickingId: vec4<f32>,
}

fn getTransmissionRefraction(
    u_useKHR_materials_volume:bool, thicknessParameter:f32, u_KHR_dispersion:f32, u_KHR_attenuationDistance:f32, u_KHR_attenuationColor:vec3<f32>,
    ior:f32, roughnessParameter:f32, albedo:vec3<f32>,
    projectionViewMatrix:mat4x4<f32>, input_vertexPosition:vec3<f32>, input_ndcPosition:vec3<f32>,
    V:vec3<f32>, N:vec3<f32>,
    renderPath1ResultTexture:texture_2d<f32>, renderPath1ResultTextureSampler:sampler
) -> vec3<f32> {
    var transmissionRefraction = vec3<f32>(0.0);

    // Mip Level 안전 범위 설정
    let maxMipLevel = f32(textureNumLevels(renderPath1ResultTexture) - 1);
    let transmissionMipLevel = clamp(roughnessParameter * maxMipLevel, 0.0, maxMipLevel);

    if(u_useKHR_materials_volume){
        var iorR: f32 = ior;
        var iorG: f32 = ior;
        var iorB: f32 = ior;

        if(u_KHR_dispersion > 0.0){
            let halfSpread: f32 = (ior - 1.0) * 0.025 * u_KHR_dispersion;
            iorR = ior + halfSpread;
            iorG = ior;
            iorB = ior - halfSpread;
        }

        // IOR 값 안전 범위 제한 (1.0 이상)
        iorR = max(iorR, 1.0 + EPSILON);
        iorG = max(iorG, 1.0 + EPSILON);
        iorB = max(iorB, 1.0 + EPSILON);

        // 굴절 벡터 계산
        let refractedVecR: vec3<f32> = refract(-V, N, 1.0 / iorR);
        let refractedVecG: vec3<f32> = refract(-V, N, 1.0 / iorG);
        let refractedVecB: vec3<f32> = refract(-V, N, 1.0 / iorB);

        // 전반사 체크 (굴절 벡터가 0인 경우 반사 사용)
        let validR = dot(refractedVecR, refractedVecR) > 0.0;
        let validG = dot(refractedVecG, refractedVecG) > 0.0;
        let validB = dot(refractedVecB, refractedVecB) > 0.0;

        let R = getReflectionVectorFromViewDirection(V, N);
        let finalRefractR = select(R, refractedVecR, validR);
        let finalRefractG = select(R, refractedVecG, validG);
        let finalRefractB = select(R, refractedVecB, validB);

        // 안전한 thickness 범위 제한
        let safeThickness = clamp(thicknessParameter, 0.0, 100.0);

        // 각각의 굴절 벡터로 세계 좌표의 굴절 위치 계산
        let worldPosR: vec3<f32> = input_vertexPosition + finalRefractR * safeThickness;
        let worldPosG: vec3<f32> = input_vertexPosition + finalRefractG * safeThickness;
        let worldPosB: vec3<f32> = input_vertexPosition + finalRefractB * safeThickness;

        // 월드→뷰→프로젝션 변환 적용하여 최종 UV 좌표 계산
        let clipPosR: vec4<f32> = projectionViewMatrix * vec4<f32>(worldPosR, 1.0);
        let clipPosG: vec4<f32> = projectionViewMatrix * vec4<f32>(worldPosG, 1.0);
        let clipPosB: vec4<f32> = projectionViewMatrix * vec4<f32>(worldPosB, 1.0);

        // 0으로 나누기 방지
        let wR = max(abs(clipPosR.w), EPSILON);
        let wG = max(abs(clipPosG.w), EPSILON);
        let wB = max(abs(clipPosB.w), EPSILON);

        let ndcR: vec2<f32> = clipPosR.xy / wR * 0.5 + 0.5;
        let ndcG: vec2<f32> = clipPosG.xy / wG * 0.5 + 0.5;
        let ndcB: vec2<f32> = clipPosB.xy / wB * 0.5 + 0.5;

        // Y축 좌표 변환 적용 및 UV 범위 제한
        let finalUV_R: vec2<f32> = clamp(vec2<f32>(ndcR.x, 1.0 - ndcR.y), vec2<f32>(0.0), vec2<f32>(1.0));
        let finalUV_G: vec2<f32> = clamp(vec2<f32>(ndcG.x, 1.0 - ndcG.y), vec2<f32>(0.0), vec2<f32>(1.0));
        let finalUV_B: vec2<f32> = clamp(vec2<f32>(ndcB.x, 1.0 - ndcB.y), vec2<f32>(0.0), vec2<f32>(1.0));

        // RGB 픽셀 샘플링
        let sampledR = textureSampleLevel(renderPath1ResultTexture, renderPath1ResultTextureSampler, finalUV_R, transmissionMipLevel).r;
        let sampledG = textureSampleLevel(renderPath1ResultTexture, renderPath1ResultTextureSampler, finalUV_G, transmissionMipLevel).g;
        let sampledB = textureSampleLevel(renderPath1ResultTexture, renderPath1ResultTextureSampler, finalUV_B, transmissionMipLevel).b;

        // NaN/Inf 방지
        transmissionRefraction.r = select(0.0, sampledR, getIsFiniteScalar(sampledR));
        transmissionRefraction.g = select(0.0, sampledG, getIsFiniteScalar(sampledG));
        transmissionRefraction.b = select(0.0, sampledB, getIsFiniteScalar(sampledB));

    } else {
        // IOR 값 안전 범위 제한
        let safeIor = max(ior, 1.0 + EPSILON);

        let refractedVec: vec3<f32> = refract(-V, N, 1.0 / safeIor);

        // 전반사 체크
        let valid = dot(refractedVec, refractedVec) > 0.0;
        let R = getReflectionVectorFromViewDirection(V, N);
        let finalRefract = select(R, refractedVec, valid);

        // 안전한 thickness 범위 제한
        let safeThickness = clamp(thicknessParameter, 0.0, 100.0);

        let worldPos: vec3<f32> = input_vertexPosition + finalRefract * safeThickness;
        let clipPos: vec4<f32> = projectionViewMatrix * vec4<f32>(worldPos, 1.0);

        // 0으로 나누기 방지
        let w = max(abs(clipPos.w), EPSILON);
        let ndc: vec2<f32> = clipPos.xy / w * 0.5 + 0.5;

        // UV 범위 제한
        let finalUV: vec2<f32> = clamp(vec2<f32>(ndc.x, 1.0 - ndc.y), vec2<f32>(0.0), vec2<f32>(1.0));

        let sampled = textureSampleLevel(renderPath1ResultTexture, renderPath1ResultTextureSampler, finalUV, transmissionMipLevel).rgb;

        // NaN/Inf 방지
        transmissionRefraction = select(vec3<f32>(0.0), sampled, all(getIsFiniteVec3(sampled)));
    }

    // 투과 색상에 알베도 적용 (안전한 범위로 제한)
    let safeAlbedo = clamp(albedo, vec3<f32>(0.0), vec3<f32>(1.0));
    transmissionRefraction *= safeAlbedo;

    // 최종 결과 안전성 체크
    transmissionRefraction = select(vec3<f32>(0.0), transmissionRefraction, all(getIsFiniteVec3(transmissionRefraction)));

    return transmissionRefraction;
}

@fragment
fn main(inputData:InputData) -> OutputFragment {
    var output: OutputFragment;

    let uniforms = globalFragmentSSBO_PBR[inputData.globalFragmentSlotIndex];

    let input_vertexNormal = (inputData.vertexNormal.xyz);
    let input_vertexPosition = inputData.vertexPosition.xyz;
    let input_vertexColor_0 = inputData.vertexColor_0;
    let input_vertexTangent = inputData.vertexTangent;
    let input_ndcPosition = inputData.position.xyz / inputData.position.w ;
    let input_uv = inputData.uv;
    let input_uv1 = inputData.uv1;
    let u_camera = systemUniforms.camera;
    let u_cameraPosition = u_camera.cameraPosition;

    // Cache common system values
    let preExposure = systemUniforms.preExposure;
    let u_usePrefilterTexture = systemUniforms.usePrefilterTexture == 1u;
    let u_useSkyAtmosphere = systemUniforms.useSkyAtmosphere == 1u;

    // Material Uniforms
    let u_opacity = uniforms.opacity;
    let u_cutOff = uniforms.cutOff;
    let u_useVertexColor = uniforms.useVertexColor == 1u;
    let u_useVertexTangent = uniforms.useVertexTangent == 1u;
    let u_baseColorFactor = uniforms.baseColorFactor;
    let u_metallicFactor = uniforms.metallicFactor;
    let u_roughnessFactor = uniforms.roughnessFactor;
    let u_normalScale = uniforms.normalScale;
    let u_occlusionStrength = uniforms.occlusionStrength;
    let u_emissiveFactor = uniforms.emissiveFactor;
    let u_emissiveStrength = uniforms.emissiveStrength;
    let u_useKHR_materials_unlit = uniforms.useKHR_materials_unlit == 1u;
    let u_KHR_materials_ior = uniforms.KHR_materials_ior;
    let u_KHR_dispersion = uniforms.KHR_dispersion;
    let u_KHR_transmissionFactor = uniforms.KHR_transmissionFactor;
    let u_useKHR_materials_volume = uniforms.useKHR_materials_volume == 1u;
    let u_KHR_thicknessFactor = uniforms.KHR_thicknessFactor ;
    let u_KHR_attenuationColor = uniforms.KHR_attenuationColor;
    let u_KHR_attenuationDistance = uniforms.KHR_attenuationDistance ;
    let u_useKHR_materials_diffuse_transmission = uniforms.useKHR_materials_diffuse_transmission == 1u;
    let u_KHR_diffuseTransmissionFactor = uniforms.KHR_diffuseTransmissionFactor;
    let u_KHR_diffuseTransmissionColorFactor = uniforms.KHR_diffuseTransmissionColorFactor;
    let u_KHR_specularFactor = uniforms.KHR_specularFactor;
    let u_KHR_specularColorFactor = uniforms.KHR_specularColorFactor;
    let u_KHR_anisotropyStrength = uniforms.KHR_anisotropyStrength;
    let u_KHR_anisotropyRotation = uniforms.KHR_anisotropyRotation;
    let u_useKHR_anisotropyTexture = uniforms.useKHR_anisotropyTexture == 1u;
    let u_KHR_sheenColorFactor = uniforms.KHR_sheenColorFactor;
    let u_KHR_sheenRoughnessFactor = uniforms.KHR_sheenRoughnessFactor;
    let u_useKHR_materials_iridescence = uniforms.useKHR_materials_iridescence == 1u;
    let u_KHR_iridescenceFactor = uniforms.KHR_iridescenceFactor;
    let u_KHR_iridescenceIor = uniforms.KHR_iridescenceIor;
    let u_KHR_iridescenceThicknessMinimum = uniforms.KHR_iridescenceThicknessMinimum;
    let u_KHR_iridescenceThicknessMaximum = uniforms.KHR_iridescenceThicknessMaximum;
    let u_KHR_clearcoatFactor = uniforms.KHR_clearcoatFactor;
    let u_KHR_clearcoatRoughnessFactor = uniforms.KHR_clearcoatRoughnessFactor;
    let u_KHR_clearcoatNormalScale = uniforms.KHR_clearcoatNormalScale;

    // UV Transforms
    let diffuseUV = getTextureTransformUV(input_uv, input_uv1, uniforms.baseColorTexture_texCoord_index, uniforms.use_baseColorTexture_KHR_texture_transform, uniforms.baseColorTexture_KHR_texture_transform_offset, uniforms.baseColorTexture_KHR_texture_transform_rotation, uniforms.baseColorTexture_KHR_texture_transform_scale);
    var baseColor = u_baseColorFactor;
    var resultAlpha:f32 = u_opacity * baseColor.a;
    #redgpu_if isFoliage
        // 🌿 식생은 vertexColor_0이 바람 시뮬레이션 가중치(Wind Weight)이므로 알베도에 합성하지 않음
    #redgpu_else
        baseColor *= select(vec4<f32>(1.0), input_vertexColor_0, u_useVertexColor);
    #redgpu_endIf
    #redgpu_if baseColorTexture
        let diffuseSampleColor = (textureSample(baseColorTexture, baseColorTextureSampler, diffuseUV));
        baseColor *= diffuseSampleColor;
        resultAlpha *= diffuseSampleColor.a;
    #redgpu_endIf


    #redgpu_if isFoliage
        // 🌿 식생 밑동-지형 컬러 블렌딩 (Zero-Texture Fetch 베이킹 기반)
        if (inputData.groundColor_blendFactor.a > 0.001) {
            baseColor = vec4<f32>(mix(baseColor.rgb, inputData.groundColor_blendFactor.rgb, inputData.groundColor_blendFactor.a), baseColor.a);
        }
    #redgpu_endIf

    #redgpu_if useCutOff
        let effectiveCutOff = select(0.3333, u_cutOff, u_cutOff > 0.0);
        #redgpu_if isFoliage
            #redgpu_if baseColorTexture
                let ddxUV = dpdx(input_uv);
                let ddyUV = dpdy(input_uv);
                if (resultAlpha < effectiveCutOff) {
                    let lenSq = max(dot(ddxUV, ddxUV), dot(ddyUV, ddyUV));
                    let texDim = vec2<f32>(textureDimensions(baseColorTexture));
                    let maxDim = max(texDim.x, texDim.y);
                    let mipLevel = max(0.0, 0.5 * log2(max(lenSq * (maxDim * maxDim), 1.0)));
                    resultAlpha = resultAlpha * (1.0 + mipLevel * 0.28);
                }
            #redgpu_endIf
        #redgpu_endIf
        if (resultAlpha <= effectiveCutOff) { discard; }
    #redgpu_endIf
    if (uniforms.alphaBlend != 2u) {
        resultAlpha = u_opacity;
    }







    // Core Vectors
    let V: vec3<f32> = getViewDirection(input_vertexPosition, u_cameraPosition);
    let baseNormal:vec3<f32> = normalize(input_vertexNormal.xyz);
    var N:vec3<f32> = baseNormal;
    var backFaceYn:bool = false;
    #redgpu_if doubleSided
    {
        if (dot(baseNormal, V) < 0.0) {
            backFaceYn = true;
        }
    }
    #redgpu_endIf

    // Cache TBN if needed
    let tbnNeeded =
        #redgpu_if normalTexture
        true ||
        #redgpu_endIf
        #redgpu_if useKHR_materials_clearcoat
        true ||
        #redgpu_endIf
        #redgpu_if useKHR_materials_anisotropy
        true ||
        #redgpu_endIf
        false;

    var tbn: mat3x3<f32>;
    if (tbnNeeded) {
        tbn = getTBNFromVertexTangent(baseNormal, input_vertexTangent);
    }

    #redgpu_if normalTexture
    {
        let normalUV = getTextureTransformUV(input_uv, input_uv1, uniforms.normalTexture_texCoord_index, uniforms.use_normalTexture_KHR_texture_transform, uniforms.normalTexture_KHR_texture_transform_offset, uniforms.normalTexture_KHR_texture_transform_rotation, uniforms.normalTexture_KHR_texture_transform_scale);
        var normalSamplerColor = textureSample(normalTexture, normalTextureSampler, normalUV).rgb;
        N = getNormalFromNormalMap(vec3<f32>(normalSamplerColor.r, 1.0 - normalSamplerColor.g, normalSamplerColor.b), tbn, u_normalScale );
    }
    #redgpu_endIf
    if (backFaceYn) {
        N = -N;
    }
    N = normalize(N);
    let NdotV = max(abs(dot(N, V)), 0.04);

    // Shadow
    let receiveShadowYn = inputData.receiveShadow != 0.0 && systemUniforms.directionalLightCount > 0u;
    var visibility: f32 = 1.0;
    var L0 = vec3<f32>(0.0, 1.0, 0.0);
    if (systemUniforms.directionalLightCount > 0u) {
        L0 = -normalize(systemUniforms.directionalLights[0].direction);
    }
    let NdotL0 = dot(N, L0);

    #redgpu_if isFoliage
    let needShadow = receiveShadowYn;
    #redgpu_else
    #redgpu_if useKHR_materials_diffuse_transmission
    let needShadow = receiveShadowYn;
    #redgpu_else
    let needShadow = receiveShadowYn && (NdotL0 > 0.001);
    #redgpu_endIf
    #redgpu_endIf

    // 🚀 [최적화] CSM 유효 거리 이내일 때만 섀도우 연산 실행
    if (needShadow) {
        let cascadeCount = min(4u, max(1u, systemUniforms.shadow.cascadeCount));
        let maxCSMDist = systemUniforms.shadow.cascadeSplitDepths[cascadeCount - 1u];
        let rawViewDist = distance(systemUniforms.camera.cameraPosition, input_vertexPosition);

        if (rawViewDist < maxCSMDist) {
            #redgpu_if isFoliage
                let rawVis = getDirectionalShadowVisibilityFoliage(directionalShadowMap, directionalShadowMapSampler, input_vertexPosition, baseNormal, L0);
            #redgpu_else
                let rawVis = getDirectionalShadowVisibility(directionalShadowMap, directionalShadowMapSampler, input_vertexPosition, baseNormal, L0, inputData.position.xy);
            #redgpu_endIf
            visibility = mix(1.0 - systemUniforms.shadow.directionalShadowStrength, 1.0, rawVis);
        }
    }

    #redgpu_if useKHR_materials_unlit
    if(u_useKHR_materials_unlit){
        output.color = vec4<f32>(baseColor.rgb, baseColor.a);
        output.gBufferNormal = vec4<f32>(N * 0.5 + 0.5, 0.0);
        output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
        return output;
    }
    #redgpu_endIf

    let albedo:vec3<f32> = baseColor.rgb ;
    var ior:f32 = u_KHR_materials_ior;

    // PBR Parameters
    var occlusionParameter:f32 = 1.0;
    #redgpu_if useOcclusionTexture
        let occlusionUV = getTextureTransformUV(input_uv, input_uv1, uniforms.occlusionTexture_texCoord_index, uniforms.use_occlusionTexture_KHR_texture_transform, uniforms.occlusionTexture_KHR_texture_transform_offset, uniforms.occlusionTexture_KHR_texture_transform_rotation, uniforms.occlusionTexture_KHR_texture_transform_scale);
        occlusionParameter = textureSample(packedORMTexture, packedTextureSampler, occlusionUV).r * u_occlusionStrength;
    #redgpu_endIf
    var metallicParameter: f32 = u_metallicFactor;
    var roughnessParameter: f32 = u_roughnessFactor;
    #redgpu_if useMetallicRoughnessTexture
        let metallicRoughnessUV = getTextureTransformUV(input_uv, input_uv1, uniforms.metallicRoughnessTexture_texCoord_index, uniforms.use_metallicRoughnessTexture_KHR_texture_transform, uniforms.metallicRoughnessTexture_KHR_texture_transform_offset, uniforms.metallicRoughnessTexture_KHR_texture_transform_rotation, uniforms.metallicRoughnessTexture_KHR_texture_transform_scale);
        let metallicRoughnessSample = (textureSample(packedORMTexture, packedTextureSampler, metallicRoughnessUV));
        metallicParameter *= metallicRoughnessSample.b;
        roughnessParameter *= metallicRoughnessSample.g;
    #redgpu_endIf
    roughnessParameter = max(roughnessParameter, 0.04);
    if (abs(ior - 1.0) < EPSILON) { roughnessParameter = 0.0; }

    // Clearcoat
    var clearcoatParameter = u_KHR_clearcoatFactor;
    var clearcoatRoughnessParameter = u_KHR_clearcoatRoughnessFactor ;
    var clearcoatNormal:vec3<f32> = select(baseNormal, -baseNormal, backFaceYn);
    #redgpu_if useKHR_materials_clearcoat
    {
        #redgpu_if useKHR_clearcoatTexture
            let KHR_clearcoatUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_clearcoatTexture_texCoord_index, uniforms.use_KHR_clearcoatTexture_KHR_texture_transform, uniforms.KHR_clearcoatTexture_KHR_texture_transform_offset, uniforms.KHR_clearcoatTexture_KHR_texture_transform_rotation, uniforms.KHR_clearcoatTexture_KHR_texture_transform_scale);
            let clearcoatSample =  textureSample(packedKHR_clearcoatTexture_transmission, packedTextureSampler, KHR_clearcoatUV);
        #redgpu_endIf
        #redgpu_if useKHR_clearcoatRoughnessTexture
            let KHR_clearcoatRoughnessUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_clearcoatRoughnessTexture_texCoord_index, uniforms.use_KHR_clearcoatRoughnessTexture_KHR_texture_transform, uniforms.KHR_clearcoatRoughnessTexture_KHR_texture_transform_offset, uniforms.KHR_clearcoatRoughnessTexture_KHR_texture_transform_rotation, uniforms.KHR_clearcoatRoughnessTexture_KHR_texture_transform_scale);
            let clearcoatRoughnesstSample =  textureSample(packedKHR_clearcoatTexture_transmission, packedTextureSampler, KHR_clearcoatRoughnessUV);
        #redgpu_endIf
        #redgpu_if useKHR_clearcoatNormalTexture
            let KHR_clearcoatNormalUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_clearcoatNormalTexture_texCoord_index, uniforms.use_KHR_clearcoatNormalTexture_KHR_texture_transform, uniforms.KHR_clearcoatNormalTexture_KHR_texture_transform_offset, uniforms.KHR_clearcoatNormalTexture_KHR_texture_transform_rotation, uniforms.KHR_clearcoatNormalTexture_KHR_texture_transform_scale);
            let clearcoatNormalSamplerColor = textureSample(KHR_clearcoatNormalTexture, baseColorTextureSampler, KHR_clearcoatNormalUV).rgb;
        #redgpu_endIf

        if(clearcoatParameter > 0.0){
            #redgpu_if useKHR_clearcoatTexture
                clearcoatParameter *= clearcoatSample.r;
            #redgpu_endIf
            #redgpu_if useKHR_clearcoatRoughnessTexture
                clearcoatRoughnessParameter *= clearcoatRoughnesstSample.g;
            #redgpu_endIf
            #redgpu_if useKHR_clearcoatNormalTexture
            {
                let texturedNormal = getNormalFromNormalMap(clearcoatNormalSamplerColor, tbn, u_KHR_clearcoatNormalScale);
                clearcoatNormal = select(texturedNormal, -texturedNormal, backFaceYn);
            }
            #redgpu_endIf
            clearcoatNormal = normalize(clearcoatNormal);
        }
    }
    #redgpu_endIf

    // Specular
    var specularParameter = u_KHR_specularFactor;
    var specularColor = u_KHR_specularColorFactor;
    #redgpu_if useKHR_materials_specular
        #redgpu_if KHR_specularColorTexture
            let KHR_specularColorTextureUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_specularColorTexture_texCoord_index, uniforms.use_KHR_specularColorTexture_KHR_texture_transform, uniforms.KHR_specularColorTexture_KHR_texture_transform_offset, uniforms.KHR_specularColorTexture_KHR_texture_transform_rotation, uniforms.KHR_specularColorTexture_KHR_texture_transform_scale);
            specularColor *= textureSample(KHR_specularColorTexture, KHR_specularColorTextureSampler, KHR_specularColorTextureUV).rgb;
        #redgpu_endIf
        #redgpu_if KHR_specularTexture
            let KHR_specularTextureUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_specularTexture_texCoord_index, uniforms.use_KHR_specularTexture_KHR_texture_transform, uniforms.KHR_specularTexture_KHR_texture_transform_offset, uniforms.KHR_specularTexture_KHR_texture_transform_rotation, uniforms.KHR_specularTexture_KHR_texture_transform_scale);
            specularParameter *= textureSample(KHR_specularTexture, KHR_specularTextureSampler, KHR_specularTextureUV).a;
        #redgpu_endIf
    #redgpu_endIf

    // Transmission & Volume
    var transmissionParameter: f32 = u_KHR_transmissionFactor;
    var thicknessParameter: f32 = u_KHR_thicknessFactor;
    #redgpu_if useKHR_materials_transmission
        let KHR_transmissionUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_transmissionTexture_texCoord_index, uniforms.use_KHR_transmissionTexture_KHR_texture_transform, uniforms.KHR_transmissionTexture_KHR_texture_transform_offset, uniforms.KHR_transmissionTexture_KHR_texture_transform_rotation, uniforms.KHR_transmissionTexture_KHR_texture_transform_scale);
        #redgpu_if useKHR_transmissionTexture
          transmissionParameter *= textureSample(packedKHR_clearcoatTexture_transmission, packedTextureSampler, KHR_transmissionUV).b;
        #redgpu_endIf
        #redgpu_if useKHR_thicknessTexture
          thicknessParameter *= textureSample(packedKHR_clearcoatTexture_transmission, packedTextureSampler, KHR_transmissionUV).a;
        #redgpu_endIf
    #redgpu_endIf

    var diffuseTransmissionColor:vec3<f32> = u_KHR_diffuseTransmissionColorFactor;
    var diffuseTransmissionParameter : f32 = u_KHR_diffuseTransmissionFactor;
    #redgpu_if useKHR_materials_diffuse_transmission
        #redgpu_if useKHR_diffuseTransmissionTexture
            let KHR_diffuseTransmissionUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_diffuseTransmissionTexture_texCoord_index, uniforms.use_KHR_diffuseTransmissionTexture_KHR_texture_transform, uniforms.KHR_diffuseTransmissionTexture_KHR_texture_transform_offset, uniforms.KHR_diffuseTransmissionTexture_KHR_texture_transform_rotation, uniforms.KHR_diffuseTransmissionTexture_KHR_texture_transform_scale);
            diffuseTransmissionParameter *= textureSample(packedKHR_diffuse_transmission, packedTextureSampler, KHR_diffuseTransmissionUV).a;
        #redgpu_endIf
        #redgpu_if useKHR_diffuseTransmissionColorTexture
            let KHR_diffuseTransmissionColorUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_diffuseTransmissionColorTexture_texCoord_index, uniforms.use_KHR_diffuseTransmissionColorTexture_KHR_texture_transform, uniforms.KHR_diffuseTransmissionColorTexture_KHR_texture_transform_offset, uniforms.KHR_diffuseTransmissionColorTexture_KHR_texture_transform_rotation, uniforms.KHR_diffuseTransmissionColorTexture_KHR_texture_transform_scale);
            diffuseTransmissionColor *= textureSample(packedKHR_diffuse_transmission, packedTextureSampler, KHR_diffuseTransmissionColorUV).rgb;
        #redgpu_endIf
    #redgpu_endIf

    #redgpu_if isFoliage
        // 🌿 [UE5 Two-Sided Foliage] 식생 전용 Diffuse Transmission (Subsurface 투과광) 자동 활성화:
        // 🌿 나뭇잎/풀잎의 얇은 엽록체 층을 투과하는 역광(Backlighting) 표현을 위해 albedo 기반 투과광 기본 적용 (UE5 표준: 0.45)
        if (diffuseTransmissionParameter <= 0.0) {
            diffuseTransmissionParameter = 0.45;
            diffuseTransmissionColor = albedo;
        }
    #redgpu_endIf

    // Sheen
    var sheenColor = u_KHR_sheenColorFactor;
    var sheenRoughnessParameter = u_KHR_sheenRoughnessFactor;
    #redgpu_if useKHR_materials_sheen
        #redgpu_if useKHR_sheenColorTexture
            let KHR_sheenColorUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_sheenColorTexture_texCoord_index, uniforms.use_KHR_sheenColorTexture_KHR_texture_transform, uniforms.KHR_sheenColorTexture_KHR_texture_transform_offset, uniforms.KHR_sheenColorTexture_KHR_texture_transform_rotation, uniforms.KHR_sheenColorTexture_KHR_texture_transform_scale);
            sheenColor *= textureSample(packedKHR_sheen, packedTextureSampler, KHR_sheenColorUV).rgb;
        #redgpu_endIf
        #redgpu_if useKHR_sheenRoughnessTexture
            let KHR_sheenRoughnessUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_sheenRoughnessTexture_texCoord_index, uniforms.use_KHR_sheenRoughnessTexture_KHR_texture_transform, uniforms.KHR_sheenRoughnessTexture_KHR_texture_transform_offset, uniforms.KHR_sheenRoughnessTexture_KHR_texture_transform_rotation, uniforms.KHR_sheenRoughnessTexture_KHR_texture_transform_scale);
            sheenRoughnessParameter *= textureSample(packedKHR_sheen, packedTextureSampler, KHR_sheenRoughnessUV).a;
        #redgpu_endIf
    #redgpu_endIf

    // Iridescence
    var iridescenceParameter = u_KHR_iridescenceFactor;
    var iridescenceThickness = u_KHR_iridescenceThicknessMaximum;
    #redgpu_if useKHR_materials_iridescence
        #redgpu_if useKHR_iridescenceTexture
            let KHR_iridescenceTextureUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_iridescenceTexture_texCoord_index, uniforms.use_KHR_iridescenceTexture_KHR_texture_transform, uniforms.KHR_iridescenceTexture_KHR_texture_transform_offset, uniforms.KHR_iridescenceTexture_KHR_texture_transform_rotation, uniforms.KHR_iridescenceTexture_KHR_texture_transform_scale);
            iridescenceParameter *= textureSample(packedKHR_iridescence, packedTextureSampler, KHR_iridescenceTextureUV).r;
        #redgpu_endIf
        #redgpu_if useKHR_iridescenceThicknessTexture
            let KHR_iridescenceThicknessTextureUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_iridescenceThicknessTexture_texCoord_index, uniforms.use_KHR_iridescenceThicknessTexture_KHR_texture_transform, uniforms.KHR_iridescenceThicknessTexture_KHR_texture_transform_offset, uniforms.KHR_iridescenceThicknessTexture_KHR_texture_transform_rotation, uniforms.KHR_iridescenceThicknessTexture_KHR_texture_transform_scale);
            iridescenceThickness = mix(u_KHR_iridescenceThicknessMinimum, u_KHR_iridescenceThicknessMaximum, textureSample(packedKHR_iridescence, packedTextureSampler, KHR_iridescenceThicknessTextureUV).g);
        #redgpu_endIf
    #redgpu_endIf

    // Anisotropy
    var anisotropy: f32 = u_KHR_anisotropyStrength;
    var anisotropicT: vec3<f32> = vec3<f32>(1.0);
    var anisotropicB: vec3<f32>= vec3<f32>(1.0);
    #redgpu_if useKHR_materials_anisotropy
    {
       let T = tbn[0];
       let B = tbn[1];
       var anisotropicDirection: vec2<f32> = vec2<f32>(1.0, 0.0);
       let KHR_anisotropyUV = getTextureTransformUV(input_uv, input_uv1, uniforms.KHR_anisotropyTexture_texCoord_index, uniforms.use_KHR_anisotropyTexture_KHR_texture_transform, uniforms.KHR_anisotropyTexture_KHR_texture_transform_offset, uniforms.KHR_anisotropyTexture_KHR_texture_transform_rotation, uniforms.KHR_anisotropyTexture_KHR_texture_transform_scale);
       let anisotropyTex = textureSample(KHR_anisotropyTexture, baseColorTextureSampler, KHR_anisotropyUV).rgb;
       if(u_useKHR_anisotropyTexture){
           anisotropicDirection = anisotropyTex.rg * 2.0 - 1.0;
           anisotropy *= anisotropyTex.b;
       }
       let cosR = cos(u_KHR_anisotropyRotation);
       let sinR = sin(u_KHR_anisotropyRotation);
       anisotropicDirection = mat2x2<f32>(cosR, sinR, -sinR, cosR) * anisotropicDirection;
       let anisotropicTBN = getTBN(N, T * anisotropicDirection.x + B * anisotropicDirection.y);
       anisotropicT = anisotropicTBN[0];
       anisotropicB = anisotropicTBN[1];
    }
    #redgpu_endIf

    // Transmission Refraction (Indirect)
    var transmissionRefraction = vec3<f32>(0.0);
    #redgpu_if useKHR_materials_transmission
    {
        transmissionRefraction = getTransmissionRefraction(u_useKHR_materials_volume, thicknessParameter * inputData.localNodeScale_volumeScale[1] , u_KHR_dispersion, u_KHR_attenuationDistance , u_KHR_attenuationColor, ior, roughnessParameter, albedo, systemUniforms.projection.projectionViewMatrix, input_vertexPosition, input_ndcPosition, V, N, renderPath1ResultTexture, renderPath1ResultTextureSampler);

        #redgpu_if useKHR_materials_volume
        if (u_useKHR_materials_volume) {
            let volumeScale = inputData.localNodeScale_volumeScale[1];
            let scaledThickness = thicknessParameter * volumeScale;
            let safeAttenuationColor = clamp(u_KHR_attenuationColor, vec3<f32>(EPSILON), vec3<f32>(1.0));
            let safeAttenuationDistance = max(u_KHR_attenuationDistance, EPSILON);
            let attenuationCoefficient = -log(safeAttenuationColor) / safeAttenuationDistance;
            let pathLength = scaledThickness / max(NdotV, 0.04);
            transmissionRefraction *= exp(-attenuationCoefficient * pathLength);
        }
        #redgpu_endIf
    }
    #redgpu_endIf

    // Fresnel F0
    let F0_dielectric_base = getDielectricF0(ior);
    var F0_dielectric = F0_dielectric_base * specularColor;
    var F0_metal = albedo;
    #redgpu_if useKHR_materials_iridescence
        if (iridescenceParameter > 0.0) {
            F0_dielectric = getIridescentFresnel(1.0, u_KHR_iridescenceIor, F0_dielectric, iridescenceThickness, iridescenceParameter, NdotV);
            F0_metal = getIridescentFresnel(1.0, u_KHR_iridescenceIor, albedo, iridescenceThickness, iridescenceParameter, NdotV);
        }
    #redgpu_endIf
    let F0 = mix(F0_dielectric, F0_metal, metallicParameter);

    let hasDiffuseTransmission = u_useKHR_materials_diffuse_transmission || select(false, true, diffuseTransmissionParameter > 0.0);

    // Final Orchestration
    let totalDirectLighting = getDirectPbrLighting(
        input_vertexPosition, inputData.position, visibility, inputData.receiveShadow,
        N, V, NdotV,
        roughnessParameter, metallicParameter, albedo,
        F0_dielectric_base, ior,
        specularColor, specularParameter,
        hasDiffuseTransmission, diffuseTransmissionParameter, diffuseTransmissionColor,
        transmissionParameter,
        sheenColor, sheenRoughnessParameter,
        anisotropy, anisotropicT, anisotropicB,
        clearcoatParameter, clearcoatRoughnessParameter, clearcoatNormal,
        u_useKHR_materials_iridescence, iridescenceParameter, u_KHR_iridescenceIor, iridescenceThickness
    );
    let indirectLighting = getIndirectPbrLighting(
        N, V, NdotV,
        albedo, roughnessParameter, metallicParameter,
        F0, F0_dielectric, F0_metal,
        specularParameter,
        occlusionParameter,
        transmissionParameter, transmissionRefraction,
        hasDiffuseTransmission, diffuseTransmissionParameter, diffuseTransmissionColor,
        sheenColor, sheenRoughnessParameter,
        anisotropy, anisotropicT, anisotropicB,
        clearcoatParameter, clearcoatRoughnessParameter, clearcoatNormal
    );

    var emissiveColor = u_emissiveFactor * u_emissiveStrength;
    #redgpu_if emissiveTexture
        let emissiveUV = getTextureTransformUV(input_uv, input_uv1, uniforms.emissiveTexture_texCoord_index, uniforms.use_emissiveTexture_KHR_texture_transform, uniforms.emissiveTexture_KHR_texture_transform_offset, uniforms.emissiveTexture_KHR_texture_transform_rotation, uniforms.emissiveTexture_KHR_texture_transform_scale);
        emissiveColor *= textureSample(emissiveTexture, emissiveTextureSampler, emissiveUV).rgb;
    #redgpu_endIf

    let finalColor = vec4<f32>(totalDirectLighting + indirectLighting + emissiveColor, resultAlpha);

    #redgpu_if useTint
        output.color = getTintBlendMode(finalColor, uniforms.tintBlendMode, uniforms.tint);
    #redgpu_else
        output.color = finalColor;
    #redgpu_endIf
    if (uniforms.alphaBlend == 2u && output.color.a == 0.0) {
        discard;
    }

    {
        let smoothness = 1.0 - roughnessParameter;
        let smoothnessCurved = smoothness * smoothness * (3.0 - 2.0 * smoothness);
        let baseReflectionStrength = smoothnessCurved * (0.04 + 0.96 * metallicParameter * metallicParameter);
        output.gBufferNormal = vec4<f32>(N * 0.5 + 0.5, baseReflectionStrength);
    }
    output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
    return output;
}

// =============================================================================
// Texture & UV Helpers
// =============================================================================
fn getTextureTransformUV(
    input_uv: vec2<f32>,
    input_uv1: vec2<f32>,
    texCoord_index: u32,
    use_transform: u32,
    transform_offset: vec2<f32>,
    transform_rotation: f32,
    transform_scale: vec2<f32>
) -> vec2<f32> {
    let uv = select(input_uv, input_uv1, texCoord_index == 1u);
    if (use_transform == 0u) {
        return uv;
    }
    let cosR = cos(transform_rotation);
    let sinR = sin(transform_rotation);
    let sx = transform_scale.x;
    let sy = transform_scale.y;
    return vec2<f32>(
        uv.x * (sx * cosR) + uv.y * (sy * sinR) + transform_offset.x,
        -uv.x * (sx * sinR) + uv.y * (sy * cosR) + transform_offset.y
    );
}

// =============================================================================
// Common Math & BRDF Utilities
// =============================================================================
fn getDielectricF0(ior: f32) -> vec3<f32> {
    let f0_factor = (ior - 1.0) / (ior + 1.0);
    return vec3<f32>(f0_factor * f0_factor);
}

fn getSpecularNDF(NdotH: f32, roughness: f32) -> f32 {
    let alpha = roughness * roughness;
    let alpha2 = alpha * alpha;
    let NdotH2 = NdotH * NdotH;
    let denom = (NdotH2 * (alpha2 - 1.0) + 1.0);
    return (alpha2 * INV_PI) / max(EPSILON, denom * denom);
}

fn getSpecularVisibility(NdotV: f32, NdotL: f32, roughness: f32) -> f32 {
    let alpha = roughness * roughness;
    let alpha2 = alpha * alpha;
    let safeNdotV = max(NdotV, 1e-4);
    let safeNdotL = max(NdotL, 1e-4);
    let oneMinusAlpha2 = 1.0 - alpha2;
    let GGXV = safeNdotL * sqrt(safeNdotV * safeNdotV * oneMinusAlpha2 + alpha2);
    let GGXL = safeNdotV * sqrt(safeNdotL * safeNdotL * oneMinusAlpha2 + alpha2);
    return 0.5 / max(GGXV + GGXL, EPSILON);
}

fn getFresnel(cosTheta: f32, F0: vec3<f32>) -> vec3<f32> {
    let f = clamp(1.0 - cosTheta, 0.0, 1.0);
    let f2 = f * f;
    let f5 = f2 * f2 * f;
    return F0 + (vec3<f32>(1.0) - F0) * f5;
}

fn getIndirectFresnel(cosTheta: f32, F0: vec3<f32>, roughness: f32, fresnelTerm: f32) -> vec3<f32> {
    let F90 = max(vec3<f32>(1.0 - roughness * 0.8), F0);
    return F0 + (F90 - F0) * fresnelTerm;
}

// =============================================================================
// Core Lighting Functions (Diffuse, Specular, Transmission)
// =============================================================================
fn getDirectSpecularBRDF(
    F: vec3<f32>,
    roughness: f32,
    NdotH: f32,
    NdotV: f32,
    NdotL: f32
) -> vec3<f32> {
    let alpha = roughness * roughness;
    let alpha2 = alpha * alpha;

    // NDF (GGX Distribution with INV_PI)
    let NdotH2 = NdotH * NdotH;
    let denom = NdotH2 * (alpha2 - 1.0) + 1.0;
    let D = (alpha2 * INV_PI) / max(EPSILON, denom * denom);

    // Visibility (Smith Joint GGX)
    let safeNdotV = max(NdotV, 1e-4);
    let safeNdotL = max(NdotL, 1e-4);
    let oneMinusAlpha2 = 1.0 - alpha2;
    let GGXV = safeNdotL * sqrt(safeNdotV * safeNdotV * oneMinusAlpha2 + alpha2);
    let GGXL = safeNdotV * sqrt(safeNdotL * safeNdotL * oneMinusAlpha2 + alpha2);
    let V = 0.5 / max(GGXV + GGXL, EPSILON);

    return D * V * F;
}

fn getDirectDiffuseBRDF(NdotL: f32, NdotV: f32, LdotH: f32, roughness: f32, albedo: vec3<f32>) -> vec3<f32> {
    if (NdotL <= 0.0) { return vec3<f32>(0.0); }
    let energyFactor = mix(1.0, 1.0 / 1.51, roughness);
    let fd90Minus1 = (0.5 + 2.0 * (LdotH * LdotH)) * roughness - 1.0;
    let fl = clamp(1.0 - NdotL, 0.0, 1.0);
    let fl2 = fl * fl;
    let fl5 = fl2 * fl2 * fl;
    let fv = clamp(1.0 - NdotV, 0.0, 1.0);
    let fv2 = fv * fv;
    let fv5 = fv2 * fv2 * fv;
    let lightScatter = 1.0 + fd90Minus1 * fl5;
    let viewScatter = 1.0 + fd90Minus1 * fv5;
    let factor = (NdotL * energyFactor * INV_PI) * (lightScatter * viewScatter);
    return albedo * factor;
}

fn getDirectSpecularBTDF(
    NdotV: f32,
    NdotL: f32,
    NdotH: f32,
    VdotH: f32,
    LdotH: f32,
    roughness: f32,
    F: vec3<f32>,
    ior: f32
) -> vec3<f32> {
    let eta: f32 = 1.0 / ior;
    let D_rough: f32 = getSpecularNDF(NdotH, roughness);
    let t: f32 = clamp((ior - 1.0) * 100.0, 0.0, 1.0);
    let D: f32 = mix(1.0, D_rough, t);
    let G: f32 = min(1.0, min((2.0 * NdotH * NdotV) / VdotH, (2.0 * NdotH * abs(NdotL)) / VdotH));
    let denom = (eta * VdotH + LdotH) * (eta * VdotH + LdotH);
    let btdf: vec3<f32> =
        (vec3<f32>(1.0) - F) *
        abs(VdotH * LdotH) *
        (eta * eta) *
        D *
        G /
        (max(NdotV, EPSILON) * max(abs(NdotL), EPSILON) * max(denom, EPSILON));
    return btdf;
}

fn getDirectDiffuseBTDF(N: vec3<f32>, L: vec3<f32>, albedo: vec3<f32>) -> vec3<f32> {
    let cosTheta = max(-dot(N, L), 0.0);
    return albedo * (cosTheta * INV_PI);
}

#redgpu_if isFoliage
fn getDirectFoliageBTDF(N: vec3<f32>, V: vec3<f32>, L: vec3<f32>, color: vec3<f32>) -> vec3<f32> {
    // 🌿 [UE5 Two-Sided Foliage] 배면 등방성 랩 투과 + 전방 산란 피크의 이중 결합 (100% 완전 일치)
    let NORM_225: f32 = 0.44444445;
    let backWrap = clamp((-dot(N, L) + 0.5) * NORM_225, 0.0, 1.0);
    let distortion = 0.25;
    let lightOpposite = -(L + N * distortion);
    let vDotL = max(dot(V, lightOpposite), 0.0);
    let inScatter = vDotL * vDotL;
    return color * ((backWrap * 0.5 + inScatter * 0.5) * INV_PI);
}
#redgpu_endIf

// =============================================================================
// KHR Extensions (Sheen, Anisotropy, Clearcoat, Iridescence)
// =============================================================================
struct SheenIBLResult {
    sheenIBLContribution: vec3<f32>,
    sheenAlbedoScaling: f32
}

fn getSheenAlbedoScaling(maxSheenColor: f32, sheenE: f32) -> f32 {
    return 1.0 - maxSheenColor * sheenE;
}

fn getIndirectSheenDFG(NdotV: f32, roughness: f32) -> f32 {
    if (roughness < 0.01) {
        return 0.0;
    }
    let r = clamp(roughness, 0.01, 1.0);
    let grazingFactor = 1.0 - NdotV;
    let roughnessExp = 1.0 / max(r, EPSILON);
    let distribution = pow(grazingFactor, roughnessExp);
    let intensity = pow(roughnessExp, 0.5);
    return distribution * intensity * 0.5;
}

fn getSheenCharlieE(NdotV: f32, roughness: f32) -> f32 {
    if (roughness < 0.01) {
        return 0.0;
    }
    let r = clamp(roughness, 0.01, 1.0);
    let grazingFactor = 1.0 - NdotV;
    let roughnessExp = 1.0 / max(r, EPSILON);
    return pow(grazingFactor, roughnessExp) * pow(r, 0.5);
}

fn getIndirectSheenBRDF(
    N: vec3<f32>,
    V: vec3<f32>,
    R: vec3<f32>,
    sheenColor: vec3<f32>,
    maxSheenColor: f32,
    sheenRoughness: f32,
    iblMipmapCount: f32,
    irradianceTexture: texture_cube<f32>,
    textureSampler: sampler
) -> SheenIBLResult {
    let NdotV = clamp(dot(N, V), EPSILON, 1.0);
    let mipLevel = sheenRoughness * iblMipmapCount;
    let sheenRadiance = textureSampleLevel(irradianceTexture, textureSampler, R, mipLevel).rgb * systemUniforms.preExposure * systemUniforms.iblIntensity;

    // Optimized Sheen DFG and Charlie E
    let r = clamp(sheenRoughness, 0.01, 1.0);
    let grazingFactor = 1.0 - NdotV;
    let roughnessExp = 1.0 / r;
    let sharedPow = pow(grazingFactor, roughnessExp);

    let sheenDFG = sharedPow * pow(roughnessExp, 0.5) * 0.5;
    let E = sharedPow * pow(r, 0.5);

    let contribution = sheenRadiance * sheenColor * sheenDFG;
    let albedoScaling = getSheenAlbedoScaling(maxSheenColor, E);
    return SheenIBLResult(contribution, albedoScaling);
}

fn getDirectSheenBRDF(NdotL: f32, NdotV: f32, NdotH: f32, sheenColor: vec3<f32>, sheenRoughness: f32) -> vec3<f32> {
    let invAlpha = 1.0 / max(sheenRoughness, 0.000001);
    let cos2h = NdotH * NdotH;
    let sin2h = max(1.0 - cos2h, 0.0078125);
    let sheenDistribution = (2.0 + invAlpha) * pow(sin2h, invAlpha * 0.5) / (2.0 * PI);
    let sheenVisibility = 1.0 / (4.0 * (NdotL + NdotV - NdotL * NdotV));
    return sheenColor * sheenDistribution * sheenVisibility;
}

fn getDirectAnisotropicVisibility(
    NdotL: f32, NdotV: f32, BdotV: f32, TdotV: f32, TdotL: f32, BdotL: f32,
    at: f32, ab: f32
) -> f32 {
   let GGXV = NdotL * length(vec3<f32>(at * TdotV, ab * BdotV, NdotV));
   let GGXL = NdotV * length(vec3<f32>(at * TdotL, ab * BdotL, NdotL));
   let v = 0.5 / max(GGXV + GGXL, EPSILON);
   return v;
}

fn getDirectAnisotropicNDF(NdotH: f32, TdotH: f32, BdotH: f32, at: f32, ab: f32) -> f32 {
    let a2: f32 = at * ab;
    let f: vec3<f32> = vec3<f32>(ab * TdotH, at * BdotH, a2 * NdotH);
    let denominator: f32 = dot(f, f);
    let w2: f32 = a2 / max(denominator, EPSILON);
    return a2 * w2 * w2 * INV_PI;
}

fn getDirectAnisotropicBRDF(
    F: vec3<f32>,
    alphaRoughness: f32,
    VdotH: f32,
    NdotL: f32,
    NdotV: f32,
    NdotH: f32,
    BdotV: f32,
    TdotV: f32,
    TdotL: f32,
    BdotL: f32,
    TdotH: f32,
    BdotH: f32,
    anisotropy: f32
) -> vec3<f32> {
    var at = mix(alphaRoughness, 1.0, anisotropy * anisotropy);
    var ab = alphaRoughness;
    var V: f32 = getDirectAnisotropicVisibility(NdotL, NdotV, BdotV, TdotV, TdotL, BdotL, at, ab);
    var D: f32 = getDirectAnisotropicNDF(NdotH, TdotH, BdotH, at, ab);
    return F * (V * D);
}

fn getIndirectAnisotropicBRDF(
    V: vec3<f32>, N: vec3<f32>,
    roughness: f32, anisotropy: f32,
    anisotropicT: vec3<f32>, anisotropicB: vec3<f32>
) -> vec4<f32> {
    // [EN] Choose the grain direction based on the sign of anisotropy
    let grainDir = select(anisotropicT, anisotropicB, anisotropy >= 0.0);

    // [EN] Calculate a bent normal to shift the reflection vector in the direction of the anisotropic stretch.
    // [EN] This is a standard approximation for IBL anisotropy (Filament style).
    let stretch = abs(anisotropy) * (1.0 - roughness);

    // [EN] Robust cross product to avoid zero vector when V aligns with grainDir
    var T_perp_V = cross(grainDir, V);
    if (dot(T_perp_V, T_perp_V) < EPSILON) {
         T_perp_V = cross(grainDir, N);
    }

    let anisotropicNormal = normalize(cross(T_perp_V, grainDir));
    let bentNormal = normalize(mix(N, anisotropicNormal, stretch));
    let R = reflect(-V, bentNormal);

    // [EN] For isotropic lookup, we use a roughness that approximates the anisotropic highlight spread.
    // [EN] Anisotropy narrows the highlight in one direction, so we sharpen the effective roughness slightly.
    let effectiveRoughness = roughness * (1.0 - abs(anisotropy) * (1.0 - roughness));

    return vec4<f32>(R, max(effectiveRoughness, 0.04));
}

fn getDirectClearcoatBRDF(
    L: vec3<f32>, V: vec3<f32>, H: vec3<f32>,
    clearcoatNormal: vec3<f32>,
    clearcoatRoughness: f32,
    LdotH: f32
) -> vec3<f32> {
    let clearcoatNdotL = max(dot(clearcoatNormal, L), 0.0);
    let clearcoatNdotV = max(dot(clearcoatNormal, V), 0.04);
    let clearcoatNdotH = max(dot(clearcoatNormal, H), 0.0);
    let clearcoatF = getFresnel(LdotH, vec3<f32>(0.04));
    let CLEARCOAT_BRDF = getDirectSpecularBRDF(clearcoatF, clearcoatRoughness, clearcoatNdotH, clearcoatNdotV, clearcoatNdotL);
    return CLEARCOAT_BRDF * clearcoatNdotL;
}

fn getIndirectClearcoatBRDF(
    V: vec3<f32>,
    clearcoatNormal: vec3<f32>,
    clearcoatRoughness: f32,
    iblMipmapCount: f32,
    ibl_prefilterTexture: texture_cube<f32>,
    prefilterTextureSampler: sampler,
    ibl_brdfLUTTexture: texture_2d<f32>,
    useSkyAtmosphere: bool,
    sunIntensity: f32,
    skyAtmosphere_skyLightLUTTextureArray: texture_cube_array<f32>,
    atmosphereSampler: sampler,
    cameraHeight: f32,
    atmosphereHeight: f32,
    transmittanceTexture: texture_2d<f32>,
    mainR: vec3<f32>,
    isMainNormal: bool
) -> vec4<f32> {
    let clearcoatR = select(getReflectionVectorFromViewDirection(V, clearcoatNormal), mainR, isMainNormal);
    let clearcoatNdotV = max(abs(dot(clearcoatNormal, V)), 0.04);
    let clearcoatMipLevel = clearcoatRoughness * iblMipmapCount;
    var clearcoatRadiance = textureSampleLevel(ibl_prefilterTexture, prefilterTextureSampler, clearcoatR, clearcoatMipLevel).rgb * systemUniforms.preExposure * systemUniforms.iblIntensity;
    if (useSkyAtmosphere) {
        let u_atmo = systemUniforms.skyAtmosphere;
        let skyIntensity = u_atmo.sunIntensity;
        let ccTrans = getTransmittance(transmittanceTexture, atmosphereSampler, cameraHeight, clearcoatR.y, atmosphereHeight);
        let atmoMipCount = f32(textureNumLevels(skyAtmosphere_skyLightLUTTextureArray) - 1);
        let atmoMipLevel = clearcoatRoughness * atmoMipCount;
        let ccSkyScat = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, atmosphereSampler, clearcoatR, 0, atmoMipLevel).rgb * skyIntensity * systemUniforms.preExposure;
        clearcoatRadiance = (clearcoatRadiance * ccTrans) + ccSkyScat;
    }
    let clearcoatEnvBRDF = textureSampleLevel(ibl_brdfLUTTexture, prefilterTextureSampler, clamp(vec2<f32>(clearcoatNdotV, clearcoatRoughness), vec2<f32>(0.005), vec2<f32>(0.995)), 0.0).rg;
    let coatF = getIndirectFresnel(clearcoatNdotV, vec3<f32>(0.04), clearcoatRoughness, pow(1.0 - clearcoatNdotV, 5.0 - 2.0 * clearcoatRoughness)).x;
    let clearcoatIBL_Weight = (0.04 * clearcoatEnvBRDF.x + clearcoatEnvBRDF.y);
    return vec4<f32>(clearcoatRadiance * clearcoatIBL_Weight, coatF);
}

fn getIridescentFresnel(outsideIOR: f32, iridescenceIOR: f32, baseF0: vec3<f32>,
                      iridescenceThickness: f32, iridescenceFactor: f32, cosTheta1: f32) -> vec3<f32> {
    if (iridescenceThickness <= 0.0 || iridescenceFactor <= 0.0) {
        return baseF0;
    }
    let cosTheta1Abs = abs(cosTheta1);
    let safeIridescenceIOR = max(iridescenceIOR, 1.01);
    let sinTheta1 = sqrt(max(0.0, 1.0 - cosTheta1Abs * cosTheta1Abs));
    let sinTheta2 = (outsideIOR / safeIridescenceIOR) * sinTheta1;
    if (sinTheta2 >= 1.0) {
        return baseF0 + iridescenceFactor * (1.0 - baseF0);
    }
    let cosTheta2 = sqrt(1.0 - sinTheta2 * sinTheta2);

    // Physics constants
    let opticalThickness = 2.0 * iridescenceThickness * safeIridescenceIOR * cosTheta2;
    let phase = (PI2 * opticalThickness) * vec3<f32>(1.0/650.0, 1.0/510.0, 1.0/475.0);
    let cosPhase = cos(phase);
    let sinPhase = sin(phase);

    let outsideCos1 = outsideIOR * cosTheta1Abs;
    let iridescenceCos2 = safeIridescenceIOR * cosTheta2;
    let iridescenceCos1 = safeIridescenceIOR * cosTheta1Abs;
    let outsideCos2 = outsideIOR * cosTheta2;

    let r12_s = (outsideCos1 - iridescenceCos2) / max(outsideCos1 + iridescenceCos2, EPSILON);
    let r12_p = (iridescenceCos1 - outsideCos2) / max(iridescenceCos1 + outsideCos2, EPSILON);

    let sqrtF0 = sqrt(clamp(baseF0, vec3<f32>(0.01), vec3<f32>(0.99)));
    let safeN3 = (1.0 + sqrtF0) / max(1.0 - sqrtF0, vec3<f32>(EPSILON));

    let r23_s = (iridescenceCos2 - safeN3 * cosTheta1Abs) / max(iridescenceCos2 + safeN3 * cosTheta1Abs, vec3<f32>(EPSILON));
    let r23_p = (safeN3 * cosTheta2 - iridescenceCos1) / max(safeN3 * cosTheta2 + iridescenceCos1, vec3<f32>(EPSILON));

    let r12_s_vec = vec3<f32>(r12_s);
    let r12_p_vec = vec3<f32>(r12_p);

    // S-polarization: (r12 + r23*e^-i phi) / (1 + r12*r23*e^-i phi)
    let denSReal = 1.0 + r12_s_vec * r23_s * cosPhase;
    let denSImag = -r12_s_vec * r23_s * sinPhase;
    let denSSquared = denSReal * denSReal + denSImag * denSImag;
    let numSReal = r12_s_vec + r23_s * cosPhase;
    let numSImag = -r23_s * sinPhase;
    let Rs = (numSReal * numSReal + numSImag * numSImag) / max(denSSquared, vec3<f32>(EPSILON));

    // P-polarization
    let denPReal = 1.0 + r12_p_vec * r23_p * cosPhase;
    let denPImag = -r12_p_vec * r23_p * sinPhase;
    let denPSquared = denPReal * denPReal + denPImag * denPImag;
    let numPReal = r12_p_vec + r23_p * cosPhase;
    let numPImag = -r23_p * sinPhase;
    let Rp = (numPReal * numPReal + numPImag * numPImag) / max(denPSquared, vec3<f32>(EPSILON));

    let reflectance = clamp(0.5 * (Rs + Rp), vec3<f32>(0.0), vec3<f32>(1.0));
    return mix(baseF0, reflectance, iridescenceFactor);
}

// =============================================================================
// Main PBR Orchestration
// =============================================================================
fn getDirectPbrLighting(
    input_vertexPosition: vec3<f32>,
    inputData_position: vec4<f32>,
    visibility: f32,
    receiveShadow: f32,
    N: vec3<f32>, V: vec3<f32>, NdotV: f32,
    roughnessParameter: f32, metallicParameter: f32, albedo: vec3<f32>,
    F0_dielectric_base: vec3<f32>, ior: f32,
    specularColor: vec3<f32>, specularParameter: f32,
    u_useKHR_materials_diffuse_transmission: bool, diffuseTransmissionParameter: f32, diffuseTransmissionColor: vec3<f32>,
    transmissionParameter: f32,
    sheenColor: vec3<f32>, sheenRoughnessParameter: f32,
    anisotropy: f32, anisotropicT: vec3<f32>, anisotropicB: vec3<f32>,
    clearcoatParameter: f32, clearcoatRoughnessParameter: f32, clearcoatNormal: vec3<f32>,
    useIridescence: bool, iridescenceFactor: f32, iridescenceIor: f32, iridescenceThickness: f32
) -> vec3<f32> {
    var totalDirectLighting = vec3<f32>(0.0);
    let u_directionalLightCount = systemUniforms.directionalLightCount;
    let u_directionalLights = systemUniforms.directionalLights;
    for (var i = 0u; i < u_directionalLightCount; i++) {
        let lightIntensity = u_directionalLights[i].intensity;
        let L = -normalize(u_directionalLights[i].direction);
        var finalLightColor = u_directionalLights[i].color * lightIntensity * systemUniforms.preExposure * visibility;
        if (systemUniforms.useSkyAtmosphere == 1u && i == 0u) {
            let u_atmo = systemUniforms.skyAtmosphere;
            let surfaceHeightKm = max(0.0, input_vertexPosition.y / 1000.0);
            let atmosphereTransmittance = getTransmittance(transmittanceTexture, atmosphereSampler, surfaceHeightKm, L.y, u_atmo.atmosphereHeight);
            finalLightColor *= atmosphereTransmittance;
        }
        totalDirectLighting += getDirectPbrLight(
            finalLightColor,
            N, V, L, NdotV,
            roughnessParameter, metallicParameter, albedo,
            F0_dielectric_base, ior,
            specularColor, specularParameter,
            u_useKHR_materials_diffuse_transmission, diffuseTransmissionParameter, diffuseTransmissionColor,
            transmissionParameter,
            sheenColor, sheenRoughnessParameter,
            anisotropy, anisotropicT, anisotropicB,
            clearcoatParameter, clearcoatRoughnessParameter, clearcoatNormal,
            useIridescence, iridescenceFactor, iridescenceIor, iridescenceThickness
        );
    }
    {
        let clusterIndex = getClusterLightClusterIndex(inputData_position);
        let lightOffset  = clusterLightGrid.cells[clusterIndex].offset;
        let lightCount:u32   = clusterLightGrid.cells[clusterIndex].count;
        for (var lightIndex = 0u; lightIndex < lightCount; lightIndex = lightIndex + 1u) {
            let i = clusterLightGrid.indices[lightOffset + lightIndex];
            let targetLight = clusterLightList.lights[i];
            let u_clusterLightPosition = targetLight.position;
            let u_clusterLightRadius = targetLight.radius;
            let u_isSpotLight = targetLight.isSpotLight;
            let lightDir = u_clusterLightPosition - input_vertexPosition;
            let lightDistance = length(lightDir);
            if (lightDistance > u_clusterLightRadius) { continue; }
            let L = normalize(lightDir);
            let attenuation = getLightDistanceAttenuation(lightDistance, u_clusterLightRadius);
            var finalAttenuation = attenuation;
            if (u_isSpotLight > 0.0) {
                let u_clusterLightDirection = normalize(vec3<f32>(targetLight.directionX, targetLight.directionY, targetLight.directionZ));
                let lightToVertex = normalize(-L);
                finalAttenuation *= getLightAngleAttenuation(lightToVertex, u_clusterLightDirection, targetLight.innerCutoff, targetLight.outerCutoff);
            }
            if (receiveShadow != 0.0 && finalAttenuation > 0.0 && targetLight.shadowIndex >= 0.0) {
                finalAttenuation *= getLocalShadowVisibility(
                    input_vertexPosition,
                    N,
                    L,
                    u_clusterLightPosition,
                    u_isSpotLight,
                    targetLight.shadowIndex,
                    targetLight.shadowBias,
                    inputData_position.xy
                );
            }
            var finalLightColor = targetLight.color * targetLight.intensity * finalAttenuation * systemUniforms.preExposure;
            totalDirectLighting += getDirectPbrLight(
                finalLightColor,
                N, V, L, NdotV,
                roughnessParameter, metallicParameter, albedo,
                F0_dielectric_base, ior,
                specularColor, specularParameter,
                u_useKHR_materials_diffuse_transmission, diffuseTransmissionParameter, diffuseTransmissionColor,
                transmissionParameter,
                sheenColor, sheenRoughnessParameter,
                anisotropy, anisotropicT, anisotropicB,
                clearcoatParameter, clearcoatRoughnessParameter, clearcoatNormal,
                useIridescence, iridescenceFactor, iridescenceIor, iridescenceThickness
            );
        }
    }
    return totalDirectLighting;
}

fn getIndirectPbrLighting(
    N: vec3<f32>, V: vec3<f32>, NdotV: f32,
    albedo: vec3<f32>, roughnessParameter: f32, metallicParameter: f32,
    F0: vec3<f32>, F0_dielectric: vec3<f32>, F0_metal: vec3<f32>,
    specularParameter: f32,
    occlusionParameter: f32,
    transmissionParameter: f32, transmissionRefraction: vec3<f32>,
    u_useKHR_materials_diffuse_transmission: bool, diffuseTransmissionParameter: f32, diffuseTransmissionColor: vec3<f32>,
    sheenColor: vec3<f32>, sheenRoughnessParameter: f32,
    anisotropy: f32, anisotropicT: vec3<f32>, anisotropicB: vec3<f32>,
    clearcoatParameter: f32, clearcoatRoughnessParameter: f32, clearcoatNormal: vec3<f32>
) -> vec3<f32> {
    let u_usePrefilterTexture = systemUniforms.usePrefilterTexture == 1u;
    let u_useSkyAtmosphere = systemUniforms.useSkyAtmosphere == 1u;
    let preExposure = systemUniforms.preExposure;
    if (u_usePrefilterTexture || u_useSkyAtmosphere) {
        var R = getReflectionVectorFromViewDirection(V, N);
        let NdotV_IBL = max(abs(dot(N, V)), 0.04);
        var iblRoughness = roughnessParameter;
        #redgpu_if useKHR_materials_anisotropy
        if (anisotropy > 0.0)
        {
            let anisotropicResult = getIndirectAnisotropicBRDF(V, N, iblRoughness, anisotropy, anisotropicT, anisotropicB);
            R = anisotropicResult.xyz;
            iblRoughness = anisotropicResult.w;
        }
        #redgpu_endIf
        var reflectedColor = vec3<f32>(0.0);
        var iblDiffuseColor = vec3<f32>(0.0);
        var iblMipmapCount: f32 = 0.0;
        if (u_usePrefilterTexture) {
            iblMipmapCount = f32(textureNumLevels(ibl_prefilterTexture) - 1);
            var mipLevel = iblRoughness * iblMipmapCount;
            reflectedColor = textureSampleLevel( ibl_prefilterTexture, prefilterTextureSampler, R, mipLevel ).rgb * preExposure * systemUniforms.iblIntensity;
            iblDiffuseColor = textureSampleLevel(ibl_irradianceTexture, prefilterTextureSampler, N, 0).rgb * preExposure * systemUniforms.iblIntensity;
        }
        if (u_useSkyAtmosphere) {
            let u_atmo = systemUniforms.skyAtmosphere;
            let camH = u_atmo.cameraHeight;
            let atmH = u_atmo.atmosphereHeight;
            let skyIntensity = u_atmo.sunIntensity;
            let specTrans = getTransmittance(transmittanceTexture, atmosphereSampler, camH, R.y, atmH);
            let atmoMipCount = f32(textureNumLevels(skyAtmosphere_skyLightLUTTextureArray) - 1);
            let atmoMipLevel = iblRoughness * atmoMipCount;
            let specSkyScat = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, atmosphereSampler, R, 0, atmoMipLevel).rgb * skyIntensity * preExposure;
            reflectedColor = (reflectedColor * specTrans) + specSkyScat;
            let diffTrans = getTransmittance(transmittanceTexture, atmosphereSampler, camH, N.y, atmH);
            let skyIrradiance = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, atmosphereSampler, N, 1, 3.0).rgb * skyIntensity * preExposure;
            iblDiffuseColor = (iblDiffuseColor * diffTrans) + skyIrradiance;
        }
        let u_hemiLight = systemUniforms.hemisphereLight;
        iblDiffuseColor = iblDiffuseColor + getHemisphereLightColor(u_hemiLight, N) * (u_hemiLight.intensity * INV_PI * preExposure);
        let envBRDF = textureSampleLevel(ibl_brdfLUTTexture, prefilterTextureSampler, clamp(vec2<f32>(NdotV_IBL, roughnessParameter), vec2<f32>(0.005), vec2<f32>(0.995)), 0.0).rg;
        let energyCompensation = 1.0 + F0 * (1.0 / max(envBRDF.x + envBRDF.y, 1e-4) - 1.0);
        reflectedColor *= energyCompensation;

        // 🚀 [U1 최적화] IBL Fresnel pow() -> Schlick f^5 ~ f^3 다항식 보간(mix)으로 SFU 100% 소거
        let f = saturate(1.0 - NdotV_IBL);
        let f2 = f * f;
        let f3 = f2 * f;
        let f5 = f2 * f3;
        let fresnelTerm = mix(f5, f3, roughnessParameter);
        let FR_dielectric = getIndirectFresnel(NdotV_IBL, F0_dielectric, roughnessParameter, fresnelTerm);
        let FR_metal      = getIndirectFresnel(NdotV_IBL, F0_metal,      roughnessParameter, fresnelTerm);

        // [EN] Horizon occlusion: smooths out the reflection as it goes below the horizon.
        // [EN] Using Filament's recommended formula for smoother grazing angle transitions.
        let horizonOcclusion = saturate(1.0 + 1.1 * dot(R, N));
        reflectedColor *= horizonOcclusion * horizonOcclusion;

        let F_IBL_dielectric = FR_dielectric * envBRDF.x + envBRDF.y;
        let F_IBL_metal      = FR_metal * envBRDF.x + envBRDF.y;
        let F_IBL_dielectric_weight = F_IBL_dielectric * specularParameter;

        // 🚀 [U3 최적화] Specular Occlusion: AO 미적용(1.0) 시 수학적 항등식(1.0)으로 이중 초월함수(exp2+pow) 100% 바이패스
        var specularOcclusion = 1.0;
        if (occlusionParameter < 0.999) {
            let expTerm = exp2(-16.0 * roughnessParameter - 1.0);
            specularOcclusion = saturate(pow(NdotV_IBL + occlusionParameter, expTerm) - 1.0 + occlusionParameter);
        }

        let specularAlbedo_IBL = saturate(F0_dielectric * envBRDF.x + envBRDF.y);
        let diffuseWeight_IBL = (vec3<f32>(1.0) - specularAlbedo_IBL * specularParameter);
        var envIBL_DIFFUSE:vec3<f32> = albedo * iblDiffuseColor * diffuseWeight_IBL * occlusionParameter;
        #redgpu_if useKHR_materials_diffuse_transmission
        {
            var backScatteringColor = vec3<f32>(0.0);
            if (u_usePrefilterTexture) {
                let mipLevel = iblRoughness * iblMipmapCount;
                backScatteringColor = textureSampleLevel(ibl_prefilterTexture, prefilterTextureSampler, -N, mipLevel).rgb  * preExposure * systemUniforms.iblIntensity;
            }
            if (u_useSkyAtmosphere) {
                let u_atmo = systemUniforms.skyAtmosphere;
                let skyIntensity = u_atmo.sunIntensity;
                let backTrans = getTransmittance(transmittanceTexture, atmosphereSampler, u_atmo.cameraHeight, -N.y, u_atmo.atmosphereHeight);
                let backSkyScat = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, prefilterTextureSampler, -N, 0, 0.0).rgb * skyIntensity * preExposure;
                backScatteringColor = (backScatteringColor * backTrans) + backSkyScat;
            }
            let transmittedIBL = backScatteringColor * diffuseTransmissionColor * (vec3<f32>(1.0) - F_IBL_dielectric_weight);
            envIBL_DIFFUSE = mix(envIBL_DIFFUSE, transmittedIBL, diffuseTransmissionParameter);
        }
        #redgpu_else
        #redgpu_if isFoliage
        if (diffuseTransmissionParameter > 0.0) {
            var backScatteringColor = vec3<f32>(0.0);
            if (u_usePrefilterTexture) {
                let mipLevel = iblRoughness * iblMipmapCount;
                backScatteringColor = textureSampleLevel(ibl_prefilterTexture, prefilterTextureSampler, -N, mipLevel).rgb  * preExposure * systemUniforms.iblIntensity;
            }
            if (u_useSkyAtmosphere) {
                let u_atmo = systemUniforms.skyAtmosphere;
                let skyIntensity = u_atmo.sunIntensity;
                let backTrans = getTransmittance(transmittanceTexture, atmosphereSampler, u_atmo.cameraHeight, -N.y, u_atmo.atmosphereHeight);
                let backSkyScat = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, prefilterTextureSampler, -N, 0, 0.0).rgb * skyIntensity * preExposure;
                backScatteringColor = (backScatteringColor * backTrans) + backSkyScat;
            }
            let transmittedIBL = backScatteringColor * diffuseTransmissionColor * (vec3<f32>(1.0) - F_IBL_dielectric_weight);
            envIBL_DIFFUSE = envIBL_DIFFUSE * (1.0 - diffuseTransmissionParameter) + transmittedIBL * (diffuseTransmissionParameter * 0.35);
        }
        #redgpu_endIf
        #redgpu_endIf
        var envIBL_SPECULAR_BTDF = vec3<f32>(0.0);
        #redgpu_if useKHR_materials_transmission
        if (transmissionParameter > 0.0) {
            envIBL_SPECULAR_BTDF = transmissionRefraction * (vec3<f32>(1.0) - F_IBL_dielectric_weight) * specularOcclusion;
        }
        #redgpu_endIf
        var sheenIBLContribution = vec3<f32>(0.0);
        var sheenAlbedoScaling: f32 = 1.0;
        #redgpu_if useKHR_materials_sheen
        {
            let maxSheenColor = max(sheenColor.x, max(sheenColor.y, sheenColor.z));
            let sheenResult = getIndirectSheenBRDF(N, V, R, sheenColor, maxSheenColor, sheenRoughnessParameter, iblMipmapCount, ibl_prefilterTexture, prefilterTextureSampler);
            sheenIBLContribution = sheenResult.sheenIBLContribution;
            sheenAlbedoScaling = sheenResult.sheenAlbedoScaling;
        }
        #redgpu_endIf
        let ibl_diffuse_dielectric = mix(envIBL_DIFFUSE, envIBL_SPECULAR_BTDF, transmissionParameter);
        let F_IBL_final = mix(F_IBL_dielectric_weight, F_IBL_metal, metallicParameter);
        let ibl_specular = (reflectedColor * specularOcclusion) * F_IBL_final;
        let ibl_diffuse  = ibl_diffuse_dielectric * (1.0 - metallicParameter);
        let baseIndirect = ibl_specular + ibl_diffuse;
        var indirectLighting = (baseIndirect * sheenAlbedoScaling + sheenIBLContribution);
        #redgpu_if useKHR_materials_clearcoat
            if (clearcoatParameter > 0.0) {
                 let u_atmo = systemUniforms.skyAtmosphere;
                 let clearcoatResult = getIndirectClearcoatBRDF(
                     V, clearcoatNormal, clearcoatRoughnessParameter, iblMipmapCount,
                     ibl_prefilterTexture, prefilterTextureSampler, ibl_brdfLUTTexture,
                     u_useSkyAtmosphere, u_atmo.sunIntensity, skyAtmosphere_skyLightLUTTextureArray, atmosphereSampler,
                     u_atmo.cameraHeight, u_atmo.atmosphereHeight, transmittanceTexture,
                     R, all(clearcoatNormal == N)
                 );
                 let clearcoatSpecularIBL = clearcoatResult.rgb * clearcoatParameter;
                 let coatF = clearcoatResult.a * clearcoatParameter;
                 indirectLighting = clearcoatSpecularIBL + (vec3<f32>(1.0) - coatF) * indirectLighting;
            }
        #redgpu_endIf
        return indirectLighting;
    } else {
        let u_hemiLight = systemUniforms.hemisphereLight;
        let hemiR = reflect(-V, N);
        let hemiDiffuse = albedo * getHemisphereLightColor(u_hemiLight, N) * (1.0 - metallicParameter);
        let hemiSpecular = F0 * getHemisphereLightColor(u_hemiLight, hemiR) * (1.0 - roughnessParameter * 0.5);
        let hemiContribution = (hemiDiffuse + hemiSpecular) * (u_hemiLight.intensity * INV_PI * occlusionParameter * preExposure);
        let ambientContribution = albedo * systemUniforms.ambientLight.color * (systemUniforms.ambientLight.intensity * INV_PI) * occlusionParameter * preExposure + hemiContribution;
        var indirectLighting = ambientContribution;
        #redgpu_if useKHR_materials_transmission
        if (transmissionParameter > 0.0) {
            let transmissionFresnel = getFresnel(NdotV, F0);
            let transmissionWeight = transmissionParameter * (vec3<f32>(1.0) - transmissionFresnel);
            indirectLighting = mix(ambientContribution, transmissionRefraction, transmissionWeight);
        }
        #redgpu_endIf
        return indirectLighting;
    }
}

fn getDirectPbrLight(
    lightColor:vec3<f32>,
    N:vec3<f32>, V:vec3<f32>, L:vec3<f32>,
    VdotN:f32,
    roughnessParameter:f32, metallicParameter:f32, albedo:vec3<f32>,
    F0_base:vec3<f32>, ior:f32,
    specularColor:vec3<f32>, specularParameter:f32,
    u_useKHR_materials_diffuse_transmission:bool, diffuseTransmissionParameter:f32, diffuseTransmissionColor:vec3<f32>,
    transmissionParameter:f32,
    sheenColor:vec3<f32>, sheenRoughnessParameter:f32,
    anisotropy:f32, anisotropicT:vec3<f32>, anisotropicB:vec3<f32>,
    clearcoatParameter:f32, clearcoatRoughnessParameter:f32, clearcoatNormal:vec3<f32>,
    useIridescence:bool, iridescenceFactor:f32, iridescenceIor:f32, iridescenceThickness:f32
) -> vec3<f32>{
    let dLight = lightColor;
    let NdotL_origin = dot(N, L);
    let NdotL = max(NdotL_origin, 0.0);
    let H = normalize(L + V);
    let NdotH = max(dot(N, H), 0.0);
    let LdotH = max(dot(L, H), 0.0);
    let VdotH = max(dot(V, H), 0.0);
    var F: vec3<f32>;
    let dielectric_f0 = F0_base * specularColor;
    let metal_f0 = albedo;
    let combined_f0 = mix(dielectric_f0, metal_f0, metallicParameter);
    if (useIridescence && iridescenceFactor > 0.0) {
        let F_irid_dielectric = getIridescentFresnel(1.0, iridescenceIor, dielectric_f0, iridescenceThickness, iridescenceFactor, VdotH);
        let F_irid_metal = getIridescentFresnel(1.0, iridescenceIor, metal_f0, iridescenceThickness, iridescenceFactor, VdotH);
        F = mix(F_irid_dielectric, F_irid_metal, metallicParameter);
    } else {
        F = getFresnel(VdotH, combined_f0);
    }
    if (abs(ior - 1.0) < EPSILON) { F = vec3<f32>(0.0); }
    var SPEC_BRDF = getDirectSpecularBRDF(F, roughnessParameter, NdotH, VdotN, NdotL);
    if (anisotropy > 0.0) {
        #redgpu_if useKHR_materials_anisotropy
            var TdotL = dot(anisotropicT, L);
            var TdotV = dot(anisotropicT, V);
            var BdotL = dot(anisotropicB, L);
            var TdotH = dot(anisotropicT, H);
            var BdotH = dot(anisotropicB, H);
            var BdotV = dot(anisotropicB, V);
            SPEC_BRDF = getDirectAnisotropicBRDF(F, roughnessParameter * roughnessParameter, VdotH, NdotL, VdotN, NdotH, BdotV, TdotV, TdotL, BdotL, TdotH, BdotH, anisotropy);
        #redgpu_endIf
    }
    if (abs(ior - 1.0) < EPSILON) { SPEC_BRDF = vec3<f32>(0.0); }
    let diffuse_reflection = getDirectDiffuseBRDF(NdotL, VdotN, LdotH, roughnessParameter, albedo);
    var diffuse_transmission = vec3<f32>(0.0);
    #redgpu_if isFoliage
    if (diffuseTransmissionParameter > 0.0) {
        diffuse_transmission = getDirectFoliageBTDF(N, V, L, diffuseTransmissionColor);
    }
    #redgpu_else
    #redgpu_if useKHR_materials_diffuse_transmission
    if (u_useKHR_materials_diffuse_transmission) {
        diffuse_transmission = getDirectDiffuseBTDF(N, L, diffuseTransmissionColor);
    }
    #redgpu_endIf
    #redgpu_endIf
    var specular_transmission = vec3<f32>(0.0);
    #redgpu_if useKHR_materials_transmission
    if (transmissionParameter > 0.0) {
        specular_transmission = getDirectSpecularBTDF(VdotN, NdotL_origin, NdotH, VdotH, LdotH, roughnessParameter, F, ior) * max(-NdotL_origin, 0.0);
        if (abs(ior - 1.0) < EPSILON) { specular_transmission = vec3<f32>(0.0); }
    }
    #redgpu_endIf
    let specular_weight = F * specularParameter;
    var total_diffuse = diffuse_reflection;
    #redgpu_if isFoliage
        // 🌿 [UE5 Foliage 에너지 보존] 투과량만큼 정면 확산광 감쇄 및 전방 산란 투과광 합성 (Front + Back <= 1.0)
        total_diffuse = diffuse_reflection * (1.0 - diffuseTransmissionParameter) + diffuse_transmission * diffuseTransmissionParameter;
    #redgpu_else
    #redgpu_if useKHR_materials_diffuse_transmission
        total_diffuse = mix(diffuse_reflection, diffuse_transmission, diffuseTransmissionParameter);
    #redgpu_endIf
    #redgpu_endIf
    let dielectricPart = (SPEC_BRDF * specularParameter * NdotL) + mix((vec3<f32>(1.0) - specular_weight) * total_diffuse, specular_transmission, transmissionParameter);
    let metallicPart = SPEC_BRDF * NdotL;
    var result = mix(dielectricPart, metallicPart, metallicParameter);
    #redgpu_if useKHR_materials_sheen
    {
        let maxSheenColor = max(sheenColor.x, max(sheenColor.y, sheenColor.z));
        if (sheenRoughnessParameter > 0.0 && maxSheenColor > 0.001) {
            let sheen_brdf = getDirectSheenBRDF(NdotL, VdotN, NdotH, sheenColor, sheenRoughnessParameter);
            let sheen_albedo_scaling = getSheenAlbedoScaling(maxSheenColor, getSheenCharlieE(VdotN, sheenRoughnessParameter));
            result = result * sheen_albedo_scaling + (sheen_brdf * NdotL);
        }
    }
    #redgpu_endIf
    #redgpu_if useKHR_materials_clearcoat
        if(clearcoatParameter > 0.0){
            let CLEARCOAT_BRDF = getDirectClearcoatBRDF(L, V, H, clearcoatNormal, clearcoatRoughnessParameter, LdotH);
            let coatF = getFresnel(max(dot(clearcoatNormal, V), 0.04), vec3<f32>(0.04)).x * clearcoatParameter;
            result = CLEARCOAT_BRDF + (vec3<f32>(1.0) - coatF) * result;
        }
    #redgpu_endIf
    return result * dLight;
}

@fragment
fn entryPointPickingFragment(inputData: InputData) -> @location(0) vec4<f32> {
    #redgpu_if baseColorTexture
    let uniforms = globalFragmentSSBO_PBR[inputData.globalFragmentSlotIndex];
    let diffuseUV = getTextureTransformUV(
        inputData.uv,
        inputData.uv1,
        uniforms.baseColorTexture_texCoord_index,
        uniforms.use_baseColorTexture_KHR_texture_transform,
        uniforms.baseColorTexture_KHR_texture_transform_offset,
        uniforms.baseColorTexture_KHR_texture_transform_rotation,
        uniforms.baseColorTexture_KHR_texture_transform_scale
    );
    let texAlpha = textureSample(baseColorTexture, baseColorTextureSampler, diffuseUV).a * uniforms.baseColorFactor.a;
    let effectiveRenderCutOff = select(0.3333, uniforms.cutOff, uniforms.cutOff > 0.0);
    let effectivePickingCutoff = select(
        uniforms.pickingAlphaCutoff,
        max(uniforms.pickingAlphaCutoff, effectiveRenderCutOff),
        uniforms.useCutOff == 1u
    );
    if (uniforms.pickingAlphaCutoff > 0.0 && (uniforms.useCutOff == 1u || uniforms.alphaBlend != 0u) && texAlpha < effectivePickingCutoff) {
        discard;
    }
    #redgpu_endIf
    return inputData.pickingId;
}
