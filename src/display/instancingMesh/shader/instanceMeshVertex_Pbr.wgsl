@vertex
fn main(inputData: InputData) -> VertexOutput {
    var output: VertexOutput;

    let input_instanceIdx: u32 = visibilityBuffer[inputData.instanceIdx].instanceIdx;
    output.globalFragmentSlotIndex = visibilityBuffer[inputData.instanceIdx].globalFragmentSlotIndex;

    let u_modelMatrix = instanceUniforms.instanceModelMatrixs[input_instanceIdx];
    let u_normalModelMatrix = instanceUniforms.instanceNormalModelMatrix[input_instanceIdx];
    let u_instanceGroupModelMatrix = instanceUniforms.instanceGroupModelMatrix;
    let u_useDisplacementTexture = instanceUniforms.useDisplacementTexture == 1u;
    let u_displacementScale = instanceUniforms.displacementScale;

    // [KO] 시스템 유니폼 접근
    // [EN] Access system uniforms
    let u_projectionViewMatrix = systemUniforms.projection.projectionViewMatrix;
    let u_cameraPosition = systemUniforms.camera.cameraPosition;

    let input_position = inputData.position;
    let input_vertexNormal = inputData.vertexNormal;
    let input_uv = inputData.uv;

    var position: vec4<f32> = u_modelMatrix * vec4<f32>(input_position, 1.0);

    // Displacement 처리
    if (u_useDisplacementTexture) {
        let worldPosForDisplacement = (u_instanceGroupModelMatrix * position).xyz;
        let distance = distance(worldPosForDisplacement, u_cameraPosition);
        let maxMipLevel = f32(textureNumLevels(displacementTexture)) - 1.0;
        let targetMipLevel = clamp((distance / maxDistance) * maxMipLevel, 0.0, maxMipLevel);
        let displacedPosition = getDisplacementPosition(
            input_position,
            input_vertexNormal,
            displacementTexture,
            displacementTextureSampler,
            u_displacementScale,
            input_uv,
            targetMipLevel
        );
        position = u_modelMatrix * vec4<f32>(displacedPosition, 1.0);
    }

    // [KO] 최종 클립 좌표 및 모션 벡터 계산 (카메라 상대적 고정밀 변환)
    // [EN] Calculate final clip coordinates and motion vector (Camera-relative high-precision transform)
    let worldPositionVec4 = u_instanceGroupModelMatrix * position;
    let relPos = worldPositionVec4.xyz - u_cameraPosition;
    let viewPos = (systemUniforms.camera.viewMatrix * vec4<f32>(relPos, 0.0)).xyz;
    output.position = systemUniforms.projection.projectionMatrix * vec4<f32>(viewPos, 1.0);
    output.currentClipPos = systemUniforms.projection.noneJitterProjectionMatrix * vec4<f32>(viewPos, 1.0);
    output.prevClipPos = systemUniforms.projection.prevNoneJitterProjectionViewMatrix * (instanceUniforms.prevInstanceGroupModelMatrix * position);
    output.vertexPosition = worldPositionVec4.xyz;

    // [KO] 노말 변환
    // [EN] Normal transformation
    let u_instanceGroupNormalModelMatrix = instanceUniforms.instanceGroupNormalModelMatrix;
    var normalPosition: vec3<f32> = (u_instanceGroupNormalModelMatrix * u_normalModelMatrix * vec4<f32>(input_vertexNormal, 0.0)).xyz;
    output.vertexNormal = normalize(normalPosition);

    output.instanceOpacity = instanceUniforms.instanceOpacity[input_instanceIdx];

    output.uv = inputData.uv;
    output.uv1 = inputData.uv1;
    output.vertexColor_0 = inputData.vertexColor_0;
    output.vertexTangent = vec4<f32>((u_instanceGroupNormalModelMatrix * u_normalModelMatrix * vec4<f32>(inputData.vertexTangent.xyz, 0.0)).xyz, inputData.vertexTangent.w);

    // Scale calculations (KHR_materials_volume thickness/attenuation scaling)
    let combinedModelMatrix = u_instanceGroupModelMatrix * u_modelMatrix;
    let nodeScaleX = length(u_modelMatrix[0].xyz);
    let nodeScaleY = length(u_modelMatrix[1].xyz);
    let nodeScaleZ = length(u_modelMatrix[2].xyz);
    let volumeScaleX = length(combinedModelMatrix[0].xyz);
    let volumeScaleY = length(combinedModelMatrix[1].xyz);
    let volumeScaleZ = length(combinedModelMatrix[2].xyz);
    output.localNodeScale_volumeScale = vec2<f32>(
        pow(nodeScaleX * nodeScaleY * nodeScaleZ, 1.0 / 3.0),
        pow(volumeScaleX * volumeScaleY * volumeScaleZ, 1.0 / 3.0)
    );

    return output;
}
