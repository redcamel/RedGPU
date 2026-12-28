import {describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../../src/context/RedGPUContext';
import CanvasTexture from '../../../../src/resources/texture/CanvasTexture';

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
    const copyExternalImageToTexture = vi.fn();

    const ctx: any = Object.create(RedGPUContext.prototype);
    Object.defineProperties(ctx, {
        destroyed: {value: false, writable: true},
        gpuDevice: {
            value: {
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
                queue: {copyExternalImageToTexture},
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
    return {ctx, deferred, managedState, copyExternalImageToTexture};
}

function createMockCanvas(width: number, height: number): any {
    return {
        width,
        height,
        getContext: vi.fn(() => ({})),
    };
}

describe('Resource.CanvasTexture (unit)', () => {
    it('rejects invalid canvas sources', () => {
        const {ctx} = createMockContext();
        expect(() => new CanvasTexture(ctx, null as any)).toThrow();
        expect(() => new CanvasTexture(ctx, {} as any)).toThrow();
        expect(() => new CanvasTexture(ctx, 'not-a-canvas' as any)).toThrow();
    });

    it('performs in-place update without reallocating GPUTexture, resizes safely on dimension change, and releases VRAM on destroy', () => {
        const {ctx, deferred, managedState, copyExternalImageToTexture} = createMockContext();
        const canvas = createMockCanvas(128, 64);

        const ct = new CanvasTexture(ctx, canvas, {label: 'UnitCanvas'});
        const firstTex = ct.gpuTexture;

        expect(ct.width).toBe(128);
        expect(ct.height).toBe(64);
        expect(ct.updateCount).toBe(1);
        expect(managedState.videoMemory).toBe(128 * 64 * 4);
        expect(copyExternalImageToTexture).toHaveBeenCalledTimes(1);

        // In-place update (same size -> reuses exact same GPUTexture)
        expect(ct.update()).toBe(true);
        expect(ct.gpuTexture).toBe(firstTex);
        expect(ct.updateCount).toBe(2);
        expect(deferred.length).toBe(0);
        expect(copyExternalImageToTexture).toHaveBeenCalledTimes(2);

        // Resize canvas -> defers old texture and allocates new size
        canvas.width = 256;
        canvas.height = 128;
        expect(ct.update()).toBe(true);
        expect(ct.gpuTexture).not.toBe(firstTex);
        expect(deferred).toContain(firstTex);
        expect(ct.width).toBe(256);
        expect(ct.height).toBe(128);
        expect(managedState.videoMemory).toBe(256 * 128 * 4);

        const secondTex = ct.gpuTexture;
        ct.destroy();
        ct.destroy(); // double-destroy safety

        expect(ct.destroyed).toBe(true);
        expect(ct.videoMemorySize).toBe(0);
        expect(managedState.videoMemory).toBe(0);
        expect(deferred).toContain(secondTex);
        expect(ct.update()).toBe(false);
    });
});
