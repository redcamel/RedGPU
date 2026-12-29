import fs from 'fs';
import path from 'path';
import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

const LOCAL_GLB_BYTES = fs.readFileSync(path.resolve(process.cwd(), 'examples/assets/gltf/breakdance.glb'));

test.describe('Phase 9-A SpotLight Shadow Atlas (WebGPU E2E)', () => {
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

    test('SpotLight castShadow=true casts visible shadow on receiving floor without DirectionalLight and with 0 WebGPU errors', async () => {
        const result = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const renderer = new RedGPU.Renderer();

            const scene = new RedGPU.Display.Scene();
            scene.useBackgroundColor = true;
            scene.backgroundColor.setColorByHEX('#000000');

            // DirectionalLight 없이 순수 SpotLight 단독 씬
            const spotLight = new RedGPU.Light.SpotLight('#ffffff', 8000);
            spotLight.setPosition(0, 8, 0.01);
            spotLight.lookAt(0, 0, 0);
            spotLight.radius = 30;
            spotLight.innerCutoff = 15;
            spotLight.outerCutoff = 45;
            spotLight.castShadow = false;
            scene.lightManager.addSpotLight(spotLight);

            // 바닥 (receiveShadow = true)
            const floor = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Ground(ctx, 20, 20),
                new RedGPU.Material.PhongMaterial(ctx, '#ffffff')
            );
            floor.receiveShadow = true;
            floor.castShadow = false;
            scene.addChild(floor);

            // 차단기 박스 (castShadow = true, 바닥 중앙 위 y=2.5)
            const blocker = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Box(ctx, 2, 2, 2),
                new RedGPU.Material.PhongMaterial(ctx, '#ffffff')
            );
            blocker.setPosition(0, 2.5, 0);
            blocker.castShadow = true;
            blocker.receiveShadow = false;
            scene.addChild(blocker);

            // 카메라를 비스듬히 배치해 박스 아래 바닥(원점 부근)이 직접 보이게 함
            const camera = new RedGPU.Camera.PerspectiveCamera();
            camera.setPosition(0, 1.5, 7);
            camera.lookAt(0, 0, 0);

            const view = new RedGPU.Display.View3D(ctx, scene, camera);
            ctx.addView(view);

            const sampleCanvasCenterBottom = async () => {
                for (let i = 0; i < 6; i++) {
                    await new Promise<void>((resolve) => {
                        requestAnimationFrame((t) => {
                            renderer.renderFrame(ctx, t);
                            resolve();
                        });
                    });
                }
                await ctx.gpuDevice.queue.onSubmittedWorkDone();

                return await new Promise<number>((resolve) => {
                    requestAnimationFrame((t) => {
                        renderer.renderFrame(ctx, t);
                        const srcCanvas = ctx.htmlCanvas;
                        const tmp = document.createElement('canvas');
                        tmp.width = srcCanvas.width;
                        tmp.height = srcCanvas.height;
                        const g = tmp.getContext('2d')!;
                        g.drawImage(srcCanvas, 0, 0);
                        // 화면 중앙(원점 바닥 부근) 10x10 평균 휘도 측정
                        const cx = Math.floor(tmp.width * 0.5) - 5;
                        const cy = Math.floor(tmp.height * 0.55) - 5;
                        const data = g.getImageData(cx, cy, 10, 10).data;
                        let sum = 0;
                        for (let i = 0; i < data.length; i += 4) {
                            sum += (data[i] + data[i + 1] + data[i + 2]) / 3;
                        }
                        resolve(sum / (data.length / 4));
                    });
                });
            };

            const brightnessWithoutShadow = await sampleCanvasCenterBottom();
            const vramWithoutShadow = scene.shadowManager.localShadowManager.videoMemorySize;
            const tilesWithoutShadow = scene.shadowManager.localShadowManager.activeTileCount;

            spotLight.castShadow = true;
            const brightnessWithShadow = await sampleCanvasCenterBottom();
            const vramWithShadow = scene.shadowManager.localShadowManager.videoMemorySize;
            const tilesWithShadow = scene.shadowManager.localShadowManager.activeTileCount;

            ctx.removeView(view);
            view.destroy();
            scene.shadowManager.destroy();

            return {
                brightnessWithoutShadow,
                brightnessWithShadow,
                vramWithoutShadow,
                vramWithShadow,
                tilesWithoutShadow,
                tilesWithShadow,
            };
        });

        expect(result.tilesWithoutShadow).toBe(0);
        expect(result.vramWithoutShadow).toBe(0);
        expect(result.tilesWithShadow).toBe(1);
        expect(result.vramWithShadow).toBeGreaterThan(0);
        expect(result.brightnessWithoutShadow).toBeGreaterThan(30);
        expect(result.brightnessWithShadow).toBeLessThan(result.brightnessWithoutShadow * 0.6);
    });

    test('official example examples/3d/shadow/spotLightShadow/ renders cleanly with 0 console/WebGPU errors', async ({page}) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                errors.push(`console.error: ${msg.text()}`);
            }
        });

        await page.route('https://raw.githubusercontent.com/**', (route) =>
            route.fulfill({
                status: 200,
                contentType: 'model/gltf-binary',
                body: LOCAL_GLB_BYTES,
            })
        );

        await page.goto('/examples/3d/shadow/spotLightShadow/index.html');
        await page.waitForSelector('canvas', {timeout: 15000});
        await page.waitForTimeout(1500);

        expect(errors).toEqual([]);
    });

    test('official example examples/3d/shadow/spotLightShadowMulti/ renders 16+ shadow SpotLights cleanly with 0 errors', async ({page}) => {
        const errors: string[] = [];
        page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));
        page.on('console', (msg) => {
            if (msg.type() === 'error') {
                errors.push(`console.error: ${msg.text()}`);
            }
        });

        await page.goto('/examples/3d/shadow/spotLightShadowMulti/index.html');
        await page.waitForSelector('canvas', {timeout: 15000});
        await page.waitForTimeout(1500);

        expect(errors).toEqual([]);
    });
});
