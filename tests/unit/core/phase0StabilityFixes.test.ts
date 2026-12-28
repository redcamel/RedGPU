import {describe, expect, it, vi} from 'vitest';
import DirectionalLight from '../../../src/light/lights/DirectionalLight';
import defineVector from '../../../src/defineProperty/core/defineVector';
import UniformBuffer from '../../../src/resources/buffer/uniformBuffer/UniformBuffer';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

describe('Phase 0-A stability & leak regression tests', () => {
    it('DirectionalLight ignores zero-length direction without producing NaN', () => {
        const light = new DirectionalLight([0, -1, 0]);
        const prevElevation = light.elevation;
        const prevAzimuth = light.azimuth;
        light.direction = [0, 0, 0];
        expect(Number.isNaN(light.elevation)).toBe(false);
        expect(Number.isNaN(light.azimuth)).toBe(false);
        expect(light.elevation).toBe(prevElevation);
        expect(light.azimuth).toBe(prevAzimuth);
    });

    it('defineVector does not share mutable default array across instances', () => {
        class Dummy {
            declare vec: number[];

            updateUniform() {
            }
        }

        Object.defineProperty(Dummy.prototype, 'vec', defineVector('vec', [1, 2, 3]));
        const a = new Dummy();
        const b = new Dummy();
        a.vec[0] = 99;
        expect(b.vec[0]).toBe(1);
    });

    it('UniformBuffer does not allocate a duplicate GPUBuffer on cacheKey hit', () => {
        const createBuffer = vi.fn(() => ({destroy: vi.fn()}));
        const writeBuffer = vi.fn();
        const table = new Map();
        const mockCtx: any = {
            gpuDevice: {
                createBuffer,
                queue: {writeBuffer}
            },
            resourceManager: {
                managedUniformBufferState: {table, videoMemory: 0},
                createManagedBuffer: () => createBuffer(),
                registerManagementResource: (buf: any, state: any) => {
                    table.set(buf.name, state);
                }
            }
        };
        Object.defineProperty(mockCtx, 'constructor', {value: {name: 'RedGPUContext'}});
        const origUsage = (globalThis as any).GPUBufferUsage;
        (globalThis as any).GPUBufferUsage = {UNIFORM: 64, COPY_DST: 8, COPY_SRC: 4};
        try {
            const data = new ArrayBuffer(16);
            const first = new UniformBuffer(mockCtx, data, 'lbl', 'shared_cache_key');
            const second = new UniformBuffer(mockCtx, data, 'lbl', 'shared_cache_key');
            expect(second).toBe(first);
            expect(createBuffer).toHaveBeenCalledTimes(1);
            expect(writeBuffer).toHaveBeenCalledTimes(1);
        } finally {
            (globalThis as any).GPUBufferUsage = origUsage;
        }
    });
});
