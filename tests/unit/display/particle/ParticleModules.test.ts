import {beforeAll, describe, expect, it} from 'vitest';
import PARTICLE_COLLISION_MODE from '../../../../src/display/particle/PARTICLE_COLLISION_MODE';
import PARTICLE_SHAPE_TYPE from '../../../../src/display/particle/PARTICLE_SHAPE_TYPE';
import ParticleCollisionModule from '../../../../src/display/particle/core/modules/ParticleCollisionModule';
import {bakeColorGradientToLUT} from '../../../../src/display/particle/core/modules/ParticleColorOverLifetimeModule';
import ParticleEmissionModule from '../../../../src/display/particle/core/modules/ParticleEmissionModule';
import ParticleFlipbookModule from '../../../../src/display/particle/core/modules/ParticleFlipbookModule';
import ParticleForcesModule from '../../../../src/display/particle/core/modules/ParticleForcesModule';
import ParticleShapeModule from '../../../../src/display/particle/core/modules/ParticleShapeModule';

beforeAll(() => {
    if (typeof (globalThis as any).GPUBufferUsage === 'undefined') {
        (globalThis as any).GPUBufferUsage = {
            COPY_DST: 0x0008,
            STORAGE: 0x0080,
            UNIFORM: 0x0040,
            VERTEX: 0x0020,
        };
    }
});

const createMockContext = () => {
    const uploadedBuffers: Float32Array[] = [];
    const destroyedBuffers: GPUBuffer[] = [];
    let bufferId = 0;

    const redGPUContext = {
        gpuDevice: {
            createBuffer: (desc: GPUBufferDescriptor) => ({
                label: desc.label,
                size: desc.size,
                usage: desc.usage,
                id: ++bufferId,
            }),
            queue: {
                writeBuffer: (_buffer: GPUBuffer, _offset: number, data: ArrayBufferView) => {
                    uploadedBuffers.push(new Float32Array(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)));
                },
            },
        },
        commandEncoderManager: {
            addDeferredDestroy: (buffer: GPUBuffer) => {
                destroyedBuffers.push(buffer);
            },
        },
        resourceManager: {
            createManagedBuffer: (desc: GPUBufferDescriptor) => redGPUContext.gpuDevice.createBuffer(desc),
        },
    };

    return {redGPUContext, uploadedBuffers, destroyedBuffers};
};

