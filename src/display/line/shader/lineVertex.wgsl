#redgpu_include SYSTEM_UNIFORM;


struct InputData {
    @builtin(instance_index) globalVertexSlotIndex: u32,
    @location(0) position: vec3<f32>,
    @location(1) vertexColor: vec4<f32>,
};

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexColor: vec4<f32>,

    @location(15) @interpolate(flat) pickingId: vec4<f32>,
};

@vertex
fn main(inputData: InputData) -> VertexOutput {
    var output: VertexOutput;
    let u_noneJitterProjectionViewMatrix = systemUniforms.projection.noneJitterProjectionViewMatrix;

    let globalVertexData = globalVertexSSBO[inputData.globalVertexSlotIndex];
    let u_modelMatrix = globalVertexData.matrixList.modelMatrix;

    let input_position_vec4 = vec4<f32>(inputData.position, 1.0);

    let position = u_modelMatrix * input_position_vec4;
    output.position = u_noneJitterProjectionViewMatrix * position;
    output.vertexPosition = position.xyz;
    output.vertexColor = inputData.vertexColor;

    return output;
}

#redgpu_include entryPoint.empty.entryPointPickingVertex;
#redgpu_include entryPoint.empty.entryPointShadowVertex;

