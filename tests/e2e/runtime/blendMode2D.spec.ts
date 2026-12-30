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
                view.toneMappingManager.mode = RedGPU.ToneMapping.TONE_MAPPING_MODE.LINEAR;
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

    test('computes W3C exact separable & non-separable blend modes (including HUE, SATURATION, COLOR, LUMINOSITY)', async () => {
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

            const runCase = async (baseHex: string, topHex: string, blendMode: string, topOpacity: number = 1) => {
                const scene = new RedGPU.Display.Scene();
                scene.useBackgroundColor = false;
                const view = new RedGPU.Display.View2D(ctx, scene);
                view.toneMappingManager.mode = RedGPU.ToneMapping.TONE_MAPPING_MODE.LINEAR;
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

            // DIFFERENCE: |dst - src| -> dst=#4080c0 (64,128,192), src=#c04040 (192,64,64) => (128, 64, 128)
            const difference = await runCase('#4080c0', '#c04040', 'DIFFERENCE', 1);
            // DARKEN: min(dst, src) -> dst=#40c080, src=#c040c0 => (64, 64, 128)
            const darken = await runCase('#40c080', '#c040c0', 'DARKEN', 1);
            // OVERLAY: dst=#40c080 (0.251, 0.753, 0.502), src=#808080 (0.502)
            // r <= 0.5 -> 2*0.251*0.502 = 0.252 (~64); g > 0.5 -> 1 - 2*(0.247)*(0.498) = 0.754 (~192)
            const overlay = await runCase('#40c080', '#808080', 'OVERLAY', 1);
            // HARD_LIGHT: src=#40c080, dst=#808080 -> r (~64), g (~192)
            const hardLight = await runCase('#808080', '#40c080', 'HARD_LIGHT', 1);
            // SOFT_LIGHT: dst=#808080, src=#ffffff -> brighten (> 150)
            const softLight = await runCase('#808080', '#ffffff', 'SOFT_LIGHT', 1);
            // COLOR_DODGE: dst=#808080 (0.502), src=#808080 (0.502) -> min(1, 0.502/(1-0.502)) = 1.0 (255)
            const colorDodge = await runCase('#808080', '#808080', 'COLOR_DODGE', 1);
            // COLOR_BURN: dst=#808080 (0.502), src=#808080 (0.502) -> 1 - min(1, 0.498/0.502) = ~0.008 (~2)
            const colorBurn = await runCase('#808080', '#808080', 'COLOR_BURN', 1);
            // Half-opacity MULTIPLY: dst=#ffffff (255), src=#000000 (0) @ 0.5 => (128, 128, 128, 255)
            const multiplyHalf = await runCase('#ffffff', '#000000', 'MULTIPLY', 0.5);
            // Non-Separable W3C modes:
            // HUE (dst=#4080c0, src=#ff0000) -> Sat(dst)=0.502, Lum(dst)=0.4543 => (205, 77, 77)
            const hue = await runCase('#4080c0', '#ff0000', 'HUE', 1);
            // SATURATION with gray src=#808080 -> Sat(src)=0 => (116, 116, 116)
            const saturation = await runCase('#4080c0', '#808080', 'SATURATION', 1);
            // COLOR (dst=#4080c0, src=#ff0000) -> exercises w3cClipColor (x > 1.0) => (255, 56, 56)
            const color = await runCase('#4080c0', '#ff0000', 'COLOR', 1);
            // LUMINOSITY (dst=#4080c0, src=#c04040) => (51, 115, 179)
            const luminosity = await runCase('#4080c0', '#c04040', 'LUMINOSITY', 1);

            rt.destroy();
            return {
                difference, darken, overlay, hardLight, softLight, colorDodge, colorBurn, multiplyHalf,
                hue, saturation, color, luminosity,
            };
        });

        expect(Math.abs(result.difference[0] - 128)).toBeLessThanOrEqual(3);
        expect(Math.abs(result.difference[1] - 64)).toBeLessThanOrEqual(3);
        expect(Math.abs(result.difference[2] - 128)).toBeLessThanOrEqual(3);
        expect(result.difference[3]).toBe(255);

        expect(Math.abs(result.darken[0] - 64)).toBeLessThanOrEqual(3);
        expect(Math.abs(result.darken[1] - 64)).toBeLessThanOrEqual(3);
        expect(Math.abs(result.darken[2] - 128)).toBeLessThanOrEqual(3);

        expect(Math.abs(result.overlay[0] - 64)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.overlay[1] - 192)).toBeLessThanOrEqual(4);

        expect(Math.abs(result.hardLight[0] - 64)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.hardLight[1] - 192)).toBeLessThanOrEqual(4);

        expect(result.softLight[0]).toBeGreaterThan(150);
        expect(result.colorDodge[0]).toBeGreaterThanOrEqual(250);
        expect(result.colorBurn[0]).toBeLessThanOrEqual(6);

        expect(Math.abs(result.multiplyHalf[0] - 128)).toBeLessThanOrEqual(4);
        expect(result.multiplyHalf[3]).toBe(255);

        expect(Math.abs(result.hue[0] - 205)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.hue[1] - 77)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.hue[2] - 77)).toBeLessThanOrEqual(4);
        expect(result.hue[3]).toBe(255);

        expect(Math.abs(result.saturation[0] - 116)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.saturation[1] - 116)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.saturation[2] - 116)).toBeLessThanOrEqual(4);
        expect(result.saturation[3]).toBe(255);

        expect(Math.abs(result.color[0] - 255)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.color[1] - 56)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.color[2] - 56)).toBeLessThanOrEqual(4);
        expect(result.color[3]).toBe(255);

        expect(Math.abs(result.luminosity[0] - 51)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.luminosity[1] - 115)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.luminosity[2] - 179)).toBeLessThanOrEqual(4);
        expect(result.luminosity[3]).toBe(255);
    });

    test('official example examples/2d/blendMode/basic/ renders all 18 blend modes cleanly with 0 errors', async ({page}) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(err.message));
        page.on('console', (msg) => {
            if (msg.type() === 'error') errors.push(msg.text());
        });

        await page.goto('/examples/2d/blendMode/basic/index.html', {waitUntil: 'networkidle'});
        await page.waitForTimeout(800);

        const hasCanvas = await page.evaluate(() => Boolean(document.querySelector('canvas')));
        expect(hasCanvas).toBe(true);
        expect(errors).toEqual([]);
    });
});
