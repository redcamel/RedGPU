#redgpu_include SYSTEM_UNIFORM
#redgpu_include color.getTintBlendMode
#redgpu_include color.getW3CBlendMode
#redgpu_include entryPoint.mesh.entryPointPickingFragment
#redgpu_include systemStruct.OutputFragment
#redgpu_include math.getMotionVector

override BLEND_MODE_ID: u32 = 0u;
override BLEND_OUTPUT_LINEAR: u32 = 1u;

@group(2) @binding(1) var diffuseTextureSampler: sampler;
@group(2) @binding(2) var diffuseTexture: texture_2d<f32>;

struct InputData {
    @builtin(position) position: vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,

    @location(7) currentClipPos: vec4<f32>,
    @location(8) prevClipPos: vec4<f32>,
    @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,

    @location(11) combinedOpacity: f32,
    //

    @location(15) @interpolate(flat) pickingId: vec4<f32>,
};

@fragment
fn main(inputData: InputData) -> OutputFragment {
  var output:OutputFragment;
  let globalFragmentData = globalFragmentSSBO_BuiltIn[inputData.globalFragmentSlotIndex];
  // 텍스처 색상 샘플링
  var finalColor: vec4<f32> = vec4<f32>(0.0);
  #redgpu_if diffuseTexture
  finalColor = textureSample(diffuseTexture, diffuseTextureSampler, inputData.uv);
  #redgpu_endIf

  let alpha2D = select(finalColor.a, 1.0, systemUniforms.isView3D == 1u);
  finalColor = vec4<f32>(finalColor.rgb * alpha2D, finalColor.a * globalFragmentData.opacity * inputData.combinedOpacity);

      #redgpu_if useTint
        finalColor = getTintBlendMode(finalColor, globalFragmentData.tintBlendMode, globalFragmentData.tint);
      #redgpu_endIf
  // alpha 값이 0일 경우 discard
  if (systemUniforms.isView3D == 1 && finalColor.a == 0.0) {
      discard;
  }

  if (BLEND_MODE_ID != 0u) {
      if (finalColor.a <= 0.0001) {
          discard;
      }
      let srcStraight = select(finalColor.rgb, finalColor.rgb / max(alpha2D, 1e-6), alpha2D > 0.0001);
      finalColor = getW3CBlendMode(vec4<f32>(srcStraight, finalColor.a), renderPath1ResultTexture, vec2<i32>(inputData.position.xy), BLEND_MODE_ID, BLEND_OUTPUT_LINEAR);
  }

  output.color = vec4<f32>(finalColor.rgb , finalColor.a);
  output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
  return output;
};
