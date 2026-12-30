#redgpu_include SYSTEM_UNIFORM
#redgpu_include entryPoint.mesh.entryPointPickingFragment
#redgpu_include color.getTintBlendMode
#redgpu_include color.getW3CBlendMode
#redgpu_include systemStruct.OutputFragment
#redgpu_include math.getMotionVector

override BLEND_MODE_ID: u32 = 0u;
override BLEND_OUTPUT_LINEAR: u32 = 1u;

// Input structure for model data
struct InputData {
  // Built-in attributes
  @builtin(position) position : vec4<f32>,
  @location(0) vertexPosition: vec3<f32>,

  @location(7) currentClipPos: vec4<f32>,
  @location(8) prevClipPos: vec4<f32>,
  @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,
  @location(11) combinedOpacity: f32,
  //

  @location(15) @interpolate(flat) pickingId: vec4<f32>,
}

@fragment
fn main(inputData: InputData) -> OutputFragment {
    var output: OutputFragment;
    let globalFragmentData = globalFragmentSSBO_BuiltIn[inputData.globalFragmentSlotIndex];

    var finalColor = vec4<f32>( globalFragmentData.color.r , globalFragmentData.color.g , globalFragmentData.color.b , globalFragmentData.opacity * inputData.combinedOpacity);
    #redgpu_if useTint
        finalColor = getTintBlendMode(finalColor, globalFragmentData.tintBlendMode, globalFragmentData.tint);
    #redgpu_endIf

    if (finalColor.a == 0.0) {
        discard;
    }
    if (BLEND_MODE_ID != 0u) {
        finalColor = getW3CBlendMode(finalColor, renderPath1ResultTexture, vec2<i32>(inputData.position.xy), BLEND_MODE_ID, BLEND_OUTPUT_LINEAR);
    }
    output.color = vec4<f32>(finalColor.rgb , finalColor.a);
    output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
    return output;
}


