import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('IBL & SkyBox GPU Pipeline', () => {
    let harness: SharedWebGPUHarness;

    test.beforeAll(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(async () => {
        await harness.page.evaluate(() => {
            const ctx = (window as any).__REDGPU_CTX__;
            if (ctx) ctx.removeAllViews();
        });
        harness.assertNoErrors();
    });

    test.afterAll(async () => {
        await harness.dispose();
    });

    // 6면 큐브맵 소스로부터 IBL Environment/Prefilter/Irradiance GPU 큐브맵 생성 및 SkyBox + PBR 렌더링 검증
    test('generates IBL environment/prefilter/irradiance cubemaps and renders SkyBox with PBRMesh', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const makeFace = (color: string) => {
                const c = document.createElement('canvas');
                c.width = 16;
                c.height = 16;
                const g = c.getContext('2d')!;
                g.fillStyle = color;
                g.fillRect(0, 0, 16, 16);
                return c.toDataURL('image/png');
            };

            const faces: [string, string, string, string, string, string] = [
                makeFace('#ff4444'),
                makeFace('#44ff44'),
                makeFace('#4444ff'),
                makeFace('#ffff44'),
                makeFace('#ff44ff'),
                makeFace('#44ffff')
            ];

            const ibl = new RedGPU.Resource.IBL(ctx, faces, 15000, 16, 16, 8);

            // 비동기 GPU 프리필터/이래디언스 큐브맵 생성 완료 대기
            const deadline = performance.now() + 8000;
            while (
                !(
                    ibl.environmentTexture.gpuTexture &&
                    ibl.prefilterTexture.gpuTexture &&
                    ibl.irradianceTexture.gpuTexture
                )
                ) {
                if (performance.now() > deadline) {
                    throw new Error('Timed out waiting for IBL GPU cubemap generation');
                }
                await new Promise((r) => setTimeout(r, 20));
            }

            const skybox = new RedGPU.Display.SkyBox(ctx, ibl.environmentTexture, 20000);
            skybox.intensityMultiplier = 1.25;

            const scene = new RedGPU.Display.Scene();
            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.setPosition(0, 0, 4);
            cam.lookAt(0, 0, 0);
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            view.ibl = ibl;
            view.skybox = skybox;

            const mesh = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Sphere(ctx, 1, 12, 12),
                new RedGPU.Material.PBRMaterial(ctx)
            );
            scene.addChild(mesh);
            ctx.addView(view);

            const renderer = new RedGPU.Renderer();
            renderer.renderFrame(ctx, 16);
            const drawCalls = view.renderViewStateData.renderResults.numDrawCalls;

            const result = {
                envLayers: ibl.environmentTexture.gpuTexture.depthOrArrayLayers,
                prefilterSize: ibl.prefilterTexture.gpuTexture.width,
                prefilterLayers: ibl.prefilterTexture.gpuTexture.depthOrArrayLayers,
                prefilterMips: ibl.prefilterTexture.gpuTexture.mipLevelCount,
                irradianceSize: ibl.irradianceTexture.gpuTexture.width,
                irradianceLayers: ibl.irradianceTexture.gpuTexture.depthOrArrayLayers,
                skyboxLuminance: skybox.luminance,
                skyboxIntensity: skybox.intensityMultiplier,
                drawCalls
            };

            renderer.destroy(ctx);
            return result;
        });

        expect(res.envLayers).toBe(6);
        expect(res.prefilterSize).toBe(16);
        expect(res.prefilterLayers).toBe(6);
        expect(res.prefilterMips).toBeGreaterThan(1);
        expect(res.irradianceSize).toBe(8);
        expect(res.irradianceLayers).toBe(6);
        expect(res.skyboxLuminance).toBe(20000);
        expect(res.skyboxIntensity).toBe(1.25);
        expect(res.drawCalls).toBeGreaterThanOrEqual(1);
    });

    // Phase 23: 경로 A(IBL GGX Prefilter) · 경로 B(단독 6면 CubeTexture + transition) · 멀티 뷰 공유 & 파기 안전성 검증
    test('Phase 23: renders modern 2-Path SkyBox blur (IBL Prefilter, standalone CubeTexture, transition, multi-view isolation, destroyed guard)', async () => {
        const res = await harness.page.evaluate(async () => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;

            const makeCheckerFace = (c1: string, c2: string) => {
                const c = document.createElement('canvas');
                c.width = 32;
                c.height = 32;
                const g = c.getContext('2d')!;
                for (let y = 0; y < 32; y += 8) {
                    for (let x = 0; x < 32; x += 8) {
                        g.fillStyle = ((x + y) / 8) % 2 === 0 ? c1 : c2;
                        g.fillRect(x, y, 8, 8);
                    }
                }
                return c.toDataURL('image/png');
            };

            const facesA: [string, string, string, string, string, string] = [
                makeCheckerFace('#ffffff', '#111111'),
                makeCheckerFace('#ff4444', '#111111'),
                makeCheckerFace('#44ff44', '#111111'),
                makeCheckerFace('#4444ff', '#111111'),
                makeCheckerFace('#ffff44', '#111111'),
                makeCheckerFace('#ff44ff', '#111111')
            ];
            const facesB: [string, string, string, string, string, string] = [
                makeCheckerFace('#00ffff', '#222222'),
                makeCheckerFace('#00ffff', '#222222'),
                makeCheckerFace('#00ffff', '#222222'),
                makeCheckerFace('#00ffff', '#222222'),
                makeCheckerFace('#00ffff', '#222222'),
                makeCheckerFace('#00ffff', '#222222')
            ];

            const ibl = new RedGPU.Resource.IBL(ctx, facesA, 25000, 32, 32, 8);
            const standaloneCube = new RedGPU.Resource.CubeTexture(ctx, facesB);

            const deadline = performance.now() + 8000;
            while (
                !(
                    ibl.environmentTexture.gpuTexture &&
                    ibl.prefilterTexture.gpuTexture &&
                    ibl.irradianceTexture.gpuTexture &&
                    standaloneCube.gpuTexture
                )
                ) {
                if (performance.now() > deadline) {
                    throw new Error('Timed out waiting for IBL / CubeTexture GPU upload');
                }
                await new Promise((r) => setTimeout(r, 20));
            }

            const renderer = new RedGPU.Renderer();

            // 1. 경로 A (IBL 연동) + 멀티 뷰(view1: IBL 있음, view2: IBL 없음)에서 동일 SkyBox 인스턴스 공유
            const sharedSkyBox = new RedGPU.Display.SkyBox(ctx, ibl.environmentTexture);
            const scene = new RedGPU.Display.Scene();
            const cam1 = new RedGPU.Camera.PerspectiveCamera();
            const cam2 = new RedGPU.Camera.PerspectiveCamera();
            const view1 = new RedGPU.Display.View3D(ctx, scene, cam1);
            const view2 = new RedGPU.Display.View3D(ctx, scene, cam2);
            view1.setSize('50%', '100%');
            view1.setPosition(0, 0);
            view2.setSize('50%', '100%');
            view2.setPosition('50%', 0);
            view1.ibl = ibl;
            view1.skybox = sharedSkyBox;
            view2.skybox = sharedSkyBox;
            ctx.addView(view1);
            ctx.addView(view2);

            for (const b of [0.0, 0.04, 0.35, 0.7, 1.0]) {
                sharedSkyBox.blur = b;
                renderer.renderFrame(ctx, 16);
            }

            // 2. 경로 B (단독 6면 CubeTexture) + transition() 중 blur > 0 검증
            ctx.removeAllViews();
            const standaloneSkyBox = new RedGPU.Display.SkyBox(ctx, standaloneCube);
            const viewB = new RedGPU.Display.View3D(ctx, scene, cam1);
            viewB.skybox = standaloneSkyBox;
            ctx.addView(viewB);

            for (const b of [0.0, 0.5, 1.0]) {
                standaloneSkyBox.blur = b;
                renderer.renderFrame(ctx, 16);
            }

            standaloneSkyBox.blur = 0.5;
            standaloneSkyBox.transition(ibl.environmentTexture, 300);
            renderer.renderFrame(ctx, 150);

            // 3. 파기된 SkyBox가 view.skybox에 잔류해도 View3D.update()가 예외 없이 동작하는지 검증
            const destroyedBefore = standaloneSkyBox.destroyed;
            standaloneSkyBox.destroy();
            const destroyedAfter = standaloneSkyBox.destroyed;
            renderer.renderFrame(ctx, 200);

            ctx.removeAllViews();
            renderer.destroy(ctx);
            return {
                destroyedBefore,
                destroyedAfter,
                sharedBlur: sharedSkyBox.blur
            };
        });

        expect(res.destroyedBefore).toBe(false);
        expect(res.destroyedAfter).toBe(true);
        expect(res.sharedBlur).toBe(1.0);
    });
});
