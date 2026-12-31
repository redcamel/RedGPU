#redgpu_include math.EPSILON

fn tintSoftLightChannel(cb: f32, cs: f32) -> f32 {
    if (cs <= 0.5) {
        return cb - (1.0 - 2.0 * cs) * cb * (1.0 - cb);
    }
    let d = select(
        sqrt(max(cb, 0.0)),
        ((16.0 * cb - 12.0) * cb + 4.0) * cb,
        cb <= 0.25
    );
    return cb + (2.0 * cs - 1.0) * (d - cb);
}

fn tintLum(c: vec3<f32>) -> f32 {
    return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
}

fn tintSat(c: vec3<f32>) -> f32 {
    return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
}

fn tintClipColor(c: vec3<f32>) -> vec3<f32> {
    let l = tintLum(c);
    let n = min(c.r, min(c.g, c.b));
    let x = max(c.r, max(c.g, c.b));
    var outColor = c;
    if (n < 0.0) {
        outColor = vec3<f32>(l) + (((outColor - vec3<f32>(l)) * l) / max(l - n, EPSILON));
    }
    if (x > 1.0) {
        outColor = vec3<f32>(l) + (((outColor - vec3<f32>(l)) * (1.0 - l)) / max(x - l, EPSILON));
    }
    return saturate(outColor);
}

fn tintSetLum(c: vec3<f32>, l: f32) -> vec3<f32> {
    let d = l - tintLum(c);
    return tintClipColor(c + vec3<f32>(d));
}

fn tintSetSat(c: vec3<f32>, s: f32) -> vec3<f32> {
    let cMin = min(c.r, min(c.g, c.b));
    let cMax = max(c.r, max(c.g, c.b));
    let delta = cMax - cMin;
    if (delta <= EPSILON) {
        return vec3<f32>(0.0);
    }
    return (c - vec3<f32>(cMin)) * (s / delta);
}

/**
 * [KO] 베이스 색상에 틴트(Tint) 색상을 지정된 블렌딩 모드로 합성합니다.
 * [EN] Blends the base color with a tint color using the specified blending mode.
 *
 * @param baseColor [KO] 원본 색상 (RGBA) [EN] Base color (RGBA)
 * @param tintBlendMode [KO] 블렌딩 모드 인덱스 (0: NORMAL, 1: MULTIPLY, ... 22: NEGATION) [EN] Blending mode index (0: NORMAL, 1: MULTIPLY, ... 22: NEGATION)
 * @param tint [KO] 합성할 틴트 색상 (RGBA, `tint.a`는 틴트 합성 강도) [EN] Tint color to blend (RGBA, `tint.a` controls blend strength)
 * @returns [KO] 합성된 최종 색상 (RGBA, `baseColor.a` 보존) [EN] Final blended color (RGBA, preserving `baseColor.a`)
 */
fn getTintBlendMode(baseColor: vec4<f32>, tintBlendMode: u32, tint: vec4<f32>) -> vec4<f32> {
    let base01 = saturate(baseColor.rgb);
    let tint01 = saturate(tint.rgb);
    var tintedColor: vec3<f32> = baseColor.rgb;

    switch (tintBlendMode) {
        case 0u: { // NORMAL
            tintedColor = tint.rgb;
        }
        case 1u: { // MULTIPLY
            tintedColor = baseColor.rgb * tint.rgb;
        }
        case 2u: { // LIGHTEN
            tintedColor = max(baseColor.rgb, tint.rgb);
        }
        case 3u: { // SCREEN
            tintedColor = 1.0 - (1.0 - base01) * (1.0 - tint01);
        }
        case 4u: { // LINEAR_DODGE
            tintedColor = saturate(baseColor.rgb + tint.rgb);
        }
        case 5u: { // SUBTRACT
            tintedColor = saturate(baseColor.rgb - tint.rgb);
        }
        case 6u: { // DARKEN
            tintedColor = min(baseColor.rgb, tint.rgb);
        }
        case 7u: { // OVERLAY
            let low = 2.0 * base01 * tint01;
            let high = 1.0 - 2.0 * (1.0 - base01) * (1.0 - tint01);
            tintedColor = select(high, low, base01 <= vec3<f32>(0.5));
        }
        case 8u: { // COLOR_DODGE
            tintedColor = saturate(base01 / max(1.0 - tint01, vec3<f32>(EPSILON)));
        }
        case 9u: { // COLOR_BURN
            tintedColor = 1.0 - saturate((1.0 - base01) / max(tint01, vec3<f32>(EPSILON)));
        }
        case 10u: { // HARD_LIGHT
            let low = 2.0 * base01 * tint01;
            let high = 1.0 - 2.0 * (1.0 - base01) * (1.0 - tint01);
            tintedColor = select(high, low, tint01 <= vec3<f32>(0.5));
        }
        case 11u: { // SOFT_LIGHT
            tintedColor = vec3<f32>(
                tintSoftLightChannel(base01.r, tint01.r),
                tintSoftLightChannel(base01.g, tint01.g),
                tintSoftLightChannel(base01.b, tint01.b)
            );
        }
        case 12u: { // DIFFERENCE
            tintedColor = abs(baseColor.rgb - tint.rgb);
        }
        case 13u: { // EXCLUSION
            tintedColor = base01 + tint01 - 2.0 * base01 * tint01;
        }
        case 14u: { // DIVIDE
            tintedColor = saturate(baseColor.rgb / max(tint.rgb, vec3<f32>(EPSILON)));
        }
        case 15u: { // VIVID_LIGHT
            let burn = 1.0 - saturate((1.0 - base01) / max(2.0 * tint01, vec3<f32>(EPSILON)));
            let dodge = saturate(base01 / max(2.0 * (1.0 - tint01), vec3<f32>(EPSILON)));
            tintedColor = select(dodge, burn, tint01 < vec3<f32>(0.5));
        }
        case 16u: { // LINEAR_BURN
            tintedColor = saturate(baseColor.rgb + tint.rgb - vec3<f32>(1.0));
        }
        case 17u: { // PIN_LIGHT
            tintedColor = select(
                max(base01, 2.0 * tint01 - vec3<f32>(1.0)),
                min(base01, 2.0 * tint01),
                tint01 < vec3<f32>(0.5)
            );
        }
        case 18u: { // SATURATION
            tintedColor = tintSetLum(tintSetSat(base01, tintSat(tint01)), tintLum(base01));
        }
        case 19u: { // HUE
            tintedColor = tintSetLum(tintSetSat(tint01, tintSat(base01)), tintLum(base01));
        }
        case 20u: { // LUMINOSITY
            tintedColor = tintSetLum(base01, tintLum(tint01));
        }
        case 21u: { // COLOR
            tintedColor = tintSetLum(tint01, tintLum(base01));
        }
        case 22u: { // NEGATION
            tintedColor = 1.0 - abs(1.0 - base01 - tint01);
        }
        default: {
            tintedColor = baseColor.rgb;
        }
    }

    return vec4<f32>(mix(baseColor.rgb, tintedColor, saturate(tint.a)), baseColor.a);
}
