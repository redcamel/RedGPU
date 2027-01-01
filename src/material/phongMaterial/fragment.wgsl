#redgpu_include SYSTEM_UNIFORM;
#redgpu_include color.getTintBlendMode;
#redgpu_include shadow.getDirectionalShadowVisibility;
#redgpu_include shadow.getLocalShadowVisibility;
#redgpu_include math.tnb.getTBNFromVertexTangent
#redgpu_include math.tnb.getNormalFromNormalMap
#redgpu_include displacement.getDisplacementNormal;
#redgpu_include systemStruct.OutputFragment;
#redgpu_include math.getMotionVector;
#redgpu_include lighting.getLightDistanceAttenuation;
#redgpu_include lighting.getLightAngleAttenuation;


#redgpu_include skyAtmosphere.skyAtmosphereFn

const maxDistance: f32 = 1000.0;


struct InputData {
    // Built-in attributes
    @builtin(position) position : vec4<f32>,

    // Vertex attributes
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,

    @location(3) vertexTangent: vec4<f32>,

    @location(7) currentClipPos: vec4<f32>,
    @location(8) prevClipPos: vec4<f32>,
    @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,

    @location(11) combinedOpacity: f32,
    //

    @location(14) @interpolate(flat) receiveShadow: f32,
    @location(15) @interpolate(flat) pickingId: vec4<f32>,
}

@group(2) @binding(1) var diffuseTextureSampler: sampler;
@group(2) @binding(2) var diffuseTexture: texture_2d<f32>;
@group(2) @binding(3) var alphaTextureSampler: sampler;
@group(2) @binding(4) var alphaTexture: texture_2d<f32>;
@group(2) @binding(5) var specularTextureSampler: sampler;
@group(2) @binding(6) var specularTexture: texture_2d<f32>;
@group(2) @binding(7) var emissiveTextureSampler: sampler;
@group(2) @binding(8) var emissiveTexture: texture_2d<f32>;
@group(2) @binding(9) var aoTextureSampler: sampler;
@group(2) @binding(10) var aoTexture: texture_2d<f32>;
@group(2) @binding(11) var normalTextureSampler: sampler;
@group(2) @binding(12) var normalTexture: texture_2d<f32>;
@group(2) @binding(13) var displacementTextureSampler: sampler;
@group(2) @binding(14) var displacementTexture: texture_2d<f32>;


#redgpu_include math.PI
#redgpu_include math.INV_PI
#redgpu_include math.EPSILON
#redgpu_include math.direction.getViewDirection

fn getDiffuseBRDFDisney(NdotL: f32, NdotV: f32, LdotH: f32, roughness: f32, albedo: vec3<f32>) -> vec3<f32> {
    if (NdotL <= 0.0) { return vec3<f32>(0.0); }

    // Disney diffuse term
    let energyBias = mix(0.0, 0.5, roughness);
    let energyFactor = mix(1.0, 1.0 / 1.51, roughness);
    let fd90 = energyBias + 2.0 * LdotH * LdotH * roughness;
    let f0 = 1.0;
    let lightScatter = f0 + (fd90 - f0) * pow(1.0 - NdotL, 5.0);
    let viewScatter = f0 + (fd90 - f0) * pow(1.0 - NdotV, 5.0);

    return albedo * lightScatter * viewScatter * (energyFactor * INV_PI);
}

