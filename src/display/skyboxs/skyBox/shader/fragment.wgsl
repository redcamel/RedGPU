#redgpu_include SYSTEM_UNIFORM
#redgpu_include systemStruct.OutputFragment
#redgpu_include color.getLuminance
#redgpu_include math.PI
#redgpu_include math.PI2
#redgpu_include math.INV_PI
#redgpu_include skyAtmosphere.skyAtmosphereFn

override USE_IBL_PREFILTER: bool = false;

struct Uniforms {
    blur: f32,
    intensityMultiplier: f32,
    luminance: f32,
    opacity: f32,
    transitionProgress: f32,
};

@group(2) @binding(0) var<uniform> uniforms: Uniforms;
@group(2) @binding(1) var sampler0: sampler;
@group(2) @binding(2) var texture0: texture_cube<f32>;
@group(2) @binding(3) var transitionTexture: texture_cube<f32>;
@group(2) @binding(4) var transitionMask: texture_2d<f32>;

struct InputData {
    @location(0) vertexPosition: vec4<f32>,
};

fn sphericalToUV(dir: vec3<f32>) -> vec2<f32> {
    let normalizedDir = normalize(dir);
    let phi = atan2(normalizedDir.z, normalizedDir.x);
    let theta = acos(clamp(normalizedDir.y, -1.0, 1.0));
    return vec2<f32>((phi + PI) / PI2, theta * INV_PI);
}

fn sampleCubeSphericalBlur(tex: texture_cube<f32>, smp: sampler, dir: vec3<f32>, blur: f32) -> vec4<f32> {
    if (blur <= 0.0001) {
        return textureSampleLevel(tex, smp, dir, 0.0);
    }
    let maxMip = f32(textureNumLevels(tex) - 1u);
    let safeMaxMip = max(maxMip - 1.5, 0.0);
    let baseLod = clamp(pow(blur, 0.85) * safeMaxMip, 0.0, safeMaxMip);

    let baseDim = max(f32(textureDimensions(tex).x), 1.0);
    let mipDim = max(baseDim * exp2(-baseLod), 2.0);
    let texelAngle = (PI * 0.5) / mipDim;
    let coneRadius = texelAngle * 2.0 * smoothstep(0.0, 0.12, blur);

    let up = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(dir.y) > 0.999);
    let tangent = normalize(cross(up, dir));
    let bitangent = cross(dir, tangent);

    const SAMPLE_COUNT: u32 = 12u;
    const INV_SAMPLE_COUNT: f32 = 1.0 / 12.0;
    const GOLDEN_ANGLE: f32 = 2.39996323;

    var accum = textureSampleLevel(tex, smp, dir, baseLod);
    var totalWeight: f32 = 1.0;

    for (var i: u32 = 0u; i < SAMPLE_COUNT; i = i + 1u) {
        let fi = f32(i) + 0.5;
        let rNorm = sqrt(fi * INV_SAMPLE_COUNT);
        let r = rNorm * coneRadius;
        let theta = fi * GOLDEN_ANGLE;
        let w = exp(-2.2 * rNorm * rNorm);
        let sampleDir = normalize(dir + (tangent * cos(theta) + bitangent * sin(theta)) * r);
        accum += textureSampleLevel(tex, smp, sampleDir, baseLod) * w;
        totalWeight += w;
    }
    return accum / totalWeight;
}

fn sampleSkyBoxColor(dir: vec3<f32>, blur: f32) -> vec4<f32> {
    if (blur <= 0.0001) {
        return textureSampleLevel(texture0, sampler0, dir, 0.0);
    }
    if (USE_IBL_PREFILTER && systemUniforms.usePrefilterTexture == 1u) {
        let prefilterMaxMip = f32(textureNumLevels(ibl_prefilterTexture) - 1u);
        let lod = prefilterMaxMip * pow(blur, 0.85);
        let prefilterSample = textureSampleLevel(ibl_prefilterTexture, prefilterTextureSampler, dir, lod);
        if (blur < 0.08) {
            let sharpSample = textureSampleLevel(texture0, sampler0, dir, 0.0);
            return mix(sharpSample, prefilterSample, smoothstep(0.0, 0.08, blur));
        }
        return prefilterSample;
    }
    return sampleCubeSphericalBlur(texture0, sampler0, dir, blur);
}

@fragment
fn main(inputData: InputData) -> OutputFragment {
    var cubemapVec = inputData.vertexPosition.xyz;
    let viewDir = normalize(cubemapVec);
    let blur = uniforms.blur;

    let skyboxColor = sampleSkyBoxColor(viewDir, blur);
    var sampleColor = skyboxColor;
    let u_transitionProgress = uniforms.transitionProgress;

    if (u_transitionProgress > 0.0) {
        let transitionSample = sampleCubeSphericalBlur(transitionTexture, sampler0, viewDir, blur);
        #redgpu_if transitionMask
            let uv = sphericalToUV(viewDir);
            let maskSample = textureSampleLevel(transitionMask, sampler0, uv, 0.0);
            let maskValue = getLuminance(maskSample.rgb);
            let threshold = u_transitionProgress;
            let mask = smoothstep(threshold - 0.1, threshold + 0.1, maskValue + (u_transitionProgress - 0.5) * 0.3);
            sampleColor = mix(transitionSample, skyboxColor, mask * (1.0 - u_transitionProgress));
        #redgpu_else
            sampleColor = mix(skyboxColor, transitionSample, u_transitionProgress);
        #redgpu_endIf
    }

    let finalIntensity = systemUniforms.preExposure * (uniforms.intensityMultiplier * uniforms.luminance);
    var finalAlpha = sampleColor.a * uniforms.opacity;

    if (systemUniforms.useSkyAtmosphere == 1u) {
        let u_atmo = systemUniforms.skyAtmosphere;
        let transmittance = getTransmittance(transmittanceTexture, atmosphereSampler, u_atmo.cameraHeight, viewDir.y, u_atmo.atmosphereHeight);
        finalAlpha *= (transmittance.r + transmittance.g + transmittance.b) / 3.0;
    }

    var outColor = vec4<f32>(sampleColor.rgb * finalIntensity, finalAlpha);
    if (outColor.a == 0.0) { discard; }
    
    var output: OutputFragment;
    output.color = outColor;
    output.gBufferNormal = vec4<f32>(0.0);
    output.gBufferMotionVector = vec2<f32>(100.0, 100.0);
    return output;
}
