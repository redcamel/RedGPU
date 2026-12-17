#redgpu_include SYSTEM_UNIFORM;

struct ParticleVertexUniforms {
    renderConfig0: vec4<u32>,  // x: renderMode (0=billboard, 1=stretched, 2=mesh), y: simulationSpace (0=world, 1=local), z: globalVertexSlotIndex, w: flags (bit0: useColorLut)
    renderConfig1: vec4<f32>,  // x: startAlpha, y: endAlpha, z: stretchLengthScale, w: stretchSpeedScale
    flipbookConfig: vec4<f32>, // x: columns, y: rows, z: cycles, w: useFrameBlend (0.0 | 1.0)
    renderConfig2: vec4<f32>,  // x: softParticleDistance, yzw: reserved
};

@group(1) @binding(0) var<uniform> vertexUniforms: ParticleVertexUniforms;

struct InputData {
    @location(0) a_position: vec3<f32>,
    @location(1) a_normal: vec3<f32>,
    @location(2) a_uv: vec2<f32>,
    @location(3) a_tangent: vec4<f32>,
    @location(4) p_posAge: vec4<f32>,  // xyz: position, w: age
    @location(5) p_velLife: vec4<f32>, // xyz: velocity, w: life
    @location(6) p_rotSize: vec4<f32>, // xyz: rotation, w: size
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
    @location(12) particleLifeRatio: f32,
    @location(13) particleFlipbook: vec4<f32>, // xy: next frame UV, z: blend factor (0..1), w: softParticleDistance
    @location(14) @interpolate(flat) receiveShadow: f32,
    @location(15) @interpolate(flat) pickingId: vec4<f32>,
};

fn rotationMat3(t: vec3<f32>) -> mat3x3<f32> {
    let sx = sin(t.x); let cx = cos(t.x);
    let sy = sin(t.y); let cy = cos(t.y);
    let sz = sin(t.z); let cz = cos(t.z);

    let mx = mat3x3<f32>(
        1.0, 0.0, 0.0,
        0.0, cx, -sx,
        0.0, sx, cx
    );
    let my = mat3x3<f32>(
        cy, 0.0, sy,
        0.0, 1.0, 0.0,
        -sy, 0.0, cy
    );
    let mz = mat3x3<f32>(
        cz, -sz, 0.0,
        sz, cz, 0.0,
        0.0, 0.0, 1.0
    );
    return mx * my * mz;
}