fn getFresnelSchlick(cosTheta: f32, F0: vec3<f32>) -> vec3<f32> {
    return F0 + (vec3<f32>(1.0) - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
}

fn getDistributionGGX(NdotH: f32, roughness: f32) -> f32 {
    let alpha = roughness * roughness;
    let alpha2 = alpha * alpha;
    let NdotH2 = NdotH * NdotH;

    let nom = alpha2;
    let denom = (NdotH2 * (alpha2 - 1.0) + 1.0);
    let denomSquared = denom * denom;

    return nom / max(EPSILON, denomSquared * PI);
}

fn getSpecularVisibility(NdotV: f32, NdotL: f32, roughness: f32) -> f32 {
    let alpha = roughness * roughness;
    let alpha2 = alpha * alpha;

    // [KO] grazing angle에서의 수치적 발산을 방지하기 위해 최소값 제한
    let safeNdotV = max(NdotV, 1e-4);
    let safeNdotL = max(NdotL, 1e-4);

    let GGXV = safeNdotL * sqrt(safeNdotV * safeNdotV * (1.0 - alpha2) + alpha2);
    let GGXL = safeNdotV * sqrt(safeNdotL * safeNdotL * (1.0 - alpha2) + alpha2);

    return 0.5 / max(GGXV + GGXL, EPSILON);
}

fn getSpecularBRDF(
    F0: vec3<f32>,
    roughness: f32,
    NdotH: f32,
    NdotV: f32,
    NdotL: f32,
    LdotH: f32
) -> vec3<f32> {
    // 1. Distribution (D)
    let D = getDistributionGGX(NdotH, roughness);

    // 2. Visibility (V) - Includes Geometry term and 1/(4*NoL*NoV)
    let V = getSpecularVisibility(NdotV, NdotL, roughness);

    // 3. Fresnel (F)
    let F = getFresnelSchlick(LdotH, F0);

    return D * V * F;
}

@fragment
fn main(inputData:InputData) -> OutputFragment {
    var output: OutputFragment;
    let globalFragmentData = globalFragmentSSBO_BuiltIn[inputData.globalFragmentSlotIndex];

    // [KO] 입력 데이터 추출 [EN] Extract input data
    let input_vertexNormal = inputData.vertexNormal.xyz;
    let input_vertexPosition = inputData.vertexPosition.xyz;

    // AmbientLight
    let u_ambientLight = systemUniforms.ambientLight;

    // DirectionalLight
    let u_directionalLightCount = systemUniforms.directionalLightCount;
    let u_directionalLights = systemUniforms.directionalLights;
    let u_directionalShadowDepthTextureSize = systemUniforms.shadow.directionalShadowDepthTextureSize;
    let u_directionalShadowBias = systemUniforms.shadow.directionalShadowBias;

    // Camera
    let u_camera = systemUniforms.camera;
    let u_cameraPosition = u_camera.cameraPosition;

    // Uniforms
    let u_color = globalFragmentData.color;
    let u_aoStrength = globalFragmentData.aoStrength;
    let u_emissiveColor = globalFragmentData.emissiveColor;
    let u_emissiveStrength = globalFragmentData.emissiveStrength;
    let u_normalScale = globalFragmentData.normalScale;
    let u_specularColor = globalFragmentData.specularColor;
    let u_specularStrength = globalFragmentData.specularStrength;
    let u_shininess = globalFragmentData.shininess;
    let u_opacity = globalFragmentData.opacity;
    let u_cutOff = globalFragmentData.cutOff;
    let V = getViewDirection(input_vertexPosition, u_cameraPosition);

    // Vertex Normal
    var N = normalize(input_vertexNormal) ;
    #redgpu_if displacementTexture
        {
            let dist = distance(input_vertexPosition, u_cameraPosition);
            let maxMip = f32(textureNumLevels(displacementTexture)) - 1.0;
            let targetMipLevel = clamp((dist / maxDistance) * maxMip, 0.0, maxMip);

            // [KO] 탄젠트 공간에서 계산된 노멀을 가져옴
            let tangentDisplacedNormal = getDisplacementNormal(
                displacementTexture,
                displacementTextureSampler,
                globalFragmentData.displacementScale,
                inputData.uv,
                targetMipLevel
            );

            // [KO] 로컬 공간 기저(TBN) 구축
            let tbn = getTBNFromVertexTangent(N, inputData.vertexTangent);
            N = normalize(tbn * tangentDisplacedNormal);
        }
    #redgpu_endIf
    #redgpu_if normalTexture
        let normalSamplerColor = textureSample(normalTexture, normalTextureSampler, inputData.uv).rgb;
        let tbn = getTBNFromVertexTangent(N, inputData.vertexTangent);
        N = getNormalFromNormalMap(normalSamplerColor, tbn, u_normalScale);
    #redgpu_endIf
    N = normalize(N);

    let NdotV = max(dot(N, V), 1e-6);

    // Alpha Map & Base Color (Albedo)
    let baseOpacity:f32 = u_opacity * inputData.combinedOpacity;
    var resultAlpha:f32 = baseOpacity;
    #redgpu_if alphaTexture
        let alphaMapValue:f32 = textureSample(alphaTexture, alphaTextureSampler, inputData.uv).r;
        resultAlpha = resultAlpha * alphaMapValue;
        if (resultAlpha == 0.0) { discard; }
    #redgpu_endIf

    var baseColor:vec3<f32> = u_color;
    #redgpu_if diffuseTexture
        let diffuseSampleColor = textureSample(diffuseTexture,diffuseTextureSampler, inputData.uv);
        baseColor = diffuseSampleColor.rgb;
        resultAlpha = resultAlpha * diffuseSampleColor.a;
    #redgpu_endIf

    if (u_cutOff > 0.0) {
        if (resultAlpha < u_cutOff) { discard; }
        resultAlpha = baseOpacity;
    }

    // [KO] PBR 파라미터 매핑 [EN] Mapping PBR parameters
    let metallicParameter = globalFragmentData.metallic;
    
    // [KO] shininess로부터 roughness 유도 (또는 직접 설정값 사용)
    // [EN] Derive roughness from shininess (or use explicitly set value)
    var roughnessParameter = select(sqrt(2.0 / (u_shininess + 2.0)), globalFragmentData.roughness, globalFragmentData.roughness > 0.0);
    roughnessParameter = clamp(roughnessParameter, 0.045, 1.0);

    var specularSamplerValue:f32 = 1.0;
    #redgpu_if specularTexture
        specularSamplerValue = textureSample(specularTexture, specularTextureSampler, inputData.uv).r;
    #redgpu_endIf

    // [KO] 기본 F0 계산: specularColor와 strength를 반영하여 dielectric F0 결정
    // [EN] Base F0 calculation: determine dielectric F0 by reflecting specularColor and strength
    let F0_dielectric = vec3<f32>(0.04) * u_specularColor * u_specularStrength * specularSamplerValue;
    let F0 = mix(F0_dielectric, baseColor, metallicParameter);
    let albedo = baseColor * (1.0 - metallicParameter);

    // Shadow Visibility
    let receiveShadowYn = inputData.receiveShadow != 0.0 && u_directionalLightCount > 0u;
    var visibility: f32 = 1.0;
    var L0 = vec3<f32>(0.0, 1.0, 0.0);
    if (u_directionalLightCount > 0u) {
        L0 = -normalize(u_directionalLights[0].direction);
    }
    let NdotL0 = dot(N, L0);

    // 🚀 [최적화] 그림자 수신 활성화 + 표면이 빛을 향할 때(NdotL0 > 0.001) + CSM 유효 거리 이내일 때만 섀도우 연산 실행
    if (receiveShadowYn && NdotL0 > 0.001) {
        let cascadeCount = min(4u, max(1u, systemUniforms.shadow.cascadeCount));
        let maxCSMDist = systemUniforms.shadow.cascadeSplitDepths[cascadeCount - 1u];
        let rawViewDist = distance(systemUniforms.camera.cameraPosition, input_vertexPosition);

        if (rawViewDist < maxCSMDist) {
            let rawVis = getDirectionalShadowVisibility(
                directionalShadowMap,
                directionalShadowMapSampler,
                input_vertexPosition,
                N,
                L0,
                inputData.position.xy
            );
            visibility = mix(1.0 - systemUniforms.shadow.directionalShadowStrength, 1.0, rawVis);
        }
    }

    var totalDirectLighting = vec3<f32>(0.0);

    // [KO] 직접 조명 계산 루프 (PBR) [EN] Direct lighting calculation loop (PBR)
    for (var i = 0u; i < u_directionalLightCount; i = i + 1) {
        let L = -normalize(u_directionalLights[i].direction);
        let lightIntensity = u_directionalLights[i].intensity;
        var finalLightColor = u_directionalLights[i].color * lightIntensity * visibility;

        if (systemUniforms.useSkyAtmosphere == 1u && i == 0u) {
            let u_atmo = systemUniforms.skyAtmosphere;
            let surfaceHeightKm = max(0.0, input_vertexPosition.y / 1000.0);
            let atmosphereTransmittance = getTransmittance(transmittanceTexture, atmosphereSampler, surfaceHeightKm, L.y, u_atmo.atmosphereHeight);
            finalLightColor *= atmosphereTransmittance;
        }

        totalDirectLighting += calcPbrLight(finalLightColor, N, V, L, NdotV, roughnessParameter, metallicParameter, albedo, F0);
    }

    // PointLight / SpotLight Loop (Clustered)
    let clusterIndex = getClusterLightClusterIndex(inputData.position);
    let cell = clusterLightGrid.cells[clusterIndex];
    for (var lightIndex = 0u; lightIndex < cell.count; lightIndex = lightIndex + 1u) {
         let i = clusterLightGrid.indices[cell.offset + lightIndex];
         let tLight = clusterLightList.lights[i];
         let lightDir = tLight.position - input_vertexPosition;
         let lightDistance = length(lightDir);
         if (lightDistance > tLight.radius) { continue; }

         let L = normalize(lightDir);
         var attenuation = getLightDistanceAttenuation(lightDistance, tLight.radius);
         if (tLight.isSpotLight > 0.0) {
             let spotDir = normalize(vec3<f32>(tLight.directionX, tLight.directionY, tLight.directionZ));
             attenuation *= getLightAngleAttenuation(normalize(-L), spotDir, tLight.innerCutoff, tLight.outerCutoff);
         }
         if (attenuation <= 0.0) { continue; }
         if (inputData.receiveShadow != 0.0 && tLight.shadowIndex >= 0.0) {
             attenuation *= getLocalShadowVisibility(
                 input_vertexPosition,
                 N,
                 L,
                 tLight.position,
                 tLight.isSpotLight,
                 tLight.shadowIndex,
                 tLight.shadowBias,
                 inputData.position.xy
             );
         }
         if (attenuation <= 0.0) { continue; }

         let finalLightColor = tLight.color * tLight.intensity * attenuation;
         totalDirectLighting += calcPbrLight(finalLightColor, N, V, L, NdotV, roughnessParameter, metallicParameter, albedo, F0);
    }

    // [KO] 간접 조명 (Ambient + Hemisphere) [EN] Indirect lighting (Ambient + Hemisphere)
    let u_hemiLight = systemUniforms.hemisphereLight;
    var ambientContribution = albedo * (u_ambientLight.color * (u_ambientLight.intensity * INV_PI) + getHemisphereLightColor(u_hemiLight, N) * (u_hemiLight.intensity * INV_PI));

    if (systemUniforms.useSkyAtmosphere == 1u) {
        let u_atmo = systemUniforms.skyAtmosphere;
        let skyIntensity = u_atmo.sunIntensity;
        let diffTrans = getTransmittance(transmittanceTexture, atmosphereSampler, u_atmo.cameraHeight, N.y, u_atmo.atmosphereHeight);
        let skyIrradiance = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, atmosphereSampler, N, 1, 3.0).rgb * skyIntensity;
        ambientContribution = (ambientContribution * diffTrans) + (albedo * skyIrradiance);
    }
    
    // [KO] 조명 합산 [EN] Lighting summation
    var mixColor = totalDirectLighting + ambientContribution;

    // [KO] AO 및 오클루전 처리 [EN] AO and Occlusion processing
    #redgpu_if aoTexture
        mixColor *= textureSample(aoTexture, aoTextureSampler, inputData.uv).rgb * u_aoStrength;
    #redgpu_endIf

    // [KO] 에미시브 처리 [EN] Emissive processing
    var emissiveColor = u_emissiveColor * u_emissiveStrength ;
    #redgpu_if emissiveTexture
        emissiveColor = textureSample(emissiveTexture, emissiveTextureSampler, inputData.uv).rgb * u_emissiveStrength;
    #redgpu_endIf

    // [KO] 최종 색상 (Pre-Exposure 적용)
    let finalColor = vec4<f32>((mixColor * systemUniforms.preExposure) + emissiveColor, resultAlpha);
    
    #redgpu_if useTint
        output.color = getTintBlendMode(finalColor, globalFragmentData.tintBlendMode, globalFragmentData.tint);
    #redgpu_else
        output.color = finalColor;
    #redgpu_endIf

    if (systemUniforms.isView3D == 1 && output.color.a == 0.0) { discard; }

    // G-Buffer
    let smoothness = 1.0 - roughnessParameter;
    let smoothnessCurved = smoothness * smoothness * (3.0 - 2.0 * smoothness);
    output.gBufferNormal = vec4<f32>(N * 0.5 + 0.5, smoothnessCurved * (0.04 + 0.96 * metallicParameter * metallicParameter));
    output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
    
    return output;
}

