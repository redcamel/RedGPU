import {describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../../src/context/RedGPUContext';
import IndexBuffer from '../../../../src/resources/buffer/indexBuffer/IndexBuffer';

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
    const createdBuffers: Array<{ size: number; label: string; destroy: ReturnType<typeof vi.fn> }> = [];
    const deferredDestroyed: any[] = [];
    const writeBuffer = vi.fn();
    const table = new Map<string, any>();
    const managedIndexBufferState = {
        table,
        videoMemory: 0,
    };

    const redGPUContext: any = Object.create(RedGPUContext.prototype);
    Object.defineProperties(redGPUContext, {
        gpuDevice: {
            value: {
                createBuffer: vi.fn((desc: GPUBufferDescriptor) => {
                    const buf = {
                        size: desc.size,
                        label: desc.label || '',
                        destroy: vi.fn(),
                    };
                    createdBuffers.push(buf);
                    return buf;
                }),
                queue: {
                    writeBuffer,
                },
            },
            configurable: true,
        },
        commandEncoderManager: {
            value: {
                addDeferredDestroy: vi.fn((res: any) => deferredDestroyed.push(res)),
            },
            configurable: true,
        },
        resourceManager: {
            value: {
                managedIndexBufferState,
                createManagedBuffer: vi.fn((desc: GPUBufferDescriptor) => redGPUContext.gpuDevice.createBuffer(desc)),
                registerManagementResource: vi.fn((resource: any, state: any) => {
                    table.set(resource.cacheKey, state);
                    managedIndexBufferState.videoMemory += resource.size;
                }),
                unregisterManagementResource: vi.fn((resource: any) => {
                    if (table.has(resource.cacheKey)) {
                        managedIndexBufferState.videoMemory -= resource.size;
                        table.delete(resource.cacheKey);
                    }
                }),
            },
            configurable: true,
        },
    });

    return {redGPUContext, createdBuffers, deferredDestroyed, writeBuffer, managedIndexBufferState};
};

describe('Resource.IndexBuffer (unit)', () => {
    // 동일 바이트 크기 changeData 호출 시 GPUBuffer를 인플레이스 재사용하고 dirty 리스너를 통지하는지 검증
    it('reuses GPUBuffer in-place on same-size changeData and notifies dirty listeners', () => {
        const {
            redGPUContext,
            createdBuffers,
            deferredDestroyed,
            writeBuffer,
            managedIndexBufferState
        } = createMockRedGPUContext();
        const ib = new IndexBuffer(redGPUContext, new Uint32Array([0, 1, 2]));
        const listener = vi.fn();
        ib.__addDirtyPipelineListener(listener);

        expect(createdBuffers.length).toBe(1);
        expect(managedIndexBufferState.videoMemory).toBe(12);
        expect(ib.indexCount).toBe(3);
        expect(ib.triangleCount).toBe(1);
        expect(ib.format).toBe('uint32');

        const firstBuffer = ib.gpuBuffer;
        // 동일 바이트(12B)이지만 Uint16Array(6)로 포맷 전환 시에도 GPUBuffer 재사용 + notifyUpdate 호출
        ib.changeData(new Uint16Array([0, 1, 2, 2, 3, 0]));

        expect(createdBuffers.length).toBe(1);
        expect(deferredDestroyed.length).toBe(0);
        expect(ib.gpuBuffer).toBe(firstBuffer);
        expect(ib.indexCount).toBe(6);
        expect(ib.triangleCount).toBe(2);
        expect(ib.format).toBe('uint16');
        expect(managedIndexBufferState.videoMemory).toBe(12);
        expect(listener).toHaveBeenCalledTimes(1);
        expect(writeBuffer).toHaveBeenCalledTimes(2);
    });

    // 바이트 크기 변경 changeData 호출 시 기존 버퍼 지연 파기, VRAM 재정산, dirty 리스너 통지 검증
    it('reallocates GPUBuffer, updates VRAM accounting, and notifies listeners when byteLength changes', () => {
        const {redGPUContext, createdBuffers, deferredDestroyed, managedIndexBufferState} = createMockRedGPUContext();
        const ib = new IndexBuffer(redGPUContext, new Uint32Array([0, 1, 2]));
        const listener = vi.fn();
        ib.__addDirtyPipelineListener(listener);

        const firstBuffer = ib.gpuBuffer;
        ib.changeData(new Uint32Array([0, 1, 2, 2, 3, 0]));

        expect(createdBuffers.length).toBe(2);
        expect(deferredDestroyed).toEqual([firstBuffer]);
        expect(ib.gpuBuffer).not.toBe(firstBuffer);
        expect(ib.indexCount).toBe(6);
        expect(ib.triangleCount).toBe(2);
        expect(managedIndexBufferState.videoMemory).toBe(24);
        expect(listener).toHaveBeenCalledTimes(1);
    });
});
