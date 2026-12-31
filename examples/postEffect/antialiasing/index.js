import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Antialiasing 비교 예제 (NONE / FXAA / MSAA / TAA)
 * [EN] Antialiasing Comparison example (NONE / FXAA / MSAA / TAA)
 *
 * [KO] 고대비 체커보드 바닥, 가는 금속 격자, 회전하는 고광택 링으로 계단 현상과 스페큘러 반짝임(Shimmering)을 비교하며 NONE·FXAA·MSAA·TAA를 실시간 전환합니다.
 * [EN] Compares geometric aliasing and specular shimmering across NONE, FXAA, MSAA, and TAA using a high-contrast checkerboard floor, thin metallic fence, and rotating glossy rings.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1.4;
        controller.distance = 6.8;
        controller.tilt = -14;
        controller.pan = 22;
        controller.speedDistance = 0.25;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../assets/hdr/2k/the_sky_is_on_fire_2k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -0.8], '#ffffff');
        directionalLight.lux = 55000;
        scene.lightManager.addDirectionalLight(directionalLight);

        // [KO] 계단 현상과 스페큘러 반짝임이 잘 드러나는 고주파 테스트 씬 구성
        // [EN] Build a high-frequency test scene that highlights edge aliasing and specular shimmering
        const {rotatingGroup} = createAliasingTestScene(redGPUContext, scene);

        const state = {animate: true};
        let elapsed = 0;
        let lastTime = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (lastTime === 0) lastTime = time;
            const dt = time - lastTime;
            lastTime = time;
            if (state.animate) {
                elapsed += dt;
                rotatingGroup.rotationY = elapsed * 0.018;
                rotatingGroup.rotationZ = Math.sin(elapsed * 0.0007) * 14;
            }
        });

        renderTestPane(redGPUContext, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

function createCheckerboardTexture(redGPUContext) {
    const texCanvas = document.createElement('canvas');
    texCanvas.width = 512;
    texCanvas.height = 512;
    const ctx = texCanvas.getContext('2d');
    const cells = 16;
    const step = texCanvas.width / cells;

    for (let y = 0; y < cells; y++) {
        for (let x = 0; x < cells; x++) {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#f0f0f0' : '#18181c';
            ctx.fillRect(x * step, y * step, step, step);
        }
    }

    return new RedGPU.Resource.CanvasTexture(redGPUContext, texCanvas);
}

function createAliasingTestScene(redGPUContext, scene) {
    // [KO] 고대비 원근 체커보드 바닥 (서브픽셀 모아레 및 텍스처 앨리어싱 비교)
    // [EN] High-contrast perspective checkerboard floor for sub-pixel moire and aliasing comparison
    const floorMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    floorMaterial.baseColorTexture = createCheckerboardTexture(redGPUContext);
    floorMaterial.roughnessFactor = 0.45;
    floorMaterial.metallicFactor = 0.05;

    const floor = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Ground(redGPUContext, 28, 28, 1, 1),
        floorMaterial
    );
    scene.addChild(floor);

    // [KO] 후면 가는 금속 격자 펜스 (가는 기하학 엣지 계단 현상 비교)
    // [EN] Back thin metallic fence to expose thin-geometry edge aliasing
    const chromeMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    chromeMaterial.baseColorFactor = [0.95, 0.96, 0.98, 1];
    chromeMaterial.metallicFactor = 0.96;
    chromeMaterial.roughnessFactor = 0.08;

    const postGeometry = new RedGPU.Primitive.Box(redGPUContext, 0.032, 3.2, 0.032);
    for (let i = -14; i <= 14; i++) {
        const post = new RedGPU.Display.Mesh(redGPUContext, postGeometry, chromeMaterial);
        post.setPosition(i * 0.28, 1.6, -2.4);
        scene.addChild(post);
    }

    const barGeometry = new RedGPU.Primitive.Box(redGPUContext, 8.2, 0.032, 0.032);
    for (let j = 0; j < 7; j++) {
        const bar = new RedGPU.Display.Mesh(redGPUContext, barGeometry, chromeMaterial);
        bar.setPosition(0, 0.35 + j * 0.46, -2.4);
        scene.addChild(bar);
    }

    // [KO] 중앙 회전 고광택 가는 링 + 대각선 프레임 (TAA 스페큘러 반짝임 안정화 비교)
    // [EN] Rotating glossy thin rings and diagonal bars to compare TAA specular shimmering stability
    const rotatingGroup = new RedGPU.Display.Group3D();
    rotatingGroup.setPosition(0, 1.65, 0.2);
    scene.addChild(rotatingGroup);

    const goldMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    goldMaterial.baseColorFactor = [1.0, 0.78, 0.3, 1];
    goldMaterial.metallicFactor = 0.95;
    goldMaterial.roughnessFactor = 0.07;

    const ringSpecs = [
        {radius: 1.35, tube: 0.028, rx: 18, ry: 0},
        {radius: 1.05, tube: 0.024, rx: -32, ry: 45},
        {radius: 0.75, tube: 0.02, rx: 52, ry: -30},
    ];

    ringSpecs.forEach(({radius, tube, rx, ry}, index) => {
        const ring = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Torus(redGPUContext, radius, tube, 64, 16),
            index % 2 === 0 ? chromeMaterial : goldMaterial
        );
        ring.setRotation(rx, ry, 0);
        rotatingGroup.addChild(ring);
    });

    const core = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.55, 0.55, 0.55),
        goldMaterial
    );
    core.setRotation(35, 45, 18);
    rotatingGroup.addChild(core);

    return {rotatingGroup};
}

const getCurrentMode = (aa) => {
    if (aa.useTAA) return 'TAA';
    if (aa.useMSAA) return 'MSAA';
    if (aa.useFXAA) return 'FXAA';
    return 'NONE';
};

const applyMode = (aa, mode) => {
    if (mode === 'TAA') {
        aa.useTAA = true;
    } else if (mode === 'MSAA') {
        aa.useMSAA = true;
    } else if (mode === 'FXAA') {
        aa.useFXAA = true;
    } else {
        aa.useTAA = false;
        aa.useMSAA = false;
        aa.useFXAA = false;
    }
};

const renderTestPane = (redGPUContext, state) => {
    const aa = redGPUContext.antialiasingManager;
    const config = {
        mode: getCurrentMode(aa),
    };

    new RedGPUExampleHelper(redGPUContext, {
        topBar: {
            antialiasing: false
        },
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Antialiasing (Keys 1-4)', expanded: true});

            const setMode = (mode) => {
                config.mode = mode;
                applyMode(aa, mode);
                pane.refresh();
            };

            folder.addBinding(config, 'mode', {
                options: {
                    NONE: 'NONE',
                    FXAA: 'FXAA',
                    MSAA: 'MSAA',
                    TAA: 'TAA',
                }
            }).on('change', (ev) => {
                applyMode(aa, ev.value);
            });

            folder.addBinding(state, 'animate');

            window.addEventListener('keydown', (ev) => {
                if (ev.key === '1') setMode('NONE');
                else if (ev.key === '2') setMode('FXAA');
                else if (ev.key === '3') setMode('MSAA');
                else if (ev.key === '4') setMode('TAA');
            });
        }
    });
};
