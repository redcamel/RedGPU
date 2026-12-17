import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Resource.VideoTexture WebGPU Runtime', () => {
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

    test('streams live MediaStream frames into VideoTexture across BitmapMaterial, PBRMaterial, and ShaderMaterial and releases VRAM on destroy', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const state = ctx.resourceManager.managedBitmapTextureState;
            const baselineVRAM = state.videoMemory;

            // Create procedural MediaStream from offscreen 2D canvas
            const srcCanvas = document.createElement('canvas');
            srcCanvas.width = 128;
            srcCanvas.height = 128;
            const g2d = srcCanvas.getContext('2d')!;
            let tick = 0;
            const drawFrame = () => {
                tick++;
                g2d.fillStyle = tick % 2 === 0 ? '#0ea5e9' : '#f97316';
                g2d.fillRect(0, 0, 128, 128);
                g2d.fillStyle = '#ffffff';
                g2d.fillRect((tick * 8) % 96, 40, 24, 48);
            };
            drawFrame();
            const stream = srcCanvas.captureStream(30);
            const intervalId = window.setInterval(drawFrame, 30);

            const videoTexture = new RedGPU.Resource.VideoTexture(ctx, stream, {
                label: 'LiveStreamVideoTex',
                autoUpdate: true,
            });

            // Wait until at least 1 real video frame is uploaded
            for (let i = 0; i < 60; i++) {
                videoTexture.update();
                if (videoTexture.frameCount > 0 && videoTexture.width === 128) break;
                await new Promise((r) => setTimeout(r, 50));
            }

            const scene = new RedGPU.Display.Scene();
            const camera = new RedGPU.Camera.PerspectiveCamera();
            camera.z = 5;
            const view = new RedGPU.Display.View3D(ctx, scene, camera);
            ctx.addView(view);

            const bitmapMat = new RedGPU.Material.BitmapMaterial(ctx, videoTexture);
            const pbrMat = new RedGPU.Material.PBRMaterial(ctx);
            pbrMat.diffuseTexture = videoTexture;
            const shaderMat = new RedGPU.Material.ShaderMaterial(ctx, {
                label: 'VideoShaderTest',
                textures: {uVideo: videoTexture},
                fragmentBody: `return textureSample(uVideo, uVideoSampler, inputData.uv);`,
            });

            const m1 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), bitmapMat);
            m1.x = -1.6;
            const m2 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), pbrMat);
            const m3 = new RedGPU.Display.Mesh(ctx, new RedGPU.Primitive.Plane(ctx), shaderMat);
            m3.x = 1.6;
            scene.addChild(m1);
            scene.addChild(m2);
            scene.addChild(m3);

            const renderer = new RedGPU.Renderer();
            renderer.renderFrame(ctx, 0);
            renderer.renderFrame(ctx, 16.6);
            await ctx.gpuDevice.queue.onSubmittedWorkDone();

            const uploadedWidth = videoTexture.width;
            const uploadedHeight = videoTexture.height;
            const uploadedFrames = videoTexture.frameCount;
            const activeVRAM = state.videoMemory - baselineVRAM;

            window.clearInterval(intervalId);
            stream.getTracks().forEach((t) => t.stop());
            ctx.removeView(view);
            m1.destroy();
            m2.destroy();
            m3.destroy();
            scene.destroy();
            videoTexture.destroy();
            ctx.commandEncoderManager.submitAll();

            const vramAfterDestroy = state.videoMemory - baselineVRAM;

            return {
                uploadedWidth,
                uploadedHeight,
                uploadedFrames,
                activeVRAM,
                vramAfterDestroy,
            };
        });

        expect(res.uploadedWidth).toBe(128);
        expect(res.uploadedHeight).toBe(128);
        expect(res.uploadedFrames).toBeGreaterThanOrEqual(1);
        expect(res.activeVRAM).toBe(128 * 128 * 4);
        expect(res.vramAfterDestroy).toBe(0);
    });
});
