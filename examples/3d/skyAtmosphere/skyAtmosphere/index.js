import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] SkyAtmosphere 기본 예제
 * [EN] SkyAtmosphere Basic Example
 *
 * [KO] 물리 기반 대기 산란(SkyAtmosphere)과 태양 광원(DirectionalLight)을 연동하여 실시간 하늘 배경, 절차적 구름, 대기 산란, 시간대 변화 및 실시간 IBL 반사를 시연합니다.
 * [EN] Demonstrates physically based atmospheric scattering (SkyAtmosphere) linked with a DirectionalLight for real-time sky, procedural clouds, time-of-day transitions, aerial perspective, and live IBL reflections.
 */

const TIME_PRESETS = {
    'Dawn': {elevation: 3.5, azimuth: -74, cloudCoverage: 0.48, cloudDensity: 0.52},
    'Morning': {elevation: 22.0, azimuth: -62, cloudCoverage: 0.42, cloudDensity: 0.48},
    'Noon': {elevation: 62.0, azimuth: -45, cloudCoverage: 0.36, cloudDensity: 0.45},
    'Golden Hour': {elevation: 9.5, azimuth: -76, cloudCoverage: 0.62, cloudDensity: 0.72},
    'Sunset': {elevation: 2.2, azimuth: -80, cloudCoverage: 0.58, cloudDensity: 0.62},
    'Twilight': {elevation: -2.2, azimuth: -82, cloudCoverage: 0.45, cloudDensity: 0.50},
};

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 11.2;
        controller.tilt = 6;
        controller.pan = 0;
        controller.centerY = 1.75;
        controller.speedDistance = 0.4;

        const scene = new RedGPU.Display.Scene();
        scene.shadowManager.directionalShadowManager.maxShadowDistance = 30;
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        // [KO] 태양 광원(DirectionalLight) 및 SkyAtmosphere 생성 후 뷰에 설정
        // [EN] Create sun light source (DirectionalLight) and SkyAtmosphere, then assign to the view
        const initialPreset = TIME_PRESETS['Golden Hour'];
        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.elevation = initialPreset.elevation;
        directionalLight.azimuth = initialPreset.azimuth;
        scene.lightManager.addDirectionalLight(directionalLight);

        const skyAtmosphere = new RedGPU.Display.SkyAtmosphere(redGPUContext);
        skyAtmosphere.cloudCoverage = initialPreset.cloudCoverage;
        skyAtmosphere.cloudDensity = initialPreset.cloudDensity;
        view.skyAtmosphere = skyAtmosphere;

        createObservatoryScene(redGPUContext, scene);

        const animState = {
            timePreset: 'Golden Hour',
            autoCycle: false,
            cycleSpeed: 3.0,
        };

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (lastTime === 0) lastTime = time;
            const deltaSec = Math.min((time - lastTime) * 0.001, 0.1);
            lastTime = time;

            if (animState.autoCycle) {
                let nextEl = directionalLight.elevation + deltaSec * animState.cycleSpeed;
                if (nextEl > 68) nextEl = -4;
                directionalLight.elevation = nextEl;
            }
        });

        renderTestPane(view, skyAtmosphere, directionalLight, animState);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createPBRMaterial = (redGPUContext, baseColor, metallic, roughness) => {
    const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
    mat.baseColorFactor = baseColor;
    mat.metallicFactor = metallic;
    mat.roughnessFactor = roughness;
    return mat;
};

