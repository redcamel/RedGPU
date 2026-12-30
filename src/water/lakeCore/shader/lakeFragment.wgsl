#redgpu_include SYSTEM_UNIFORM;
#redgpu_include systemStruct.OutputFragment;
#redgpu_include math.tnb.getTBNFromVertexTangent;

#redgpu_include math.INV_PI;
#redgpu_include math.EPSILON;
#redgpu_include math.reconstruct.getWorldPositionFromDepth;
#redgpu_include math.getMotionVector;

fn getSpecularNDF(NdotH: f32, roughness: f32) -> f32 {
    let alpha = max(0.002, roughness * roughness);
    let alpha2 = alpha * alpha;
    let NdotH2 = NdotH * NdotH;
    let denom = (NdotH2 * (alpha2 - 1.0) + 1.0);
    return (alpha2 * INV_PI) / max(EPSILON, denom * denom);
}

fn getSpecularVisibility(NdotV: f32, NdotL: f32, roughness: f32) -> f32 {
    let alpha = max(0.002, roughness * roughness);
    let alpha2 = alpha * alpha;
    let safeNdotV = max(NdotV, 1e-4);
    let safeNdotL = max(NdotL, 1e-4);
    let oneMinusAlpha2 = 1.0 - alpha2;
    let GGXV = safeNdotL * sqrt(safeNdotV * safeNdotV * oneMinusAlpha2 + alpha2);
    let GGXL = safeNdotV * sqrt(safeNdotL * safeNdotL * oneMinusAlpha2 + alpha2);
    return 0.5 / max(GGXV + GGXL, EPSILON);
}

fn getSpecularFresnel(VdotH: f32, F0: f32) -> f32 {
    let f = clamp(1.0 - VdotH, 0.0, 1.0);
    let f2 = f * f;
    return F0 + (1.0 - F0) * (f2 * f2 * f);
}

fn blendRNM(n1: vec3<f32>, n2: vec3<f32>) -> vec3<f32> {
    let t = n1 + vec3<f32>(0.0, 0.0, 1.0);
    let u = n2 * vec3<f32>(-1.0, -1.0, 1.0);
    return normalize(t * dot(t, u) - u * t.z);
}

const WATER_F0: f32 = 0.02;

struct WaterUniforms {
    baseColor: vec3<f32>,
    opacity: f32,

    deepColor: vec3<f32>,
    refractionStrength: f32,

    normalScale: f32,
    normalTiling: f32,
    flowRateScale: f32,
    extinctionFactor: f32,

    normalDetailScale: f32,
    normalDetailTiling: f32,
    depthFadeDistance: f32,
    roughness: f32,

    specularFactor: f32,
    debugMaxDepth: f32,
    debugMode: u32,
    invertNormalY: u32,

    invertNormalDetailY: u32,
    causticsStrength: f32,
    causticsScale: f32,
    causticsSpeed: f32,

    enableSSR: u32,
    ssrMaxDistance: f32,
    ssrStepCount: u32,
    ssrThickness: f32,

    turbidity: f32,
    rippleDomainSize: f32,
    rippleNormalStrength: f32,
    pad0: f32,

    rippleDomainCenter: vec2<f32>,
    pad1: f32,
    pad2: f32,
};

fn worldToScreen(worldPos: vec3<f32>) -> vec2<f32> {
    let clipPos = systemUniforms.projection.projectionViewMatrix * vec4<f32>(worldPos, 1.0);
    if (clipPos.w <= 0.001) {
        return vec2<f32>(-1.0);
    }
    let ndc = clipPos.xyz / clipPos.w;
    return vec2<f32>(ndc.x * 0.5 + 0.5, -ndc.y * 0.5 + 0.5);
}