@vertex
fn main(inputData: InputData) -> VertexOutput {
    var output: VertexOutput;

    let age = inputData.p_posAge.w;
    let life = inputData.p_velLife.w;
    let size = inputData.p_rotSize.w;

    // Dead 또는 크기 0 파티클 즉시 클리핑 (Fragment 비용 0)
    if (life <= 0.0 || age >= life || size <= 0.0) {
        output.position = vec4<f32>(0.0, 0.0, 0.0, 0.0);
        return output;
    }

    let u_projectionViewMatrix = systemUniforms.projection.projectionViewMatrix;
    let u_viewMatrix = systemUniforms.camera.viewMatrix;
    let u_cameraPosition = systemUniforms.camera.cameraPosition;

    let globalVertexData = globalVertexSSBO[vertexUniforms.renderConfig0.z];
    let u_modelMatrix = globalVertexData.matrixList.modelMatrix;

    let renderMode = vertexUniforms.renderConfig0.x;
    let isLocalSpace = vertexUniforms.renderConfig0.y == 1u;

    var worldCenter = inputData.p_posAge.xyz;
    if (isLocalSpace) {
        worldCenter = (u_modelMatrix * vec4<f32>(worldCenter, 1.0)).xyz;
    }

    var worldVertexPos: vec3<f32>;
    var worldNormal: vec3<f32>;

    if (renderMode == 2u) {
        // 3D Mesh 모드 (정규직교 3x3 회전 행렬 — mat4_inverse 불필요)
        let rotMat = rotationMat3(inputData.p_rotSize.xyz);
        let localOffset = rotMat * (inputData.a_position * size);
        let localNormal = rotMat * inputData.a_normal;
        if (isLocalSpace) {
            worldVertexPos = worldCenter + (u_modelMatrix * vec4<f32>(localOffset, 0.0)).xyz;
            worldNormal = normalize((u_modelMatrix * vec4<f32>(localNormal, 0.0)).xyz);
        } else {
            worldVertexPos = worldCenter + localOffset;
            worldNormal = localNormal;
        }
    } else {
        var useStretched = false;
        if (renderMode == 1u) {
            // Stretched Billboard: 속도 벡터 방향 정렬 + 속력 비례 신장 (0속도/평행 시 일반 Billboard 폴백)
            let rawVel = inputData.p_velLife.xyz;
            let worldVel = select(rawVel, (u_modelMatrix * vec4<f32>(rawVel, 0.0)).xyz, isLocalSpace);
            let velLenSq = dot(worldVel, worldVel);
            let viewDirRaw = u_cameraPosition - worldCenter;
            let viewDirLen = length(viewDirRaw);
            let viewDir = select(vec3<f32>(0.0, 0.0, 1.0), viewDirRaw / viewDirLen, viewDirLen > 1e-6);

            if (velLenSq > 1e-6) {
                let velLen = sqrt(velLenSq);
                let upVec = worldVel / velLen;
                if (abs(dot(upVec, viewDir)) < 0.999) {
                    let rightVec = normalize(cross(upVec, viewDir));
                    let stretchY = size * max(vertexUniforms.renderConfig1.z + velLen * vertexUniforms.renderConfig1.w, 0.01);
                    worldVertexPos = worldCenter + rightVec * (inputData.a_position.x * size) + upVec * (inputData.a_position.y * stretchY);
                    worldNormal = viewDir;
                    useStretched = true;
                }
            }
        }

        if (!useStretched) {
            // 일반 Billboard 모드 (카메라 View 행렬에서 Right/Up/Forward 직접 추출)
            let camRight = vec3<f32>(u_viewMatrix[0][0], u_viewMatrix[1][0], u_viewMatrix[2][0]);
            let camUp = vec3<f32>(u_viewMatrix[0][1], u_viewMatrix[1][1], u_viewMatrix[2][1]);
            let camForward = vec3<f32>(u_viewMatrix[0][2], u_viewMatrix[1][2], u_viewMatrix[2][2]);

            let rotZ = inputData.p_rotSize.z;
            let c = cos(rotZ);
            let s = sin(rotZ);
            let rx = inputData.a_position.x * c - inputData.a_position.y * s;
            let ry = inputData.a_position.x * s + inputData.a_position.y * c;

            worldVertexPos = worldCenter + (camRight * rx + camUp * ry) * size;
            worldNormal = camForward;
        }
    }

    let clipPos = u_projectionViewMatrix * vec4<f32>(worldVertexPos, 1.0);
    let lifeRatio = clamp(age / max(life, 1e-5), 0.0, 1.0);
    let useColorLut = (vertexUniforms.renderConfig0.w & 1u) != 0u;
    let alphaFactor = select(
        mix(vertexUniforms.renderConfig1.x, vertexUniforms.renderConfig1.y, lifeRatio),
        1.0,
        useColorLut
    );

    // Flipbook 스프라이트 시트 타일 UV 및 인접 프레임 블렌드 계수 계산
    var uv0 = inputData.a_uv;
    var flipbookData = vec3<f32>(0.0, 0.0, 0.0);
    let fbCols = max(u32(vertexUniforms.flipbookConfig.x), 1u);
    let fbRows = max(u32(vertexUniforms.flipbookConfig.y), 1u);
    if (fbCols > 1u || fbRows > 1u) {
        let totalFrames = fbCols * fbRows;
        let f = lifeRatio * f32(totalFrames) * max(vertexUniforms.flipbookConfig.z, 0.01);
        let frameFloor = u32(floor(f));
        let idx0 = frameFloor % totalFrames;
        let idx1 = (idx0 + 1u) % totalFrames;
        let invGrid = vec2<f32>(1.0 / f32(fbCols), 1.0 / f32(fbRows));

        let col0 = f32(idx0 % fbCols);
        let row0 = f32(idx0 / fbCols);
        uv0 = (vec2<f32>(col0, row0) + inputData.a_uv) * invGrid;

        if (vertexUniforms.flipbookConfig.w >= 0.5) {
            let col1 = f32(idx1 % fbCols);
            let row1 = f32(idx1 / fbCols);
            let uv1 = (vec2<f32>(col1, row1) + inputData.a_uv) * invGrid;
            flipbookData = vec3<f32>(uv1, fract(f));
        }
    }

    output.position = clipPos;
    output.vertexPosition = worldVertexPos;
    output.vertexNormal = worldNormal;
    output.uv = uv0;
    output.currentClipPos = clipPos;
    output.prevClipPos = clipPos;
    output.globalFragmentSlotIndex = globalVertexData.globalFragmentSlotIndex;
    output.combinedOpacity = globalVertexData.combinedOpacity * alphaFactor;
    output.particleLifeRatio = lifeRatio;
    output.particleFlipbook = vec4<f32>(flipbookData, vertexUniforms.renderConfig2.x);
    output.receiveShadow = 0.0;
    output.pickingId = vec4<f32>(0.0);
    return output;
}
