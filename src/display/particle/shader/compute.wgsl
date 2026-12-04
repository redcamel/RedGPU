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

struct MeshTriangle {
    v0Cdf: vec4<f32>,        // xyz: vertex0, w: normalized area CDF (0..1)
    v1: vec4<f32>,           // xyz: vertex1
    v2: vec4<f32>,           // xyz: vertex2
    normal: vec4<f32>,       // xyz: unit face normal
};

struct SimParams {
    timeAndCounts: vec4<f32>,       // x: dt, y: totalTime, z: maxParticles, w: simulationSpace (0=world, 1=local)
    spawnParams: vec4<f32>,         // x: spawnStartIndex, y: spawnCount, z: frameSeed, w: flags (bit0: clear, bit1: isMeshMode)
    emitterWorldMatrix: mat4x4<f32>,// offset 32..95 (64B)
    lifeAndSpeed: vec4<f32>,        // x: lifeMin, y: lifeMax, z: speedMin, w: speedMax
    sizeRange: vec4<f32>,           // x: startSizeMin, y: startSizeMax, z: endSizeMin, w: endSizeMax
    rotationRange: vec4<f32>,       // x: startRotMin, y: startRotMax, z: angularVelMin, w: angularVelMax
    shapeParams0: vec4<f32>,        // x: shapeType (0..7), y: radius/boxW, z: height/boxH, w: angleRad/boxD
    shapeParams1: vec4<f32>,        // x: innerRadius, y: meshTriCount, z: emitFromShell, w: randomizeDirection
    gravityAndDrag: vec4<f32>,      // x: gravityX, y: gravityY, z: gravityZ, w: drag
    curlParams: vec4<f32>,          // Stage 4 예약 (strength, frequency, scrollSpeed, octaves)
    windParams: vec4<f32>,          // Stage 4 예약 (windX, windY, windZ, windSpeed)
    collisionParams0: vec4<f32>,    // Stage 4 예약 (mode, planeY, bounce, friction)
    collisionParams1: vec4<f32>,    // Stage 4 예약 (lifeLoss, landscapeSizeX, landscapeSizeZ, heightScale)
};

struct ShapeSample {
    pos: vec3<f32>,
    dir: vec3<f32>,
};

@group(0) @binding(0) var<uniform> params: SimParams;
@group(0) @binding(1) var<storage, read_write> particles: array<Particle>;
@group(0) @binding(2) var<storage, read> meshTriangles: array<MeshTriangle>;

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

