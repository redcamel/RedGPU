import {describe, expect, it, vi} from 'vitest';
import CommandEncoderManager from '../../../src/commandEncoderManager/CommandEncoderManager';
import PickingManager from '../../../src/picking/core/PickingManager';
import PICKING_EVENT_TYPE from '../../../src/picking/PICKING_EVENT_TYPE';

vi.hoisted(() => {
    const g = globalThis as any;
    g.GPUColorWrite ??= {RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15};
    g.GPUShaderStage ??= {VERTEX: 1, FRAGMENT: 2, COMPUTE: 4};
});

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

describe('Picking.PickingManager', () => {
    // 비동기 GPU readback(mapAsync) 완료 전 부모에서 분리된 노드(parent === null)에 유령 이벤트가 발화하지 않는지 검증
    it('suppresses ghost picking events when target mesh is detached before async readback resolves', async () => {
        const origWindow = (globalThis as any).window;
        const origNavigatorDesc = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
        const origDocument = (globalThis as any).document;
        const origGPUTextureUsage = (globalThis as any).GPUTextureUsage;
        const origGPUBufferUsage = (globalThis as any).GPUBufferUsage;
        const origGPUMapMode = (globalThis as any).GPUMapMode;

        (globalThis as any).window = {devicePixelRatio: 1};
        Object.defineProperty(globalThis, 'navigator', {
            value: {gpu: {getPreferredCanvasFormat: () => 'rgba8unorm'}},
            configurable: true,
        });
        (globalThis as any).document = {body: {style: {cursor: 'default'}}};
        (globalThis as any).GPUTextureUsage = {RENDER_ATTACHMENT: 16, COPY_SRC: 1};
        (globalThis as any).GPUBufferUsage = {COPY_DST: 8, MAP_READ: 1};
        (globalThis as any).GPUMapMode = {READ: 1};

        try {
            const encoder = {
                copyTextureToBuffer: vi.fn(),
                finish: vi.fn(() => ({})),
            };
            const ctx: any = {
                isRedGPUContext: true,
                destroyed: false,
                renderScale: 1,
                gpuDevice: {
                    createCommandEncoder: vi.fn(() => encoder),
                    createBuffer: vi.fn(() => ({
                        mapAsync: vi.fn(async () => {
                        }),
                        getMappedRange: vi.fn(() => new Uint8Array([1, 0, 0, 0]).buffer),
                        unmap: vi.fn(),
                        destroy: vi.fn(),
                    })),
                    queue: {
                        submit: vi.fn(),
                        onSubmittedWorkDone: vi.fn(async () => {
                        }),
                    },
                },
                resourceManager: {
                    createManagedBuffer: vi.fn((desc: any) => ctx.gpuDevice.createBuffer(desc)),
                    createManagedTexture: vi.fn(() => ({
                        format: 'rgba8unorm',
                        width: 1,
                        height: 1,
                        depthOrArrayLayers: 1,
                        mipLevelCount: 1,
                        destroy: vi.fn(),
                    })),
                    getGPUResourceBitmapTextureView: vi.fn(() => ({})),
                },
            };
            ctx.commandEncoderManager = new CommandEncoderManager(ctx);

            const mockView: any = {
                name: 'TestView',
                redGPUContext: ctx,
                pixelRectArray: [0, 0, 100, 100],
                rawCamera: {isCamera2D: true},
                addRenderPassEncoder: vi.fn(),
            };

            const pickingManager = new PickingManager(mockView);
            const onClick = vi.fn();
            const detachedMesh: any = {
                pickingId: 1,
                parent: null,
                material: null,
                events: {[PICKING_EVENT_TYPE.CLICK]: onClick},
                gpuRenderInfo: null,
            };

            pickingManager.castingList.push(detachedMesh);
            vi.spyOn(ctx.commandEncoderManager, 'addMainRenderPass').mockImplementation(() => {
            });
            pickingManager.render(mockView);

            pickingManager.lastMouseClickEvent = {type: PICKING_EVENT_TYPE.CLICK} as any;
            await pickingManager.checkEvents(mockView, 16);

            // 부모에서 제거된 메쉬의 클릭 리스너 미호출 검증
            expect(onClick).not.toHaveBeenCalled();
        } finally {
            (globalThis as any).window = origWindow;
            if (origNavigatorDesc) {
                Object.defineProperty(globalThis, 'navigator', origNavigatorDesc);
            } else {
                delete (globalThis as any).navigator;
            }
            (globalThis as any).document = origDocument;
            (globalThis as any).GPUTextureUsage = origGPUTextureUsage;
            (globalThis as any).GPUBufferUsage = origGPUBufferUsage;
            (globalThis as any).GPUMapMode = origGPUMapMode;
        }
    });
});
