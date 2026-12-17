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
    curlParams: vec4<f32>,          // x: strength, y: frequency, z: scrollSpeed, w: reserved
    windParams: vec4<f32>,          // x: windX, y: windY, z: windZ, w: windSpeed
    collisionParams0: vec4<f32>,    // x: mode (0=none, 1=plane), y: planeY, z: bounce, w: friction
    collisionParams1: vec4<f32>,    // x: lifeLoss, yzw: reserved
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

// 3D Simplex Noise & 비압축성 3D Curl Noise (Stage 4)
fn mod289Vec3(x: vec3<f32>) -> vec3<f32> {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}

fn mod289Vec4(x: vec4<f32>) -> vec4<f32> {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}

fn permuteVec4(x: vec4<f32>) -> vec4<f32> {
    return mod289Vec4(((x * 34.0) + 1.0) * x);
}

fn taylorInvSqrtVec4(r: vec4<f32>) -> vec4<f32> {
    return 1.79284291400159 - 0.85373472095314 * r;
}

fn snoise3D(v: vec3<f32>) -> f32 {
    let C = vec2<f32>(1.0 / 6.0, 1.0 / 3.0);
    let D = vec4<f32>(0.0, 0.5, 1.0, 2.0);

    var i = floor(v + dot(v, C.yyy));
    let x0 = v - i + dot(i, C.xxx);

    let g = step(x0.yzx, x0.xyz);
    let l = 1.0 - g;
    let i1 = min(g.xyz, l.zxy);
    let i2 = max(g.xyz, l.zxy);

    let x1 = x0 - i1 + C.xxx;
    let x2 = x0 - i2 + C.yyy;
    let x3 = x0 - D.yyy;

    i = mod289Vec3(i);
    let p = permuteVec4(
        permuteVec4(
            permuteVec4(i.z + vec4<f32>(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4<f32>(0.0, i1.y, i2.y, 1.0)
        )
        + i.x + vec4<f32>(0.0, i1.x, i2.x, 1.0)
    );

    let n_ = 0.142857142857;
    let ns = n_ * D.wyz - D.xzx;

    let j = p - 49.0 * floor(p * ns.z * ns.z);
    let x_ = floor(j * ns.z);
    let y_ = floor(j - 7.0 * x_);

    let x = x_ * ns.x + ns.yyyy;
    let y = y_ * ns.x + ns.yyyy;
    let h = 1.0 - abs(x) - abs(y);

    let b0 = vec4<f32>(x.xy, y.xy);
    let b1 = vec4<f32>(x.zw, y.zw);

    let s0 = floor(b0) * 2.0 + 1.0;
    let s1 = floor(b1) * 2.0 + 1.0;
    let sh = -step(h, vec4<f32>(0.0));

    let a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    let a1 = b1.xzyw + s1.xzyw * sh.zzww;

    var p0 = vec3<f32>(a0.xy, h.x);
    var p1 = vec3<f32>(a0.zw, h.y);
    var p2 = vec3<f32>(a1.xy, h.z);
    var p3 = vec3<f32>(a1.zw, h.w);

    let norm = taylorInvSqrtVec4(vec4<f32>(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x;
    p1 *= norm.y;
    p2 *= norm.z;
    p3 *= norm.w;

    var m = max(0.6 - vec4<f32>(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), vec4<f32>(0.0));
    m = m * m;
    return 42.0 * dot(m * m, vec4<f32>(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

fn noisePotential3D(p: vec3<f32>) -> vec3<f32> {
    return vec3<f32>(
        snoise3D(p),
        snoise3D(p + vec3<f32>(31.416, -47.853, 12.793)),
        snoise3D(p + vec3<f32>(-23.137, 19.641, -37.219))
    );
}

fn curlNoise3D(p: vec3<f32>) -> vec3<f32> {
    let e = 0.01;
    let dx = vec3<f32>(e, 0.0, 0.0);
    let dy = vec3<f32>(0.0, e, 0.0);
    let dz = vec3<f32>(0.0, 0.0, e);

    let p_x0 = noisePotential3D(p - dx);
    let p_x1 = noisePotential3D(p + dx);
    let p_y0 = noisePotential3D(p - dy);
    let p_y1 = noisePotential3D(p + dy);
    let p_z0 = noisePotential3D(p - dz);
    let p_z1 = noisePotential3D(p + dz);

    let x = (p_y1.z - p_y0.z) - (p_z1.y - p_z0.y);
    let y = (p_z1.x - p_z0.x) - (p_x1.z - p_x0.z);
    let z = (p_x1.y - p_x0.y) - (p_y1.x - p_y0.x);
    return vec3<f32>(x, y, z) * (0.5 / e);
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
            var acc = params.gravityAndDrag.xyz;
            let drag = max(params.gravityAndDrag.w, 0.0);

            // 3D Curl Noise 난류 (curlStrength == 0이면 연산 스킵)
            let curlStrength = params.curlParams.x;
            if (curlStrength > 0.0) {
                let curlFreq = max(params.curlParams.y, 0.001);
                let curlScroll = params.curlParams.z;
                let noisePos = p.position * curlFreq + vec3<f32>(0.0, -params.timeAndCounts.y * curlScroll, 0.0);
                acc += curlNoise3D(noisePos) * curlStrength;
            }

            // WindManager 전역 바람장 + 공간 위상 돌풍
            let windVec = params.windParams.xyz;
            if (dot(windVec, windVec) > 1e-8) {
                let gust = 0.75 + 0.25 * sin(params.timeAndCounts.y * params.windParams.w + p.position.x * 0.25 + p.position.z * 0.25);
                acc += windVec * gust;
            }

            p.velocity = (p.velocity + acc * dt) * exp(-drag * dt);
            p.position += p.velocity * dt;

            // Plane 바닥 평면 충돌 (collisionMode == 1u)
            let collisionMode = u32(params.collisionParams0.x + 0.5);
            if (collisionMode == 1u) {
                let planeY = params.collisionParams0.y;
                if (p.position.y < planeY && p.velocity.y < 0.0) {
                    let bounce = params.collisionParams0.z;
                    let friction = params.collisionParams0.w;
                    let lifeLoss = params.collisionParams1.x;
                    let impactSpeed = -p.velocity.y;
                    p.position.y = planeY;
                    p.velocity = vec3<f32>(
                        p.velocity.x * (1.0 - friction),
                        impactSpeed * bounce,
                        p.velocity.z * (1.0 - friction)
                    );
                    if (impactSpeed > 0.25 && lifeLoss > 0.0) {
                        p.age += p.life * lifeLoss;
                        if (p.age >= p.life) {
                            p.life = 0.0;
                        }
                    }
                }
            }

            if (p.life > 0.0) {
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
    }

    particles[index] = p;
}
