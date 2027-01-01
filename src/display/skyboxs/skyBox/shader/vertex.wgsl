#redgpu_include SYSTEM_UNIFORM;
struct InputData {
    @location(0) position : vec3<f32>,
    @location(1) vertexNormal : vec3<f32>,
    @location(2) uv : vec2<f32>,
};
struct VertexOutput {
  @builtin(position) position : vec4<f32>,
  @location(0) vertexPosition: vec4<f32>,
};
struct VertexUniforms {
	  modelMatrix:mat4x4<f32>,
};
@group(1) @binding(0) var<uniform> vertexUniforms: VertexUniforms;
@vertex
fn main(inputData:InputData) -> VertexOutput {
    var output : VertexOutput;
    let u_camera = systemUniforms.camera;
    let u_viewMatrix = u_camera.viewMatrix;
    let u_projectionMatrix = systemUniforms.projection.noneJitterProjectionMatrix;

    // Translation을 제거한 View Matrix (Remove translation from View Matrix)
    var viewRotation = u_viewMatrix;
    viewRotation[3] = vec4<f32>(0.0, 0.0, 0.0, 1.0);

    let viewPos = viewRotation * vertexUniforms.modelMatrix * vec4<f32>(inputData.position, 1.0);
    var clipPos: vec4<f32>;
    if (u_projectionMatrix[3][3] > 0.5) {
        // [KO] OrthographicCamera일 때 가상 60도 원근 투영으로 무한 원경 스카이박스를 화면 전체에 투영
        // [EN] Project infinite skybox across the full viewport using a virtual 60-deg perspective for OrthographicCamera
        let aspect = max(systemUniforms.resolution.x / max(systemUniforms.resolution.y, 1.0), 0.001);
        let f = 1.7320508;
        let clipW = -viewPos.z;
        clipPos = vec4<f32>((f / aspect) * viewPos.x, f * viewPos.y, clipW * 0.99999, clipW);
    } else {
        clipPos = u_projectionMatrix * viewPos;
    }

    // NDC Z를 1.0 직전으로 고정하여 Far Clipping 방지 (Fix NDC Z slightly below 1.0 to avoid Far Clipping)
    output.position = vec4<f32>(clipPos.xy, clipPos.w * 0.99999, clipPos.w);
    
    output.vertexPosition = vec4<f32>(inputData.position, 1.0);
    return output;
}