const createObservatoryScene = (redGPUContext, scene) => {
    // [KO] 1. 중앙 전망대 원형 단상 (SkyAtmosphere 하늘·지평선·groundAlbedo를 가리지 않는 미니멀 플랫폼)
    // [EN] 1. Minimal circular observatory plinth keeping SkyAtmosphere sky, horizon, and groundAlbedo unobstructed
    const stoneMat = createPBRMaterial(redGPUContext, [0.16, 0.18, 0.21, 1.0], 0.12, 0.62);
    const trimMat = createPBRMaterial(redGPUContext, [0.72, 0.62, 0.44, 1.0], 0.85, 0.25);

    const plinth = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Cylinder(redGPUContext, 5.4, 5.7, 0.3, 48),
        stoneMat
    );
    plinth.y = -0.15;
    plinth.receiveShadow = true;
    scene.addChild(plinth);

    const plinthRing = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Torus(redGPUContext, 5.42, 0.045, 64, 16),
        trimMat
    );
    plinthRing.y = 0.01;
    scene.addChild(plinthRing);

    // [KO] 2. 실시간 SkyAtmosphere IBL 검증용 glTF PBR 4종: TransmissionTest · DamagedHelmet · Corset · MosquitoInAmber(Volume)
    // [EN] 2. Four glTF PBR models for live SkyAtmosphere IBL validation: TransmissionTest, DamagedHelmet, Corset, MosquitoInAmber (Volume)
    const enableShadowRecursive = (node) => {
        if (node instanceof RedGPU.Display.Mesh) {
            node.castShadow = true;
            node.receiveShadow = true;
        }
        if (node.children) {
            node.children.forEach(enableShadowRecursive);
        }
    };

    const gltfShowcase = [
        {
            url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/TransmissionTest/glTF-Binary/TransmissionTest.glb',
            x: -3.25, y: 0.72, z: -0.35, scale: 1.35, rotY: 22
        },
        {
            url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb',
            x: -1.05, y: 0.92, z: 0.85, scale: 0.76, rotY: 14
        },
        {
            url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/Corset/glTF-Draco/Corset.gltf',
            x: 1.05, y: 0.0, z: 0.85, scale: 26, rotY: -14
        },
        {
            url: 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/MosquitoInAmber/glTF-Binary/MosquitoInAmber.glb',
            x: 3.15, y: 0.88, z: -0.25, scale: 11, rotY: -24
        },
    ];

    gltfShowcase.forEach((item, idx) => {
        new RedGPU.GLTFLoader(
            redGPUContext,
            item.url,
            (result) => {
                const mesh = scene.addChild(result.resultMesh);
                mesh.setPosition(item.x, item.y, item.z);
                mesh.setScale(item.scale);
                mesh.rotationY = item.rotY;
                enableShadowRecursive(mesh);
            },
            idx === 0 ? (e) => RedGPUExampleHelper.loadingProgressInfoHandler(e) : undefined
        );
    });
};

