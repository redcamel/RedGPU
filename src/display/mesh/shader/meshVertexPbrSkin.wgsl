#redgpu_include SYSTEM_UNIFORM;
#redgpu_include shadow.getShadowClipPosition;

#redgpu_include systemStruct.globalVertexStruct;

@group(1) @binding(1) var displacementTextureSampler: sampler;
@group(1) @binding(2) var displacementTexture: texture_2d<f32>;

struct SkinnedVertex {
  position: vec3<f32>,
  normal:   vec3<f32>,
  tangent:  vec4<f32>,
  currentClipPos: vec4<f32>,
};

@group(1) @binding(3) var<storage, read> skinnedVertices: array<SkinnedVertex>;
@group(1) @binding(4) var<storage, read> prevSkinnedVertices: array<vec4<f32>>;

/**
 * [KO] 스키닝이 적용된 메시의 버텍스 입력 구조체입니다.
 * [EN] Vertex input structure for skinned meshes.
 */
struct InputDataSkin {
    @builtin(instance_index) globalVertexSlotIndex: u32,
    @builtin(vertex_index) idx: u32,
    @location(2) uv: vec2<f32>,
    @location(3) uv1: vec2<f32>,
    @location(4) vertexColor_0: vec4<f32>,
};

/**
 * [KO] 스키닝이 적용된 메시의 버텍스 출력 구조체입니다.
 * [EN] Vertex output structure for skinned meshes.
 */
struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,
    @location(3) uv1: vec2<f32>,
    @location(4) vertexColor_0: vec4<f32>,
    @location(5) vertexTangent: vec4<f32>,

    @location(7) currentClipPos: vec4<f32>,
    @location(8) prevClipPos: vec4<f32>,
    @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,

    @location(10) localNodeScale_volumeScale: vec2<f32>,
    @location(11) combinedOpacity: f32,


    @location(14) @interpolate(flat) receiveShadow: f32,
    @location(15) @interpolate(flat) pickingId: vec4<f32>,
};

#redgpu_include systemStruct.OutputShadowData;

/**
 * [KO] 스킨드 메시의 메인 버텍스 셰이더 엔트리 포인트입니다.
 * [EN] Main vertex shader entry point for skinned meshes.
 */
@vertex
fn main(inputData: InputDataSkin) -> VertexOutput {
    var output: VertexOutput;
    let globalVertexData = globalVertexSSBO[inputData.globalVertexSlotIndex];
    // [KO] 입력 데이터 처리
    // [EN] Process input data

    // [KO] 시스템 유니폼 캐싱
    // [EN] Cache system uniforms
    let su_projection = systemUniforms.projection;
    let su_projectionViewMatrix = su_projection.projectionViewMatrix;

    // [KO] 버텍스 유니폼 캐싱
    // [EN] Cache vertex uniforms
    let gu_matrixList = globalVertexData.matrixList;
    let gu_localMatrix = gu_matrixList.localMatrix;
    let gu_modelMatrix = gu_matrixList.modelMatrix;
    let gu_prevModelMatrix = gu_matrixList.prevModelMatrix;
    let gu_normalModelMatrix = gu_matrixList.normalModelMatrix;

    // [KO] 컴퓨트 셰이더에서 구워진 스키닝된 데이터 로드
    // [EN] Load skinned data baked in Compute Shader
    let skinnedPosData = skinnedVertices[inputData.idx];

    // [KO] 스킨드 월드 포지션 계산
    // [EN] Calculate skinned world position
    let position = gu_modelMatrix * vec4<f32>(skinnedPosData.position, 1.0);

    // [KO] 스킨드 최종 노말 변환
    // [EN] Calculate skinned final normal transformation
    output.vertexNormal = normalize((gu_normalModelMatrix * vec4<f32>(skinnedPosData.normal, 0.0)).xyz);

    // [KO] 탄젠트 변환
    // [EN] Tangent transformation
    output.vertexTangent = vec4<f32>(normalize((gu_normalModelMatrix * vec4<f32>(skinnedPosData.tangent.xyz, 0.0)).xyz), skinnedPosData.tangent.w);

    // [KO] 출력 데이터 할당 (카메라 상대적 고정밀 투영 변환: 대규모 오픈월드 부동소수점 지터 완벽 제거)
    // [EN] Assign output data with camera-relative projection
    let relPos = position.xyz - systemUniforms.camera.cameraPosition;
    let viewPos = (systemUniforms.camera.viewMatrix * vec4<f32>(relPos, 0.0)).xyz;
    output.position = su_projection.projectionMatrix * vec4<f32>(viewPos, 1.0);
    output.vertexPosition = position.xyz;
    output.uv = inputData.uv;
    output.uv1 = inputData.uv1;
    output.vertexColor_0 = inputData.vertexColor_0;
    output.globalFragmentSlotIndex = globalVertexData.globalFragmentSlotIndex;

    // [KO] 그림자 플래그 설정
    output.receiveShadow = globalVertexData.receiveShadow;

    // [KO] 모션 벡터 계산을 위한 클립 좌표 저장 (고정밀 카메라 상대 좌표 기반)
    // [EN] Store clip coordinates for motion vector calculation
    {
        output.currentClipPos = su_projection.noneJitterProjectionMatrix * vec4<f32>(viewPos, 1.0);
        output.prevClipPos = prevSkinnedVertices[inputData.idx];
    }

    // [KO] 노드 및 볼륨 스케일 계산
    // [EN] Calculate node and volume scales
    let nodeScaleX = length(gu_localMatrix[0].xyz);
    let nodeScaleY = length(gu_localMatrix[1].xyz);
    let nodeScaleZ = length(gu_localMatrix[2].xyz);
    let volumeScaleX = length(gu_modelMatrix[0].xyz);
    let volumeScaleY = length(gu_modelMatrix[1].xyz);
    let volumeScaleZ = length(gu_modelMatrix[2].xyz);

    output.localNodeScale_volumeScale = vec2<f32>(
        pow(nodeScaleX * nodeScaleY * nodeScaleZ, 1.0 / 3.0),
        pow(volumeScaleX * volumeScaleY * volumeScaleZ, 1.0 / 3.0)
    );

    return output;
}

