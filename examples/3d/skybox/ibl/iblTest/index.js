import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] IBL PBR 모델 테스트 예제
 * [EN] IBL PBR Model Test example
 *
 * [KO] HDR 기반 IBL 환경에서 클리어코트(Clearcoat), 금속/러프니스(DamagedHelmet), 직물/드라코(Corset), 유리 투과(Transmission), 호박 굴절(Volume) 및 후면 12종 투과 구체(TransmissionTest) 등 6종의 Khronos 공식 PBR 확장 모델을 비교 시연합니다.
 * [EN] Showcases 6 official Khronos PBR extension models (Clearcoat, Metallic/Roughness, Fabric/Draco, Glass Transmission, Amber Volume, and rear 12-sphere TransmissionTest) under HDR Image-Based Lighting.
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

const MODEL_LIST = [
    {
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/ClearcoatWicker/glTF-Binary/ClearcoatWicker.glb',
        scale: 1.85,
        position: [-4.8, -0.95, 0]
    },
    {
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb',
        scale: 0.95,
        position: [-2.4, 0.05, 0]
    },
    {
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Corset/glTF-Draco/Corset.gltf',
        scale: 30,
        position: [0, -1.05, 0.35]
    },
    {
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/GlassHurricaneCandleHolder/glTF-Binary/GlassHurricaneCandleHolder.glb',
        scale: 7.4,
        position: [2.4, -1.05, 0]
    },
    {
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/MosquitoInAmber/glTF-Binary/MosquitoInAmber.glb',
        scale: 13.5,
        position: [4.8, 0.0, 0]
    },
    {
        url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/TransmissionTest/glTF-Binary/TransmissionTest.glb',
        scale: 4.8,
        position: [0, 0.85, -3.8],
        hideBackdrop: true
    }
];

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 11.2;
        controller.tilt = -12;
        controller.pan = 0;
        controller.centerY = 0.25;
        controller.speedDistance = 0.25;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {
            hdr: 'Cowboy Town Saloon (2K)',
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

        // [KO] IBL 및 스카이박스 명시적 구성 (선명한 배경 투과·반사 비교를 위해 기본 블러 미적용)
        // [EN] Explicitly configure IBL and SkyBox (no default blur for crisp transmission and reflection verification)
        const initialPreset = HDR_PRESETS[state.hdr];
        const initialIBL = getOrCreateIBL(state.hdr);
        view.ibl = initialIBL;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, initialIBL.environmentTexture, initialPreset.luminance);

        // [KO] 6종 Khronos PBR 확장 모델을 전면 5종 + 후면 TransmissionTest(배경판 제거) 2열 구도로 로드
        // [EN] Load 6 Khronos PBR extension models in a 2-row layout (5 front + rear backdrop-free TransmissionTest)
        MODEL_LIST.forEach((config) => loadModel(view, config));

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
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

const loadModel = (view, config) => {
    const {redGPUContext, scene} = view;

    new RedGPU.GLTFLoader(
        redGPUContext,
        config.url,
        (loaderResult) => {
            const mesh = scene.addChild(loaderResult.resultMesh);
            if (config.hideBackdrop) {
                const stripBackdrop = (node) => {
                    const name = (node.name || '').toLowerCase();
                    if (
                        name.includes('backdrop') ||
                        name.includes('background') ||
                        name.includes('checker') ||
                        name.includes('label') ||
                        name.includes('text') ||
                        name.includes('plane')
                    ) {
                        node.setScale(0, 0, 0);
                    }
                    if (node.children) {
                        node.children.forEach(stripBackdrop);
                    }
                };
                stripBackdrop(mesh);
            }
            if (config.scale) mesh.setScale(config.scale);
            if (config.position) {
                const [x, y, z] = config.position;
                mesh.setPosition(x, y, z);
            }
        },
        (progressInfo) => {
            RedGPUExampleHelper.loadingProgressInfoHandler(progressInfo);
        }
    );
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
