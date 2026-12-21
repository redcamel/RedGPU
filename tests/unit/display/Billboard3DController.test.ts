import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import Billboard3DController from '../../../src/display/mesh/core/Billboard3DController';

function createMockTarget() {
    const writes: Array<{ member: string; value: number }> = [];
    const members = {
        useBillboard: {name: 'useBillboard'},
        usePixelSize: {name: 'usePixelSize'},
        pixelSize: {name: 'pixelSize'},
        renderRatioX: {name: 'renderRatioX'},
        renderRatioY: {name: 'renderRatioY'},
    };
    const target: any = {
        dirtyTransform: false,
        gpuRenderInfo: {
            vertexUniformInfo: {members},
            vertexUniformBuffer: {
                writeOnlyBuffer: vi.fn((member: { name: string }, value: number) => {
                    writes.push({member: member.name, value});
                }),
            },
        },
    };
    return {target, writes};
}

describe('Billboard3DController', () => {
    const originalWindow = globalThis.window;

    beforeEach(() => {
        (globalThis as any).window = {devicePixelRatio: 2};
    });

    afterEach(() => {
        (globalThis as any).window = originalWindow;
    });

    it('initializes with default billboard and world-size state', () => {
        const {target} = createMockTarget();
        const controller = new Billboard3DController(target);
        expect(controller.useBillboard).toBe(true);
        expect(controller.worldSize).toBe(1);
        expect(controller.usePixelSize).toBe(false);
        expect(controller.renderRatioX).toBe(1);
        expect(controller.renderRatioY).toBe(1);
        expect(controller.nativeHeight).toBe(1);
    });

    it('computes aspect-preserving ratios in worldSize mode and switches cleanly to pixelSize mode', () => {
        const {target, writes} = createMockTarget();
        const controller = new Billboard3DController(target);

        expect(controller.updateNativeSize(200, 100)).toBe(true);
        expect(controller.nativeHeight).toBe(100);
        expect(controller.renderRatioX).toBe(2);
        expect(controller.renderRatioY).toBe(1);
        expect(target.dirtyTransform).toBe(true);

        // Same native size is a no-op
        target.dirtyTransform = false;
        expect(controller.updateNativeSize(200, 100)).toBe(false);
        expect(target.dirtyTransform).toBe(false);

        // worldSize = 3 scales both X and Y ratios
        controller.worldSize = 3;
        expect(controller.renderRatioX).toBe(6);
        expect(controller.renderRatioY).toBe(3);
        expect(target.dirtyTransform).toBe(true);

        // Switching to pixelSize mode resets Y ratio to 1 and X ratio to nativeWidth / nativeHeight
        target.dirtyTransform = false;
        controller.usePixelSize = true;
        expect(controller.usePixelSize).toBe(true);
        expect(controller.renderRatioX).toBe(2);
        expect(controller.renderRatioY).toBe(1);
        expect(target.dirtyTransform).toBe(true);

        expect(writes).toContainEqual({member: 'usePixelSize', value: 1});
        expect(writes).toContainEqual({member: 'renderRatioX', value: 6});
        expect(writes).toContainEqual({member: 'renderRatioY', value: 3});
        expect(writes).toContainEqual({member: 'renderRatioX', value: 2});
        expect(writes).toContainEqual({member: 'renderRatioY', value: 1});
    });

    it('writes useBillboard and DPR-scaled pixelSize to vertexUniformBuffer', () => {
        const {target, writes} = createMockTarget();
        const controller = new Billboard3DController(target);

        controller.useBillboard = false;
        expect(controller.useBillboard).toBe(false);
        expect(writes).toContainEqual({member: 'useBillboard', value: 0});

        controller.useBillboard = true;
        expect(writes).toContainEqual({member: 'useBillboard', value: 1});

        controller.writePixelSize(64);
        expect(writes).toContainEqual({member: 'pixelSize', value: 128});
    });

    it('handles null gpuRenderInfo safely without throwing', () => {
        const target: any = {dirtyTransform: false, gpuRenderInfo: null};
        const controller = new Billboard3DController(target);
        expect(() => {
            controller.useBillboard = false;
            controller.worldSize = 2.5;
            controller.usePixelSize = true;
            controller.updateNativeSize(400, 200);
            controller.writePixelSize(32);
        }).not.toThrow();
        expect(controller.renderRatioX).toBe(2);
        expect(controller.renderRatioY).toBe(1);
    });
});