fn sampleEmitterShape(seed: ptr<function, u32>) -> ShapeSample {
    var result: ShapeSample;
    let shapeType = u32(params.shapeParams0.x);
    let p0 = params.shapeParams0.y; // radius or boxWidth
    let p1 = params.shapeParams0.z; // height or boxHeight
    let p2 = params.shapeParams0.w; // angleRad or boxDepth
    let innerRadius = params.shapeParams1.x;
    let meshTriCount = u32(params.shapeParams1.y);
    let emitFromShell = params.shapeParams1.z >= 0.5;
    let randomizeDirection = params.shapeParams1.w;

    switch (shapeType) {
        case 1u: {
            // Box
            result.pos = vec3<f32>(
                (rand01(seed) - 0.5) * p0,
                (rand01(seed) - 0.5) * p1,
                (rand01(seed) - 0.5) * p2
            );
            result.dir = vec3<f32>(0.0, 1.0, 0.0);
        }
        case 2u: {
            // Sphere (부피 비례 cbrt 적용)
            let dir = uniformSphereDirection(seed);
            let r = select(p0 * pow(rand01(seed), 1.0 / 3.0), p0, emitFromShell);
            result.pos = dir * r;
            result.dir = dir;
        }
        case 3u: {
            // Hemisphere (위쪽 반구 y >= 0)
            var dir = uniformSphereDirection(seed);
            dir.y = abs(dir.y);
            let r = select(p0 * pow(rand01(seed), 1.0 / 3.0), p0, emitFromShell);
            result.pos = dir * r;
            result.dir = dir;
        }
        case 4u: {
            // Cone (밑면 원판 + 각도 발산 + 선택적 높이 볼륨)
            let theta = TWO_PI * rand01(seed);
            let rNorm = select(sqrt(rand01(seed)), 1.0, emitFromShell);
            let cosT = cos(theta);
            let sinT = sin(theta);
            let basePos = vec3<f32>(rNorm * p0 * cosT, 0.0, rNorm * p0 * sinT);
            let tilt = rNorm * p2;
            let sinTilt = sin(tilt);
            let dir = vec3<f32>(sinTilt * cosT, cos(tilt), sinTilt * sinT);
            let h = select(rand01(seed) * p1, 0.0, p1 <= 0.0);
            result.pos = basePos + dir * h;
            result.dir = dir;
        }
        case 5u: {
            // Circle / Ring (면적 비례 sqrt 적용)
            let theta = TWO_PI * rand01(seed);
            let r2 = mix(innerRadius * innerRadius, p0 * p0, rand01(seed));
            let r = select(sqrt(max(r2, 0.0)), p0, emitFromShell);
            let dir = vec3<f32>(cos(theta), 0.0, sin(theta));
            result.pos = dir * r;
            result.dir = dir;
        }
        case 6u: {
            // Cylinder (XZ 원판/껍질 + Y 높이)
            let theta = TWO_PI * rand01(seed);
            let r = select(p0 * sqrt(rand01(seed)), p0, emitFromShell);
            let y = (rand01(seed) - 0.5) * p1;
            let dir = vec3<f32>(cos(theta), 0.0, sin(theta));
            result.pos = vec3<f32>(dir.x * r, y, dir.z * r);
            result.dir = dir;
        }
        case 7u: {
            // MeshSurface (삼각형 면적 CDF 이진 탐색 + 무게중심 좌표 균등 샘플링)
            if (meshTriCount > 0u) {
                let targetCdf = rand01(seed);
                var low: u32 = 0u;
                var high: u32 = meshTriCount - 1u;
                for (var iter: u32 = 0u; iter < 24u; iter = iter + 1u) {
                    if (low >= high) {
                        break;
                    }
                    let mid = (low + high) >> 1u;
                    if (meshTriangles[mid].v0Cdf.w < targetCdf) {
                        low = mid + 1u;
                    } else {
                        high = mid;
                    }
                }
                let tri = meshTriangles[low];
                let su = sqrt(rand01(seed));
                let v = rand01(seed);
                let b0 = 1.0 - su;
                let b1 = su * (1.0 - v);
                let b2 = su * v;
                result.pos = tri.v0Cdf.xyz * b0 + tri.v1.xyz * b1 + tri.v2.xyz * b2;
                result.dir = tri.normal.xyz;
            } else {
                result.pos = vec3<f32>(0.0, 0.0, 0.0);
                result.dir = uniformSphereDirection(seed);
            }
        }
        default: {
            // 0u: Point
            result.pos = vec3<f32>(0.0, 0.0, 0.0);
            result.dir = uniformSphereDirection(seed);
        }
    }

    if (randomizeDirection > 0.0) {
        let randDir = uniformSphereDirection(seed);
        let blended = mix(result.dir, randDir, randomizeDirection);
        let blendedLen = length(blended);
        result.dir = select(randDir, blended / blendedLen, blendedLen > 1e-6);
    }

    return result;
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
        let sample = sampleEmitterShape(&seed);
        let speed = randRange(&seed, params.lifeAndSpeed.z, params.lifeAndSpeed.w);

        let isLocalSpace = u32(params.timeAndCounts.w) == 1u;
        if (isLocalSpace) {
            p.position = sample.pos;
            p.velocity = sample.dir * speed;
        } else {
            p.position = (params.emitterWorldMatrix * vec4<f32>(sample.pos, 1.0)).xyz;
            let worldDirRaw = (params.emitterWorldMatrix * vec4<f32>(sample.dir, 0.0)).xyz;
            let worldDirLen = length(worldDirRaw);
            let worldDir = select(sample.dir, worldDirRaw / worldDirLen, worldDirLen > 1e-6);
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
