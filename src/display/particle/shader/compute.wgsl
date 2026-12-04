// RedGPU Stateful GPU Particle Compute Shader (64B Particle SSBO / 256B SimParams UBO)

const TWO_PI: f32 = 6.28318530718;

struct Particle {
    position: vec3<f32>,     // offset  0 (12B)
    age: f32,                // offset 12 ( 4B) ─ 16B

    velocity: vec3<f32>,     // offset 16 (12B)
    life: f32,               // offset 28 ( 4B) ─ 32B

    rotation: vec3<f32>,     // offset 32 (12B)
    size: f32,               // offset 44 ( 4B) ─ 48B

    startSize: f32,          // offset 48 ( 4B)
    endSize: f32,            // offset 52 ( 4B)
    angularVelocityZ: f32,   // offset 56 ( 4B)
    seed: u32,               // offset 60 ( 4B) ─ 64B (16B 정렬, 패딩 0B)
};

struct SimParams {
    timeAndCounts: vec4<f32>,       // x: dt, y: totalTime, z: maxParticles, w: simulationSpace (0=world, 1=local)
    spawnParams: vec4<f32>,         // x: spawnStartIndex, y: spawnCount, z: frameSeed, w: flags (bit0: clear, bit1: isMeshMode)
    emitterWorldMatrix: mat4x4<f32>,// offset 32..95 (64B)
    lifeAndSpeed: vec4<f32>,        // x: lifeMin, y: lifeMax, z: speedMin, w: speedMax
    sizeRange: vec4<f32>,           // x: startSizeMin, y: startSizeMax, z: endSizeMin, w: endSizeMax
    rotationRange: vec4<f32>,       // x: startRotMin, y: startRotMax, z: angularVelMin, w: angularVelMax
    shapeParams0: vec4<f32>,        // Stage 2 예약 (shapeType, param0, param1, param2)
    shapeParams1: vec4<f32>,        // Stage 2 예약 (innerRadius, meshTriCount, emitFromShell, pad)
    gravityAndDrag: vec4<f32>,      // x: gravityX, y: gravityY, z: gravityZ, w: drag
    curlParams: vec4<f32>,          // Stage 4 예약 (strength, frequency, scrollSpeed, octaves)
    windParams: vec4<f32>,          // Stage 4 예약 (windX, windY, windZ, windSpeed)
    collisionParams0: vec4<f32>,    // Stage 4 예약 (mode, planeY, bounce, friction)
    collisionParams1: vec4<f32>,    // Stage 4 예약 (lifeLoss, landscapeSizeX, landscapeSizeZ, heightScale)
};

@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read_write> particles: array<Particle>;

fn pcgHash(input: u32) -> u32 {
    let state = input * 747796405u + 2891336453u;
    let word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

fn rand01(seed: ptr<function, u32>) -> f32 {
    *seed = pcgHash(*seed);
    return f32(*seed) * (1.0 / 4294967296.0);
}

fn randRange(seed: ptr<function, u32>, minVal: f32, maxVal: f32) -> f32 {
    return minVal + (maxVal - minVal) * rand01(seed);
}

fn uniformSphereDirection(seed: ptr<function, u32>) -> vec3<f32> {
    let z = 2.0 * rand01(seed) - 1.0;
    let theta = TWO_PI * rand01(seed);
    let rXY = sqrt(max(1.0 - z * z, 0.0));
    return vec3<f32>(rXY * cos(theta), z, rXY * sin(theta));
}

@compute @workgroup_size(64, 1, 1)
fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let index = gid.x;
    let maxParticles = u32(params.timeAndCounts.z);
    if (index >= maxParticles) {
        return;
    }

    var p = particles[index];

    let flags = u32(params.spawnParams.w);
    let clearAll = (flags & 1u) != 0u;
    if (clearAll) {
        p.life = 0.0;
        p.age = 0.0;
        particles[index] = p;
        return;
    }

    let dt = params.timeAndCounts.x;
    let spawnStartIndex = u32(params.spawnParams.x);
    let spawnCount = u32(params.spawnParams.y);
    let spawnOffset = (index + maxParticles - spawnStartIndex) % maxParticles;

    if (spawnOffset < spawnCount) {
        var seed = pcgHash(p.seed ^ u32(params.spawnParams.z) ^ (index * 1664525u + 1013904223u));
        let localPos = vec3<f32>(0.0, 0.0, 0.0);
        let localDir = uniformSphereDirection(&seed);
        let speed = randRange(&seed, params.lifeAndSpeed.z, params.lifeAndSpeed.w);

        let isLocalSpace = u32(params.timeAndCounts.w) == 1u;
        if (isLocalSpace) {
            p.position = localPos;
            p.velocity = localDir * speed;
        } else {
            p.position = (params.emitterWorldMatrix * vec4<f32>(localPos, 1.0)).xyz;
            let worldDirRaw = (params.emitterWorldMatrix * vec4<f32>(localDir, 0.0)).xyz;
            let worldDirLen = length(worldDirRaw);
            let worldDir = select(localDir, worldDirRaw / worldDirLen, worldDirLen > 1e-6);
            p.velocity = worldDir * speed;
        }

        p.age = 0.0;
        p.life = max(randRange(&seed, params.lifeAndSpeed.x, params.lifeAndSpeed.y), 1e-4);

        let startSize = randRange(&seed, params.sizeRange.x, params.sizeRange.y);
        let endSize = randRange(&seed, params.sizeRange.z, params.sizeRange.w);
        p.startSize = startSize;
        p.endSize = endSize;
        p.size = startSize;

        let isMeshMode = (flags & 2u) != 0u;
        let startRotZ = randRange(&seed, params.rotationRange.x, params.rotationRange.y);
        if (isMeshMode) {
            p.rotation = vec3<f32>(
                randRange(&seed, params.rotationRange.x, params.rotationRange.y),
                randRange(&seed, params.rotationRange.x, params.rotationRange.y),
                startRotZ
            );
        } else {
            p.rotation = vec3<f32>(0.0, 0.0, startRotZ);
        }
        p.angularVelocityZ = randRange(&seed, params.rotationRange.z, params.rotationRange.w);
        p.seed = seed;
    } else if (p.life > 0.0) {
        p.age += dt;
        if (p.age >= p.life) {
            p.life = 0.0;
        } else {
            let gravity = params.gravityAndDrag.xyz;
            let drag = max(params.gravityAndDrag.w, 0.0);
            p.velocity = (p.velocity + gravity * dt) * exp(-drag * dt);
            p.position += p.velocity * dt;

            let isMeshMode = (flags & 2u) != 0u;
            if (isMeshMode) {
                var axisSeed = p.seed;
                let tumbleAxis = uniformSphereDirection(&axisSeed);
                p.rotation += tumbleAxis * (p.angularVelocityZ * dt);
            } else {
                p.rotation.z += p.angularVelocityZ * dt;
            }

            let lifeRatio = clamp(p.age / max(p.life, 1e-5), 0.0, 1.0);
            p.size = mix(p.startSize, p.endSize, lifeRatio);
        }
    }

    particles[index] = p;
}