/**
 * [KO] 스킨드 메시의 섀도우 맵 렌더링을 위한 버텍스 셰이더입니다.
 * [EN] Vertex shader for skinned mesh shadow map rendering.
 */
@vertex
fn entryPointShadowVertex(inputData: InputDataSkin) -> OutputShadowData {
    var output: OutputShadowData;

    let globalVertexData = globalVertexSSBO[inputData.globalVertexSlotIndex];
    let su_directionalLightProjectionViewMatrix = systemUniforms.directionalLightProjectionViewMatrix;
    let gu_modelMatrix = globalVertexData.matrixList.modelMatrix;

    // [KO] 스키닝이 적용된 그림자 위치 계산
    // [EN] Calculate skinned shadow position
    let skinnedPosData = skinnedVertices[inputData.idx];
    let position = gu_modelMatrix * vec4<f32>(skinnedPosData.position, 1.0);
    output.position = getShadowClipPosition(position.xyz, su_directionalLightProjectionViewMatrix);

    return output;
}

/**
 * [KO] 스킨드 메시의 피킹 처리를 위한 버텍스 셰이더입니다.
 * [EN] Vertex shader for skinned mesh picking.
 */
@vertex
fn entryPointPickingVertex(inputData: InputDataSkin) -> VertexOutput {
    var output: VertexOutput;

    let globalVertexData = globalVertexSSBO[inputData.globalVertexSlotIndex];

    // [KO] 스키닝이 적용된 피킹 위치 계산
    // [EN] Calculate skinned picking position
    let skinnedPosData = skinnedVertices[inputData.idx];
    let position = globalVertexData.matrixList.modelMatrix * vec4<f32>(skinnedPosData.position, 1.0);
    let relPos = position.xyz - systemUniforms.camera.cameraPosition;
    let viewPos = (systemUniforms.camera.viewMatrix * vec4<f32>(relPos, 0.0)).xyz;
    let clipPos = systemUniforms.projection.projectionMatrix * vec4<f32>(viewPos, 1.0);
    output.position = vec4<f32>(
        (clipPos.xy - systemUniforms.pickingOffset * clipPos.w) * systemUniforms.resolution,
        clipPos.zw
    );
    output.uv = inputData.uv;
    output.uv1 = inputData.uv1;
    output.globalFragmentSlotIndex = globalVertexData.globalFragmentSlotIndex;
    output.pickingId = unpack4x8unorm(globalVertexData.pickingId);

    return output;
}
