import {afterEach, describe, expect, it, vi} from 'vitest';
import init from '../../src/init';

vi.mock('../../src/context/RedGPUContext', () => ({
    default: vi.fn()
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
});
