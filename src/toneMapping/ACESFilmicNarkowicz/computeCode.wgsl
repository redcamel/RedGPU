{
    let inputColor = textureLoad(sourceTexture, index, 0);
    if (all(inputColor == vec4<f32>(0.0))) {
        discard;
    }

    let alpha = saturate(inputColor.a);
    let hasAlpha = alpha > 0.0001;
    let straightLinear = select(inputColor.rgb, inputColor.rgb / max(alpha, 1e-6), hasAlpha);
    let toneMappedColor = acesFilmicNarkowiczToneMapping(straightLinear);

    let finalSRGB = getFinalSRGB(toneMappedColor, uniforms.contrast, uniforms.brightness);
    let outRGB = select(finalSRGB, finalSRGB * alpha, hasAlpha);
    return vec4<f32>(outRGB, alpha);
}
