#redgpu_include SYSTEM_UNIFORM;


/**
 * [KO] 버텍스 입력 데이터 구조체입니다.
 * [EN] Vertex input data structure.
 */
struct InputData {
    @builtin(instance_index) globalVertexSlotIndex: u32,
    @location(0) position: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,
};

/**
 * [KO] 버텍스 출력 데이터 구조체입니다.
 * [EN] Vertex output data structure.
 */
struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,
    @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,
    @location(11) combinedOpacity: f32,
    @location(15) @interpolate(flat) pickingId: vec4<f32>,
};

#redgpu_include systemStruct.OutputShadowData;

/**
 * [KO] TextField2D 메인 버텍스 셰이더 엔트리 포인트입니다.
 * [EN] Main vertex shader entry point for TextField2D.
 */
@vertex
fn main(inputData: InputData) -> VertexOutput {
    var output: VertexOutput;

    let globalVertexData = globalVertexSSBO[inputData.globalVertexSlotIndex];
    // [KO] 시스템 유니폼 변수 가져오기
    // [EN] Get system globalStruct variables
    let u_projectionMatrix = systemUniforms.projection.projectionMatrix;
    let u_viewMatrix = systemUniforms.camera.viewMatrix;

    // [KO] 버텍스 유니폼 변수 가져오기
    // [EN] Get vertex globalStruct variables
    let u_modelMatrix = globalVertexData.matrixList.modelMatrix;
    let u_normalModelMatrix = globalVertexData.matrixList.normalModelMatrix;

    // [KO] 입력 데이터 처리
    // [EN] Process input data
    let input_position = inputData.position;
    let input_vertexNormal = inputData.vertexNormal;
    let input_uv = inputData.uv;

    // [KO] 위치 및 노말 변환
    // [EN] Position and normal transformation
    let viewPos = u_viewMatrix * u_modelMatrix * vec4<f32>(input_position, 1.0);
    let viewNormal = u_viewMatrix * u_normalModelMatrix * vec4<f32>(input_vertexNormal, 0.0);

    // [KO] 투영 변환 적용
    // [EN] Apply projection transformation
    output.position = u_projectionMatrix * viewPos;

    // [KO] 출력 데이터 설정
    // [EN] Set output data
    output.vertexPosition = viewPos.xyz;
    output.vertexNormal = viewNormal.xyz;
    output.uv = input_uv;
    output.globalFragmentSlotIndex = globalVertexData.globalFragmentSlotIndex;
    output.combinedOpacity = globalVertexData.combinedOpacity;

    return output;
}

/**
 * [KO] TextField2D 피킹 처리를 위한 버텍스 셰이더입니다.
 * [EN] Vertex shader for TextField2D picking.
 */
@vertex
fn entryPointPickingVertex(inputData: InputData) -> VertexOutput {
    var output: VertexOutput;

    let globalVertexData = globalVertexSSBO[inputData.globalVertexSlotIndex];
    let u_projectionMatrix = systemUniforms.projection.projectionMatrix;
    let u_viewMatrix = systemUniforms.camera.viewMatrix;
    let u_modelMatrix = globalVertexData.matrixList.modelMatrix;

    let viewPos = u_viewMatrix * u_modelMatrix * vec4<f32>(inputData.position, 1.0);
    let clipPos = u_projectionMatrix * viewPos;
    output.position = vec4<f32>(
        (clipPos.xy - systemUniforms.pickingOffset * clipPos.w) * systemUniforms.resolution,
        clipPos.zw
    );

    // [KO] 피킹 ID 및 프래그먼트 슬롯 인덱스 설정
    // [EN] Set picking ID and fragment slot index
    output.globalFragmentSlotIndex = globalVertexData.globalFragmentSlotIndex;
    output.pickingId = unpack4x8unorm(globalVertexData.pickingId);

    return output;
}
