#redgpu_include SYSTEM_UNIFORM;
#redgpu_include math.billboard.getBillboardMatrix;
#redgpu_include math.billboard.getBillboardResult;
#redgpu_include entryPoint.billboard.entryPointPickingVertex;
#redgpu_include entryPoint.empty.entryPointShadowVertex;

struct Sprite3DVertexUniforms {
    useBillboard: u32,
    usePixelSize: u32,
    pixelSize: f32,
    renderRatioX: f32,
    renderRatioY: f32,
};

@group(1) @binding(0) var<uniform> vertexUniforms: Sprite3DVertexUniforms;

struct InputData {
    @builtin(instance_index) globalVertexSlotIndex: u32,
    @location(0) position: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,
};

struct VertexOutput {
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



@vertex
fn main(inputData: InputData) -> VertexOutput {
    var output: VertexOutput;
    let globalVertexData = globalVertexSSBO[inputData.globalVertexSlotIndex];
    let billboardResult = getBillboardResult(
        inputData.position,
        inputData.vertexNormal,
        globalVertexData.matrixList.modelMatrix,
        systemUniforms.camera.viewMatrix,
        systemUniforms.projection.projectionMatrix,
        systemUniforms.resolution,
        vertexUniforms.useBillboard,
        vertexUniforms.usePixelSize,
        vertexUniforms.pixelSize,
        vertexUniforms.renderRatioX,
        vertexUniforms.renderRatioY
    );

    output.position = billboardResult.position;
    output.vertexPosition = billboardResult.vertexPosition;
    output.vertexNormal = billboardResult.vertexNormal;
    output.uv = inputData.uv;
    output.combinedOpacity = globalVertexData.combinedOpacity;
    output.globalFragmentSlotIndex = globalVertexData.globalFragmentSlotIndex;

    // [KO] TAA 재투영을 위한 현재/이전 프레임 클립 좌표(모션 벡터) 계산
    // [EN] Compute current/previous frame clip positions for TAA motion vector reprojection
    let su_projection = systemUniforms.projection;
    let modelMatrix = globalVertexData.matrixList.modelMatrix;
    let prevModelMatrix = globalVertexData.matrixList.prevModelMatrix;
    if (vertexUniforms.useBillboard == 1u && vertexUniforms.usePixelSize == 1u) {
        let scaleX = (vertexUniforms.pixelSize / systemUniforms.resolution.x) * 2.0 * vertexUniforms.renderRatioX;
        let scaleY = (vertexUniforms.pixelSize / systemUniforms.resolution.y) * 2.0 * vertexUniforms.renderRatioY;
        let clipCenter = su_projection.noneJitterProjectionMatrix * vec4<f32>(billboardResult.vertexPosition, 1.0);
        let prevClipCenter = su_projection.prevNoneJitterProjectionViewMatrix * vec4<f32>(prevModelMatrix[3].xyz, 1.0);
        output.currentClipPos = vec4<f32>(
            clipCenter.xy + inputData.position.xy * vec2<f32>(scaleX, scaleY) * clipCenter.w,
            clipCenter.zw
        );
        output.prevClipPos = vec4<f32>(
            prevClipCenter.xy + inputData.position.xy * vec2<f32>(scaleX, scaleY) * prevClipCenter.w,
            prevClipCenter.zw
        );
    } else if (vertexUniforms.useBillboard == 0u && vertexUniforms.usePixelSize == 0u) {
        let ratioScaleMatrix = mat4x4<f32>(
            vertexUniforms.renderRatioX, 0.0, 0.0, 0.0,
            0.0, vertexUniforms.renderRatioY, 0.0, 0.0,
            0.0, 0.0, 1.0, 0.0,
            0.0, 0.0, 0.0, 1.0
        );
        let prevWorldPos = (prevModelMatrix * ratioScaleMatrix * vec4<f32>(inputData.position, 1.0)).xyz;
        output.currentClipPos = su_projection.noneJitterProjectionMatrix * vec4<f32>(billboardResult.vertexPosition, 1.0);
        output.prevClipPos = su_projection.prevNoneJitterProjectionViewMatrix * vec4<f32>(prevWorldPos, 1.0);
    } else {
        let currentWorldPos = (systemUniforms.camera.inverseViewMatrix * vec4<f32>(billboardResult.vertexPosition, 1.0)).xyz;
        let prevWorldPos = currentWorldPos - (modelMatrix[3].xyz - prevModelMatrix[3].xyz);
        output.currentClipPos = su_projection.noneJitterProjectionMatrix * vec4<f32>(billboardResult.vertexPosition, 1.0);
        output.prevClipPos = su_projection.prevNoneJitterProjectionViewMatrix * vec4<f32>(prevWorldPos, 1.0);
    }

    return output;
}
