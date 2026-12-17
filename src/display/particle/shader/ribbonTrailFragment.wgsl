#redgpu_include SYSTEM_UNIFORM
#redgpu_include color.getTintBlendMode
#redgpu_include entryPoint.mesh.entryPointPickingFragment
#redgpu_include systemStruct.OutputFragment
#redgpu_include math.getMotionVector

struct Uniforms {
    opacity: f32,
    uvScrollSpeed: f32,
    uvTileX: f32,
    tintBlendMode: u32,
    tint: vec4<f32>,
};

@group(2) @binding(0) var<uniform> uniforms: Uniforms;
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
    @location(15) @interpolate(flat) pickingId: vec4<f32>,
};

@fragment
fn main(inputData: InputData) -> OutputFragment {
    var output: OutputFragment;

    var finalColor: vec4<f32> = vec4<f32>(1.0, 1.0, 1.0, 1.0);

    #redgpu_if diffuseTexture
    let scrolledUV = vec2<f32>(
        inputData.uv.x * uniforms.uvTileX - systemUniforms.time.time * uniforms.uvScrollSpeed,
        inputData.uv.y
    );
    finalColor = textureSample(diffuseTexture, diffuseTextureSampler, scrolledUV);
    #redgpu_endIf

    #redgpu_if colorLutTexture
    let lutUV = vec2<f32>(clamp(inputData.uv.x, 0.0, 1.0), 0.5);
    let lutColor = textureSample(colorLutTexture, colorLutTextureSampler, lutUV);
    finalColor = vec4<f32>(finalColor.rgb * lutColor.rgb, finalColor.a * lutColor.a);
    #redgpu_endIf

    finalColor.a = finalColor.a * uniforms.opacity * inputData.combinedOpacity;

    #redgpu_if useTint
    finalColor = getTintBlendMode(finalColor, uniforms.tintBlendMode, uniforms.tint);
    #redgpu_endIf

    if (finalColor.a <= 0.0001) {
        discard;
    }

    output.color = finalColor;
    output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
    return output;
}
