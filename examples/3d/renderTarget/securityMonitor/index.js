import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] RenderTargetTexture - 실시간 CCTV 보안 모니터 예제
 * [EN] RenderTargetTexture - Live CCTV Security Monitor Example
 *
 * [KO] 별도 CCTV 카메라 뷰를 RenderTargetTexture에 오프스크린 렌더링하고 3D 모니터 메쉬 화면에 실시간 송출합니다.
 * [EN] Renders a separate CCTV camera view into a RenderTargetTexture and streams it onto a 3D monitor screen mesh in real time.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        // [KO] 1. 메인 3D 뷰 및 감시 대상 오브젝트 생성
        // [EN] 1. Create main 3D view and observed objects
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.5;
        controller.tilt = -12;
        controller.pan = -18;

        const scene = new RedGPU.Display.Scene();
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -2, -1], '#fff7eb', 80000));

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/Cannon_Exterior.hdr', 28000);
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        skybox.blur = 0.6;

        const mainView = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        mainView.ibl = ibl;
        mainView.skybox = skybox;
        mainView.grid = true;
        redGPUContext.addView(mainView);

        const {targetKnot, patrolCube} = createTargetObjects(redGPUContext, scene);

        // [KO] 2. CCTV 카메라 뷰를 RenderTargetTexture에 오프스크린 렌더링 (메인 뷰보다 자동 선행)
        // [EN] 2. Render CCTV camera view offscreen into RenderTargetTexture (auto-rendered before main view)
        const renderTargetTexture = new RedGPU.Resource.RenderTargetTexture(redGPUContext, {
            width: 512,
            height: 384,
            useMipmap: true,
        });

        const cctvCamera = new RedGPU.Camera.PerspectiveCamera();
        cctvCamera.fieldOfView = 55;
        cctvCamera.setPosition(-5, 3.5, 5);
        cctvCamera.lookAt(0, 1.0, 0);

        const cctvView = new RedGPU.Display.View3D(redGPUContext, scene, cctvCamera);
        cctvView.ibl = ibl;
        cctvView.skybox = skybox;
        cctvView.renderTarget = renderTargetTexture;
        redGPUContext.addView(cctvView);

        // [KO] 3. RenderTargetTexture를 일반 BitmapMaterial로 3D 보안 모니터 화면에 바인딩
        // [EN] 3. Bind RenderTargetTexture to the 3D security monitor screen with BitmapMaterial
        createSecurityMonitor(redGPUContext, scene, renderTargetTexture);

        const config = {
            cctvSweep: true,
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.001;
            targetKnot.rotationY = time * 0.035;
            targetKnot.rotationX = time * 0.02;
            patrolCube.setPosition(-2.2 + Math.cos(t * 1.5) * 1.6, 0.8, 0.8 + Math.sin(t * 1.5) * 1.6);
            patrolCube.rotationY = time * 0.06;

            if (config.cctvSweep) {
                const angle = Math.sin(t * 0.7) * 0.65;
                cctvCamera.setPosition(-2.2 + Math.sin(angle) * 4.5, 3.2, 0.8 + Math.cos(angle) * 4.5);
                cctvCamera.lookAt(-2.2, 1.1, 0.8);
            }
        });

        renderTestPane(redGPUContext, renderTargetTexture, config);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createTargetObjects = (redGPUContext, scene) => {
    const knotMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    knotMaterial.baseColorFactor = [0.13, 0.83, 0.93, 1.0];
    knotMaterial.metallicFactor = 0.82;
    knotMaterial.roughnessFactor = 0.16;
    const targetKnot = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.TorusKnot(redGPUContext, 0.9, 0.3, 96, 24),
        knotMaterial
    );
    targetKnot.setPosition(-2.2, 1.3, 0.8);
    scene.addChild(targetKnot);

    const patrolMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    patrolMaterial.baseColorFactor = [0.98, 0.44, 0.52, 1.0];
    patrolMaterial.metallicFactor = 0.75;
    patrolMaterial.roughnessFactor = 0.22;
    const patrolCube = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.9, 0.9, 0.9),
        patrolMaterial
    );
    patrolCube.setPosition(-2.2, 0.8, 2.5);
    scene.addChild(patrolCube);

    return {targetKnot, patrolCube};
};

const createSecurityMonitor = (redGPUContext, scene, renderTargetTexture) => {
    const monitorGroup = new RedGPU.Display.Group3D(redGPUContext);
    monitorGroup.setPosition(2.0, 1.8, -0.5);
    monitorGroup.rotationY = -22;
    scene.addChild(monitorGroup);

    const bezelMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    bezelMaterial.baseColorFactor = [0.12, 0.16, 0.22, 1.0];
    bezelMaterial.metallicFactor = 0.88;
    bezelMaterial.roughnessFactor = 0.28;
    const monitorBezel = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 4.3, 3.3, 0.25),
        bezelMaterial
    );
    monitorGroup.addChild(monitorBezel);

    const screenMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, renderTargetTexture);
    const monitorScreen = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Plane(redGPUContext, 3.9, 2.9),
        screenMaterial
    );
    monitorScreen.z = 0.14;
    monitorGroup.addChild(monitorScreen);
};

const renderTestPane = (redGPUContext, renderTargetTexture, config) => {
    const guiState = {
        resolution: 512,
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'RenderTargetTexture', expanded: true});
            folder.addBinding(config, 'cctvSweep');
            folder.addBinding(guiState, 'resolution', {
                options: {
                    '256 x 192': 256,
                    '512 x 384': 512,
                    '1024 x 768': 1024,
                },
            }).on('change', (ev) => {
                renderTargetTexture.resize(ev.value, Math.round(ev.value * 0.75));
            });
        }
    });
};
