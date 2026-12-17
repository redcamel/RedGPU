#redgpu_include SYSTEM_UNIFORM
#redgpu_include color.getTintBlendMode
#redgpu_include entryPoint.mesh.entryPointPickingFragment
#redgpu_include systemStruct.OutputFragment
#redgpu_include math.getMotionVector

@group(2) @binding(1) var diffuseTextureSampler: sampler;
@group(2) @binding(2) var diffuseTexture: texture_2d<f32>;
@group(2) @binding(3) var colorLutTextureSampler: sampler;
@group(2) @binding(4) var colorLutTexture: texture_2d<f32>;

struct InputData {
    @builtin(position) position: vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,

    @location(7) currentClipPos: vec4<f32>,
    @location(8) prevClipPos: vec4<f32>,
    @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,
    @location(11) combinedOpacity: f32,
    @location(12) particleLifeRatio: f32,
    @location(13) particleFlipbook: vec4<f32>,
    @location(15) @interpolate(flat) pickingId: vec4<f32>,
};

@fragment
fn main(inputData: InputData) -> OutputFragment {
    var output: OutputFragment;
    let globalFragmentData = globalFragmentSSBO_BuiltIn[inputData.globalFragmentSlotIndex];

    var finalColor: vec4<f32> = vec4<f32>(1.0, 1.0, 1.0, 1.0);
    #redgpu_if diffuseTexture
    let tex0 = textureSample(diffuseTexture, diffuseTextureSampler, inputData.uv);
    if (inputData.particleFlipbook.z > 0.0001) {
        let tex1 = textureSampleLevel(diffuseTexture, diffuseTextureSampler, inputData.particleFlipbook.xy, 0.0);
        finalColor = mix(tex0, tex1, inputData.particleFlipbook.z);
    } else {
        finalColor = tex0;
    }
    #redgpu_endIf

    #redgpu_if colorLutTexture
    let lutUV = vec2<f32>(clamp(inputData.particleLifeRatio, 0.0, 1.0), 0.5);
    let lutColor = textureSample(colorLutTexture, colorLutTextureSampler, lutUV);
    finalColor = vec4<f32>(finalColor.rgb * lutColor.rgb, finalColor.a * lutColor.a);
    #redgpu_endIf

    finalColor.a = finalColor.a * globalFragmentData.opacity * inputData.combinedOpacity;

    // Soft Particle: 씬 깊이 버퍼와 파티클 프래그먼트 깊이를 동일 함수(getLinearizeDepth)로 선형화해 경계 페이드
    let softDist = inputData.particleFlipbook.w;
    if (softDist > 0.0001) {
        let depthDims = textureDimensions(renderPath1DepthTexture);
        let depthCoord = clamp(
            vec2<i32>(inputData.position.xy),
            vec2<i32>(0),
            vec2<i32>(depthDims) - vec2<i32>(1)
        );
        let cameraNear = systemUniforms.camera.nearClipping;
        let cameraFar = systemUniforms.camera.farClipping;
        let sceneRawDepth = textureLoad(renderPath1DepthTexture, depthCoord, 0);
        let sceneLinearDepth = getLinearizeDepth(sceneRawDepth, cameraNear, cameraFar);
        let particleLinearDepth = getLinearizeDepth(inputData.position.z, cameraNear, cameraFar);
        let depthDiff = sceneLinearDepth - particleLinearDepth;
        let softFade = clamp(depthDiff / softDist, 0.0, 1.0);
        finalColor.a = finalColor.a * (softFade * softFade * (3.0 - 2.0 * softFade));
    }

    #redgpu_if useTint
    finalColor = getTintBlendMode(finalColor, globalFragmentData.tintBlendMode, globalFragmentData.tint);
    #redgpu_endIf

    if (finalColor.a <= 0.0001) {
        discard;
    }

    output.color = finalColor;
    output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
    return output;
}
