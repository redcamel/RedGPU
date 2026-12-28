import {describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../../src/context/RedGPUContext';
import DataTexture from '../../../../src/resources/texture/DataTexture';
import {getTextureFormatByteSize} from '../../../../src/utils/texture/calculateTextureByteSize';

vi.hoisted(() => {
    if (typeof (globalThis as any).GPUTextureUsage === 'undefined') {
        (globalThis as any).GPUTextureUsage = {
            COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16,
        };
    }
    if (typeof (globalThis as any).GPUBufferUsage === 'undefined') {
        (globalThis as any).GPUBufferUsage = {
            MAP_READ: 1,
            MAP_WRITE: 2,
            COPY_SRC: 4,
            COPY_DST: 8,
            INDEX: 16,
            VERTEX: 32,
            UNIFORM: 64,
            STORAGE: 128,
            INDIRECT: 256,
            QUERY_RESOLVE: 512,
        };
    }
    if (typeof (globalThis as any).GPUShaderStage === 'undefined') {
        (globalThis as any).GPUShaderStage = {VERTEX: 1, FRAGMENT: 2, COMPUTE: 4};
    }
});
vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

function createMockContext() {
    const deferred: any[] = [];
    const managedState = {table: new Map(), videoMemory: 0};
    let texCounter = 0;
    const writeTexture = vi.fn();

    const ctx: any = Object.create(RedGPUContext.prototype);
    Object.defineProperties(ctx, {
        destroyed: {value: false, writable: true},
        gpuDevice: {
            value: {
                limits: {maxTextureDimension2D: 8192},
                createTexture: vi.fn((desc: any) => ({
                    id: ++texCounter,
                    width: desc.size[0],
                    height: desc.size[1],
                    depthOrArrayLayers: desc.size[2] ?? 1,
                    format: desc.format,
                    mipLevelCount: desc.mipLevelCount ?? 1,
                    sampleCount: 1,
                    usage: desc.usage,
                    createView: vi.fn((viewDesc: any) => ({viewDesc})),
                    destroy: vi.fn(),
                })),
                queue: {writeTexture},
            },
        },
        commandEncoderManager: {
            value: {
                addDeferredDestroy: vi.fn((res: any) => deferred.push(res)),
            },
        },
        resourceManager: {
            value: {
                managedBitmapTextureState: managedState,
                createManagedTexture: vi.fn((desc: any) => ctx.gpuDevice.createTexture(desc)),
                registerManagementResource: vi.fn((res: any, state: any) => {
                    managedState.table.set(res.cacheKey, state);
                }),
                unregisterManagementResource: vi.fn((res: any) => {
                    managedState.table.delete(res.cacheKey);
                }),
                mipmapGenerator: {
                    generateMipmap: vi.fn(),
                },
            },
        },
    });
    return {ctx, deferred, managedState, writeTexture};
}

describe('Resource.DataTexture (unit)', () => {
    it('validates format byte sizes, rejects unsupported formats, and guards useMipmap on non-filterable/integer formats', () => {
        expect(getTextureFormatByteSize('r8unorm')).toBe(1);
        expect(getTextureFormatByteSize('rg8unorm')).toBe(2);
        expect(getTextureFormatByteSize('rgba8unorm')).toBe(4);
        expect(getTextureFormatByteSize('r32float')).toBe(4);
        expect(getTextureFormatByteSize('rgba16float')).toBe(8);
        expect(getTextureFormatByteSize('rgba32float')).toBe(16);

        const {ctx} = createMockContext();
        const floatBuf = new Float32Array(4 * 4 * 4);
        expect(() => new DataTexture(ctx, floatBuf, 4, 4, {format: 'rgba32float', useMipmap: true})).toThrow();
        expect(() => new DataTexture(ctx, new Float32Array(16), 4, 4, {format: 'r32float', useMipmap: true})).toThrow();
        expect(() => new DataTexture(ctx, new Uint32Array(16), 4, 4, {format: 'r32uint', useMipmap: true})).toThrow();
        expect(() => new DataTexture(ctx, new Uint8Array(64), 4, 4, {format: 'depth32float'})).toThrow();
        expect(() => new DataTexture(ctx, new Uint8Array(64), 4, 4, {format: 'bc1-rgba-unorm'})).toThrow();
    });

    it('rejects insufficient byteLength and out-of-bounds updateData regions', () => {
        const {ctx} = createMockContext();
        // 4x4 rgba8unorm requires 64 bytes
        expect(() => new DataTexture(ctx, new Uint8Array(32), 4, 4)).toThrow();
        expect(() => new DataTexture(ctx, 'invalid' as any, 4, 4)).toThrow();

        const dt = new DataTexture(ctx, new Uint8Array(4 * 4 * 4), 4, 4);
        expect(() => dt.updateData(new Uint8Array(2 * 2 * 4), 3, 3, 2, 2)).toThrow();
        expect(() => dt.updateData(new Uint8Array(4), 0, 0, 2, 2)).toThrow();
        dt.destroy();
    });

    it('uploads in-place with Zero-GC writeTexture, handles subarray byteOffset, resizes safely, and releases resources on destroy', () => {
        const {ctx, deferred, managedState, writeTexture} = createMockContext();
        const full = new Uint8Array(8 * 8 * 4);
        const dt = new DataTexture(ctx, full, 8, 8, {format: 'rgba8unorm', label: 'UnitDataTex'});

        expect(dt.width).toBe(8);
        expect(dt.height).toBe(8);
        expect(dt.bytesPerTexel).toBe(4);
        expect(dt.updateCount).toBe(1);
        expect(writeTexture).toHaveBeenCalledTimes(1);
        expect(managedState.table.has(dt.cacheKey)).toBe(true);
        const firstGpuTex = dt.gpuTexture;

        // Partial update with subarray (non-zero byteOffset)
        const backing = new Uint8Array(100);
        const patchView = backing.subarray(16, 16 + 2 * 2 * 4);
        expect(dt.updateData(patchView, 2, 3, 2, 2)).toBe(true);
        expect(dt.gpuTexture).toBe(firstGpuTex);
        expect(dt.updateCount).toBe(2);
        const lastCall = writeTexture.mock.calls[1];
        expect(lastCall[0].origin).toEqual([2, 3, 0]);
        expect(lastCall[2].offset).toBe(16);
        expect(lastCall[2].bytesPerRow).toBe(8);
        expect(lastCall[3]).toEqual([2, 2, 1]);

        // Resize to 16x16
        const resizedData = new Uint8Array(16 * 16 * 4);
        dt.resize(16, 16, resizedData);
        expect(dt.width).toBe(16);
        expect(dt.height).toBe(16);
        expect(dt.gpuTexture).not.toBe(firstGpuTex);
        expect(deferred).toContain(firstGpuTex);
        expect(dt.updateCount).toBe(3);

        // Destroy
        dt.destroy();
        expect(dt.destroyed).toBe(true);
        expect(managedState.table.has(dt.cacheKey)).toBe(false);
        expect(dt.updateData(resizedData)).toBe(false);
    });
});
