import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Resource.DataTexture WebGPU Runtime', () => {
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

    test('uploads Uint8Array & Float32Array directly, applies partial updateData, resizes, binds to materials, and restores VRAM on destroy', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const state = ctx.resourceManager.managedBitmapTextureState;
            const baselineVRAM = state.videoMemory;

            const readPixel = async (tex: GPUTexture, w: number, h: number, px: number, py: number) => {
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
                const off = py * bytesPerRow + px * 4;
                const out = [data[off], data[off + 1], data[off + 2], data[off + 3]];
                buf.unmap();
                buf.destroy();
                return out;
            };

            // 1) Initial 32x32 green rgba8unorm DataTexture
            const w = 32, h = 32;
            const initial = new Uint8Array(w * h * 4);
            for (let i = 0; i < w * h; i++) {
                initial[i * 4] = 0;
                initial[i * 4 + 1] = 255;
                initial[i * 4 + 2] = 0;
                initial[i * 4 + 3] = 255;
            }
            const dt = new RedGPU.Resource.DataTexture(ctx, initial, w, h, {
                format: 'rgba8unorm',
                useMipmap: true,
                label: 'E2EDataTex',
            });
            const vram32 = state.videoMemory - baselineVRAM;
            const pxInitial = await readPixel(dt.gpuTexture, w, h, 16, 16);

            // 2) Partial update (8x8 red patch at 12,12)
            const patch = new Uint8Array(8 * 8 * 4);
            for (let i = 0; i < 8 * 8; i++) {
                patch[i * 4] = 255;
                patch[i * 4 + 1] = 0;
                patch[i * 4 + 2] = 0;
                patch[i * 4 + 3] = 255;
            }
            dt.updateData(patch, 12, 12, 8, 8);
            const pxInsidePatch = await readPixel(dt.gpuTexture, w, h, 16, 16);
            const pxOutsidePatch = await readPixel(dt.gpuTexture, w, h, 2, 2);

            // 3) Resize to 64x64 blue
            const blue64 = new Uint8Array(64 * 64 * 4);
            for (let i = 0; i < 64 * 64; i++) {
                blue64[i * 4] = 0;
                blue64[i * 4 + 1] = 0;
                blue64[i * 4 + 2] = 255;
                blue64[i * 4 + 3] = 255;
            }
            dt.resize(64, 64, blue64);
            const vram64 = state.videoMemory - baselineVRAM;
            const pxResized = await readPixel(dt.gpuTexture, 64, 64, 32, 32);

            // 4) Float32Array (r32float) creation without RENDER_ATTACHMENT error
            const floatData = new Float32Array(16 * 16);
            floatData.fill(3.25);
            const dtFloat = new RedGPU.Resource.DataTexture(ctx, floatData, 16, 16, {
                format: 'r32float',
                useMipmap: false,
                label: 'E2EFloatDataTex',
            });

            // 5) Bind DataTexture to BitmapMaterial, PBRMaterial, ShaderMaterial and render 1 frame
            const scene = new RedGPU.Display.Scene();
            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.z = 5;
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            ctx.addView(view);

            const m1 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), new RedGPU.Material.BitmapMaterial(ctx, dt));
            const pbrMat = new RedGPU.Material.PBRMaterial(ctx);
            pbrMat.baseColorTexture = dt;
            const m2 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), pbrMat);
            const shaderMat = new RedGPU.Material.ShaderMaterial(ctx, {
                label: 'DataTexShaderTest',
                textures: {uData: dt},
                fragmentBody: `return textureSample(uData, uDataSampler, inputData.uv);`,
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
            dtFloat.destroy();
            dt.destroy();

            const vramAfterDestroy = state.videoMemory - baselineVRAM;

            return {
                vram32,
                vram64,
                vramAfterDestroy,
                pxInitial,
                pxInsidePatch,
                pxOutsidePatch,
                pxResized,
                updateCount: dt.updateCount,
                floatBytesPerTexel: dtFloat.bytesPerTexel,
            };
        });

        expect(res.pxInitial).toEqual([0, 255, 0, 255]);
        expect(res.pxInsidePatch).toEqual([255, 0, 0, 255]);
        expect(res.pxOutsidePatch).toEqual([0, 255, 0, 255]);
        expect(res.pxResized).toEqual([0, 0, 255, 255]);
        expect(res.vram32).toBe(32 * 32 * 4);
        expect(res.vram64).toBe(64 * 64 * 4);
        expect(res.vramAfterDestroy).toBe(0);
        expect(res.updateCount).toBe(3);
        expect(res.floatBytesPerTexel).toBe(4);
    });
});