describe('Display.Particle Modules (Stage 1~2)', () => {
    it('ParticleEmissionModule clamps invalid rate/duration and toggles loop', () => {
        const emission = new ParticleEmissionModule();
        expect(emission.rate).toBe(120);
        expect(emission.duration).toBe(5.0);
        expect(emission.loop).toBe(true);

        emission.rate = -50;
        expect(emission.rate).toBe(0);

        emission.duration = 0;
        expect(emission.duration).toBeGreaterThan(0);

        emission.loop = false;
        expect(emission.loop).toBe(false);
    });

    it('ParticleShapeModule writes exact 16B-aligned SimParams offsets (36..43)', () => {
        const {redGPUContext} = createMockContext();
        const shape = new ParticleShapeModule(redGPUContext as any, () => {
        });
        const simParams = new Float32Array(64);

        // Box 모드 검증
        shape.type = PARTICLE_SHAPE_TYPE.BOX;
        shape.boxSize = [3, 4, 5];
        shape.randomizeDirection = 0.75;
        shape.writeSimParams(simParams);

        expect(simParams[36]).toBe(1); // BOX code
        expect(simParams[37]).toBe(3);
        expect(simParams[38]).toBe(4);
        expect(simParams[39]).toBe(5);
        expect(simParams[43]).toBeCloseTo(0.75, 5);

        // Cone / Circle 모드 검증 (innerRadius는 radius 이하로 클램핑)
        shape.type = PARTICLE_SHAPE_TYPE.CIRCLE;
        shape.radius = 2.0;
        shape.innerRadius = 5.0; // radius 초과 입력
        shape.emitFromShell = true;
        shape.writeSimParams(simParams);

        expect(simParams[36]).toBe(5); // CIRCLE code
        expect(simParams[37]).toBe(2.0);
        expect(simParams[40]).toBe(2.0); // innerRadius clamped to radius
        expect(simParams[42]).toBe(1.0); // emitFromShell
    });

    it('ParticleShapeModule.setSourceGeometry builds exact area-proportional CDF and skips degenerate triangles', () => {
        const {redGPUContext, uploadedBuffers, destroyedBuffers} = createMockContext();
        let notifyCount = 0;
        const shape = new ParticleShapeModule(redGPUContext as any, () => {
            notifyCount++;
        });

        // 삼각형 3개:
        // T0: 밑변 1, 높이 2 -> 넓이 1.0 (전체 4.0 중 25%)
        // T1: 퇴화 삼각형 (일직선) -> 넓이 0.0 (스킵되어야 함)
        // T2: 밑변 3, 높이 2 -> 넓이 3.0 (전체 4.0 중 75%)
        const vertexData = new Float32Array([
            // T0
            0, 0, 0, 1, 0, 0, 0, 2, 0,
            // T1 (degenerate)
            0, 0, 0, 1, 0, 0, 2, 0, 0,
            // T2
            0, 0, 0, 3, 0, 0, 0, 2, 0,
        ]);
        const mockGeometry = {
            vertexBuffer: {
                data: vertexData,
                stride: 3,
                vertexCount: 9,
            },
            indexBuffer: null as any,
        };

        shape.setSourceGeometry(mockGeometry as any);

        expect(notifyCount).toBe(1);
        expect(shape.meshTriangleCount).toBe(2); // 퇴화 삼각형 1개 제외
        expect(uploadedBuffers.length).toBe(1);

        const packed = uploadedBuffers[0];
        expect(packed.length).toBe(2 * 16); // 유효 삼각형 2개 * 16 floats (64B)
        // T0 CDF = 1 / (1 + 3) = 0.25
        expect(packed[3]).toBeCloseTo(0.25, 5);
        // T2 CDF = 1.0 (마지막 삼각형 정확히 1.0 고정)
        expect(packed[16 + 3]).toBe(1.0);
        // 면 법선 Z+ 확인: (1,0,0) x (0,2,0) = (0,0,2) -> normalized (0,0,1)
        expect(packed[12]).toBeCloseTo(0, 5);
        expect(packed[13]).toBeCloseTo(0, 5);
        expect(packed[14]).toBeCloseTo(1, 5);

        // destroy 시 버퍼 지연 해제 검증
        shape.destroy();
        expect(destroyedBuffers.length).toBe(1);
        expect(shape.meshTriangleCount).toBe(0);
    });

    it('bakeColorGradientToLUT interpolates unsorted multi-stop RGBA8 gradients accurately', () => {
        const lut = new Uint8Array(5 * 4); // width = 5 -> time = 0, 0.25, 0.5, 0.75, 1.0
        bakeColorGradientToLUT(
            [
                {time: 1.0, color: [0.0, 0.0, 1.0, 0.0]},
                {time: 0.0, color: [1.0, 0.0, 0.0, 1.0]},
            ],
            lut,
            5
        );

        // t = 0.0 -> red, alpha 255
        expect(lut[0]).toBe(255);
        expect(lut[2]).toBe(0);
        expect(lut[3]).toBe(255);

        // t = 0.5 (index 2) -> purple (128, 0, 128, 128)
        expect(lut[8]).toBe(128);
        expect(lut[9]).toBe(0);
        expect(lut[10]).toBe(128);
        expect(lut[11]).toBe(128);

        // t = 1.0 (index 4) -> blue, alpha 0
        expect(lut[16]).toBe(0);
        expect(lut[18]).toBe(255);
        expect(lut[19]).toBe(0);
    });

    it('ParticleFlipbookModule validates columns/rows bounds and triggers change callback', () => {
        let changeCount = 0;
        const flipbook = new ParticleFlipbookModule(() => {
            changeCount++;
        });
        expect(flipbook.columns).toBe(1);
        expect(flipbook.rows).toBe(1);
        expect(flipbook.cycles).toBe(1.0);
        expect(flipbook.useFrameBlend).toBe(true);

        flipbook.set(4, 4, false, 2.5);
        expect(flipbook.columns).toBe(4);
        expect(flipbook.rows).toBe(4);
        expect(flipbook.useFrameBlend).toBe(false);
        expect(flipbook.cycles).toBe(2.5);
        expect(changeCount).toBe(1);

        expect(() => {
            flipbook.columns = 0;
        }).toThrow();
    });

    it('ParticleForcesModule clamps negative/NaN values safely', () => {
        const forces = new ParticleForcesModule();
        expect(forces.curlNoiseStrength).toBe(0);
        expect(forces.useWind).toBe(false);
        expect(forces.windMultiplier).toBe(1.0);

        forces.curlNoiseStrength = -5;
        expect(forces.curlNoiseStrength).toBe(0);
        forces.curlNoiseStrength = 4.5;
        forces.curlNoiseStrength = Number.NaN;
        expect(forces.curlNoiseStrength).toBe(4.5);

        forces.curlNoiseFrequency = 0;
        expect(forces.curlNoiseFrequency).toBeCloseTo(0.001, 5);
        forces.useWind = true;
        forces.windMultiplier = 2.5;
        expect(forces.useWind).toBe(true);
        expect(forces.windMultiplier).toBe(2.5);
    });

    it('ParticleCollisionModule clamps bounce, friction, lifeLoss to [0, 1]', () => {
        const collision = new ParticleCollisionModule();
        expect(collision.mode).toBe(PARTICLE_COLLISION_MODE.NONE);
        expect(collision.planeY).toBe(0);

        collision.mode = PARTICLE_COLLISION_MODE.PLANE;
        collision.planeY = -1.5;
        collision.bounce = 1.8;
        collision.friction = -0.3;
        collision.lifeLoss = 0.25;

        expect(collision.mode).toBe(PARTICLE_COLLISION_MODE.PLANE);
        expect(collision.planeY).toBe(-1.5);
        expect(collision.bounce).toBe(1);
        expect(collision.friction).toBe(0);
        expect(collision.lifeLoss).toBe(0.25);
    });
});
