import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Resource.RenderTargetTexture WebGPU Runtime', () => {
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

    test('renders scene into offscreen RenderTarget and verifies rendered pixels via GPU readback', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const rt = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 64,
                height: 64,
                format: 'rgba8unorm',
                label: 'ReadbackRT',
            });

            const scene = new RedGPU.Display.Scene();
            scene.useBackgroundColor = true;
            scene.backgroundColor.setColorByRGB(255, 0, 0);

            const camera = new RedGPU.Camera.PerspectiveCamera();
            camera.z = 5;
            const offscreenView = new RedGPU.Display.View3D(ctx, scene, camera);

            const renderer = new RedGPU.Renderer();
            renderer.renderToTarget(offscreenView, rt);
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            const bytesPerRow = 256; // 64 * 4 = 256 (aligned to 256B)
            const readBuffer = ctx.gpuDevice.createBuffer({
                size: bytesPerRow * 64,
                usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
            });
            const encoder = ctx.gpuDevice.createCommandEncoder();
            encoder.copyTextureToBuffer(
                {texture: rt.gpuTexture},
                {buffer: readBuffer, bytesPerRow},
                [64, 64, 1]
            );
            ctx.gpuDevice.queue.submit([encoder.finish()]);
            await readBuffer.mapAsync(GPUMapMode.READ);
            const data = new Uint8Array(readBuffer.getMappedRange());
            const centerOffset = 32 * bytesPerRow + 32 * 4;
            const pixel = [data[centerOffset], data[centerOffset + 1], data[centerOffset + 2], data[centerOffset + 3]];
            readBuffer.unmap();
            readBuffer.destroy();

            offscreenView.destroy();
            scene.destroy();
            rt.destroy();
            ctx.commandEncoderManager.submitAll();

            return {pixel};
        });

        expect(res.pixel[0]).toBeGreaterThan(200);
        expect(res.pixel[1]).toBeLessThan(30);
        expect(res.pixel[2]).toBeLessThan(30);
        expect(res.pixel[3]).toBeGreaterThan(240);
    });

    test('binds RenderTarget directly to BitmapMaterial, PBRMaterial, and ShaderMaterial with mipmaps and same-frame main view', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const rt = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 128,
                height: 128,
                useMipmap: true,
                label: 'MultiMatRT',
            });

            // Offscreen scene
            const offScene = new RedGPU.Display.Scene();
            offScene.useBackgroundColor = true;
            offScene.backgroundColor.setColorByHEX('#1e40af');
            const offCam = new RedGPU.Camera.PerspectiveCamera();
            offCam.z = 4;
            const boxMesh = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Box(ctx),
                new RedGPU.Material.ColorMaterial(ctx, '#f59e0b')
            );
            offScene.addChild(boxMesh);

            const offView = new RedGPU.Display.View3D(ctx, offScene, offCam);
            offView.renderTarget = rt;

            // Main scene sampling RenderTarget across 3 material types
            const mainScene = new RedGPU.Display.Scene();
            const mainCam = new RedGPU.Camera.PerspectiveCamera();
            mainCam.z = 6;
            const mainView = new RedGPU.Display.View3D(ctx, mainScene, mainCam);

            const bitmapMat = new RedGPU.Material.BitmapMaterial(ctx, rt);
            const pbrMat = new RedGPU.Material.PBRMaterial(ctx);
            pbrMat.diffuseTexture = rt;
            const shaderMat = new RedGPU.Material.ShaderMaterial(ctx, {
                label: 'RTSamplerShader',
                textures: {uRT: rt},
                fragmentBody: `return textureSample(uRT, uRTSampler, inputData.uv);`,
            });

            const m1 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), bitmapMat);
            m1.x = -2;
            const m2 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), pbrMat);
            const m3 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), shaderMat);
            m3.x = 2;
            mainScene.addChild(m1);
            mainScene.addChild(m2);
            mainScene.addChild(m3);

            // Deliberately add mainView BEFORE offView to verify offscreen-first scheduling
            ctx.addView(mainView);
            ctx.addView(offView);

            const renderer = new RedGPU.Renderer();
            renderer.renderFrame(ctx, 0);
            renderer.renderFrame(ctx, 16.6);
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            const mipCount = rt.mipLevelCount;
            const offRectW = offView.pixelRectObject.width;
            const offRectH = offView.pixelRectObject.height;

            ctx.removeView(mainView);
            ctx.removeView(offView);
            m1.destroy();
            m2.destroy();
            m3.destroy();
            boxMesh.destroy();
            mainScene.destroy();
            offScene.destroy();
            rt.destroy();
            ctx.commandEncoderManager.submitAll();

            return {mipCount, offRectW, offRectH};
        });

        expect(res.mipCount).toBe(8);
        expect(res.offRectW).toBe(128);
        expect(res.offRectH).toBe(128);
    });

    test('supports resize(), HDR rgba16float format, and releases VRAM to baseline on destroy()', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const state = ctx.resourceManager.managedBitmapTextureState;
            const baselineVRAM = state.videoMemory;

            const rt = new RedGPU.Resource.RenderTargetTexture(ctx, {
                width: 64,
                height: 64,
                format: 'rgba16float',
                label: 'HDRRT',
            });
            const vram64 = state.videoMemory - baselineVRAM;

            const scene = new RedGPU.Display.Scene();
            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.z = 4;
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            view.renderTarget = rt;

            const renderer = new RedGPU.Renderer();
            renderer.renderToTarget(view, rt);

            rt.resize(128, 128);
            const vram128 = state.videoMemory - baselineVRAM;
            renderer.renderToTarget(view, rt);
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            const resizedW = view.pixelRectObject.width;
            const resizedH = view.pixelRectObject.height;

            view.destroy();
            scene.destroy();
            rt.destroy();
            ctx.commandEncoderManager.submitAll();
            const vramAfterDestroy = state.videoMemory - baselineVRAM;

            return {vram64, vram128, resizedW, resizedH, vramAfterDestroy};
        });

        expect(res.vram64).toBe(64 * 64 * 8);
        expect(res.vram128).toBe(128 * 128 * 8);
        expect(res.resizedW).toBe(128);
        expect(res.resizedH).toBe(128);
        expect(res.vramAfterDestroy).toBe(0);
    });
});
