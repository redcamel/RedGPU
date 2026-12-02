import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Resource.CanvasTexture WebGPU Runtime', () => {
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

    test('uploads HTMLCanvasElement pixels in-place, reflects dynamic updates via GPU readback, resizes safely, and restores VRAM on destroy', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const state = ctx.resourceManager.managedBitmapTextureState;
            const baselineVRAM = state.videoMemory;

            const canvas2d = document.createElement('canvas');
            canvas2d.width = 64;
            canvas2d.height = 64;
            const g = canvas2d.getContext('2d')!;
            g.fillStyle = '#00ff00';
            g.fillRect(0, 0, 64, 64);

            const ct = new RedGPU.Resource.CanvasTexture(ctx, canvas2d, {
                label: 'ReadbackCanvasTex',
                useMipmap: true,
            });
            const vram64 = state.videoMemory - baselineVRAM;

            const readCenterPixel = async (tex: GPUTexture, w: number, h: number) => {
                const bytesPerRow = Math.ceil((w * 4) / 256) * 256;
                const buf = ctx.gpuDevice.createBuffer({
                    size: bytesPerRow * h,
                    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
                });
                const enc = ctx.gpuDevice.createCommandEncoder();
                enc.copyTextureToBuffer({texture: tex}, {buffer: buf, bytesPerRow}, [w, h, 1]);
                ctx.gpuDevice.queue.submit([enc.finish()]);
                await buf.mapAsync(GPUMapMode.READ);
                const data = new Uint8Array(buf.getMappedRange());
                const off = Math.floor(h / 2) * bytesPerRow + Math.floor(w / 2) * 4;
                const px = [data[off], data[off + 1], data[off + 2], data[off + 3]];
                buf.unmap();
                buf.destroy();
                return px;
            };

            const pxGreen = await readCenterPixel(ct.gpuTexture, 64, 64);

            // In-place update to blue
            g.fillStyle = '#0000ff';
            g.fillRect(0, 0, 64, 64);
            ct.update();
            const pxBlue = await readCenterPixel(ct.gpuTexture, 64, 64);

            // Resize canvas to 128x128 and bind to 3 materials
            canvas2d.width = 128;
            canvas2d.height = 128;
            g.fillStyle = '#ff0000';
            g.fillRect(0, 0, 128, 128);
            ct.update();
            const vram128 = state.videoMemory - baselineVRAM;

            const scene = new RedGPU.Display.Scene();
            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.z = 5;
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            ctx.addView(view);

            const m1 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), new RedGPU.Material.BitmapMaterial(ctx, ct));
            const pbrMat = new RedGPU.Material.PBRMaterial(ctx);
            pbrMat.diffuseTexture = ct;
            const m2 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), pbrMat);
            const shaderMat = new RedGPU.Material.ShaderMaterial(ctx, {
                label: 'CanvasShaderTest',
                textures: {uCanvas: ct},
                fragmentBody: `return textureSample(uCanvas, uCanvasSampler, inputData.uv);`,
            });
            const m3 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), shaderMat);
            scene.addChild(m1);
            scene.addChild(m2);
            scene.addChild(m3);

            const renderer = new RedGPU.Renderer();
            renderer.renderFrame(ctx, 0);
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            ctx.removeView(view);
            m1.destroy();
            m2.destroy();
            m3.destroy();
            scene.destroy();
            ct.destroy();
            ctx.commandEncoderManager.submitAll();

            const vramAfterDestroy = state.videoMemory - baselineVRAM;
            return {pxGreen, pxBlue, vram64, vram128, vramAfterDestroy};
        });

        expect(res.pxGreen[1]).toBeGreaterThan(240);
        expect(res.pxGreen[0]).toBeLessThan(15);
        expect(res.pxBlue[2]).toBeGreaterThan(240);
        expect(res.pxBlue[1]).toBeLessThan(15);
        expect(res.vram64).toBe(64 * 64 * 4);
        expect(res.vram128).toBe(128 * 128 * 4);
        expect(res.vramAfterDestroy).toBe(0);
    });

    test('supports OffscreenCanvas source without WebGPU errors', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const offscreen = new OffscreenCanvas(64, 64);
            const g = offscreen.getContext('2d')!;
            g.fillStyle = '#f59e0b';
            g.fillRect(0, 0, 64, 64);

            const ct = new RedGPU.Resource.CanvasTexture(ctx, offscreen, {label: 'OffscreenCanvasTex'});
            await ctx.gpuDevice.queue.onSubmittedWorkDone();
            const dims = [ct.width, ct.height, ct.updateCount];
            ct.destroy();
            ctx.commandEncoderManager.submitAll();
            return {dims};
        });

        expect(res.dims).toEqual([64, 64, 1]);
    });
});
