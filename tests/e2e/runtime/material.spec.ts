import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Material (ColorMaterial, PhongMaterial, PBRMaterial)', () => {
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

    // ColorMaterial 기본 색상/투명도 초기화, 갱신 및 opacity NaN 차단 검증
    test('validates ColorMaterial defaults, opacity/transparent updates, and NaN rejection', async () => {
        const ok = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const mat = new RedGPU.Material.ColorMaterial(ctx, '#ff0000');

            const initOk =
                mat.color.r === 255 &&
                mat.color.g === 0 &&
                mat.color.b === 0 &&
                mat.opacity === 1 &&
                mat.transparent === false;

            mat.opacity = 0.4;
            mat.transparent = true;

            let nanThrew = false;
            try {
                mat.opacity = NaN;
            } catch {
                nanThrew = true;
            }

            return initOk && Math.abs(mat.opacity - 0.4) < 1e-4 && mat.transparent === true && nanThrew;
        });

        expect(ok).toBe(true);
    });

    // PhongMaterial 광택도·스펙큘러·발광 강도 갱신 및 NaN/음수 차단 검증
    test('validates PhongMaterial lighting parameters and rejects NaN or negative strength', async () => {
        const ok = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const mat = new RedGPU.Material.PhongMaterial(ctx, '#00ff00');

            mat.shininess = 64;
            mat.specularStrength = 0.8;
            mat.emissiveStrength = 1.5;

            const expectThrows = (fn: () => void) => {
                try {
                    fn();
                    return false;
                } catch {
                    return true;
                }
            };

            return (
                mat.color.g === 255 &&
                mat.shininess === 64 &&
                Math.abs(mat.specularStrength - 0.8) < 1e-4 &&
                Math.abs(mat.emissiveStrength - 1.5) < 1e-4 &&
                expectThrows(() => {
                    mat.shininess = NaN;
                }) &&
                expectThrows(() => {
                    mat.specularStrength = -1;
                })
            );
        });

        expect(ok).toBe(true);
    });

    // PBRMaterial 기본 Factor, metallic/roughness/emissive/clearcoat 갱신 및 NaN/음수 차단 검증
    test('validates PBRMaterial defaults, factor updates, and rejects NaN or negative roughness', async () => {
        const ok = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const mat = new RedGPU.Material.PBRMaterial(ctx);

            const defaultsOk =
                mat.metallicFactor === 0 &&
                mat.roughnessFactor === 1 &&
                mat.occlusionStrength === 1;

            mat.baseColorFactor = [0.2, 0.4, 0.6, 1.0];
            mat.metallicFactor = 0.9;
            mat.roughnessFactor = 0.25;
            mat.emissiveFactor = [0.5, 0.5, 0.5];
            mat.KHR_clearcoatFactor = 0.7;

            const expectThrows = (fn: () => void) => {
                try {
                    fn();
                    return false;
                } catch {
                    return true;
                }
            };

            return (
                defaultsOk &&
                Math.abs(mat.metallicFactor - 0.9) < 1e-4 &&
                Math.abs(mat.roughnessFactor - 0.25) < 1e-4 &&
                Math.abs(mat.KHR_clearcoatFactor - 0.7) < 1e-4 &&
                Math.abs(mat.baseColorFactor[0] - 0.2) < 1e-4 &&
                Math.abs(mat.emissiveFactor[0] - 0.5) < 1e-4 &&
                expectThrows(() => {
                    mat.metallicFactor = NaN;
                }) &&
                expectThrows(() => {
                    mat.roughnessFactor = -0.1;
                })
            );
        });

        expect(ok).toBe(true);
    });

    test('renders Primitive.Sphere + PBRMaterial with KHR_materials_volume refraction and InstancingMesh PBR without errors', async () => {
        const res = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const renderer = new RedGPU.Renderer();
            const scene = new RedGPU.Display.Scene();
            scene.backgroundColor.setColorByHEX('#ffffff');
            scene.useBackgroundColor = true;

            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.setPosition(0, 0, 6);
            cam.lookAt(0, 0, 0);
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            ctx.addView(view);

            // 배경 불투명 메시
            const bgBox = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Box(ctx, 8, 8, 0.5),
                new RedGPU.Material.ColorMaterial(ctx, '#ffffff')
            );
            bgBox.z = -3;
            scene.addChild(bgBox);

            // Primitive.Sphere + PBRMaterial (MESH_ONLY_FRAGMENT_PBR 경로)
            const pbrMat = new RedGPU.Material.PBRMaterial(ctx);
            pbrMat.useKHR_materials_transmission = true;
            pbrMat.KHR_transmissionFactor = 1.0;
            pbrMat.useKHR_materials_volume = true;
            pbrMat.KHR_thicknessFactor = 1.0;
            pbrMat.KHR_attenuationDistance = 1.0;
            pbrMat.KHR_attenuationColor = [1.0, 0.2, 0.2];
            pbrMat.roughnessFactor = 0.05;
            pbrMat.metallicFactor = 0.0;
            pbrMat.use2PathRender = true;
            pbrMat.transparent = true;

            const sphere = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Sphere(ctx, 1.2, 24, 24),
                pbrMat
            );
            scene.addChild(sphere);

            // InstancingMesh + PBRMaterial (ONLY_FRAGMENT_PBR 경로)
            const instMat = new RedGPU.Material.PBRMaterial(ctx);
            const instMesh = new RedGPU.Display.InstancingMesh(
                ctx,
                4,
                4,
                new RedGPU.Primitive.Box(ctx, 0.4, 0.4, 0.4),
                instMat
            );
            instMesh.x = 3;
            scene.addChild(instMesh);

            renderer.renderFrame(ctx, 16);
            renderer.renderFrame(ctx, 32);

            const onlyFragPbrSource: string = ctx.resourceManager.SHADER_INFO_ONLY_FRAGMENT_PBR.defaultSource;
            const hasVolumeScaleAssign = onlyFragPbrSource.includes('output.localNodeScale_volumeScale');
            const draws = view.renderViewStateData.renderResults.numDrawCalls;

            ctx.removeAllViews();
            renderer.destroy(ctx);
            return {hasVolumeScaleAssign, draws};
        });

        expect(res.hasVolumeScaleAssign).toBe(true);
        expect(res.draws).toBeGreaterThanOrEqual(2);
    });
});
