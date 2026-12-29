import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../src/context/RedGPUContext';

vi.mock('../../../src/resources/core/resourceManager/ResourceManager', () => ({
    default: vi.fn().mockImplementation(function () {
        return {
            initPresets: vi.fn(),
            GLOBAL_VERTEX_STRUCT: {size: 64},
            GLOBAL_FRAGMENT_STRUCT_PBR: {size: 64},
            GLOBAL_FRAGMENT_STRUCT_BUILT_IN: {size: 64},
            destroy: vi.fn()
        };
    })
}));
vi.mock('../../../src/commandEncoderManager/CommandEncoderManager', () => ({
    default: vi.fn().mockImplementation(function () {
        return {destroy: vi.fn()};
    })
}));
vi.mock('../../../src/antialiasing/AntialiasingManager', () => ({
    default: vi.fn().mockImplementation(function () {
        return {};
    })
}));
vi.mock('../../../src/context/core/RedGPUContextDetector', () => ({
    default: vi.fn().mockImplementation(function () {
        return {destroy: vi.fn()};
    })
}));
vi.mock('../../../src/context/core/RedGPUContextSizeManager', () => ({
    default: vi.fn().mockImplementation(function () {
        return {
            destroy: vi.fn(),
            setSize: vi.fn(),
            screenRectObject: {x: 0, y: 0, width: 100, height: 100},
            pixelRectObject: {x: 0, y: 0, width: 100, height: 100}
        };
    })
}));
vi.mock('../../../src/context/core/RedGPUContextObserver', () => ({
    default: vi.fn().mockImplementation(function () {
        return {destroy: vi.fn()};
    })
}));
vi.mock('../../../src/resources/buffer/globalStorageBufferManager/GlobalStorageBufferManager', () => ({
    default: vi.fn().mockImplementation(function () {
        return {destroy: vi.fn()};
    })
}));
vi.mock('../../../src/renderer/core/DrawBufferManager', () => ({
    default: vi.fn().mockImplementation(function () {
        return {destroy: vi.fn()};
    })
}));
vi.mock('../../../src/display/view/View3D', () => ({
    default: vi.fn()
}));
vi.mock('../../../src/renderer/Renderer', () => ({
    default: vi.fn()
}));
vi.mock('../../../src/utils/texture/getPreferredSrgbFormat', () => ({
    default: vi.fn(() => 'bgra8unorm')
}));

describe('RedGPUContext bfcache & pagehide lifecycle (Phase 2-1 A-1)', () => {
    const originalWindow = (globalThis as { window?: unknown }).window;
    const originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const originalGPUTextureUsage = (globalThis as { GPUTextureUsage?: unknown }).GPUTextureUsage;

    let windowListeners: Map<string, ((event: PageTransitionEvent) => void)[]>;
    let reloadSpy: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        windowListeners = new Map();
        reloadSpy = vi.fn();
        (globalThis as { window?: unknown }).window = {
            addEventListener: vi.fn((type: string, listener: (event: PageTransitionEvent) => void) => {
                const list = windowListeners.get(type) ?? [];
                list.push(listener);
                windowListeners.set(type, list);
            }),
            removeEventListener: vi.fn(),
            cancelAnimationFrame: vi.fn(),
            location: {reload: reloadSpy}
        };
        Object.defineProperty(globalThis, 'navigator', {
            configurable: true,
            value: {gpu: {getPreferredCanvasFormat: () => 'bgra8unorm'}}
        });
        (globalThis as { GPUTextureUsage?: unknown }).GPUTextureUsage = {
            COPY_SRC: 1,
            COPY_DST: 2,
            TEXTURE_BINDING: 4,
            STORAGE_BINDING: 8,
            RENDER_ATTACHMENT: 16
        };
    });

    afterEach(() => {
        vi.restoreAllMocks();
        if (originalWindow !== undefined) {
            (globalThis as { window?: unknown }).window = originalWindow;
        } else {
            delete (globalThis as { window?: unknown }).window;
        }
        if (originalNavigatorDescriptor) {
            Object.defineProperty(globalThis, 'navigator', originalNavigatorDescriptor);
        } else {
            delete (globalThis as { navigator?: unknown }).navigator;
        }
        if (originalGPUTextureUsage !== undefined) {
            (globalThis as { GPUTextureUsage?: unknown }).GPUTextureUsage = originalGPUTextureUsage;
        } else {
            delete (globalThis as { GPUTextureUsage?: unknown }).GPUTextureUsage;
        }
    });

    function createCtx() {
        const fakeDevice = {
            addEventListener: vi.fn(),
            lost: new Promise(() => {
            }),
            destroy: vi.fn()
        } as unknown as GPUDevice;
        const removeSpy = vi.fn();
        const fakeCanvas = {
            getBoundingClientRect: () => ({
                x: 0,
                y: 0,
                width: 100,
                height: 100,
                top: 0,
                left: 0,
                right: 100,
                bottom: 100
            }),
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            remove: removeSpy,
            style: {width: '100px', height: '100px'},
            width: 100,
            height: 100
        } as unknown as HTMLCanvasElement;
        const fakeGpuContext = {configure: vi.fn(), unconfigure: vi.fn()} as unknown as GPUCanvasContext;
        const ctx = new RedGPUContext(fakeCanvas, {} as GPUAdapter, fakeDevice, fakeGpuContext, 'premultiplied');
        return {ctx, fakeCanvas, removeSpy};
    }

    it('never registers a pageshow listener or calls window.location.reload()', () => {
        createCtx();
        expect(windowListeners.get('pageshow') ?? []).toHaveLength(0);
        expect(reloadSpy).not.toHaveBeenCalled();
    });

    it('preserves context on bfcache pagehide (persisted: true) and destroys on real unload (persisted: false)', () => {
        const {ctx, removeSpy} = createCtx();
        const pageHideListeners = windowListeners.get('pagehide') ?? [];
        expect(pageHideListeners).toHaveLength(1);

        // bfcache 진입(persisted: true) ➔ 강제 파괴하지 않음
        pageHideListeners[0]({persisted: true} as PageTransitionEvent);
        expect(ctx.destroyed).toBe(false);
        expect(reloadSpy).not.toHaveBeenCalled();

        // 실제 페이지 이탈(persisted: false) ➔ 정상 파기하되 호스트 <canvas> DOM은 보존
        pageHideListeners[0]({persisted: false} as PageTransitionEvent);
        expect(ctx.destroyed).toBe(true);
        expect(removeSpy).not.toHaveBeenCalled();
        expect(reloadSpy).not.toHaveBeenCalled();
    });

    it('preserves <canvas> DOM & inline style by default on destroy() and removes only when removeCanvas=true', () => {
        const {ctx: ctxPreserve, fakeCanvas: canvasPreserve, removeSpy: removePreserve} = createCtx();
        ctxPreserve.destroy();
        expect(ctxPreserve.destroyed).toBe(true);
        expect(canvasPreserve.width).toBe(0);
        expect(canvasPreserve.height).toBe(0);
        expect(canvasPreserve.style.width).toBe('100px');
        expect(canvasPreserve.style.height).toBe('100px');
        expect(removePreserve).not.toHaveBeenCalled();

        const {ctx: ctxRemove, fakeCanvas: canvasRemove, removeSpy: removeExplicit} = createCtx();
        ctxRemove.destroy(true);
        expect(ctxRemove.destroyed).toBe(true);
        expect(canvasRemove.width).toBe(0);
        expect(canvasRemove.height).toBe(0);
        expect(removeExplicit).toHaveBeenCalledTimes(1);
    });
});