fn calculateWaterSSR(
    startWorldPos: vec3<f32>,
    worldNormal: vec3<f32>,
    R: vec3<f32>
) -> vec4<f32> {
    if (uniforms.enableSSR == 0u || R.y <= 0.001) {
        return vec4<f32>(0.0);
    }

    let maxSteps = uniforms.ssrStepCount;
    if (maxSteps == 0u) {
        return vec4<f32>(0.0);
    }

    let maxDist = max(1.0, uniforms.ssrMaxDistance);
    let baseStepSize = maxDist / f32(maxSteps);
    let thickness = max(0.05, uniforms.ssrThickness);
    let cameraWorldPos = systemUniforms.camera.cameraPosition;

    var currentWorldPos = startWorldPos + worldNormal * 0.02;
    var hitUV = vec2<f32>(0.0);
    var hitWorldPos = currentWorldPos;
    var hitFound = false;
    var hitStep = 0u;
    var wasInFront = false;
    let invMaxSteps = 1.0 / f32(maxSteps);

    for (var i = 0u; i < maxSteps; i = i + 1u) {
        let stepScale = f32(2u * i + 1u) * invMaxSteps;
        let actualStep = baseStepSize * stepScale;
        let prevWorldPos = currentWorldPos;
        currentWorldPos = currentWorldPos + R * actualStep;

        let currentScreenUV = worldToScreen(currentWorldPos);
        if (currentScreenUV.x < 0.0 || currentScreenUV.x > 1.0 || currentScreenUV.y < 0.0 || currentScreenUV.y > 1.0) {
            break;
        }

        let coord = vec2<i32>(currentScreenUV * systemUniforms.resolution);
        let rawSceneDepth = textureLoad(renderPath1DepthTexture, coord, 0);

        if (rawSceneDepth >= 0.9999) {
            wasInFront = true;
            continue;
        }

        let sampledWorldPos = getWorldPositionFromDepth(currentScreenUV, rawSceneDepth, systemUniforms.projection.inverseProjectionViewMatrix);

        if (sampledWorldPos.y < startWorldPos.y) {
            wasInFront = false;
            continue;
        }

        let prevRayDist = length(prevWorldPos - cameraWorldPos);
        let rayDistanceFromCamera = length(currentWorldPos - cameraWorldPos);
        let surfaceDistanceFromCamera = length(sampledWorldPos - cameraWorldPos);
        let distanceDiff = rayDistanceFromCamera - surfaceDistanceFromCamera;

        if (distanceDiff <= 0.0) {
            wasInFront = true;
            continue;
        }

        let effectiveThickness = thickness + actualStep;
        let crossedFromFront = wasInFront || (prevRayDist <= surfaceDistanceFromCamera);
        wasInFront = false;

        if (crossedFromFront && distanceDiff < effectiveThickness) {
            var minPos = prevWorldPos;
            var maxPos = currentWorldPos;
            var bestUV = currentScreenUV;
            var bestPos = currentWorldPos;

            for (var r = 0u; r < 5u; r = r + 1u) {
                let midPos = (minPos + maxPos) * 0.5;
                let midUV = worldToScreen(midPos);
                if (midUV.x < 0.0 || midUV.x > 1.0 || midUV.y < 0.0 || midUV.y > 1.0) {
                    break;
                }

                let midCoord = vec2<i32>(midUV * systemUniforms.resolution);
                let midRawDepth = textureLoad(renderPath1DepthTexture, midCoord, 0);
                if (midRawDepth >= 0.9999) {
                    minPos = midPos;
                    continue;
                }

                let midSampledPos = getWorldPositionFromDepth(midUV, midRawDepth, systemUniforms.projection.inverseProjectionViewMatrix);
                if (midSampledPos.y < startWorldPos.y) {
                    minPos = midPos;
                    continue;
                }

                let midSurfDist = length(midSampledPos - cameraWorldPos);
                let midRayDist = length(midPos - cameraWorldPos);
                let midDiff = midRayDist - midSurfDist;

                if (midDiff > 0.0 && midDiff < effectiveThickness) {
                    maxPos = midPos;
                    bestUV = midUV;
                    bestPos = midPos;
                } else {
                    minPos = midPos;
                    if (midDiff <= 0.0 && midDiff > -actualStep) {
                        bestUV = midUV;
                        bestPos = midPos;
                    }
                }
            }

            hitUV = bestUV;
            hitWorldPos = bestPos;
            hitFound = true;
            hitStep = i;
            break;
        }
    }

    if (!hitFound) {
        return vec4<f32>(0.0);
    }

    let edge = min(hitUV, vec2<f32>(1.0) - hitUV);
    let edgeFade = smoothstep(0.0, 0.08, min(edge.x, edge.y));

    let finalTravelDist = length(hitWorldPos - startWorldPos);
    let distFade = 1.0 - smoothstep(maxDist * 0.70, maxDist * 0.95, finalTravelDist);

    let stepFade = smoothstep(0.0, 0.08, 1.0 - f32(hitStep) / f32(maxSteps));

    let rayFade = saturate(R.y * 12.0);

    let totalWeight = edgeFade * distFade * stepFade * rayFade;
    if (totalWeight <= 0.001) {
        return vec4<f32>(0.0);
    }

    let maxMip = f32(textureNumLevels(renderPath1ResultTexture) - 1);
    let blurMip = clamp(uniforms.roughness * maxMip, 0.0, maxMip);
    let hitColor = textureSampleLevel(renderPath1ResultTexture, renderPath1ResultTextureSampler, hitUV, blurMip).rgb;

    return vec4<f32>(hitColor, totalWeight);
}

