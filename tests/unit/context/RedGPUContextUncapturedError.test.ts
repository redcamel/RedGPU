import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../src/context/RedGPUContext';
import type Renderer from '../../../src/renderer/Renderer';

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

type DeviceErrorListener = (event: GPUUncapturedErrorEvent) => void;

function createTestContext(onDestroy?: (info: GPUDeviceLostInfo) => void) {
    let uncapturedHandler: DeviceErrorListener | null = null;
    let resolveDeviceLost: ((info: GPUDeviceLostInfo) => void) | null = null;

    const lostPromise = new Promise<GPUDeviceLostInfo>((resolve) => {
        resolveDeviceLost = resolve;
    });

    const fakeDevice = {
        addEventListener: vi.fn((type: string, listener: DeviceErrorListener) => {
            if (type === 'uncapturederror') uncapturedHandler = listener;
        }),
        lost: lostPromise,
        destroy: vi.fn()
    } as unknown as GPUDevice;

    const fakeCanvas = {
        getBoundingClientRect: () => ({x: 0, y: 0, width: 100, height: 100, top: 0, left: 0, right: 100, bottom: 100}),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        remove: vi.fn(),
        style: {},
        width: 100,
        height: 100
    } as unknown as HTMLCanvasElement;

    const fakeGpuContext = {
        configure: vi.fn(),
        unconfigure: vi.fn()
    } as unknown as GPUCanvasContext;

    const fakeAdapter = {} as GPUAdapter;

    const ctx = new RedGPUContext(fakeCanvas, fakeAdapter, fakeDevice, fakeGpuContext, 'premultiplied', onDestroy);
    const mockStop = vi.fn();
    ctx.targetRenderer = {
        stop: mockStop,
        destroy: vi.fn()
    } as unknown as Renderer;

    const emitUncaptured = (message: string) => {
        uncapturedHandler?.({error: {message}} as unknown as GPUUncapturedErrorEvent);
    };

    const triggerDeviceLost = (reason: GPUDeviceLostReason, message = 'lost') => {
        resolveDeviceLost?.({reason, message} as GPUDeviceLostInfo);
    };

    return {ctx, mockStop, emitUncaptured, triggerDeviceLost};
}

describe('RedGPUContext uncapturederror circuit breaker & device.lost lifecycle', () => {
    const originalWindow = (globalThis as { window?: unknown }).window;
    const originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const originalGPUTextureUsage = (globalThis as { GPUTextureUsage?: unknown }).GPUTextureUsage;

    beforeEach(() => {
        (globalThis as { window?: unknown }).window = {
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
            cancelAnimationFrame: vi.fn()
        };
        Object.defineProperty(globalThis, 'navigator', {
            configurable: true,
            value: {
                gpu: {getPreferredCanvasFormat: () => 'bgra8unorm'}
            }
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

    it('keeps render loop running on transient errors and resets window after 1000ms', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {
        });
        let now = 1000;
        vi.spyOn(performance, 'now').mockImplementation(() => now);

        const {ctx, mockStop, emitUncaptured} = createTestContext();
        const hook = vi.fn();
        ctx.onUncapturedError = hook;

        // 1초 윈도우 내 단발성 에러 2건 ➔ 서킷브레이커 미발동
        emitUncaptured('transient validation error 1');
        expect(hook).toHaveBeenLastCalledWith(expect.anything(), 1, false);

        now = 1500;
        emitUncaptured('transient validation error 2');
        expect(hook).toHaveBeenLastCalledWith(expect.anything(), 2, false);
        expect(mockStop).not.toHaveBeenCalled();

        // 1000ms 경과 후 새 윈도우로 자동 리셋 (카운트 1부터 다시 시작)
        now = 2501;
        emitUncaptured('transient validation error 3');
        expect(hook).toHaveBeenLastCalledWith(expect.anything(), 1, false);
        expect(mockStop).not.toHaveBeenCalled();
    });

    it('trips circuit breaker on burst within 1000ms and auto-resets window for restart', () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {
        });
        vi.spyOn(console, 'error').mockImplementation(() => {
        });
        let now = 5000;
        vi.spyOn(performance, 'now').mockImplementation(() => now);

        const {ctx, mockStop, emitUncaptured} = createTestContext();
        const hook = vi.fn();
        ctx.onUncapturedError = hook;
        expect(ctx.maxUncapturedErrorsPerSecond).toBe(10);

        for (let i = 1; i <= 9; i++) {
            now += 16;
            emitUncaptured(`burst error ${i}`);
            expect(mockStop).not.toHaveBeenCalled();
            expect(hook).toHaveBeenLastCalledWith(expect.anything(), i, false);
        }

        // 1초 내 10회째 폭주 ➔ 서킷브레이커 발동 및 윈도우 자동 초기화
        now += 16;
        emitUncaptured('burst error 10');
        expect(mockStop).toHaveBeenCalledTimes(1);
        expect(mockStop).toHaveBeenCalledWith(ctx);
        expect(hook).toHaveBeenLastCalledWith(expect.anything(), 10, true);

        // 발동 직후 재기동 시 카운트 1부터 정상 재시작 확인
        now += 16;
        emitUncaptured('post-restart error 1');
        expect(hook).toHaveBeenLastCalledWith(expect.anything(), 1, false);
        expect(mockStop).toHaveBeenCalledTimes(1);
    });

    it('validates maxUncapturedErrorsPerSecond and keeps device.lost immediate teardown', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {
        });

        const onDestroy = vi.fn();
        const {ctx, mockStop, emitUncaptured, triggerDeviceLost} = createTestContext(onDestroy);

        expect(() => {
            ctx.maxUncapturedErrorsPerSecond = 0;
        }).toThrow();

        ctx.maxUncapturedErrorsPerSecond = 3;
        expect(ctx.maxUncapturedErrorsPerSecond).toBe(3);

        triggerDeviceLost('unknown', 'GPU reset');
        await new Promise((r) => setTimeout(r, 0));

        expect(ctx.destroyed).toBe(true);
        expect(onDestroy).toHaveBeenCalledTimes(1);
        expect(ctx.onUncapturedError).toBeNull();

        // 파기 후 늦게 도착한 uncapturederror 이벤트는 안전하게 무시되어야 함
        const lateHook = vi.fn();
        ctx.onUncapturedError = lateHook;
        emitUncaptured('late error after destroy');
        expect(lateHook).not.toHaveBeenCalled();
        expect(mockStop).not.toHaveBeenCalled();
    });
});
