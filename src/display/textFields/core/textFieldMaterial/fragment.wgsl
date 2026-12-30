#redgpu_include SYSTEM_UNIFORM;
#redgpu_include color.getTintBlendMode;
#redgpu_include color.getW3CBlendMode;
#redgpu_include color.srgbToLinearVec3;
#redgpu_include entryPoint.mesh.entryPointPickingFragment;
#redgpu_include systemStruct.OutputFragment;

override BLEND_MODE_ID: u32 = 0u;
override BLEND_OUTPUT_LINEAR: u32 = 1u;

@group(2) @binding(1) var diffuseTextureSampler: sampler;
@group(2) @binding(2) var diffuseTexture: texture_2d<f32>;

const OVERLAY_UNJITTERED_MOTION_SENTINEL: f32 = 1000.0;

/**
 * [KO] 텍스트 필드 프래그먼트 입력 데이터 구조체입니다.
 * [EN] Input data structure for text field fragment shader.
 */
struct InputData {
  @builtin(position) position: vec4<f32>,
  @location(0) vertexPosition: vec3<f32>,
  @location(1) vertexNormal: vec3<f32>,
  @location(2) uv: vec2<f32>,
  @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,
  @location(11) combinedOpacity: f32,
  @location(15) @interpolate(flat) pickingId: vec4<f32>,
};

/**
 * [KO] 텍스트 필드 메인 프래그먼트 셰이더 엔트리 포인트입니다.
 * [EN] Main fragment shader entry point for text field.
 */
@fragment
fn main(inputData: InputData) -> OutputFragment {
    var output: OutputFragment;
    let globalFragmentData = globalFragmentSSBO_BuiltIn[inputData.globalFragmentSlotIndex];
    // [KO] 텍스트 및 글리프 텍스처 샘플링 [EN] Sample text and glyph texture
    var finalColor: vec4<f32> = textureSample(diffuseTexture, diffuseTextureSampler, inputData.uv);

    // [KO] 알파 값이 0인 픽셀은 0 나눗셈(NaN) 방지를 위해 선행 제외 [EN] Discard zero-alpha pixels before un-premultiplication
    if (finalColor.a <= 0.0001) {
      discard;
    }

    // [KO] sRGB 공간에서 정확히 Un-premultiply 후 Linear 변환 및 컴바인드 오퍼시티 적용
    // [EN] Un-premultiply in sRGB space before converting to linear, then apply combined opacity
    let straightSrgb = clamp(finalColor.rgb / finalColor.a, vec3<f32>(0.0), vec3<f32>(1.0));
    finalColor = vec4<f32>(
      srgbToLinearVec3(straightSrgb),
      finalColor.a * globalFragmentData.opacity * inputData.combinedOpacity
    );

    // [KO] 틴트 색상 및 블렌딩 모드 적용 [EN] Apply tint color and blend mode
    #redgpu_if useTint
        finalColor = getTintBlendMode(finalColor, globalFragmentData.tintBlendMode, globalFragmentData.tint);
    #redgpu_endIf

    if (finalColor.a <= 0.0001) {
      discard;
    }

    if (BLEND_MODE_ID != 0u) {
      finalColor = getW3CBlendMode(finalColor, renderPath1ResultTexture, vec2<i32>(inputData.position.xy), BLEND_MODE_ID, BLEND_OUTPUT_LINEAR);
    }

    output.color = vec4<f32>(finalColor.rgb , finalColor.a);
    output.gBufferMotionVector = vec2<f32>(OVERLAY_UNJITTERED_MOTION_SENTINEL);
    return output;
};
