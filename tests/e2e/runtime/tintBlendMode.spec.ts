import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Phase 20: Material Tint Blend Modes & Alpha Strength', () => {
    let harness: SharedWebGPUHarness;

    test.beforeEach(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(async () => {
        harness.assertNoErrors();
        await harness.dispose();
    });

    test('validates ABaseMaterial.tintBlendMode setter/getter and rejects invalid values', async () => {
        const res = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const mat = new RedGPU.Material.ColorMaterial(ctx, '#ffffff');

            mat.tintBlendMode = 'VIVID_LIGHT';
            const byKey = mat.tintBlendMode;
            mat.tintBlendMode = RedGPU.Material.TINT_BLEND_MODE.SOFT_LIGHT;
            const byNum = mat.tintBlendMode;

            let threwBadKey = false;
            try {
                mat.tintBlendMode = 'INVALID_MODE';
            } catch {
                threwBadKey = true;
            }
            let threwBadNum = false;
            try {
                mat.tintBlendMode = 999;
            } catch {
                threwBadNum = true;
            }
            return {byKey, byNum, threwBadKey, threwBadNum};
        });

        expect(res.byKey).toBe('VIVID_LIGHT');
        expect(res.byNum).toBe('SOFT_LIGHT');
        expect(res.threwBadKey).toBe(true);
        expect(res.threwBadNum).toBe(true);
    });

    test('preserves baseColor.a with tint.a strength blending and fixes VIVID_LIGHT, SOFT_LIGHT, and W3C Lum/Sat modes', async () => {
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
                tintRGBA: [number, number, number, number],
                tintBlendMode: string
            ) => {
                const scene = new RedGPU.Display.Scene();
                scene.useBackgroundColor = false;
                const view = new RedGPU.Display.View2D(ctx, scene);
                view.toneMappingManager.mode = RedGPU.ToneMapping.TONE_MAPPING_MODE.LINEAR;
                view.renderTarget = rt;

                const mat = new RedGPU.Material.ColorMaterial(ctx, baseHex);
                mat.useTint = true;
                mat.tintBlendMode = tintBlendMode;
                mat.tint.setColorByRGBA(tintRGBA[0], tintRGBA[1], tintRGBA[2], tintRGBA[3]);

                const sprite = new RedGPU.Display.Sprite2D(ctx, mat);
                sprite.setSize(64, 64);
                sprite.setPosition(32, 32);
                scene.addChild(sprite);

                renderer.renderToTarget(view, rt);
                renderer.renderToTarget(view, rt);
                await device.queue.onSubmittedWorkDone();
                return await readCenterRGBA(rt);
            };

            // 1. tint.a = 0.0 -> base color (#4080c0 = 64, 128, 192) preserved & alpha = 255 (NOT discarded!)
            const multiplyZeroA = await runCase('#4080c0', [255, 0, 0, 0.0], 'MULTIPLY');
            // 2. tint.a = 0.5 -> blended halfway, alpha = 255
            const multiplyHalfA = await runCase('#ffffff', [0, 0, 0, 0.5], 'MULTIPLY');
            // 3. VIVID_LIGHT: dark tint burns darker, bright tint dodges brighter, mid-green orange (255,128,0) preserves green
            const vividDark = await runCase('#bcbcbc', [60, 60, 60, 1.0], 'VIVID_LIGHT');
            const vividBright = await runCase('#bcbcbc', [235, 235, 235, 1.0], 'VIVID_LIGHT');
            const vividOrangeMidGreen = await runCase('#40c040', [255, 128, 0, 1.0], 'VIVID_LIGHT');
            // 4. SOFT_LIGHT with black tint: must NOT go negative/0 on mid-gray base (#bcbcbc)
            const softLightBlack = await runCase('#bcbcbc', [0, 0, 0, 1.0], 'SOFT_LIGHT');
            // 5. W3C Lum/Sat HUE & COLOR (blue-ish base + pure red tint)
            const hueRed = await runCase('#4080c0', [255, 0, 0, 1.0], 'HUE');
            const colorRed = await runCase('#4080c0', [255, 0, 0, 1.0], 'COLOR');

            rt.destroy();
            return {
                multiplyZeroA,
                multiplyHalfA,
                vividDark,
                vividBright,
                vividOrangeMidGreen,
                softLightBlack,
                hueRed,
                colorRed,
            };
        });

        // 1. tint.a = 0 preserves base color & full alpha (255)
        expect(Math.abs(result.multiplyZeroA[0] - 64)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.multiplyZeroA[1] - 128)).toBeLessThanOrEqual(4);
        expect(Math.abs(result.multiplyZeroA[2] - 192)).toBeLessThanOrEqual(4);
        expect(result.multiplyZeroA[3]).toBe(255);

        // 2. tint.a = 0.5 perceptual sRGB mid-blend (~128) & alpha = 255
        expect(result.multiplyHalfA[0]).toBeGreaterThanOrEqual(120);
        expect(result.multiplyHalfA[0]).toBeLessThanOrEqual(136);
        expect(result.multiplyHalfA[3]).toBe(255);

        // 3. VIVID_LIGHT directionality (dark < base ~188 < bright) & orange mid-green preservation (G ~193)
        expect(result.vividDark[0]).toBeLessThan(120);
        expect(result.vividBright[0]).toBeGreaterThan(220);
        expect(result.vividDark[3]).toBe(255);
        expect(result.vividOrangeMidGreen[0]).toBeGreaterThan(240);
        expect(result.vividOrangeMidGreen[1]).toBeGreaterThan(170);
        expect(result.vividOrangeMidGreen[2]).toBeLessThan(15);
        expect(result.vividOrangeMidGreen[3]).toBe(255);

        // 4. SOFT_LIGHT with black tint stays positive (linear 0.5 -> 0.25 -> sRGB ~137)
        expect(result.softLightBlack[0]).toBeGreaterThan(110);
        expect(result.softLightBlack[0]).toBeLessThan(165);
        expect(result.softLightBlack[3]).toBe(255);

        // 5. HUE & COLOR red tint produces red-dominant output with alpha = 255
        expect(result.hueRed[0]).toBeGreaterThan(result.hueRed[2] + 30);
        expect(result.colorRed[0]).toBeGreaterThan(result.colorRed[2] + 50);
        expect(result.hueRed[3]).toBe(255);
        expect(result.colorRed[3]).toBe(255);
    });

    test('official 2D/3D tint examples render cleanly with 0 errors', async ({page}) => {
        const exampleUrls = [
            '/examples/2d/tint/basic/index.html',
            '/examples/2d/tint/2dObjectTint/index.html',
            '/examples/3d/tint/basic/index.html',
        ];
        for (const url of exampleUrls) {
            const errors: string[] = [];
            const onPageError = (err: Error) => errors.push(err.message);
            const onConsole = (msg: { type: () => string; text: () => string }) => {
                if (msg.type() === 'error') errors.push(msg.text());
            };
            page.on('pageerror', onPageError);
            page.on('console', onConsole);

            await page.goto(url, {waitUntil: 'networkidle'});
            await page.waitForTimeout(600);
            const hasCanvas = await page.evaluate(() => Boolean(document.querySelector('canvas')));

            page.off('pageerror', onPageError);
            page.off('console', onConsole);

            expect(hasCanvas).toBe(true);
            expect(errors, `Errors on ${url}`).toEqual([]);
        }
    });
});
