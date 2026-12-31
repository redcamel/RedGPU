import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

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
        // [KO] 1. 메인 3D 뷰 및 씬 오브젝트 생성
        // [EN] 1. Create main 3D view and scene objects
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 14;
        controller.tilt = -30;
        controller.pan = 35;

        const scene3D = new RedGPU.Display.Scene();
        scene3D.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -2, -1], '#fff7eb', 80000));

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/Cannon_Exterior.hdr', 28000);
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        skybox.blur = 0.6;

        const mainView = new RedGPU.Display.View3D(redGPUContext, scene3D, controller);
        mainView.ibl = ibl;
        mainView.skybox = skybox;
        mainView.grid = true;
        redGPUContext.addView(mainView);

        const mover = createSceneObjects(redGPUContext, scene3D);

        // [KO] 2. 상공 직교 카메라 뷰를 RenderTargetTexture에 오프스크린 렌더링
        // [EN] 2. Render top-down orthographic view offscreen into RenderTargetTexture
        const renderTargetTexture = new RedGPU.Resource.RenderTargetTexture(redGPUContext, {
            width: 512,
            height: 512,
        });

        const topCamera = new RedGPU.Camera.OrthographicCamera();
        setCameraRange(topCamera, 9);
        topCamera.setPosition(0, 20, 0.01);
        topCamera.lookAt(0, 0, 0);

        const minimapView = new RedGPU.Display.View3D(redGPUContext, scene3D, topCamera);
        minimapView.ibl = ibl;
        minimapView.skybox = skybox;
        minimapView.grid = true;
        minimapView.renderTarget = renderTargetTexture;
        redGPUContext.addView(minimapView);

        // [KO] 3. RenderTargetTexture를 View2D 좌상단 PIP 미니맵으로 표시
        // [EN] 3. Display RenderTargetTexture as a top-left View2D PIP minimap
        const minimapMaterial = createMinimapOverlay(redGPUContext, renderTargetTexture);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.0012;
            mover.setPosition(Math.cos(t) * 5.8, 0.7, Math.sin(t * 1.4) * 5.2);
        });

        renderTestPane(redGPUContext, renderTargetTexture, topCamera, minimapMaterial);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const setCameraRange = (camera, range) => {
    camera.top = range;
    camera.bottom = -range;
    camera.left = -range;
    camera.right = range;
};

const createSceneObjects = (redGPUContext, scene3D) => {
    const blocks = [
        [-4, 1.0, -4, [0.23, 0.51, 0.96, 1.0]],
        [4, 1.4, -3, [0.06, 0.73, 0.51, 1.0]],
        [-3, 1.2, 4, [0.96, 0.62, 0.04, 1.0]],
        [4, 0.9, 4, [0.93, 0.28, 0.60, 1.0]],
        [0, 1.6, 0, [0.39, 0.40, 0.95, 1.0]],
    ];

    blocks.forEach(([x, h, z, baseColor]) => {
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = baseColor;
        material.metallicFactor = 0.72;
        material.roughnessFactor = 0.24;
        const box = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 1.8, h * 2, 1.8),
            material
        );
        box.setPosition(x, h, z);
        scene3D.addChild(box);
    });

    const moverMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    moverMaterial.baseColorFactor = [0.94, 0.27, 0.27, 1.0];
    moverMaterial.metallicFactor = 0.85;
    moverMaterial.roughnessFactor = 0.14;
    const mover = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.65, 24, 24),
        moverMaterial
    );
    scene3D.addChild(mover);

    return mover;
};

const createMinimapOverlay = (redGPUContext, renderTargetTexture) => {
    const scene2D = new RedGPU.Display.Scene();
    const overlayView = new RedGPU.Display.View2D(redGPUContext, scene2D);
    overlayView.setPosition(20, 84);
    overlayView.setSize(228, 228);
    redGPUContext.addView(overlayView);

    const border = new RedGPU.Display.Sprite2D(
        redGPUContext,
        new RedGPU.Material.ColorMaterial(redGPUContext, '#38bdf8')
    );
    border.setSize(228, 228);
    border.setPosition(114, 114);
    scene2D.addChild(border);

    const minimapMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, renderTargetTexture);
    const minimapSprite = new RedGPU.Display.Sprite2D(redGPUContext, minimapMaterial);
    minimapSprite.setSize(220, 220);
    minimapSprite.setPosition(114, 114);
    scene2D.addChild(minimapSprite);

    return minimapMaterial;
};

const renderTestPane = (redGPUContext, renderTargetTexture, topCamera, minimapMaterial) => {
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
                renderTargetTexture.resize(ev.value, ev.value);
            });
            folder.addBinding(config, 'range', {min: 5, max: 18, step: 0.5}).on('change', (ev) => {
                setCameraRange(topCamera, ev.value);
            });
            folder.addBinding(minimapMaterial, 'opacity', {min: 0.2, max: 1, step: 0.01});
        }
    });
};