@group(2) @binding(0) var<uniform> uniforms: WaterUniforms;
@group(2) @binding(1) var normalTextureSampler: sampler;
@group(2) @binding(2) var normalTexture: texture_2d<f32>;
#redgpu_if normalDetailTexture
@group(2) @binding(3) var normalDetailTexture: texture_2d<f32>;
#redgpu_endIf
#redgpu_if rippleTexture
@group(2) @binding(4) var rippleTexture: texture_2d<f32>;
#redgpu_endIf

struct InputData {
    @builtin(position) position: vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,
    @location(3) vertexTangent: vec4<f32>,
};

@fragment
fn main(inputData: InputData) -> OutputFragment {
    var output: OutputFragment;
    let preExposure = systemUniforms.preExposure;

    let screenUV = inputData.position.xy / systemUniforms.resolution;
    let pixelCoord = vec2<i32>(inputData.position.xy);
    let cameraNear = systemUniforms.camera.nearClipping;
    let cameraFar = systemUniforms.camera.farClipping;
    let worldPos = inputData.vertexPosition;

    let rawSceneDepth = textureLoad(renderPath1DepthTexture, pixelCoord, 0);
    let linearSceneDepth = getLinearizeDepth(rawSceneDepth, cameraNear, cameraFar);
    let linearWaterDepth = getLinearizeDepth(inputData.position.z, cameraNear, cameraFar);

    let initialGroundWorldPos = getWorldPositionFromDepth(screenUV, rawSceneDepth, systemUniforms.projection.inverseProjectionViewMatrix);
    let initialOpticalDistance = length(initialGroundWorldPos - worldPos);
    let originalSceneColor = textureSampleLevel(renderPath1ResultTexture, renderPath1ResultTextureSampler, screenUV, 0.0).rgb;

    let timeSec = systemUniforms.time.time;
    let toCam = systemUniforms.camera.cameraPosition - worldPos;
    let camDist = length(toCam);
    let V = toCam / max(0.0001, camDist);

    let primaryWindDir = systemUniforms.wind.direction.xz;
    let secondaryWindDir = vec2<f32>(
        primaryWindDir.x * 0.819152 - primaryWindDir.y * 0.573576,
        primaryWindDir.x * 0.573576 + primaryWindDir.y * 0.819152
    );

    let effectiveWindSpeed = select(0.0, systemUniforms.wind.speed, systemUniforms.wind.enabled == 1u);
    let baseScrollSpeed = timeSec * effectiveWindSpeed * uniforms.flowRateScale;
    let baseWorldUV = worldPos.xz * 0.01;
    let waveUV1 = baseWorldUV * uniforms.normalTiling + primaryWindDir * baseScrollSpeed;

    let rawSample1 = textureSample(normalTexture, normalTextureSampler, waveUV1).rgb;
    var rawXY1 = rawSample1.xy * 2.0 - 1.0;
    rawXY1.y = -rawXY1.y;
    if (uniforms.invertNormalY == 1u) {
        rawXY1.y = -rawXY1.y;
    }

    // 원거리 매크로 파동(Distant Normal): -23도 교차 회전 및 비정수 저주파(0.23배) 샘플링으로 중·원거리 격자 타일링 제거
    let macroBaseUV = vec2<f32>(
        baseWorldUV.x * 0.9205049 + baseWorldUV.y * 0.3907311,
        -baseWorldUV.x * 0.3907311 + baseWorldUV.y * 0.9205049
    );
    let macroWindDir = vec2<f32>(
        primaryWindDir.x * 0.9205049 - primaryWindDir.y * 0.3907311,
        primaryWindDir.x * 0.3907311 + primaryWindDir.y * 0.9205049
    );
    let macroWaveUV = macroBaseUV * (uniforms.normalTiling * 0.23) + macroWindDir * (baseScrollSpeed * 0.35);
    let rawMacroSample = textureSample(normalTexture, normalTextureSampler, macroWaveUV).rgb;
    var rawMacroXY = rawMacroSample.xy * 2.0 - 1.0;
    rawMacroXY.y = -rawMacroXY.y;
    if (uniforms.invertNormalY == 1u) {
        rawMacroXY.y = -rawMacroXY.y;
    }

    let macroBlend = mix(0.28, 0.65, smoothstep(8.0, 65.0, camDist));
    let blendedPrimaryXY = mix(rawXY1, rawMacroXY, macroBlend);
    var n1 = blendedPrimaryXY * uniforms.normalScale;
    let z1 = sqrt(max(0.0, 1.0 - dot(n1, n1)));
    var combinedTangentNormal = normalize(vec3<f32>(n1, z1));

    #redgpu_if normalDetailTexture
    {
        // 근거리 디테일 파동: +37도 교차 회전으로 기본 노멀과의 정수배 모아레(Moiré) 간섭 제거 및 원거리 감쇠
        let rotatedDetailBaseUV = vec2<f32>(
            baseWorldUV.x * 0.7986355 - baseWorldUV.y * 0.6018150,
            baseWorldUV.x * 0.6018150 + baseWorldUV.y * 0.7986355
        );
        let waveUV2 = rotatedDetailBaseUV * uniforms.normalDetailTiling + secondaryWindDir * (baseScrollSpeed * 1.6);

        let rawSample2 = textureSample(normalDetailTexture, normalTextureSampler, waveUV2).rgb;
        var rawXY2 = rawSample2.xy * 2.0 - 1.0;
        rawXY2.y = -rawXY2.y;
        if (uniforms.invertNormalDetailY == 1u) {
            rawXY2.y = -rawXY2.y;
        }
        let detailDistFade = 1.0 - smoothstep(18.0, 75.0, camDist) * 0.75;
        var n2 = rawXY2 * (uniforms.normalDetailScale * detailDistFade);
        let z2 = sqrt(max(0.0, 1.0 - dot(n2, n2)));
        let tangentNormal2 = normalize(vec3<f32>(n2, z2));

        combinedTangentNormal = blendRNM(combinedTangentNormal, tangentNormal2);
    }
    #redgpu_endIf

    let distNormalFade = smoothstep(45.0, 160.0, camDist) * 0.65;
    combinedTangentNormal = normalize(mix(combinedTangentNormal, vec3<f32>(0.0, 0.0, 1.0), distNormalFade));

    #redgpu_if rippleTexture
    {
        let simDomainSize = max(1.0, uniforms.rippleDomainSize);
        let simUV = (worldPos.xz - uniforms.rippleDomainCenter) / simDomainSize + 0.5;
        if (all(simUV >= vec2<f32>(0.0)) && all(simUV <= vec2<f32>(1.0))) {
            let simSample = textureSampleLevel(rippleTexture, normalTextureSampler, simUV, 0.0);
            let edgeDist = min(simUV, vec2<f32>(1.0) - simUV);
            let edgeFade = smoothstep(0.0, 0.08, min(edgeDist.x, edgeDist.y));

            let rippleXY = simSample.xy * (uniforms.rippleNormalStrength * edgeFade);
            let rippleFlatten = saturate(length(rippleXY) * 1.8) * 0.72;
            combinedTangentNormal = normalize(mix(combinedTangentNormal, vec3<f32>(0.0, 0.0, 1.0), rippleFlatten));

            let finalRippleNormal = normalize(vec3<f32>(rippleXY, 1.0));
            combinedTangentNormal = blendRNM(combinedTangentNormal, finalRippleNormal);
        }
    }
    #redgpu_endIf

    let baseNormal = normalize(inputData.vertexNormal);
    let tbn = getTBNFromVertexTangent(baseNormal, inputData.vertexTangent);
    let worldNormal = normalize(tbn * combinedTangentNormal);

    let NdotV = clamp(dot(worldNormal, V), 0.001, 1.0);
    let viewFactor = 1.0 / max(0.12, NdotV);
    let pixelFootprint = camDist * 0.0035;
    let adaptiveFadeDist = max(0.001, max(uniforms.depthFadeDistance, pixelFootprint * viewFactor * 3.0));
    let depthFade = smoothstep(0.0, 1.0, clamp(initialOpticalDistance / adaptiveFadeDist, 0.0, 1.0));

    let meshEdge = min(inputData.uv, vec2<f32>(1.0) - inputData.uv);
    let meshEdgeFade = smoothstep(0.0, 0.015, min(meshEdge.x, meshEdge.y));

    let deltaN = worldNormal - baseNormal;
    let viewSpaceDeltaN = (systemUniforms.camera.viewMatrix * vec4<f32>(deltaN, 0.0)).xy;

    let shorelineRefractFade = smoothstep(0.01, 0.35, initialOpticalDistance);

    let opticalDepth = clamp(initialOpticalDistance, 0.0, 2.5);
    let depthFactor = opticalDepth / max(2.0, camDist);
    let snellScale = 0.15 * uniforms.refractionStrength;

    let edgeDist = min(screenUV, vec2<f32>(1.0) - screenUV);
    let screenEdgeFade = smoothstep(0.0, 0.06, min(edgeDist.x, edgeDist.y));

    var rawRefractionOffset = vec2<f32>(viewSpaceDeltaN.x, -viewSpaceDeltaN.y) * (depthFactor * snellScale * shorelineRefractFade * screenEdgeFade);
    let maxOffsetLen = 0.015;
    let offsetLen = length(rawRefractionOffset);
    if (offsetLen > maxOffsetLen) {
        rawRefractionOffset = rawRefractionOffset * (maxOffsetLen / offsetLen);
    }

    let testUV = clamp(screenUV + rawRefractionOffset, vec2<f32>(0.001), vec2<f32>(0.999));
    let rawDistortedDepth = textureLoad(renderPath1DepthTexture, vec2<i32>(testUV * systemUniforms.resolution), 0);
    let linearDistortedDepth = getLinearizeDepth(rawDistortedDepth, cameraNear, cameraFar);
    let bleedWeight = smoothstep(0.0, 0.15, linearDistortedDepth - linearWaterDepth);
    let finalRefractUV = clamp(screenUV + rawRefractionOffset * bleedWeight, vec2<f32>(0.001), vec2<f32>(0.999));

    let rawFinalDepth = textureLoad(renderPath1DepthTexture, vec2<i32>(finalRefractUV * systemUniforms.resolution), 0);
    let refractedGroundWorldPos = getWorldPositionFromDepth(finalRefractUV, rawFinalDepth, systemUniforms.projection.inverseProjectionViewMatrix);
    let effectiveVerticalDepth = max(0.0, worldPos.y - refractedGroundWorldPos.y);
    let effectiveOpticalDistance = length(refractedGroundWorldPos - worldPos);

    let maxSceneMip = f32(textureNumLevels(renderPath1ResultTexture) - 1);
    let maxSafeBlurMip = min(3.0, maxSceneMip);
    let scatterBlur = clamp(effectiveOpticalDistance * 0.02 + uniforms.turbidity * 1.5, 0.0, maxSafeBlurMip);
    let sceneColor = textureSampleLevel(renderPath1ResultTexture, renderPath1ResultTextureSampler, finalRefractUV, scatterBlur).rgb;

    let baseExt = max(0.001, uniforms.extinctionFactor);
    let turbidityCoeff = clamp(uniforms.turbidity, 0.0, 1.0);
    let wavelengthExt = vec3<f32>(
        baseExt * 2.4,
        baseExt * 0.7,
        baseExt * (1.1 + turbidityCoeff * 0.9)
    );
    let extinctionRGB = exp(-effectiveOpticalDistance * wavelengthExt);
    let meanExtinction = dot(extinctionRGB, vec3<f32>(0.299, 0.587, 0.114));

    let depthProgress = clamp(1.0 - meanExtinction, 0.0, 1.0);
    var waterAlbedo = mix(uniforms.baseColor, uniforms.deepColor, depthProgress);

    let fogDensity = turbidityCoeff * 0.85;
    let waterFogFactor = (vec3<f32>(1.0) - extinctionRGB) * fogDensity;
    let waterFogColor = mix(uniforms.baseColor * 0.6, uniforms.deepColor, depthProgress);

    let directGroundTransmittance = extinctionRGB;
    var transmittedSceneColor = sceneColor * directGroundTransmittance + waterFogColor * (waterFogFactor * 0.15);

    var causticIntensity = 0.0;
    if (uniforms.causticsStrength > 0.001) {
        let primarySun = systemUniforms.directionalLights[0];
        let sunDir = -normalize(primarySun.direction);

        let groundDX = dpdx(initialGroundWorldPos);
        let groundDY = dpdy(initialGroundWorldPos);
        let groundNormal = normalize(cross(groundDX, groundDY));
        let groundUpFactor = clamp(abs(groundNormal.y), 0.0, 1.0);
        let wallMask = smoothstep(0.30, 0.70, groundUpFactor);

        let viewParallaxDir = -V.xz;
        let parallaxDist = min(effectiveVerticalDepth * 0.45 / max(0.35, V.y), effectiveVerticalDepth * 1.2);
        let viewParallaxOffset = viewParallaxDir * parallaxDist;
        let lightRayOffset = sunDir.xz * (effectiveVerticalDepth * 0.25);
        let groundSurfacePos = worldPos.xz + viewParallaxOffset + lightRayOffset;

        let invCScale = 1.0 / max(0.01, uniforms.causticsScale);
        let cWorldScale = 0.35 * invCScale;
        let cSpeed = uniforms.causticsSpeed;
        let cUV1 = groundSurfacePos * cWorldScale + primaryWindDir * (baseScrollSpeed * cSpeed);

        let causticMip = clamp((camDist - 30.0) / 40.0, 0.0, 1.2);
        let rawN1 = (textureSampleLevel(normalTexture, normalTextureSampler, cUV1, causticMip).rgb * 2.0 - 1.0).xy;

        var s1: vec2<f32>;
        var s2: vec2<f32>;
        #redgpu_if normalDetailTexture
        {
            let cUV2 = groundSurfacePos * (cWorldScale * 1.8) + secondaryWindDir * (baseScrollSpeed * 1.6 * cSpeed);
            let rawN2 = (textureSampleLevel(normalDetailTexture, normalTextureSampler, cUV2, causticMip).rgb * 2.0 - 1.0).xy;

            let distortUV1 = cUV1 + rawN2 * 0.18;
            let distortUV2 = cUV2 + rawN1 * 0.18;

            s1 = (textureSampleLevel(normalTexture, normalTextureSampler, distortUV1, causticMip).rgb * 2.0 - 1.0).xy;
            s2 = (textureSampleLevel(normalDetailTexture, normalTextureSampler, distortUV2, causticMip).rgb * 2.0 - 1.0).xy;
        }
        #redgpu_else
        {
            let distortUV1 = cUV1 + rawN1.yx * 0.18;
            let distortUV2 = cUV1 * 1.8 - rawN1 * 0.18;

            s1 = (textureSampleLevel(normalTexture, normalTextureSampler, distortUV1, causticMip).rgb * 2.0 - 1.0).xy;
            s2 = (textureSampleLevel(normalTexture, normalTextureSampler, distortUV2, causticMip).rgb * 2.0 - 1.0).xy;
        }
        #redgpu_endIf

        let waveA1 = (s1.x + s1.y) * 5.0;
        let waveA2 = (s2.x - s2.y) * 5.0;
        let waveB1 = (s1.x - s1.y) * 5.0;
        let waveB2 = (s2.x + s2.y) * 5.0;

        let dWave1 = clamp(abs(waveA1 - waveA2), 0.0, 1.0);
        let dWave2 = clamp(abs(waveB1 - waveB2), 0.0, 1.0);
        let crest1 = smoothstep(0.85, 0.0, dWave1);
        let crest2 = smoothstep(0.85, 0.0, dWave2);
        let causticCrest = (crest1 * crest1 + crest2 * crest2) * 0.9;

        let causticsDepthFade = exp(-effectiveVerticalDepth * 0.85) * smoothstep(0.02, 0.25, effectiveVerticalDepth);
        causticIntensity = causticCrest * uniforms.causticsStrength * causticsDepthFade * wallMask;

        let sunFactor = clamp(sunDir.y * 1.5, 0.35, 1.0);
        let causticsColor = primarySun.color * (causticIntensity * sunFactor);

        transmittedSceneColor = transmittedSceneColor + sceneColor * causticsColor;
    }

    let NdotV_pure = clamp(dot(baseNormal, V), 0.001, 1.0);
    let NdotV_wave = clamp(dot(worldNormal, V), 0.001, 1.0);
    let NdotV_effective = clamp(mix(NdotV_pure, NdotV_wave, 0.35), 0.001, 1.0);
    let oneMinusNdotV = 1.0 - NdotV_effective;
    let f90 = max(1.0 - uniforms.roughness, WATER_F0);
    let fresnel = WATER_F0 + (f90 - WATER_F0) * (oneMinusNdotV * oneMinusNdotV * oneMinusNdotV * oneMinusNdotV * oneMinusNdotV);

    let grazingFactor = 1.0 - NdotV_pure;
    let horizonAngleFactor = smoothstep(0.65, 0.90, grazingFactor);
    let distFactor = smoothstep(20.0, 100.0, camDist);
    let taaFactor = horizonAngleFactor * distFactor;

    let effectiveRoughnessIBL = clamp(uniforms.roughness + taaFactor * 0.10, 0.0, 0.25);

    let reflectionNormal = normalize(mix(worldNormal, baseNormal, taaFactor * 0.20));
    let flatR = reflect(-V, baseNormal);
    let rawR = reflect(-V, reflectionNormal);

    let horizonPull = 1.0 - smoothstep(-0.02, 0.18, rawR.y);
    var R = normalize(mix(rawR, flatR, horizonPull));
    R.y = max(R.y, 0.002);

    let u_usePrefilterTexture = systemUniforms.usePrefilterTexture == 1u;
    let u_useSkyAtmosphere = systemUniforms.useSkyAtmosphere == 1u;
    var rawSkyReflection = vec3<f32>(0.0);
    var skyDiffuseIrradiance = vec3<f32>(0.0);

    if (u_usePrefilterTexture) {
        let maxIblMip = f32(textureNumLevels(ibl_prefilterTexture) - 1);
        let maxAllowedIblMip = min(maxIblMip * 0.25, 2.0);
        let iblMipLevel = clamp(effectiveRoughnessIBL * maxIblMip, 0.0, maxAllowedIblMip);
        rawSkyReflection = textureSampleLevel(ibl_prefilterTexture, prefilterTextureSampler, R, iblMipLevel).rgb * preExposure * systemUniforms.iblIntensity;

        skyDiffuseIrradiance = textureSample(ibl_irradianceTexture, prefilterTextureSampler, worldNormal).rgb * preExposure * systemUniforms.iblIntensity;
    }
    if (u_useSkyAtmosphere) {
        let u_atmo = systemUniforms.skyAtmosphere;
        let atmoMipCount = f32(textureNumLevels(skyAtmosphere_skyLightLUTTextureArray) - 1);
        let maxAllowedAtmoMip = min(atmoMipCount * 0.25, 2.0);
        let atmoMipLevel = clamp(effectiveRoughnessIBL * atmoMipCount, 0.0, maxAllowedAtmoMip);
        let atmoColor = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, atmosphereSampler, R, 0, atmoMipLevel).rgb * u_atmo.sunIntensity * preExposure;
        rawSkyReflection = rawSkyReflection + atmoColor;

        let atmoIrradiance = textureSampleLevel(skyAtmosphere_skyLightLUTTextureArray, atmosphereSampler, worldNormal, 1, 3.0).rgb * u_atmo.sunIntensity * preExposure;
        skyDiffuseIrradiance = skyDiffuseIrradiance + atmoIrradiance;
    }

    let ssrWaveNormal = normalize(mix(baseNormal, worldNormal, 0.35));
    let rawSsrR = reflect(-V, ssrWaveNormal);
    let ssrHorizonPull = 1.0 - smoothstep(-0.02, 0.18, rawSsrR.y);
    var ssrR = normalize(mix(rawSsrR, flatR, ssrHorizonPull));
    ssrR.y = max(ssrR.y, 0.002);

    let u_hemiLight = systemUniforms.hemisphereLight;
    let safeHemiIntensity = min(100.0, u_hemiLight.intensity);
    let ambientSkyColor = systemUniforms.ambientLight.color * (min(100.0, systemUniforms.ambientLight.intensity) * preExposure * 0.75)
        + getHemisphereLightColor(u_hemiLight, worldNormal) * (safeHemiIntensity * preExposure * 0.75);
    let safeSkyReflection = max(rawSkyReflection, ambientSkyColor);

    let ssrResult = calculateWaterSSR(worldPos, ssrWaveNormal, ssrR);
    let blendedSkyReflection = mix(safeSkyReflection, ssrResult.rgb, ssrResult.a);
    let skyReflectionColor = blendedSkyReflection * uniforms.specularFactor;

    var directSpecularColor = vec3<f32>(0.0);
    var directWaterScattering = vec3<f32>(0.0);
    let u_directionalLightCount = systemUniforms.directionalLightCount;
    let u_directionalLights = systemUniforms.directionalLights;

    let N = worldNormal;
    let effectiveRoughness = clamp(sqrt(uniforms.roughness * uniforms.roughness + 0.003), 0.06, 1.0);
    let pbrRoughness = clamp(uniforms.roughness + 0.08, 0.05, 0.60);
    let waveRoughness = clamp(uniforms.roughness + 0.18, 0.12, 0.40);
    let depthScatterWeight = depthProgress * depthProgress;
    let scatteringAlbedo = 0.26 + turbidityCoeff * 0.20;

    for (var i = 0u; i < u_directionalLightCount; i = i + 1u) {
        let light = u_directionalLights[i];
        let L = -normalize(light.direction);
        let NdotL = max(dot(N, L), 0.0);
        let finalLightColor = light.color * light.intensity * preExposure;

        if (NdotL > 0.0) {
            let H = normalize(L + V);
            let NdotH = max(dot(N, H), 0.0);
            let VdotH = max(dot(V, H), 0.0);
            let F = getSpecularFresnel(VdotH, WATER_F0);

            let glitterSpecular = getSpecularNDF(NdotH, effectiveRoughness) * getSpecularVisibility(NdotV_effective, NdotL, effectiveRoughness);
            let pbrSpecular = getSpecularNDF(NdotH, pbrRoughness) * getSpecularVisibility(NdotV_effective, NdotL, pbrRoughness);
            let waveSpecular = getSpecularNDF(NdotH, waveRoughness) * getSpecularVisibility(NdotV_effective, NdotL, waveRoughness);

            let combinedSpec = (glitterSpecular * 0.58 + pbrSpecular * 0.34 + waveSpecular * 0.08) * F * uniforms.specularFactor;
            directSpecularColor = directSpecularColor + finalLightColor * (combinedSpec * NdotL);
        }

        let cosThetaI = max(L.y, 0.0);
        let sin2ThetaT = (1.0 - cosThetaI * cosThetaI) * (1.0 / (1.333 * 1.333));
        let cosThetaT = sqrt(max(0.001, 1.0 - sin2ThetaT));
        let sunTransmittance = max(0.0, 1.0 - getSpecularFresnel(NdotL, WATER_F0));

        let volumeInScattering = finalLightColor * (sunTransmittance * cosThetaT * depthScatterWeight * scatteringAlbedo);

        let VdotL = dot(V, L);
        let lowSunFactor = clamp(1.0 - max(L.y, 0.0), 0.0, 1.0);
        let forwardScatter = max(0.0, -VdotL);
        let waveTranslucency = (forwardScatter * forwardScatter * forwardScatter) * (1.0 - NdotL * 0.5) * depthScatterWeight;
        let subsurfaceScattering = finalLightColor * (waveTranslucency * lowSunFactor * sunTransmittance * (scatteringAlbedo * 0.8));

        directWaterScattering = directWaterScattering + (volumeInScattering + subsurfaceScattering) * waterAlbedo;
    }

    let diffuseFresnel = WATER_F0 + (1.0 - WATER_F0) * 0.06;
    let skyTransmittance = max(0.0, 1.0 - diffuseFresnel);
    let skyVolumeScatter = skyDiffuseIrradiance * skyTransmittance * waterAlbedo * (depthScatterWeight * scatteringAlbedo * 0.15);

    let safeAmbientIntensity = min(100.0, systemUniforms.ambientLight.intensity);
    let baseAmbient = systemUniforms.ambientLight.color * (safeAmbientIntensity * preExposure)
        + getHemisphereLightColor(u_hemiLight, N) * (safeHemiIntensity * preExposure);
    let ambientInScattering = baseAmbient * waterAlbedo * (depthScatterWeight * scatteringAlbedo * 0.03);
    let waterScattering = directWaterScattering * 0.5 + ambientInScattering + skyVolumeScatter;

    let depthMirrorFactor = depthProgress * 0.40;
    let effectiveReflectionFresnel = clamp(max(fresnel, max(ssrResult.a * 0.55, depthMirrorFactor)), 0.0, 1.0);

    let totalTransmittedLight = (transmittedSceneColor + waterScattering) * (1.0 - effectiveReflectionFresnel);

    let reflectionShorelineFade = smoothstep(0.0, 1.0, clamp(initialOpticalDistance / (adaptiveFadeDist * 1.5), 0.0, 1.0));
    let totalReflectedLight = (skyReflectionColor * effectiveReflectionFresnel + directSpecularColor) * reflectionShorelineFade;

    let fullWaterColor = totalTransmittedLight + totalReflectedLight;

    let softDepthFade = depthFade * meshEdgeFade * uniforms.opacity;
    let finalRgb = mix(originalSceneColor, fullWaterColor, softDepthFade);

    let maxDepth = max(0.001, uniforms.debugMaxDepth);

    switch (uniforms.debugMode) {
        case 15u: {
            output.color = vec4<f32>(ssrResult.rgb * ssrResult.a, 1.0);
        }
        case 14u: {
            output.color = vec4<f32>(vec3<f32>(causticIntensity), 1.0);
        }
        case 13u: {
            output.color = vec4<f32>(directSpecularColor, 1.0);
        }
        case 12u: {
            output.color = vec4<f32>(skyReflectionColor, 1.0);
        }
        case 11u: {
            output.color = vec4<f32>(vec3<f32>(fresnel), 1.0);
        }
        case 10u: {
            let actualOffset = finalRefractUV - screenUV;
            output.color = vec4<f32>(actualOffset * 50.0 + 0.5, 0.0, 1.0);
        }
        case 9u: {
            output.color = vec4<f32>(worldNormal * 0.5 + 0.5, 1.0);
        }
        case 8u: {
            output.color = vec4<f32>(waterAlbedo, 1.0);
        }
        case 7u: {
            output.color = vec4<f32>(vec3<f32>(1.0) - extinctionRGB, 1.0);
        }
        case 6u: {
            output.color = vec4<f32>(originalSceneColor, 1.0);
        }
        case 5u: {
            output.color = vec4<f32>(vec3<f32>(depthFade), 1.0);
        }
        case 4u: {
            let mask = clamp(effectiveVerticalDepth / maxDepth, 0.0, 1.0);
            output.color = vec4<f32>(vec3<f32>(mask), 1.0);
        }
        case 3u: {
            let waterZ = clamp(linearWaterDepth / maxDepth, 0.0, 1.0);
            output.color = vec4<f32>(vec3<f32>(waterZ), 1.0);
        }
        case 2u: {
            let sceneZ = clamp(linearSceneDepth / maxDepth, 0.0, 1.0);
            output.color = vec4<f32>(vec3<f32>(sceneZ), 1.0);
        }
        case 1u: {
            output.color = vec4<f32>(vec3<f32>(rawSceneDepth), 1.0);
        }
        default: {
            output.color = vec4<f32>(finalRgb, 1.0);
        }
    }

    output.gBufferNormal = vec4<f32>(worldNormal, 1.0);

    let currClip = systemUniforms.projection.noneJitterProjectionViewMatrix * vec4<f32>(worldPos, 1.0);
    let prevClip = systemUniforms.projection.prevNoneJitterProjectionViewMatrix * vec4<f32>(worldPos, 1.0);
    let cameraMotion = getMotionVector(currClip, prevClip);

    output.gBufferMotionVector = cameraMotion;

    return output;
}