const renderTestPane = (targetView, skyAtmosphere, sunSource, animState) => {
    new RedGPUExampleHelper(targetView.redGPUContext, {
        gui: (pane) => {
            const state = {
                useSkyAtmosphere: true,
                skyLuminanceFactor: {
                    r: skyAtmosphere.skyLuminanceFactor.r,
                    g: skyAtmosphere.skyLuminanceFactor.g,
                    b: skyAtmosphere.skyLuminanceFactor.b
                },
                rayleighScattering: {
                    r: skyAtmosphere.rayleighScattering.r,
                    g: skyAtmosphere.rayleighScattering.g,
                    b: skyAtmosphere.rayleighScattering.b
                },
                mieScattering: {
                    r: skyAtmosphere.mieScattering.r,
                    g: skyAtmosphere.mieScattering.g,
                    b: skyAtmosphere.mieScattering.b
                },
                mieAbsorption: {
                    r: skyAtmosphere.mieAbsorption.r,
                    g: skyAtmosphere.mieAbsorption.g,
                    b: skyAtmosphere.mieAbsorption.b
                },
                absorption: {
                    r: skyAtmosphere.absorption.r,
                    g: skyAtmosphere.absorption.g,
                    b: skyAtmosphere.absorption.b
                },
                groundAlbedo: {
                    r: skyAtmosphere.groundAlbedo.r,
                    g: skyAtmosphere.groundAlbedo.g,
                    b: skyAtmosphere.groundAlbedo.b
                }
            };

            pane.addBinding(state, 'useSkyAtmosphere').on('change', (ev) => {
                targetView.skyAtmosphere = ev.value ? skyAtmosphere : null;
            });

            const f_preset = pane.addFolder({title: 'Time of Day', expanded: true});
            const presetOptions = {};
            Object.keys(TIME_PRESETS).forEach((key) => {
                presetOptions[key] = key;
            });
            f_preset.addBinding(animState, 'timePreset', {options: presetOptions}).on('change', (ev) => {
                const preset = TIME_PRESETS[ev.value];
                if (!preset) return;
                sunSource.elevation = preset.elevation;
                sunSource.azimuth = preset.azimuth;
                skyAtmosphere.cloudCoverage = preset.cloudCoverage;
                skyAtmosphere.cloudDensity = preset.cloudDensity;
                pane.refresh();
            });
            f_preset.addBinding(animState, 'autoCycle');
            f_preset.addBinding(animState, 'cycleSpeed', {min: 0.5, max: 15, step: 0.5});

            const f_sun = pane.addFolder({title: 'Sun (DirectionalLight)', expanded: true});
            f_sun.addBinding(sunSource, 'elevation', {min: -90, max: 90, step: 0.01});
            f_sun.addBinding(sunSource, 'azimuth', {min: -360, max: 360, step: 0.1});
            f_sun.addBinding(sunSource, 'lux', {min: 0, max: 200000, step: 100});
            f_sun.addBinding(sunSource, 'intensityMultiplier', {min: 0, max: 10, step: 0.1});

            const f_atmo = pane.addFolder({title: 'SkyAtmosphere', expanded: true});
            f_atmo.addBinding(skyAtmosphere, 'sunSize', {min: 0.01, max: 10, step: 0.01});
            f_atmo.addBinding(skyAtmosphere, 'sunLimbDarkening', {min: 0, max: 10, step: 0.01});
            f_atmo.addBinding(skyAtmosphere, 'multiScatteringFactor', {min: 0, max: 10, step: 0.01});
            f_atmo.addBinding(state, 'skyLuminanceFactor', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.skyLuminanceFactor.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });

            const f_clouds = f_atmo.addFolder({title: 'Clouds', expanded: true});
            f_clouds.addBinding(skyAtmosphere, 'cloudCoverage', {min: 0, max: 1, step: 0.01});
            f_clouds.addBinding(skyAtmosphere, 'cloudDensity', {min: 0, max: 1, step: 0.01});
            f_clouds.addBinding(skyAtmosphere, 'cloudHeight', {min: 0.1, max: 20, step: 0.1});
            f_clouds.addBinding(skyAtmosphere, 'cloudTimeMultiplier', {min: -10000, max: 10000, step: 0.01});

            const f_aerial = f_atmo.addFolder({title: 'Aerial Perspective', expanded: false});
            f_aerial.addBinding(skyAtmosphere, 'aerialPerspectiveDistanceScale', {min: 1, max: 1000, step: 1});
            f_aerial.addBinding(skyAtmosphere, 'aerialPerspectiveStartDepth', {min: 0, max: 100, step: 0.1});

            const f_scattering = f_atmo.addFolder({title: 'Scattering & Planet', expanded: false});

            const f_rayleigh = f_scattering.addFolder({title: 'Rayleigh', expanded: true});
            f_rayleigh.addBinding(state, 'rayleighScattering', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.rayleighScattering.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
            f_rayleigh.addBinding(skyAtmosphere, 'rayleighScatteringScale', {min: 0, max: 0.2, step: 0.0001});
            f_rayleigh.addBinding(skyAtmosphere, 'rayleighExponentialDistribution', {min: 0.1, max: 100, step: 0.1});

            const f_mie = f_scattering.addFolder({title: 'Mie', expanded: true});
            f_mie.addBinding(state, 'mieScattering', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.mieScattering.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
            f_mie.addBinding(skyAtmosphere, 'mieScatteringScale', {min: 0, max: 0.1, step: 0.0001});
            f_mie.addBinding(state, 'mieAbsorption', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.mieAbsorption.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
            f_mie.addBinding(skyAtmosphere, 'mieAbsorptionScale', {min: 0, max: 0.1, step: 0.0001});
            f_mie.addBinding(skyAtmosphere, 'mieAnisotropy', {min: 0, max: 0.999, step: 0.001});
            f_mie.addBinding(skyAtmosphere, 'mieExponentialDistribution', {min: 0.1, max: 100, step: 0.1});

            const f_ozone = f_scattering.addFolder({title: 'Ozone', expanded: true});
            f_ozone.addBinding(state, 'absorption', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.absorption.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
            f_ozone.addBinding(skyAtmosphere, 'absorptionScale', {min: 0, max: 0.1, step: 0.0001});
            f_ozone.addBinding(skyAtmosphere, 'absorptionTipAltitude', {min: 0, max: 100, step: 0.1});
            f_ozone.addBinding(skyAtmosphere, 'absorptionTentWidth', {min: 1, max: 50, step: 0.1});

            const f_planet = f_scattering.addFolder({title: 'Planet', expanded: true});
            f_planet.addBinding(skyAtmosphere, 'groundRadius', {min: 1000, max: 10000, step: 1});
            f_planet.addBinding(skyAtmosphere, 'atmosphereHeight', {min: 1, max: 200, step: 1});
            f_planet.addBinding(state, 'groundAlbedo', {view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                skyAtmosphere.groundAlbedo.setColorByRGB(Math.round(r), Math.round(g), Math.round(b));
            });
        }
    });
};
