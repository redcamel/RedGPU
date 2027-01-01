import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Skybox With IBL 예제
 * [EN] Skybox With IBL example
 *
 * [KO] IBL(Image Based Lighting)의 환경 텍스처를 배경 스카이박스로 연결하고, 전경 PBR 오브젝트(거울 크롬·폴리시드 골드·매트 세라믹)에 실시간 환경광과 반사가 연동되는 모습을 시연합니다.
 * [EN] Demonstrates binding an IBL environment texture to a SkyBox while foreground PBR objects (mirror chrome, polished gold, matte ceramic) respond to live specular and diffuse IBL.
 */

const HDR_PRESETS = {
    'The Sky Is On Fire (2K)': {
        url: '../../../../assets/hdr/2k/the_sky_is_on_fire_2k.hdr',
        luminance: 30000,
    },
    'Cowboy Town Saloon (2K)': {
        url: '../../../../assets/hdr/2k/cowboy_town_saloon_2k.hdr',
        luminance: 400,
    },
    'Pisa Courtyard': {
        url: '../../../../assets/hdr/pisa.hdr',
        luminance: 25000,
    },
    'Cannon Exterior': {
        url: '../../../../assets/hdr/Cannon_Exterior.hdr',
        luminance: 35000,
    },
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 6.2;
        controller.tilt = -6;
        controller.pan = 0;
        controller.speedDistance = 0.2;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {
            hdr: 'The Sky Is On Fire (2K)',
        };

        const iblCache = new Map();
        const getOrCreateIBL = (presetName) => {
            if (!iblCache.has(presetName)) {
                const {url, luminance} = HDR_PRESETS[presetName];
                iblCache.set(
                    presetName,
                    new RedGPU.Resource.IBL(redGPUContext, url, luminance)
                );
            }
            return iblCache.get(presetName);
        };

        // [KO] IBL 리소스 생성 및 환경 텍스처를 스카이박스에 연결
        // [EN] Create IBL resource and bind its environment texture to the skybox
        const initialPreset = HDR_PRESETS[state.hdr];
        const initialIBL = getOrCreateIBL(state.hdr);
        view.ibl = initialIBL;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, initialIBL.environmentTexture, initialPreset.luminance);

        const heroTorus = createPBRShowcase(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            heroTorus.rotationY = time * 0.018;
            heroTorus.rotationX = 76 + Math.sin(time * 0.0006) * 14;
        });

        renderTestPane(redGPUContext, view, state, (presetName, pane) => {
            const {luminance} = HDR_PRESETS[presetName];
            const nextIBL = getOrCreateIBL(presetName);
            nextIBL.luminance = luminance;
            nextIBL.intensityMultiplier = view.skybox.intensityMultiplier;
            view.ibl = nextIBL;
            view.skybox.texture = nextIBL.environmentTexture;
            view.skybox.luminance = luminance;
            pane.refresh();
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createPBRShowcase = (redGPUContext, scene) => {
    // [KO] 중앙 폴리시드 골드 토러스: 배경 스카이박스를 프레임처럼 감싸며 금속 반사 표현
    // [EN] Center polished gold torus: frames the live skybox with tinted metallic reflections
    const goldMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    goldMat.baseColorFactor = [1.0, 0.78, 0.34, 1.0];
    goldMat.metallicFactor = 1.0;
    goldMat.roughnessFactor = 0.08;

    const torus = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Torus(redGPUContext, 1.05, 0.32, 64, 32),
        goldMat
    );
    scene.addChild(torus);

    const sphereGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.62, 32, 32, 32);

    // [KO] 좌측 거울 크롬 구체: 선명한 스페큘러 프리필터 IBL 반사 확인
    // [EN] Left mirror chrome sphere: showcases crisp specular prefilter IBL reflections
    const chromeMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    chromeMat.baseColorFactor = [0.96, 0.97, 0.99, 1.0];
    chromeMat.metallicFactor = 1.0;
    chromeMat.roughnessFactor = 0.02;

    const chromeSphere = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, chromeMat);
    chromeSphere.setPosition(-2.25, 0, 0);
    scene.addChild(chromeSphere);

    // [KO] 우측 매트 세라믹 구체: 부드러운 디퓨즈 이래디언스 IBL 환경광 확인
    // [EN] Right matte ceramic sphere: showcases soft diffuse irradiance IBL ambient wrap
    const ceramicMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    ceramicMat.baseColorFactor = [0.85, 0.87, 0.90, 1.0];
    ceramicMat.metallicFactor = 0.0;
    ceramicMat.roughnessFactor = 0.85;

    const ceramicSphere = new RedGPU.Display.Mesh(redGPUContext, sphereGeo, ceramicMat);
    ceramicSphere.setPosition(2.25, 0, 0);
    scene.addChild(ceramicSphere);

    return torus;
};

const renderTestPane = (redGPUContext, view, state, onHdrChange) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const skybox = view.skybox;
            if (!skybox) return;

            const envFolder = pane.addFolder({title: 'IBL Environment', expanded: true});
            const hdrOptions = {};
            Object.keys(HDR_PRESETS).forEach((key) => {
                hdrOptions[key] = key;
            });
            envFolder.addBinding(state, 'hdr', {options: hdrOptions}).on('change', (ev) => {
                onHdrChange(ev.value, pane);
            });
            envFolder.addBinding(skybox, 'luminance', {min: 0, max: 100000, step: 100}).on('change', (ev) => {
                if (view.ibl) view.ibl.luminance = ev.value;
            });
            envFolder.addBinding(skybox, 'intensityMultiplier', {min: 0, max: 3, step: 0.1}).on('change', (ev) => {
                if (view.ibl) view.ibl.intensityMultiplier = ev.value;
            });

            const skyFolder = pane.addFolder({title: 'SkyBox', expanded: true});
            skyFolder.addBinding(skybox, 'blur', {min: 0, max: 1, step: 0.01});
            skyFolder.addBinding(skybox, 'opacity', {min: 0, max: 1, step: 0.01});
        }
    });
};
