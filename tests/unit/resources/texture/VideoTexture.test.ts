import {describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../../src/context/RedGPUContext';
import VideoTexture from '../../../../src/resources/texture/VideoTexture';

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

function createMockVideo() {
    let nextHandle = 1;
    let storedCb: (() => void) | null = null;
    const cancelVideoFrameCallback = vi.fn(() => {
        storedCb = null;
    });
    const requestVideoFrameCallback = vi.fn((cb: () => void) => {
        storedCb = cb;
        return nextHandle++;
    });

    const video: any = {
        readyState: 0,
        videoWidth: 0,
        videoHeight: 0,
        currentTime: 0,
        requestVideoFrameCallback,
        cancelVideoFrameCallback,
        triggerFrame: () => {
            const cb = storedCb;
            storedCb = null;
            cb?.();
        },
    };
    return {video, requestVideoFrameCallback, cancelVideoFrameCallback};
}

describe('Resource.VideoTexture (unit)', () => {
    it('guards against unready video, resizes on first frame, and deduplicates identical currentTime uploads', () => {
        const {ctx, deferred, managedState, copyExternalImageToTexture} = createMockContext();
        const {video} = createMockVideo();

        const vt = new VideoTexture(ctx, video, {autoUpdate: false, label: 'UnitVideo'});
        const placeholderTex = vt.gpuTexture;

        expect(vt.width).toBe(1);
        expect(vt.height).toBe(1);
        expect(vt.update()).toBe(false);
        expect(copyExternalImageToTexture).toHaveBeenCalledTimes(0);

        // Simulate video metadata & first frame ready
        video.readyState = 2;
        video.videoWidth = 320;
        video.videoHeight = 180;
        video.currentTime = 0.033;

        expect(vt.update()).toBe(true);
        expect(vt.width).toBe(320);
        expect(vt.height).toBe(180);
        expect(vt.frameCount).toBe(1);
        expect(deferred).toContain(placeholderTex);
        expect(managedState.videoMemory).toBe(320 * 180 * 4);
        expect(copyExternalImageToTexture).toHaveBeenCalledTimes(1);

        // Duplicate call with same currentTime skips upload
        expect(vt.update()).toBe(false);
        expect(copyExternalImageToTexture).toHaveBeenCalledTimes(1);

        // Advancing currentTime uploads again
        video.currentTime = 0.066;
        expect(vt.update()).toBe(true);
        expect(vt.frameCount).toBe(2);
        expect(copyExternalImageToTexture).toHaveBeenCalledTimes(2);

        vt.destroy();
    });

    it('schedules requestVideoFrameCallback when autoUpdate is true and cancels + releases VRAM on destroy', () => {
        const {ctx, deferred, managedState, copyExternalImageToTexture} = createMockContext();
        const {video, requestVideoFrameCallback, cancelVideoFrameCallback} = createMockVideo();
        video.readyState = 4;
        video.videoWidth = 128;
        video.videoHeight = 64;
        video.currentTime = 0.1;

        const vt = new VideoTexture(ctx, video, {autoUpdate: true});
        expect(requestVideoFrameCallback).toHaveBeenCalledTimes(1);
        expect(vt.frameCount).toBe(1);

        // Trigger RVFC callback -> uploads next frame and reschedules
        video.currentTime = 0.2;
        video.triggerFrame();
        expect(vt.frameCount).toBe(2);
        expect(copyExternalImageToTexture).toHaveBeenCalledTimes(2);
        expect(requestVideoFrameCallback).toHaveBeenCalledTimes(2);

        const activeTex = vt.gpuTexture;
        vt.destroy();
        vt.destroy(); // double-destroy safety

        expect(cancelVideoFrameCallback).toHaveBeenCalledTimes(1);
        expect(vt.destroyed).toBe(true);
        expect(vt.videoMemorySize).toBe(0);
        expect(managedState.videoMemory).toBe(0);
        expect(deferred).toContain(activeTex);
        expect(vt.update(true)).toBe(false);
    });
});
