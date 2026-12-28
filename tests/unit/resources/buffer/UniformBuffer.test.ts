import {describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../../src/context/RedGPUContext';
import UniformBuffer from '../../../../src/resources/buffer/uniformBuffer/UniformBuffer';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

vi.hoisted(() => {
    const g = globalThis as any;
    g.GPUBufferUsage ??= {
        INDEX: 0x0010,
        VERTEX: 0x0020,
        UNIFORM: 0x0040,
        STORAGE: 0x0080,
        COPY_DST: 0x0008,
    };
    g.GPUTextureUsage ??= {
        COPY_SRC: 0x01,
        COPY_DST: 0x02,
        TEXTURE_BINDING: 0x04,
        STORAGE_BINDING: 0x08,
        RENDER_ATTACHMENT: 0x10,
    };
    g.GPUColorWrite ??= {RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15};
    g.GPUShaderStage ??= {VERTEX: 1, FRAGMENT: 2, COMPUTE: 4};
    g.GPUMapMode ??= {READ: 1, WRITE: 2};
});

const createMockRedGPUContext = () => {
    const writes: Array<{ offset: number; snapshot: number[]; ref: any }> = [];
    const writeBuffer = vi.fn((_buf: any, offset: number, data: ArrayBufferView) => {
        const arr = Array.from(data as any as ArrayLike<number>);
        writes.push({offset, snapshot: arr, ref: data});
    });
    const table = new Map<string, any>();
    const managedUniformBufferState = {table, videoMemory: 0};

    const redGPUContext: any = Object.create(RedGPUContext.prototype);
    Object.defineProperties(redGPUContext, {
        destroyed: {
            value: false,
            configurable: true,
        },
        gpuDevice: {
            value: {
                createBuffer: vi.fn((desc: GPUBufferDescriptor) => ({
                    size: desc.size,
                    label: desc.label || '',
                    destroy: vi.fn(),
                })),
                queue: {writeBuffer},
            },
            configurable: true,
        },
        commandEncoderManager: {
            value: {addDeferredDestroy: vi.fn()},
            configurable: true,
        },
        resourceManager: {
            value: {
                managedUniformBufferState,
                createManagedBuffer: vi.fn((desc: GPUBufferDescriptor) => redGPUContext.gpuDevice.createBuffer(desc)),
                registerManagementResource: vi.fn((resource: any, state: any) => {
                    table.set(resource.cacheKey, state);
                    managedUniformBufferState.videoMemory += resource.size;
                }),
                unregisterManagementResource: vi.fn((resource: any) => {
                    if (table.has(resource.cacheKey)) {
                        managedUniformBufferState.videoMemory -= resource.size;
                        table.delete(resource.cacheKey);
                    }
                }),
            },
            configurable: true,
        },
    });

    return {redGPUContext, writes, writeBuffer};
};

describe('Resource.UniformBuffer writeOnlyBuffer (unit)', () => {
    // 스칼라(number/boolean) 및 소형 배열 기록 시 스크래치 뷰를 재사용하며 정확한 바이트를 업로드하는지 검증
    it('reuses scratch views for scalar and small array uploads and preserves fallback for Uint16Array', () => {
        const {redGPUContext, writes} = createMockRedGPUContext();
        const ub = new UniformBuffer(redGPUContext, new ArrayBuffer(64), 'testUniform');
        writes.length = 0;

        ub.writeOnlyBuffer({View: Float32Array, uniformOffset: 0}, 3.5);
        ub.writeOnlyBuffer({View: Float32Array, uniformOffset: 4}, 7.25);
        expect(writes[0].ref).toBe(writes[1].ref);
        expect(writes[0].snapshot[0]).toBeCloseTo(3.5, 5);
        expect(writes[1].snapshot[0]).toBeCloseTo(7.25, 5);

        ub.writeOnlyBuffer({View: Uint32Array, uniformOffset: 8}, true);
        ub.writeOnlyBuffer({View: Uint32Array, uniformOffset: 12}, false);
        expect(writes[2].ref).toBe(writes[3].ref);
        expect(writes[2].snapshot).toEqual([1]);
        expect(writes[3].snapshot).toEqual([0]);

        ub.writeOnlyBuffer({View: Float32Array, uniformOffset: 16}, [1, 2, 3]);
        ub.writeOnlyBuffer({View: Float32Array, uniformOffset: 32}, [4, 5, 6]);
        expect(writes[4].ref).toBe(writes[5].ref);
        expect(writes[4].snapshot).toEqual([1, 2, 3]);
        expect(writes[5].snapshot).toEqual([4, 5, 6]);

        ub.writeOnlyBuffer({View: Int32Array, uniformOffset: 48}, [-10, 20]);
        expect(writes[6].snapshot).toEqual([-10, 20]);

        // Uint16Array 폴백 정상 동작 확인
        ub.writeOnlyBuffer({View: Uint16Array, uniformOffset: 56}, [100, 200]);
        expect(writes[7].snapshot).toEqual([100, 200]);

        // destroy 이후 writeOnlyBuffer 호출 무시 확인
        ub.destroy();
        const countBefore = writes.length;
        ub.writeOnlyBuffer({View: Float32Array, uniformOffset: 0}, 99);
        expect(writes.length).toBe(countBefore);
    });
});
