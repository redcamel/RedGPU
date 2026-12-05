import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('Phase 9 GPU Particle & RibbonTrail WebGPU E2E', () => {
    let harness: SharedWebGPUHarness;

    test.beforeAll(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(async () => {
        await harness.page.evaluate(() => {
            const ctx = (window as any).__REDGPU_CTX__;
            if (ctx) {
                ctx.removeAllViews();
                ctx.antialiasingManager.useMSAA = true;
            }
        });
        harness.assertNoErrors();
    });

    test.afterAll(async () => {
        await harness.dispose();
    });

    test('renders ParticleEmitter across render modes, flipbook, color LUT, curl noise, wind, and plane collision with 0 validation errors', async () => {
        const res = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const renderer = new RedGPU.Renderer();
            const scene = new RedGPU.Display.Scene();
            scene.windManager.enabled = true;
            scene.windManager.directionAngle = 45;
            scene.windManager.strength = 4.0;

            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.setPosition(0, 4, 14);
            cam.lookAt(0, 1, 0);
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            ctx.addView(view);

            const emitter = new RedGPU.Display.ParticleEmitter(ctx, {maxCount: 2048});
            emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
            emitter.emission.rate = 500;
            emitter.flipbook.set(4, 4, true, 1.5);
            emitter.forces.curlNoiseStrength = 3.0;
            emitter.forces.useWind = true;
            emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
            emitter.collision.planeY = 0;
            emitter.collision.bounce = 0.6;
            emitter.colorOverLifetime.setGradient([
                {time: 0, color: [1, 0.9, 0.4, 1]},
                {time: 1, color: [1, 0.2, 0.05, 0]},
            ]);
            emitter.burst(200);
            scene.addChild(emitter);

            // Billboard
            renderer.renderFrame(ctx, 16);
            renderer.renderFrame(ctx, 32);
            const billboardDraws = view.renderViewStateData.renderResults.numDrawCalls;

            // Stretched Billboard
            emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;
            renderer.renderFrame(ctx, 48);
            const stretchedDraws = view.renderViewStateData.renderResults.numDrawCalls;

            // 3D Mesh mode + PBRMaterial 호환성 (location 충돌 0 검증)
            emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.MESH;
            emitter.geometry = new RedGPU.Primitive.Box(ctx, 0.3, 0.3, 0.3);
            emitter.material = new RedGPU.Material.PBRMaterial(ctx);
            renderer.renderFrame(ctx, 64);
            const meshPbrDraws = view.renderViewStateData.renderResults.numDrawCalls;

            scene.removeChild(emitter);
            emitter.destroy();
            renderer.destroy(ctx);
            return {billboardDraws, stretchedDraws, meshPbrDraws};
        });

        expect(res.billboardDraws).toBeGreaterThanOrEqual(1);
        expect(res.stretchedDraws).toBeGreaterThanOrEqual(1);
        expect(res.meshPbrDraws).toBeGreaterThanOrEqual(1);
    });

    test('renders Soft Particle pass cleanly under both MSAA ON and MSAA OFF', async () => {
        const res = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const renderer = new RedGPU.Renderer();
            const scene = new RedGPU.Display.Scene();

            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.setPosition(0, 4, 12);
            cam.lookAt(0, 1, 0);
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            ctx.addView(view);

            const floor = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Box(ctx, 12, 0.5, 12),
                new RedGPU.Material.ColorMaterial(ctx, '#334455')
            );
            scene.addChild(floor);

            const emitter = new RedGPU.Display.ParticleEmitter(ctx, {maxCount: 256});
            emitter.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ALPHA;
            emitter.softParticleDistance = 2.0;
            emitter.burst(30);
            scene.addChild(emitter);

            // MSAA ON
            ctx.antialiasingManager.useMSAA = true;
            renderer.renderFrame(ctx, 16);
            renderer.renderFrame(ctx, 32);
            const hasSoftMsaaOn = view.renderViewStateData.hasSoftParticle;

            // MSAA OFF
            ctx.antialiasingManager.useMSAA = false;
            renderer.renderFrame(ctx, 48);
            renderer.renderFrame(ctx, 64);
            const hasSoftMsaaOff = view.renderViewStateData.hasSoftParticle;

            // Soft Particle OFF -> hasSoftParticle === false (0-Cost)
            emitter.softParticleDistance = 0;
            renderer.renderFrame(ctx, 80);
            const hasSoftDisabled = view.renderViewStateData.hasSoftParticle;

            scene.removeChild(emitter);
            emitter.destroy();
            renderer.destroy(ctx);
            return {hasSoftMsaaOn, hasSoftMsaaOff, hasSoftDisabled};
        });

        expect(res.hasSoftMsaaOn).toBe(true);
        expect(res.hasSoftMsaaOff).toBe(true);
        expect(res.hasSoftDisabled).toBe(false);
    });

    test('renders RibbonTrail with dynamic point pushing, clear, and zero validation errors', async () => {
        const res = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const renderer = new RedGPU.Renderer();
            const scene = new RedGPU.Display.Scene();

            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.setPosition(0, 4, 12);
            cam.lookAt(0, 0, 0);
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            ctx.addView(view);

            const trail = new RedGPU.Display.RibbonTrail(ctx, 64);
            trail.lifetime = 2.0;
            trail.startWidth = 1.0;
            trail.endWidth = 0.0;
            trail.material.uvScrollSpeed = 2.0;
            trail.material.uvTileX = 2.0;
            scene.addChild(trail);

            // 포인트 < 2 -> 드로우 스킵
            renderer.renderFrame(ctx, 16);
            const drawsBeforePoints = view.renderViewStateData.renderResults.numDrawCalls;

            // 수동 포인트 5개 주입 -> 드로우 실행
            const nowSec = view.renderViewStateData.time;
            for (let i = 0; i < 5; i++) {
                trail.pushPoint(i * 0.8, Math.sin(i), 0, nowSec);
            }
            renderer.renderFrame(ctx, 32);
            const drawsWithPoints = view.renderViewStateData.renderResults.numDrawCalls;
            const activeCount = trail.activePointCount;

            // clear() -> 드로우 스킵
            trail.clear();
            renderer.renderFrame(ctx, 48);
            const drawsAfterClear = view.renderViewStateData.renderResults.numDrawCalls;

            scene.removeChild(trail);
            trail.destroy();
            renderer.destroy(ctx);
            return {drawsBeforePoints, drawsWithPoints, activeCount, drawsAfterClear};
        });

        expect(res.drawsBeforePoints).toBe(0);
        expect(res.drawsWithPoints).toBeGreaterThanOrEqual(1);
        expect(res.activeCount).toBe(5);
        expect(res.drawsAfterClear).toBe(0);
    });
});
