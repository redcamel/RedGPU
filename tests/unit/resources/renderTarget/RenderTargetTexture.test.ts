import {describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../../src/context/RedGPUContext';
import RenderTargetTexture from '../../../../src/resources/renderTarget/RenderTargetTexture';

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
                    createView: vi.fn((viewDesc: any) => ({viewDesc})),
                    destroy: vi.fn(),
                })),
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
            },
        },
    });
    return {ctx, deferred, managedState};
}

describe('Resource.RenderTargetTexture (unit)', () => {
    it('creates texture with validated dimensions, mipmap count, and VRAM accounting', () => {
        const {ctx, managedState} = createMockContext();
        const rt = new RenderTargetTexture(ctx, {
            width: 256,
            height: 128,
            format: 'rgba8unorm',
            useMipmap: true,
            label: 'UnitRT',
        });

        expect(rt.width).toBe(256);
        expect(rt.height).toBe(128);
        expect(rt.format).toBe('rgba8unorm');
        expect(rt.useMipmap).toBe(true);
        expect(rt.mipLevelCount).toBe(9);
        expect(rt.renderAttachmentView).not.toBeNull();
        expect(rt.videoMemorySize).toBe(256 * 128 * 4);
        expect(managedState.videoMemory).toBe(rt.videoMemorySize);

        rt.destroy();
    });

    it('rejects invalid dimensions on construction and resize', () => {
        const {ctx} = createMockContext();
        expect(() => new RenderTargetTexture(ctx, {width: 0, height: 64, format: 'rgba8unorm'})).toThrow();
        expect(() => new RenderTargetTexture(ctx, {width: -16, height: 64, format: 'rgba8unorm'})).toThrow();
        expect(() => new RenderTargetTexture(ctx, {width: NaN, height: 64, format: 'rgba8unorm'})).toThrow();

        const rt = new RenderTargetTexture(ctx, {width: 64, height: 64, format: 'rgba8unorm'});
        expect(() => rt.resize(0, 64)).toThrow();
        expect(() => rt.resize(64, 99999)).toThrow();
        rt.destroy();
    });

    it('defers old texture destruction on resize, updates VRAM, and restores VRAM to 0 on destroy', () => {
        const {ctx, deferred, managedState} = createMockContext();
        const rt = new RenderTargetTexture(ctx, {width: 64, height: 64, format: 'rgba8unorm'});
        const firstTex = rt.gpuTexture;
        const firstMem = rt.videoMemorySize;
        expect(firstMem).toBe(64 * 64 * 4);

        rt.resize(64, 64);
        expect(rt.gpuTexture).toBe(firstTex);
        expect(deferred.length).toBe(0);

        rt.resize(128, 128);
        expect(rt.width).toBe(128);
        expect(rt.height).toBe(128);
        expect(rt.gpuTexture).not.toBe(firstTex);
        expect(deferred).toContain(firstTex);
        expect(rt.videoMemorySize).toBe(128 * 128 * 4);
        expect(managedState.videoMemory).toBe(128 * 128 * 4);

        const secondTex = rt.gpuTexture;
        rt.destroy();
        rt.destroy();
        rt.resize(256, 256);

        expect(rt.destroyed).toBe(true);
        expect(rt.videoMemorySize).toBe(0);
        expect(managedState.videoMemory).toBe(0);
        expect(deferred).toContain(secondTex);
    });
});