// [KO] 물리 기반 조명 계산 함수 (Simplified PBR)
// [EN] Physically-based lighting calculation function (Simplified PBR)
fn calcPbrLight(lightColor: vec3<f32>, N: vec3<f32>, V: vec3<f32>, L: vec3<f32>, NdotV: f32, roughness: f32, metallic: f32, albedo: vec3<f32>, F0: vec3<f32>) -> vec3<f32> {
    let NdotL = max(dot(N, L), 0.0);
    if (NdotL <= 0.0) { return vec3<f32>(0.0); }

    let H = normalize(L + V);
    let NdotH = max(dot(N, H), 0.0);
    let LdotH = max(dot(L, H), 0.0);
    let VdotH = max(dot(V, H), 0.0);

    // Specular BRDF (GGX)
    let F = getFresnelSchlick(VdotH, F0);
    let D = getDistributionGGX(NdotH, roughness);
    let Vis = getSpecularVisibility(NdotV, NdotL, roughness);
    let spec = D * Vis * F;

    // Diffuse BRDF (Disney)
    let diff = getDiffuseBRDFDisney(NdotL, NdotV, LdotH, roughness, albedo);

    // Energy Conservation
    let kS = F;
    let kD = (vec3<f32>(1.0) - kS) * (1.0 - metallic);

    return (kD * diff + spec) * lightColor * NdotL;
}

@fragment
fn entryPointPickingFragment(inputData: InputData) -> @location(0) vec4<f32> {
    let pickingAlphaCutoff = globalFragmentSSBO_BuiltIn[inputData.globalFragmentSlotIndex].pickingAlphaCutoff;
    var texAlpha: f32 = 1.0;
    #redgpu_if alphaTexture
    texAlpha = texAlpha * textureSample(alphaTexture, alphaTextureSampler, inputData.uv).r;
    #redgpu_endIf
    #redgpu_if diffuseTexture
    texAlpha = texAlpha * textureSample(diffuseTexture, diffuseTextureSampler, inputData.uv).a;
    #redgpu_endIf
    if (pickingAlphaCutoff > 0.0 && texAlpha < pickingAlphaCutoff) {
        discard;
    }
    return inputData.pickingId;
}
