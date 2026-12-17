import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('2D BLEND_MODE Standard Color & Alpha Blend Factors', () => {
    let harness: SharedWebGPUHarness;

    test.beforeEach(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(async () => {
        harness.assertNoErrors();
        await harness.dispose();
    });

    test('computes accurate MULTIPLY, LINEAR_DODGE (with opacity), SUBTRACT, and EXCLUSION results while preserving alpha=255', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const device: GPUDevice = ctx.gpuDevice;

            const readCenterRGBA = async (rt: any): Promise<[number, number, number, number]> => {
                const tex: GPUTexture = rt.gpuTexture;
                const readBuf = device.createBuffer({
                    size: 256,
                    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
                });
                const encoder = device.createCommandEncoder();
                encoder.copyTextureToBuffer(
                    {texture: tex, origin: {x: Math.floor(tex.width / 2), y: Math.floor(tex.height / 2), z: 0}},
                    {buffer: readBuf, bytesPerRow: 256},
                    {width: 1, height: 1, depthOrArrayLayers: 1}
                );
                device.queue.submit([encoder.finish()]);
                await readBuf.mapAsync(GPUMapMode.READ);
                const mapped = new Uint8Array(readBuf.getMappedRange());
                const rgba: [number, number, number, number] = [mapped[0], mapped[1], mapped[2], mapped[3]];
                readBuf.unmap();
                readBuf.destroy();
                return rgba;
            };

            const renderer = new RedGPU.Renderer();
            ctx.antialiasingManager.useTAA = false;
            ctx.backgroundColor.setColorByRGBA(0, 0, 0, 0);

            const rt = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 64,
                height: 64,
                format: 'rgba8unorm',
                useDepth: true,
            });

            const runCase = async (
                baseHex: string,
                topHex: string,
                blendMode: string,
                topOpacity: number = 1
            ) => {
                const scene = new RedGPU.Display.Scene();
                scene.useBackgroundColor = false;
                const view = new RedGPU.Display.View2D(ctx, scene);
                view.renderTarget = rt;

                const baseMat = new RedGPU.Material.ColorMaterial(ctx, baseHex);
                const base = new RedGPU.Display.Sprite2D(ctx, baseMat);
                base.setSize(64, 64);
                base.setPosition(32, 32);

                const topMat = new RedGPU.Material.ColorMaterial(ctx, topHex);
                topMat.opacity = topOpacity;
                const top = new RedGPU.Display.Sprite2D(ctx, topMat);
                top.setSize(64, 64);
                top.setPosition(32, 32);
                top.blendMode = blendMode;

                scene.addChild(base);
                scene.addChild(top);

                renderer.renderToTarget(view, rt);
                renderer.renderToTarget(view, rt);
                await device.queue.onSubmittedWorkDone();
                return await readCenterRGBA(rt);
            };

            const multiply = await runCase('#ffffff', '#ff0000', 'MULTIPLY', 1);
            const linearDodgeHalf = await runCase('#ff0000', '#00ff00', 'LINEAR_DODGE', 0.5);
            const linearDodgeFull = await runCase('#ff0000', '#00ff00', 'LINEAR_DODGE', 1.0);
            const subtract = await runCase('#ffff00', '#ff0000', 'SUBTRACT', 1);
            const exclusion = await runCase('#ff0000', '#00ff00', 'EXCLUSION', 1);

            rt.destroy();
            return {multiply, linearDodgeHalf, linearDodgeFull, subtract, exclusion};
        });

        expect(result.multiply[0]).toBeGreaterThan(200);
        expect(result.multiply[1]).toBeLessThan(50);
        expect(result.multiply[2]).toBeLessThan(50);
        expect(result.multiply[3]).toBe(255);

        expect(result.linearDodgeHalf[0]).toBeGreaterThan(200);
        expect(result.linearDodgeHalf[1]).toBeGreaterThan(80);
        expect(result.linearDodgeHalf[1]).toBeLessThan(result.linearDodgeFull[1] - 20);
        expect(result.linearDodgeHalf[3]).toBe(255);

        expect(result.subtract[0]).toBeLessThan(50);
        expect(result.subtract[1]).toBeGreaterThan(200);
        expect(result.subtract[2]).toBeLessThan(50);
        expect(result.subtract[3]).toBe(255);

        expect(result.exclusion[0]).toBeGreaterThan(200);
        expect(result.exclusion[1]).toBeGreaterThan(200);
        expect(result.exclusion[2]).toBeLessThan(50);
        expect(result.exclusion[3]).toBe(255);
    });
});
