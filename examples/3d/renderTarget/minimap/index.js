import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] RenderTargetTexture - 탑다운 직교 미니맵(PIP) 예제
 * [EN] RenderTargetTexture - Top-Down Orthographic Minimap (PIP) Example
 *
 * [KO] 상공 직교 카메라 뷰를 RenderTargetTexture에 렌더링하고 View2D Sprite2D로 좌상단 PIP 미니맵을 표시합니다.
 * [EN] Renders a top-down orthographic view into a RenderTargetTexture and displays it as a top-left PIP minimap via View2D Sprite2D.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 14;
        controller.tilt = -30;
        controller.pan = 35;

        const scene3D = new RedGPU.Display.Scene();
        scene3D.useBackgroundColor = true;
        scene3D.backgroundColor.setColorByHEX('#131926');

        const light = new RedGPU.Light.DirectionalLight([-1, -2, -1]);
        scene3D.lightManager.addDirectionalLight(light);

        const mainView = new RedGPU.Display.View3D(redGPUContext, scene3D, controller);
        mainView.grid = true;
        redGPUContext.addView(mainView);

        // [KO] 상공 직교 카메라 기반 미니맵 RenderTargetTexture 및 오프스크린 뷰 생성
        // [EN] Create top-down orthographic minimap RenderTargetTexture and offscreen view
        const minimapTarget = new RedGPU.Resource.RenderTargetTexture(redGPUContext, {
            width: 512,
            height: 512,
            label: 'MinimapRenderTarget',
        });

        const topCamera = new RedGPU.Camera.OrthographicCamera();
        topCamera.top = 9;
        topCamera.bottom = -9;
        topCamera.left = -9;
        topCamera.right = 9;
        topCamera.setPosition(0, 20, 0.01);
        topCamera.lookAt(0, 0, 0);

        const minimapView = new RedGPU.Display.View3D(redGPUContext, scene3D, topCamera);
        minimapView.grid = true;
        minimapView.renderTarget = minimapTarget;
        redGPUContext.addView(minimapView);

        // [KO] 3D 랜드마크 건물 및 이동하는 에이전트 구성
        // [EN] Create 3D landmark blocks and moving agents
        const blockCoords = [
            [-4, 1.0, -4, '#3b82f6'],
            [4, 1.4, -3, '#10b981'],
            [-3, 1.2, 4, '#f59e0b'],
            [4, 0.9, 4, '#ec4899'],
            [0, 1.6, 0, '#6366f1'],
        ];
        blockCoords.forEach(([x, h, z, hex]) => {
            const box = new RedGPU.Display.Mesh(
                redGPUContext,
                new RedGPU.Primitive.Box(redGPUContext, 1.8, h * 2, 1.8),
                new RedGPU.Material.PhongMaterial(redGPUContext, hex)
            );
            box.setPosition(x, h, z);
            scene3D.addChild(box);
        });

        const mover = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.65, 24, 24),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#ef4444')
        );
        scene3D.addChild(mover);

        // [KO] View2D 좌상단 PIP 영역에 RenderTargetTexture 미니맵 표시
        // [EN] Display the RenderTargetTexture minimap in a top-left View2D PIP viewport
        const scene2D = new RedGPU.Display.Scene();
        const overlayView = new RedGPU.Display.View2D(redGPUContext, scene2D);
        overlayView.setPosition(20, 84);
        overlayView.setSize(228, 228);
        redGPUContext.addView(overlayView);

        const minimapBorder = new RedGPU.Display.Sprite2D(
            redGPUContext,
            new RedGPU.Material.ColorMaterial(redGPUContext, '#38bdf8')
        );
        minimapBorder.setSize(228, 228);
        minimapBorder.setPosition(114, 114);
        scene2D.addChild(minimapBorder);

        const minimapMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, minimapTarget);
        const minimapSprite = new RedGPU.Display.Sprite2D(redGPUContext, minimapMaterial);
        minimapSprite.setSize(220, 220);
        minimapSprite.setPosition(114, 114);
        scene2D.addChild(minimapSprite);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.0012;
            mover.setPosition(Math.cos(t) * 5.8, 0.7, Math.sin(t * 1.4) * 5.2);
        });

        renderTestPane(redGPUContext, minimapTarget, topCamera, minimapMaterial);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, minimapTarget, topCamera, minimapMaterial) => {
    const config = {
        resolution: 512,
        range: 9,
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'RenderTargetTexture', expanded: true});
            folder.addBinding(config, 'resolution', {
                options: {
                    '128 x 128': 128,
                    '256 x 256': 256,
                    '512 x 512': 512,
                },
            }).on('change', (ev) => {
                minimapTarget.resize(ev.value, ev.value);
            });
            folder.addBinding(config, 'range', {min: 5, max: 18, step: 0.5}).on('change', (ev) => {
                topCamera.top = ev.value;
                topCamera.bottom = -ev.value;
                topCamera.left = -ev.value;
                topCamera.right = ev.value;
            });
            folder.addBinding(minimapMaterial, 'opacity', {min: 0.2, max: 1, step: 0.01});
        }
    });
};
