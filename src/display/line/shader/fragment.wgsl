#redgpu_include SYSTEM_UNIFORM;
#redgpu_include entryPoint.mesh.entryPointPickingFragment;
#redgpu_include systemStruct.OutputFragment;

const OVERLAY_UNJITTERED_MOTION_SENTINEL: f32 = 1000.0;

struct Uniforms {
    opacity: f32,
};
struct InputData {
    @builtin(position) position: vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexColor: vec4<f32>,

    @location(15) @interpolate(flat) pickingId: vec4<f32>,
}

@group(2) @binding(0) var<uniform> uniforms: Uniforms;
@fragment
fn main(inputData: InputData) -> OutputFragment {
    var output: OutputFragment;

    var finalColor = inputData.vertexColor;
    finalColor.a = finalColor.a * uniforms.opacity;

    output.color = vec4<f32>(finalColor.rgb, finalColor.a);
    output.gBufferNormal = vec4<f32>(0.0, 0.0, 0.0, 0.0);
    // Bypass TAA temporal accumulation for 1px unjittered Line3D/Line2D strokes so thin lines stay crisp and vibrant
    output.gBufferMotionVector = vec2<f32>(OVERLAY_UNJITTERED_MOTION_SENTINEL);

    return output;
}


