import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('ToneMapping.ToneMappingManager', () => {
    let harness: SharedWebGPUHarness;

    test.beforeAll(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(() => {
        harness.assertNoErrors();
    });

    test.afterAll(async () => {
        await harness.dispose();
    });

    // ToneMappingManager 초기 모드(KHRONOS_PBR_NEUTRAL) 및 기본 contrast/brightness 검증
    test('initializes with KHRONOS_PBR_NEUTRAL mode and default contrast/brightness', async () => {
        const ok = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const manager = new RedGPU.ToneMapping.ToneMappingManager(ctx);
            const valid =
                manager.redGPUContext === ctx &&
                manager.mode === RedGPU.ToneMapping.TONE_MAPPING_MODE.KHRONOS_PBR_NEUTRAL &&
                manager.contrast === 1.0 &&
                manager.brightness === 0.0 &&
                typeof manager.render === 'function';
            manager.clear();
            return valid;
        });

        expect(ok).toBe(true);
    });

    // contrast/brightness 변경 시 내부 톤매핑 이펙트 인스턴스에 즉시 동기화되는지 검증
    test('synchronizes contrast and brightness to underlying toneMapping effect', async () => {
        const ok = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const manager = new RedGPU.ToneMapping.ToneMappingManager(ctx);
            manager.contrast = 1.5;
            manager.brightness = 0.5;
            const valid =
                manager.toneMapping.contrast === 1.5 &&
                manager.toneMapping.brightness === 0.5;
            manager.clear();
            return valid;
        });

        expect(ok).toBe(true);
    });

    // 모드 전환 시 톤매핑 패스 지연 생성(Lazy Loading) 및 clear() 해제 검증
    test('lazy-loads toneMapping effect on mode change and clears cleanly', async () => {
        const ok = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const manager = new RedGPU.ToneMapping.ToneMappingManager(ctx);
            manager.mode = RedGPU.ToneMapping.TONE_MAPPING_MODE.LINEAR;
            const effect = manager.toneMapping;
            const modeOk =
                Boolean(effect && effect.isInstanceofPostEffect) &&
                manager.mode === RedGPU.ToneMapping.TONE_MAPPING_MODE.LINEAR;

            manager.mode = RedGPU.ToneMapping.TONE_MAPPING_MODE.ACES_FILMIC_HILL;
            void manager.toneMapping;
            manager.clear();
            return modeOk;
        });

        expect(ok).toBe(true);
    });

    // Phase 19: 반투명 픽셀 톤매핑 시 Premultiplied Linear -> sRGB 감마 팽창(밝은 할로) 방지 검증
    test('preserves accurate premultiplied alpha without bright outline halo over backgroundColor', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const device: GPUDevice = ctx.gpuDevice;
            const canvas: HTMLCanvasElement = ctx.htmlCanvas;

            const readCenterPixel = (): [number, number, number, number] => {
                const probe = document.createElement('canvas');
                probe.width = canvas.width;
                probe.height = canvas.height;
                const c2d = probe.getContext('2d')!;
                c2d.drawImage(canvas, 0, 0);
                const d = c2d.getImageData(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2), 1, 1).data;
                return [d[0], d[1], d[2], d[3]];
            };

            const renderer = new RedGPU.Renderer();
            ctx.antialiasingManager.useTAA = false;
            ctx.removeAllViews();
            ctx.backgroundColor.setColorByHEX('#8ecae6'); // (142, 202, 230)

            const scene = new RedGPU.Display.Scene();
            scene.useBackgroundColor = false;
            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.z = 3;
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            view.toneMappingManager.mode = RedGPU.ToneMapping.TONE_MAPPING_MODE.LINEAR;
            ctx.addView(view);

            const mat = new RedGPU.Material.ColorMaterial(ctx, '#fde047'); // (253, 224, 71)
            mat.transparent = true;
            mat.opacity = 0.5;
            const plane = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx, 4, 4), mat);
            scene.addChild(plane);

            renderer.renderFrame(ctx, performance.now());
            renderer.renderFrame(ctx, performance.now() + 16);
            const rgba = readCenterPixel();
            await device.queue.onSubmittedWorkDone();

            ctx.removeAllViews();
            return rgba;
        });

        // Expected sRGB blend: 0.5 * (253, 224, 71) + 0.5 * (142, 202, 230) = (198, 213, 151)
        // Before Phase 19 fix, gamma inflation blew this up to ~(255, 255, 165) bright halo!
        expect(Math.abs(result[0] - 198)).toBeLessThanOrEqual(8);
        expect(Math.abs(result[1] - 213)).toBeLessThanOrEqual(8);
        expect(Math.abs(result[2] - 151)).toBeLessThanOrEqual(8);
        expect(result[3]).toBe(255);
    });
});
