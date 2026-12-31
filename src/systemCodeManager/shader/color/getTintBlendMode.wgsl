#redgpu_include math.EPSILON
#redgpu_include color.linearToSrgbVec3
#redgpu_include color.srgbToLinearVec3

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

fn tintColorDodgeChannel(cb: f32, cs: f32) -> f32 {
    if (cb <= 0.0) {
        return 0.0;
    }
    if (cs >= 1.0) {
        return 1.0;
    }
    return min(1.0, cb / max(1.0 - cs, EPSILON));
}

fn tintColorBurnChannel(cb: f32, cs: f32) -> f32 {
    if (cb >= 1.0) {
        return 1.0;
    }
    if (cs <= 0.0) {
        return 0.0;
    }
    return 1.0 - min(1.0, (1.0 - cb) / max(cs, EPSILON));
}

fn tintVividLightChannel(cb: f32, cs: f32) -> f32 {
    if (cs <= 0.5) {
        return tintColorBurnChannel(cb, 2.0 * cs);
    }
    return tintColorDodgeChannel(cb, 2.0 * cs - 1.0);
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
 * [KO] 베이스 색상에 틴트(Tint) 색상을 sRGB 기준 W3C/Photoshop 수식으로 합성하고 Linear 색공간으로 복원합니다.
 * [EN] Blends the base color with a tint color in sRGB space using W3C/Photoshop formulas and converts back to Linear space.
 *
 * @param baseColor [KO] 원본 색상 (Linear RGBA) [EN] Base color (Linear RGBA)
 * @param tintBlendMode [KO] 블렌딩 모드 인덱스 (0: NORMAL, 1: MULTIPLY, ... 22: NEGATION) [EN] Blending mode index (0: NORMAL, 1: MULTIPLY, ... 22: NEGATION)
 * @param tint [KO] 합성할 틴트 색상 (Linear RGB + `tint.a` 강도) [EN] Tint color to blend (Linear RGB + `tint.a` strength)
 * @returns [KO] 합성된 최종 색상 (Linear RGBA, `baseColor.a` 및 3D HDR 초과분 보존) [EN] Final blended color (Linear RGBA, preserving `baseColor.a` and 3D HDR headroom)
 */
fn getTintBlendMode(baseColor: vec4<f32>, tintBlendMode: u32, tint: vec4<f32>) -> vec4<f32> {
    let tintStrength = saturate(tint.a);
    if (tintStrength <= 0.0) {
        return baseColor;
    }

    let baseLinear = max(baseColor.rgb, vec3<f32>(0.0));
    let hdrExcess = max(baseLinear - vec3<f32>(1.0), vec3<f32>(0.0));
    let baseSrgb = linearToSrgbVec3(saturate(baseLinear));
    let tintSrgb = linearToSrgbVec3(saturate(tint.rgb));
    var tintedSrgb: vec3<f32> = baseSrgb;

    switch (tintBlendMode) {
        case 0u: { // NORMAL
            tintedSrgb = tintSrgb;
        }
        case 1u: { // MULTIPLY
            tintedSrgb = baseSrgb * tintSrgb;
        }
        case 2u: { // LIGHTEN
            tintedSrgb = max(baseSrgb, tintSrgb);
        }
        case 3u: { // SCREEN
            tintedSrgb = 1.0 - (1.0 - baseSrgb) * (1.0 - tintSrgb);
        }
        case 4u: { // LINEAR_DODGE
            tintedSrgb = saturate(baseSrgb + tintSrgb);
        }
        case 5u: { // SUBTRACT
            tintedSrgb = saturate(baseSrgb - tintSrgb);
        }
        case 6u: { // DARKEN
            tintedSrgb = min(baseSrgb, tintSrgb);
        }
        case 7u: { // OVERLAY
            let low = 2.0 * baseSrgb * tintSrgb;
            let high = 1.0 - 2.0 * (1.0 - baseSrgb) * (1.0 - tintSrgb);
            tintedSrgb = select(high, low, baseSrgb <= vec3<f32>(0.5));
        }
        case 8u: { // COLOR_DODGE
            tintedSrgb = vec3<f32>(
                tintColorDodgeChannel(baseSrgb.r, tintSrgb.r),
                tintColorDodgeChannel(baseSrgb.g, tintSrgb.g),
                tintColorDodgeChannel(baseSrgb.b, tintSrgb.b)
            );
        }
        case 9u: { // COLOR_BURN
            tintedSrgb = vec3<f32>(
                tintColorBurnChannel(baseSrgb.r, tintSrgb.r),
                tintColorBurnChannel(baseSrgb.g, tintSrgb.g),
                tintColorBurnChannel(baseSrgb.b, tintSrgb.b)
            );
        }
        case 10u: { // HARD_LIGHT
            let low = 2.0 * baseSrgb * tintSrgb;
            let high = 1.0 - 2.0 * (1.0 - baseSrgb) * (1.0 - tintSrgb);
            tintedSrgb = select(high, low, tintSrgb <= vec3<f32>(0.5));
        }
        case 11u: { // SOFT_LIGHT
            tintedSrgb = vec3<f32>(
                tintSoftLightChannel(baseSrgb.r, tintSrgb.r),
                tintSoftLightChannel(baseSrgb.g, tintSrgb.g),
                tintSoftLightChannel(baseSrgb.b, tintSrgb.b)
            );
        }
        case 12u: { // DIFFERENCE
            tintedSrgb = abs(baseSrgb - tintSrgb);
        }
        case 13u: { // EXCLUSION
            tintedSrgb = baseSrgb + tintSrgb - 2.0 * baseSrgb * tintSrgb;
        }
        case 14u: { // DIVIDE
            tintedSrgb = saturate(baseSrgb / max(tintSrgb, vec3<f32>(EPSILON)));
        }
        case 15u: { // VIVID_LIGHT
            tintedSrgb = vec3<f32>(
                tintVividLightChannel(baseSrgb.r, tintSrgb.r),
                tintVividLightChannel(baseSrgb.g, tintSrgb.g),
                tintVividLightChannel(baseSrgb.b, tintSrgb.b)
            );
        }
        case 16u: { // LINEAR_BURN
            tintedSrgb = saturate(baseSrgb + tintSrgb - vec3<f32>(1.0));
        }
        case 17u: { // PIN_LIGHT
            tintedSrgb = select(
                max(baseSrgb, 2.0 * tintSrgb - vec3<f32>(1.0)),
                min(baseSrgb, 2.0 * tintSrgb),
                tintSrgb < vec3<f32>(0.5)
            );
        }
        case 18u: { // SATURATION
            tintedSrgb = tintSetLum(tintSetSat(baseSrgb, tintSat(tintSrgb)), tintLum(baseSrgb));
        }
        case 19u: { // HUE
            tintedSrgb = tintSetLum(tintSetSat(tintSrgb, tintSat(baseSrgb)), tintLum(baseSrgb));
        }
        case 20u: { // LUMINOSITY
            tintedSrgb = tintSetLum(baseSrgb, tintLum(tintSrgb));
        }
        case 21u: { // COLOR
            tintedSrgb = tintSetLum(tintSrgb, tintLum(baseSrgb));
        }
        case 22u: { // NEGATION
            tintedSrgb = 1.0 - abs(1.0 - baseSrgb - tintSrgb);
        }
        default: {
            tintedSrgb = baseSrgb;
        }
    }

    let mixedSrgb = mix(baseSrgb, saturate(tintedSrgb), tintStrength);
    let ldrResult = srgbToLinearVec3(saturate(mixedSrgb));
    let hdrTintWeight = select(
        mix(vec3<f32>(1.0), saturate(tint.rgb), tintStrength),
        vec3<f32>(1.0 - tintStrength),
        tintBlendMode == 0u
    );
    return vec4<f32>(ldrResult + hdrExcess * hdrTintWeight, baseColor.a);
}
