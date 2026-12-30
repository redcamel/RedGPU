import {afterEach, describe, expect, it, vi} from 'vitest';
import init from '../../src/init';
import RedGPUContext from '../../src/context/RedGPUContext';

vi.mock('../../src/context/RedGPUContext', () => ({
    default: vi.fn(function (this: Record<string, unknown>, canvas: unknown, adapter: unknown, device: unknown, context: unknown, alphaMode: unknown, onDestroy: unknown) {
        this.canvas = canvas;
        this.adapter = adapter;
        this.device = device;
        this.context = context;
        this.alphaMode = alphaMode;
        this.onDestroy = onDestroy;
    })
}));

describe('init (core WebGPU initialization)', () => {
    const originalNavigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
    const originalDocumentDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
    const originalHTMLCanvasElement = (globalThis as { HTMLCanvasElement?: unknown }).HTMLCanvasElement;

    afterEach(() => {
        vi.restoreAllMocks();
        if (originalNavigatorDescriptor) {
            Object.defineProperty(globalThis, 'navigator', originalNavigatorDescriptor);
        } else {
            delete (globalThis as { navigator?: unknown }).navigator;
        }
        if (originalDocumentDescriptor) {
            Object.defineProperty(globalThis, 'document', originalDocumentDescriptor);
        } else {
            delete (globalThis as { document?: unknown }).document;
        }
        if (originalHTMLCanvasElement !== undefined) {
            (globalThis as { HTMLCanvasElement?: unknown }).HTMLCanvasElement = originalHTMLCanvasElement;
        } else {
            delete (globalThis as { HTMLCanvasElement?: unknown }).HTMLCanvasElement;
        }
    });

    it('invokes onFailInitialized when navigator.gpu is unavailable and never mutates #seo-static-content even for bot UAs', async () => {
        const fakeSeoStyle: Record<string, string> = {opacity: '0', zIndex: '1'};
        const getElementById = vi.fn(() => ({style: fakeSeoStyle}));

        Object.defineProperty(globalThis, 'navigator', {
            configurable: true,
            value: {
                userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
                gpu: undefined
            }
        });
        Object.defineProperty(globalThis, 'document', {
            configurable: true,
            value: {getElementById}
        });

        const onInit = vi.fn();
        const onFail = vi.fn();

        await init({} as HTMLCanvasElement, onInit, onFail);

        expect(onInit).not.toHaveBeenCalled();
        expect(onFail).toHaveBeenCalledTimes(1);
        expect(onFail.mock.calls[0][0]).toContain('WebGPU is not supported');
        expect(getElementById).not.toHaveBeenCalled();
        expect(fakeSeoStyle).toEqual({opacity: '0', zIndex: '1'});
    });

    it('validates callback and HTMLCanvasElement inputs through onFailInitialized', async () => {
        class MockHTMLCanvasElement {
        }

        (globalThis as { HTMLCanvasElement?: unknown }).HTMLCanvasElement = MockHTMLCanvasElement;

        Object.defineProperty(globalThis, 'navigator', {
            configurable: true,
            value: {
                userAgent: 'Mozilla/5.0',
                gpu: {requestAdapter: vi.fn()}
            }
        });

        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {
        });
        const onFailInvalidCb = vi.fn();
        await init(new MockHTMLCanvasElement() as unknown as HTMLCanvasElement, null as unknown as () => void, onFailInvalidCb);
        expect(onFailInvalidCb).toHaveBeenCalledTimes(1);
        expect(onFailInvalidCb.mock.calls[0][0]).toContain('Expected onWebGPUInitialized to be a function');

        const onFailInvalidCanvas = vi.fn();
        await init({} as HTMLCanvasElement, vi.fn(), onFailInvalidCanvas);
        expect(onFailInvalidCanvas).toHaveBeenCalledTimes(1);
        expect(onFailInvalidCanvas.mock.calls[0][0]).toContain('Expected canvas to be an HTMLCanvasElement');
        expect(consoleErrorSpy).toHaveBeenCalled();
    });

    it('supports options object overload with await return, callbacks, and custom WebGPU options', async () => {
        class MockHTMLCanvasElement {
            getContext = vi.fn(() => ({fakeContext: true}));
        }

        (globalThis as { HTMLCanvasElement?: unknown }).HTMLCanvasElement = MockHTMLCanvasElement;

        const mockDevice = {fakeDevice: true};
        const mockAdapter = {
            features: new Set<string>(),
            limits: {},
            requestDevice: vi.fn(async () => mockDevice),
        };
        const requestAdapter = vi.fn(async () => mockAdapter);

        Object.defineProperty(globalThis, 'navigator', {
            configurable: true,
            value: {
                userAgent: 'Mozilla/5.0',
                gpu: {requestAdapter}
            }
        });

        const canvas = new MockHTMLCanvasElement() as unknown as HTMLCanvasElement;
        const onInitialized = vi.fn();
        const onDestroy = vi.fn();
        const customAdapterOptions: GPURequestAdapterOptions = {powerPreference: 'low-power'};

        const ctx = await init(canvas, {
            onInitialized,
            onDestroy,
            alphaMode: 'opaque',
            requestAdapterOptions: customAdapterOptions,
        });

        expect(ctx).not.toBeNull();
        expect(onInitialized).toHaveBeenCalledTimes(1);
        expect(onInitialized).toHaveBeenCalledWith(ctx);
        expect(requestAdapter).toHaveBeenCalledWith(customAdapterOptions);
        expect(RedGPUContext).toHaveBeenCalledWith(
            canvas,
            mockAdapter,
            mockDevice,
            {fakeContext: true},
            'opaque',
            onDestroy
        );

        // Single-argument call (options omitted) returns context with default alphaMode
        const defaultCtx = await init(canvas);
        expect(defaultCtx).not.toBeNull();
    });

    it('returns null and invokes options.onFail on failure in options mode, while keeping 3-arg object callback error in positional mode', async () => {
        class MockHTMLCanvasElement {
        }

        (globalThis as { HTMLCanvasElement?: unknown }).HTMLCanvasElement = MockHTMLCanvasElement;
        const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {
        });

        // WebGPU unavailable in options mode -> returns null & invokes onFail
        Object.defineProperty(globalThis, 'navigator', {
            configurable: true,
            value: {userAgent: 'Mozilla/5.0', gpu: undefined}
        });
        const onFailNoGpu = vi.fn();
        const resNoGpu = await init(new MockHTMLCanvasElement() as unknown as HTMLCanvasElement, {onFail: onFailNoGpu});
        expect(resNoGpu).toBeNull();
        expect(onFailNoGpu).toHaveBeenCalledTimes(1);

        // Invalid onInitialized in options mode -> returns null & invokes onFail
        Object.defineProperty(globalThis, 'navigator', {
            configurable: true,
            value: {userAgent: 'Mozilla/5.0', gpu: {requestAdapter: vi.fn()}}
        });
        const onFailBadInit = vi.fn();
        const resBadInit = await init(new MockHTMLCanvasElement() as unknown as HTMLCanvasElement, {
            onInitialized: 'invalid' as unknown as () => void,
            onFail: onFailBadInit,
        });
        expect(resBadInit).toBeNull();
        expect(onFailBadInit).toHaveBeenCalledTimes(1);
        expect(onFailBadInit.mock.calls[0][0]).toContain('Expected onInitialized to be a function');

        // Legacy 3-arg positional call with {} as 2nd arg must still fail via positional error handler
        const onFailPositionalObj = vi.fn();
        const resLegacy = await init(
            new MockHTMLCanvasElement() as unknown as HTMLCanvasElement,
            {} as unknown as () => void,
            onFailPositionalObj
        );
        expect(resLegacy).toBeUndefined();
        expect(onFailPositionalObj).toHaveBeenCalledTimes(1);
        expect(onFailPositionalObj.mock.calls[0][0]).toContain('Expected onWebGPUInitialized to be a function');
        expect(consoleErrorSpy).toHaveBeenCalled();
    });
});
