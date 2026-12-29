const LOCAL_SHADOW_POISSON_9: array<vec2<f32>, 9> = array<vec2<f32>, 9>(
    vec2<f32>( 0.000000,  0.000000),
    vec2<f32>(-0.326212, -0.405805),
    vec2<f32>(-0.840144, -0.073580),
    vec2<f32>(-0.695914,  0.457137),
    vec2<f32>(-0.203345,  0.620716),
    vec2<f32>( 0.962340, -0.194983),
    vec2<f32>( 0.473434, -0.480026),
    vec2<f32>( 0.519456,  0.767022),
    vec2<f32>( 0.185461, -0.893124)
);

/**
 * [KO] Shadow Atlas에서 로컬 광원(`SpotLight` · `PointLight`)의 그림자 가시성(`0.0` = 완전 그림자, `1.0` = 완전 조명)을 IGN 회전 9-Tap Poisson Disk PCF로 샘플링합니다.
 * [EN] Samples local light (`SpotLight` / `PointLight`) shadow visibility (`0.0` = fully shadowed, `1.0` = fully lit) from the Shadow Atlas using IGN-rotated 9-tap Poisson Disk PCF.
 */
fn getLocalShadowVisibility(
    worldPos: vec3<f32>,
    normal: vec3<f32>,
    lightDir: vec3<f32>,
    lightPos: vec3<f32>,
    isSpotLight: f32,
    shadowIndex: f32,
    shadowBias: f32,
    screenPos: vec2<f32>
) -> f32 {
    if (shadowIndex < 0.0) {
        return 1.0;
    }

    let nDotL = max(dot(normal, lightDir), 0.0);
    let slopeFactor = saturate(1.0 - nDotL);
    let offsetPos = worldPos + normal * (0.01 + 0.03 * slopeFactor);

    var entryIndex: u32 = u32(shadowIndex);
    if (isSpotLight <= 0.5) {
        let v = offsetPos - lightPos;
        let av = abs(v);
        var faceIdx: u32 = 0u;
        if (av.x >= av.y && av.x >= av.z) {
            faceIdx = select(1u, 0u, v.x >= 0.0);
        } else if (av.y >= av.x && av.y >= av.z) {
            faceIdx = select(3u, 2u, v.y >= 0.0);
        } else {
            faceIdx = select(5u, 4u, v.z >= 0.0);
        }
        entryIndex = entryIndex + faceIdx;
    }

    let entry = localShadowData[entryIndex];
    let clipPos = entry.viewProjectionMatrix * vec4<f32>(offsetPos, 1.0);
    if (clipPos.w <= 0.0) {
        return 1.0;
    }

    let ndc = clipPos.xyz / clipPos.w;
    if (ndc.z <= 0.0 || ndc.z >= 1.0) {
        return 1.0;
    }

    let localUV = vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
    if (localUV.x < 0.0 || localUV.x > 1.0 || localUV.y < 0.0 || localUV.y > 1.0) {
        return 1.0;
    }

    let atlasDims = vec2<f32>(textureDimensions(localShadowAtlasTexture));
    let invAtlasDims = 1.0 / max(atlasDims, vec2<f32>(1.0));
    let halfTexel = invAtlasDims * 0.5;
    let uvMin = entry.atlasRect.xy + halfTexel;
    let uvMax = entry.atlasRect.xy + entry.atlasRect.zw - halfTexel;
    let baseUV = clamp(entry.atlasRect.xy + localUV * entry.atlasRect.zw, uvMin, uvMax);

    let compareDepth = saturate(ndc.z - shadowBias * (1.0 + slopeFactor * 2.0));

    let ign = fract(52.9829189 * fract(dot(screenPos, vec2<f32>(0.06711056, 0.00583715))));
    let rotAngle = ign * 6.2831853;
    let sinA = sin(rotAngle);
    let cosA = cos(rotAngle);
    let filterRadius = invAtlasDims * 2.25;

    var vis: f32 = 0.0;
    for (var tap: u32 = 0u; tap < 9u; tap = tap + 1u) {
        let p = LOCAL_SHADOW_POISSON_9[tap];
        let rotated = vec2<f32>(
            p.x * cosA - p.y * sinA,
            p.x * sinA + p.y * cosA
        );
        let sampleUV = clamp(baseUV + rotated * filterRadius, uvMin, uvMax);
        vis += textureSampleCompareLevel(localShadowAtlasTexture, directionalShadowMapSampler, sampleUV, compareDepth);
    }
    return vis * (1.0 / 9.0);
}
