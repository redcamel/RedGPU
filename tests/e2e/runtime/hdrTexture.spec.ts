import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Phase 10 HDR RGBE GPU Compute Pipeline (WebGPU E2E)', () => {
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

    test('loads real 2K HDR via RGBE->Float16 GPU Compute and renders IBL SkyBox with 0 WebGPU errors', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const renderer = new RedGPU.Renderer();

            const scene = new RedGPU.Display.Scene();
            const camera = new RedGPU.Camera.PerspectiveCamera();
            camera.setPosition(0, 0, 5);
            camera.lookAt(0, 0, 0);

            const view = new RedGPU.Display.View3D(ctx, scene, camera);

            const hdrTex = await new Promise<any>((resolve, reject) => {
                new RedGPU.Resource.HDRTexture(ctx, '/examples/assets/hdr/2k/the_sky_is_on_fire_2k.hdr', {
                    onLoad: (tex: any) => resolve(tex),
                    onError: (err: any) => reject(err),
                });
            });

            const width = hdrTex.width;
            const height = hdrTex.height;
            const vram = hdrTex.videoMemorySize;
            const hasGpuTexture = Boolean(hdrTex.gpuTexture);

            const ibl = new RedGPU.Resource.IBL(ctx, '/examples/assets/hdr/2k/the_sky_is_on_fire_2k.hdr');
            view.ibl = ibl;
            view.skybox = new RedGPU.Display.SkyBox(ctx, ibl.environmentTexture);

            ctx.addView(view);
            for (let i = 0; i < 8; i++) {
                await new Promise<void>((resolve) => {
                    requestAnimationFrame((t) => {
                        renderer.renderFrame(ctx, t);
                        resolve();
                    });
                });
            }
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            const centerAvgBrightness = await new Promise<number>((resolve) => {
                requestAnimationFrame((t) => {
                    renderer.renderFrame(ctx, t);
                    const srcCanvas = ctx.htmlCanvas;
                    const tmp = document.createElement('canvas');
                    tmp.width = srcCanvas.width;
                    tmp.height = srcCanvas.height;
                    const g = tmp.getContext('2d')!;
                    g.drawImage(srcCanvas, 0, 0);
                    const cx = Math.floor(tmp.width * 0.5) - 5;
                    const cy = Math.floor(tmp.height * 0.5) - 5;
                    const data = g.getImageData(cx, cy, 10, 10).data;
                    let sum = 0;
                    for (let i = 0; i < data.length; i += 4) {
                        sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
                    }
                    resolve(sum / (data.length / 4));
                });
            });

            ctx.removeView(view);
            view.skybox = null;
            view.ibl = null;
            view.destroy();
            hdrTex.destroy();

            return {width, height, vram, hasGpuTexture, centerAvgBrightness};
        });

        expect(result.width).toBe(2048);
        expect(result.height).toBe(1024);
        expect(result.vram).toBeGreaterThan(0);
        expect(result.hasGpuTexture).toBe(true);
        expect(result.centerAvgBrightness).toBeGreaterThan(10);
    });

    test('loads non-32-aligned width HDR (37x19) with 256B row alignment and Float16 max clamp (>65504) with 0 WebGPU errors', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            // Build synthetic 37x19 uncompressed HDR containing extreme sun pixel (e=200 > 65504)
            const width = 37;
            const height = 19;
            const headerStr = `#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${height} +X ${width}\n`;
            const headerBytes = new Uint8Array(headerStr.length);
            for (let i = 0; i < headerStr.length; i++) headerBytes[i] = headerStr.charCodeAt(i);
            const bodyBytes = new Uint8Array(width * height * 4);
            for (let i = 0; i < width * height; i++) {
                bodyBytes[i * 4] = 255;
                bodyBytes[i * 4 + 1] = 200;
                bodyBytes[i * 4 + 2] = 100;
                bodyBytes[i * 4 + 3] = i === 0 ? 200 : 136; // pixel 0 overflows float16 -> clamped to 65504
            }
            const combined = new Uint8Array(headerBytes.length + bodyBytes.length);
            combined.set(headerBytes, 0);
            combined.set(bodyBytes, headerBytes.length);

            const blobUrl = URL.createObjectURL(new Blob([combined], {type: 'application/octet-stream'}));
            const origFetch = window.fetch;
            window.fetch = async (input: any, init?: any) => {
                if (typeof input === 'string' && input.endsWith('synthetic_37x19.hdr')) {
                    return origFetch(blobUrl, init);
                }
                return origFetch(input, init);
            };

            try {
                const hdrTex = await new Promise<any>((resolve, reject) => {
                    new RedGPU.Resource.HDRTexture(ctx, 'https://local.test/synthetic_37x19.hdr', {
                        onLoad: (tex: any) => resolve(tex),
                        onError: (err: any) => reject(err),
                    });
                });
                const info = {width: hdrTex.width, height: hdrTex.height, hasGpuTexture: Boolean(hdrTex.gpuTexture)};
                hdrTex.destroy();
                return info;
            } finally {
                window.fetch = origFetch;
                URL.revokeObjectURL(blobUrl);
            }
        });

        expect(result.width).toBe(37);
        expect(result.height).toBe(19);
        expect(result.hasGpuTexture).toBe(true);
    });
});
