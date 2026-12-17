import {createSharedWebGPUHarness, expect, type SharedWebGPUHarness, test} from '../fixtures/webgpuTest';

test.describe('PickingManager GPU ID Buffer Picking', () => {
    let harness: SharedWebGPUHarness;

    test.beforeAll(async ({browser}) => {
        harness = await createSharedWebGPUHarness(browser);
    });

    test.afterEach(async () => {
        await harness.page.evaluate(() => {
            const ctx = (window as any).__REDGPU_CTX__;
            if (ctx) {
                if ((window as any).__E2E_PICKING_RENDERER__) {
                    (window as any).__E2E_PICKING_RENDERER__.destroy(ctx);
                    (window as any).__E2E_PICKING_RENDERER__ = null;
                }
                ctx.removeAllViews();
            }
        });
        harness.assertNoErrors();
    });

    test.afterAll(async () => {
        await harness.dispose();
    });

    // 좌/우 배치된 2개 메쉬에 대해 실제 마우스 클릭으로 GPU 피킹 ID 텍스처 판독 및 정확한 target.uuid 수신, visible=false 제외 검증
    test('dispatches GPU picking CLICK event with exact target.uuid and excludes hidden meshes', async () => {
        const setup = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const scene = new RedGPU.Display.Scene();
            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.setPosition(0, 0, 8);
            cam.lookAt(0, 0, 0);
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            ctx.addView(view);

            const leftMesh = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Box(ctx, 2.5, 2.5, 1),
                new RedGPU.Material.ColorMaterial(ctx, '#ff3333')
            );
            leftMesh.setPosition(-2.0, 0, 0);

            const rightMesh = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Box(ctx, 2.5, 2.5, 1),
                new RedGPU.Material.ColorMaterial(ctx, '#3333ff')
            );
            rightMesh.setPosition(2.0, 0, 0);

            const pickedIds: string[] = [];
            (window as any).__E2E_PICKED_IDS__ = pickedIds;
            (window as any).__E2E_LEFT_MESH__ = leftMesh;
            (window as any).__E2E_VIEW__ = view;

            const {CLICK} = RedGPU.Picking.PICKING_EVENT_TYPE;
            leftMesh.addListener(CLICK, (ev: any) => pickedIds.push(ev.target.uuid));
            rightMesh.addListener(CLICK, (ev: any) => pickedIds.push(ev.target.uuid));

            scene.addChild(leftMesh);
            scene.addChild(rightMesh);

            const renderer = new RedGPU.Renderer();
            (window as any).__E2E_PICKING_RENDERER__ = renderer;
            renderer.renderFrame(ctx, 16);
            renderer.start(ctx, () => {
            });

            const rect = ctx.htmlCanvas.getBoundingClientRect();
            const leftScreen = leftMesh.getScreenPoint(view);
            const rightScreen = rightMesh.getScreenPoint(view);
            return {
                leftUuid: leftMesh.uuid,
                rightUuid: rightMesh.uuid,
                leftScreenX: rect.left + leftScreen[0],
                leftScreenY: rect.top + leftScreen[1],
                rightScreenX: rect.left + rightScreen[0],
                rightScreenY: rect.top + rightScreen[1]
            };
        });

        // 첫 몇 프레임 렌더링 및 피킹 텍스처 준비 대기
        await harness.page.waitForTimeout(150);

        // 왼쪽 메쉬 클릭
        await harness.page.mouse.move(setup.leftScreenX, setup.leftScreenY);
        await harness.page.waitForTimeout(80);
        await harness.page.mouse.click(setup.leftScreenX, setup.leftScreenY);
        await harness.page.waitForTimeout(180);

        // 오른쪽 메쉬 클릭
        await harness.page.mouse.move(setup.rightScreenX, setup.rightScreenY);
        await harness.page.waitForTimeout(80);
        await harness.page.mouse.click(setup.rightScreenX, setup.rightScreenY);
        await harness.page.waitForTimeout(180);

        // 왼쪽 메쉬를 숨긴 뒤 동일 좌표 재클릭 (이벤트 미발생 확인)
        await harness.page.evaluate(() => {
            (window as any).__E2E_LEFT_MESH__.visible = false;
        });
        await harness.page.waitForTimeout(150);
        await harness.page.mouse.move(setup.leftScreenX, setup.leftScreenY);
        await harness.page.waitForTimeout(80);
        await harness.page.mouse.click(setup.leftScreenX, setup.leftScreenY);
        await harness.page.waitForTimeout(180);

        const result = await harness.page.evaluate(() => {
            const view = (window as any).__E2E_VIEW__;
            return {
                pickedIds: (window as any).__E2E_PICKED_IDS__,
                hasPickingTexture: Boolean(view.pickingManager.pickingGPUTexture),
                pickingVram: view.pickingManager.videoMemorySize
            };
        });

        expect(result.hasPickingTexture).toBe(true);
        expect(result.pickingVram).toBeGreaterThan(0);
        expect(result.pickedIds).toEqual([setup.leftUuid, setup.rightUuid]);
    });

    // depthWriteEnabled=false 반투명 메쉬 뒤에 불투명 메쉬가 겹쳐 있을 때 앞쪽 반투명 메쉬가 정확히 피킹되는지 검증
    test('picks front transparent mesh (depthWriteEnabled=false) over opaque mesh behind it', async () => {
        const setup = await harness.page.evaluate(() => {
            const RedGPU = (window as any).RedGPU;
            const ctx = (window as any).__REDGPU_CTX__;
            const scene = new RedGPU.Display.Scene();
            const cam = new RedGPU.Camera.PerspectiveCamera();
            cam.setPosition(0, 0, 8);
            cam.lookAt(0, 0, 0);
            const view = new RedGPU.Display.View3D(ctx, scene, cam);
            ctx.addView(view);

            // 앞쪽 반투명 메쉬를 씬에 먼저 추가 (피킹 패스에서 먼저 그려지더라도 depthWriteEnabled: true로 깊이를 써야 뒤쪽 불투명 메쉬가 덮어쓰지 못함)
            const frontMat = new RedGPU.Material.ColorMaterial(ctx, '#33ff99');
            frontMat.opacity = 0.5;
            const frontMesh = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Box(ctx, 2.5, 2.5, 0.5),
                frontMat
            );
            frontMesh.depthStencilState.depthWriteEnabled = false;
            frontMesh.setPosition(0, 0, 1.5);

            const backMesh = new RedGPU.Display.Mesh(
                ctx,
                new RedGPU.Primitive.Box(ctx, 4.0, 4.0, 0.5),
                new RedGPU.Material.ColorMaterial(ctx, '#ff4444')
            );
            backMesh.setPosition(0, 0, -1.5);

            const pickedIds: string[] = [];
            (window as any).__E2E_PICKED_IDS__ = pickedIds;
            const {CLICK} = RedGPU.Picking.PICKING_EVENT_TYPE;
            frontMesh.addListener(CLICK, (ev: any) => pickedIds.push(ev.target.uuid));
            backMesh.addListener(CLICK, (ev: any) => pickedIds.push(ev.target.uuid));

            scene.addChild(frontMesh);
            scene.addChild(backMesh);

            const renderer = new RedGPU.Renderer();
            (window as any).__E2E_PICKING_RENDERER__ = renderer;
            renderer.renderFrame(ctx, 16);
            renderer.start(ctx, () => {
            });

            const rect = ctx.htmlCanvas.getBoundingClientRect();
            const screen = frontMesh.getScreenPoint(view);
            return {
                frontUuid: frontMesh.uuid,
                screenX: rect.left + screen[0],
                screenY: rect.top + screen[1],
            };
        });

        await harness.page.waitForTimeout(150);
        await harness.page.mouse.move(setup.screenX, setup.screenY);
        await harness.page.waitForTimeout(80);
        await harness.page.mouse.click(setup.screenX, setup.screenY);
        await harness.page.waitForTimeout(200);

        const pickedIds = await harness.page.evaluate(() => (window as any).__E2E_PICKED_IDS__);
        expect(pickedIds).toEqual([setup.frontUuid]);
    });
});
