/**
 * [KO] W3C Compositing and Blending Level 1 표준 수식에 따라 2D 배경 스냅샷과 소스 색상을 합성합니다.
 * [EN] Composites a 2D source color with the backdrop snapshot texture using W3C Compositing and Blending Level 1 formulas.
 */

fn w3cBlendChannelSoftLight(cb: f32, cs: f32) -> f32 {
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

fn w3cBlendChannelColorDodge(cb: f32, cs: f32) -> f32 {
    if (cb <= 0.0) {
        return 0.0;
    }
    if (cs >= 1.0) {
        return 1.0;
    }
    return min(1.0, cb / max(1.0 - cs, 1e-6));
}

fn w3cBlendChannelColorBurn(cb: f32, cs: f32) -> f32 {
    if (cb >= 1.0) {
        return 1.0;
    }
    if (cs <= 0.0) {
        return 0.0;
    }
    return 1.0 - min(1.0, (1.0 - cb) / max(cs, 1e-6));
}

fn w3cLum(c: vec3<f32>) -> f32 {
    return 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
}

fn w3cSat(c: vec3<f32>) -> f32 {
    return max(c.r, max(c.g, c.b)) - min(c.r, min(c.g, c.b));
}

fn w3cClipColor(c: vec3<f32>) -> vec3<f32> {
    let l = w3cLum(c);
    let n = min(c.r, min(c.g, c.b));
    let x = max(c.r, max(c.g, c.b));
    var outColor = c;
    if (n < 0.0) {
        outColor = vec3<f32>(l) + (((outColor - vec3<f32>(l)) * l) / max(l - n, 1e-6));
    }
    if (x > 1.0) {
        outColor = vec3<f32>(l) + (((outColor - vec3<f32>(l)) * (1.0 - l)) / max(x - l, 1e-6));
    }
    return saturate(outColor);
}

fn w3cSetLum(c: vec3<f32>, l: f32) -> vec3<f32> {
    let d = l - w3cLum(c);
    return w3cClipColor(c + vec3<f32>(d));
}

fn w3cSetSat(c: vec3<f32>, s: f32) -> vec3<f32> {
    let cMin = min(c.r, min(c.g, c.b));
    let cMax = max(c.r, max(c.g, c.b));
    let delta = cMax - cMin;
    if (delta <= 1e-6) {
        return vec3<f32>(0.0);
    }
    return (c - vec3<f32>(cMin)) * (s / delta);
}

fn w3cLinearToSrgb(c: vec3<f32>) -> vec3<f32> {
    let clamped = saturate(c);
    let low = clamped * 12.92;
    let high = 1.055 * pow(clamped, vec3<f32>(1.0 / 2.4)) - 0.055;
    return select(high, low, clamped <= vec3<f32>(0.0031308));
}

fn w3cSrgbToLinear(c: vec3<f32>) -> vec3<f32> {
    let clamped = saturate(c);
    let low = clamped / 12.92;
    let high = pow((clamped + 0.055) / 1.055, vec3<f32>(2.4));
    return select(high, low, clamped <= vec3<f32>(0.04045));
}

fn getW3CBlendMode(
    srcColor: vec4<f32>,
    backdropTexture: texture_2d<f32>,
    pixelCoord: vec2<i32>,
    blendModeId: u32,
    isLinearTarget: u32
) -> vec4<f32> {
    let dims = vec2<i32>(textureDimensions(backdropTexture, 0));
    let clampedCoord = clamp(pixelCoord, vec2<i32>(0), max(dims - vec2<i32>(1), vec2<i32>(0)));
    let dstRaw = textureLoad(backdropTexture, clampedCoord, 0);

    let srcA = saturate(srcColor.a);
    let dstA = saturate(dstRaw.a);
    let outA = srcA + dstA * (1.0 - srcA);
    if (outA <= 0.0001) {
        return vec4<f32>(0.0);
    }

    let dstStraightRaw = select(
        vec3<f32>(0.0),
        saturate(dstRaw.rgb / max(dstA, 1e-6)),
        dstA > 0.0001
    );
    let srcStraightRaw = saturate(srcColor.rgb);

    let srcSrgb = select(srcStraightRaw, w3cLinearToSrgb(srcStraightRaw), isLinearTarget == 1u);
    let dstSrgb = select(dstStraightRaw, w3cLinearToSrgb(dstStraightRaw), isLinearTarget == 1u);

    var blended = srcSrgb;
    switch (blendModeId) {
        case 1u: {
            // MULTIPLY
            blended = dstSrgb * srcSrgb;
        }
        case 2u: {
            // LIGHTEN
            blended = max(dstSrgb, srcSrgb);
        }
        case 3u: {
            // SCREEN
            blended = dstSrgb + srcSrgb - dstSrgb * srcSrgb;
        }
        case 6u: {
            // DIFFERENCE
            blended = abs(dstSrgb - srcSrgb);
        }
        case 7u: {
            // EXCLUSION
            blended = dstSrgb + srcSrgb - 2.0 * dstSrgb * srcSrgb;
        }
        case 8u: {
            // DARKEN
            blended = min(dstSrgb, srcSrgb);
        }
        case 9u: {
            // OVERLAY
            let low = 2.0 * dstSrgb * srcSrgb;
            let high = 1.0 - 2.0 * (1.0 - dstSrgb) * (1.0 - srcSrgb);
            blended = select(high, low, dstSrgb <= vec3<f32>(0.5));
        }
        case 10u: {
            // HARD_LIGHT
            let low = 2.0 * dstSrgb * srcSrgb;
            let high = 1.0 - 2.0 * (1.0 - dstSrgb) * (1.0 - srcSrgb);
            blended = select(high, low, srcSrgb <= vec3<f32>(0.5));
        }
        case 11u: {
            // SOFT_LIGHT
            blended = vec3<f32>(
                w3cBlendChannelSoftLight(dstSrgb.r, srcSrgb.r),
                w3cBlendChannelSoftLight(dstSrgb.g, srcSrgb.g),
                w3cBlendChannelSoftLight(dstSrgb.b, srcSrgb.b)
            );
        }
        case 12u: {
            // COLOR_DODGE
            blended = vec3<f32>(
                w3cBlendChannelColorDodge(dstSrgb.r, srcSrgb.r),
                w3cBlendChannelColorDodge(dstSrgb.g, srcSrgb.g),
                w3cBlendChannelColorDodge(dstSrgb.b, srcSrgb.b)
            );
        }
        case 13u: {
            // COLOR_BURN
            blended = vec3<f32>(
                w3cBlendChannelColorBurn(dstSrgb.r, srcSrgb.r),
                w3cBlendChannelColorBurn(dstSrgb.g, srcSrgb.g),
                w3cBlendChannelColorBurn(dstSrgb.b, srcSrgb.b)
            );
        }
        case 14u: {
            // HUE
            blended = w3cSetLum(w3cSetSat(srcSrgb, w3cSat(dstSrgb)), w3cLum(dstSrgb));
        }
        case 15u: {
            // SATURATION
            blended = w3cSetLum(w3cSetSat(dstSrgb, w3cSat(srcSrgb)), w3cLum(dstSrgb));
        }
        case 16u: {
            // COLOR
            blended = w3cSetLum(srcSrgb, w3cLum(dstSrgb));
        }
        case 17u: {
            // LUMINOSITY
            blended = w3cSetLum(dstSrgb, w3cLum(srcSrgb));
        }
        default: {
            blended = srcSrgb;
        }
    }

    let outPremulSrgb = (1.0 - srcA) * dstA * dstSrgb + srcA * ((1.0 - dstA) * srcSrgb + dstA * blended);
    let outStraightSrgb = saturate(outPremulSrgb / max(outA, 1e-6));
    let outRgb = select(
        outStraightSrgb * outA,
        w3cSrgbToLinear(outStraightSrgb) * outA,
        isLinearTarget == 1u
    );
    return vec4<f32>(outRgb, outA);
}
