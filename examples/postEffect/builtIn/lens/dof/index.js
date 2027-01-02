import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Depth of Field (DOF) 예제
 * [EN] Depth of Field (DOF) example
 *
 * [KO] 피사계 심도(DOF) 이펙트를 사용하여 초점 거리에 따른 전·배경 흐림 및 보케 효과를 적용하는 방법을 보여줍니다.
 * [EN] Demonstrates how to apply foreground/background blur and bokeh effects based on focus distance using Depth of Field (DOF).
 */

const PRESET_CAMERA_TARGETS = {
    setGameDefault: {x: 0.0, y: -0.45, z: 0.35, distance: 10.0, pan: 0, tilt: -10},
    setCinematic: {x: 0.0, y: -0.42, z: 0.35, distance: 10.0, pan: -9, tilt: -2},
    setPortrait: {x: 1.15, y: -0.52, z: 3.0, distance: 7.5, pan: 14, tilt: -3},
    setLandscape: {x: 0.0, y: -0.50, z: -3.5, distance: 13.5, pan: -16, tilt: -18},
    setMacro: {x: -1.15, y: -0.65, z: 6.3, distance: 4.2, pan: -12, tilt: 1},
    setSports: {x: -1.45, y: -0.22, z: -7.45, distance: 18.0, pan: 6, tilt: -4},
    setNightMode: {x: -1.25, y: -0.45, z: 1.5, distance: 9.0, pan: -11, tilt: 3}
};

const container = document.createElement('div');
document.body.appendChild(container);

const canvas = document.createElement('canvas');
container.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const defaultTarget = PRESET_CAMERA_TARGETS.setCinematic;
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerX = defaultTarget.x;
        controller.centerY = defaultTarget.y;
        controller.centerZ = defaultTarget.z;
        controller.distance = defaultTarget.distance;
        controller.speedDistance = 0.4;
        controller.pan = defaultTarget.pan;
        controller.tilt = defaultTarget.tilt;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr');

        const viewNormal = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        viewNormal.ibl = ibl;
        viewNormal.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        redGPUContext.addView(viewNormal);

        const viewEffect = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        viewEffect.ibl = ibl;
        viewEffect.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        redGPUContext.addView(viewEffect);

        // [KO] DOF 이펙트 활성화 및 인스턴스 참조
        // [EN] Enable DOF effect and reference instance
        viewEffect.builtInEffectManager.useDOF = true;
        const effect = viewEffect.builtInEffectManager.dof;

        const directionalLight = new RedGPU.Light.DirectionalLight();
        scene.lightManager.addDirectionalLight(directionalLight);

        setupOpticalBenchScene(redGPUContext, scene);

        const updateLayout = () => {
            const isPortrait = window.innerWidth < window.innerHeight;
            if (isPortrait) {
                viewEffect.setSize('100%', '50%');
                viewEffect.setPosition(0, 0);
                viewNormal.setSize('100%', '50%');
                viewNormal.setPosition(0, '50%');
            } else {
                viewNormal.setSize('50%', '100%');
                viewNormal.setPosition(0, 0);
                viewEffect.setSize('50%', '100%');
                viewEffect.setPosition('50%', 0);
            }
        };
        updateLayout();
        window.addEventListener('resize', updateLayout);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, viewEffect, effect, controller, container);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const hexToLinearRGB = (hex) => {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return [Math.pow(r, 2.2), Math.pow(g, 2.2), Math.pow(b, 2.2)];
};

const createPBRMaterial = (redGPUContext, hex, metallic = 0.2, roughness = 0.35, emissiveScale = 0) => {
    const material = new RedGPU.Material.PBRMaterial(redGPUContext);
    const [r, g, b] = hexToLinearRGB(hex);
    material.baseColorFactor = [r, g, b, 1];
    material.metallicFactor = metallic;
    material.roughnessFactor = roughness;
    if (emissiveScale > 0) {
        material.emissiveFactor = [r * emissiveScale, g * emissiveScale, b * emissiveScale];
    }
    return material;
};

const setupOpticalBenchScene = (redGPUContext, scene) => {
    const groundMaterial = createPBRMaterial(redGPUContext, '#181c24', 0.25, 0.28);
    const ground = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Ground(redGPUContext, 120, 120),
        groundMaterial
    );
    ground.y = -1.6;
    scene.addChild(ground);

    // [KO] 1. 광학 심도 눈금자(Optical Depth Ruler): 카메라 거리 3.0m ~ 25.0m 구간에 0.5m 간격으로 배치해 합초 구간과 착란원 전이를 확인
    // [EN] 1. Optical Depth Ruler: Floor scale bars every 0.5m (3.0m–25.0m depth) to inspect the in-focus band and CoC transition
    const majorBarGeo = new RedGPU.Primitive.Box(redGPUContext, 3.8, 0.035, 0.1);
    const minorBarGeo = new RedGPU.Primitive.Box(redGPUContext, 2.2, 0.02, 0.055);
    const minorBarMat = createPBRMaterial(redGPUContext, '#586274', 0.2, 0.45);
    const zoneColors = ['#e62e00', '#f07800', '#e6b800', '#00a844', '#0055e6'];
    const majorBarMaterials = zoneColors.map((hex) => createPBRMaterial(redGPUContext, hex, 0.15, 0.3, 0.35));

    for (let step = 0; step <= 44; step++) {
        const depthFromCam = 3.0 + step * 0.5;
        const z = 10.0 - depthFromCam;
        if (step % 2 === 0) {
            const colorIdx = Math.floor(step / 8) % zoneColors.length;
            const bar = new RedGPU.Display.Mesh(redGPUContext, majorBarGeo, majorBarMaterials[colorIdx]);
            bar.setPosition(0, -1.58, z);
            scene.addChild(bar);
        } else {
            const minorBar = new RedGPU.Display.Mesh(redGPUContext, minorBarGeo, minorBarMat);
            minorBar.setPosition(0, -1.585, z);
            scene.addChild(minorBar);
        }
    }

    // [KO] 2. 렌즈 프리셋별 목표 초점 거리(Macro 4.2m / Portrait 7.5m / NightMode 9.0m / Default·Cinematic 10.0m / Sports 18.0m)에 맞춘 피사체 배치
    // [EN] 2. Subject placement calibrated to each lens preset's target focusDistance (Macro 4.2m / Portrait 7.5m / NightMode 9.0m / Default·Cinematic 10.0m / Sports 18.0m)
    const helmetUrl = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb';
    const helmetStages = [
        {x: -1.15, y: -0.65, z: 5.8, scale: 0.74, rotY: 26},
        {x: 1.15, y: -0.52, z: 2.5, scale: 0.78, rotY: -24},
        {x: -1.25, y: -0.45, z: 1.0, scale: 0.82, rotY: 18},
        {x: 1.30, y: -0.35, z: -3.5, scale: 0.86, rotY: -20},
        {x: -1.45, y: -0.22, z: -8.0, scale: 0.92, rotY: 16}
    ];

    helmetStages.forEach((stage, idx) => {
        new RedGPU.GLTFLoader(
            redGPUContext,
            helmetUrl,
            (result) => {
                const mesh = scene.addChild(result.resultMesh);
                mesh.setPosition(stage.x, stage.y, stage.z);
                mesh.setScale(stage.scale);
                mesh.rotationY = stage.rotY;
            },
            idx === 0 ? (e) => RedGPUExampleHelper.loadingProgressInfoHandler(e) : undefined
        );
    });

    const cesiumManUrl = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/CesiumMan/glTF-Draco/CesiumMan.gltf';
    new RedGPU.GLTFLoader(redGPUContext, cesiumManUrl, (result) => {
        const heroMesh = scene.addChild(result.resultMesh);
        heroMesh.setPosition(0.0, -1.6, 0.0);
        heroMesh.setScale(1.85);
    });

    // [KO] 3. 후방 다중 깊이 보케 아치(Bokeh Archway): bladeCount(원형/정다각형)와 bokehBrightness에 따른 하이라이트 보케 디스크 시각화
    // [EN] 3. Multi-depth Bokeh Archway: Visualizes circular/polygonal highlight bokeh discs driven by bladeCount and bokehBrightness
    const bokehOrbGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.22, 16, 16);
    const bokehPalette = ['#e65c00', '#d91400', '#e6a800', '#0055e6', '#00a838'];
    const bokehMaterials = bokehPalette.map((hex) => createPBRMaterial(redGPUContext, hex, 0.15, 0.12, 1.35));

    for (let archIdx = 0; archIdx < 4; archIdx++) {
        const archZ = -5.5 - archIdx * 5.0;
        const archRadius = 3.2 + archIdx * 0.85;
        const orbCount = 11;

        for (let j = 0; j < orbCount; j++) {
            const t = j / (orbCount - 1);
            const theta = Math.PI * (0.08 + t * 0.84);
            const posX = Math.cos(theta) * archRadius;
            const posY = -1.2 + Math.sin(theta) * (archRadius * 0.82);

            const mat = bokehMaterials[(archIdx * 3 + j) % bokehMaterials.length];
            const orb = new RedGPU.Display.Mesh(redGPUContext, bokehOrbGeo, mat);
            orb.setPosition(posX, posY, archZ);
            orb.setScale(0.65 + (archIdx % 3) * 0.22);
            scene.addChild(orb);
        }
    }
};

const renderTestPane = (redGPUContext, targetView, effect, controller, container) => {
    new RedGPUExampleHelper(redGPUContext, {
        compareLabel: {
            title: 'PostEffect',
            normalTitle: 'Original',
            targetContainer: container
        },
        gui: (pane) => {
            const folder = pane.addFolder({title: 'PostEffect', expanded: true});
            folder.addBinding(targetView.builtInEffectManager, 'useDOF').on('change', (v) => {
                controls.forEach((c) => c.disabled = !v.value);
                presetFolder.disabled = !v.value;
            });

            const controls = [
                folder.addBinding(effect, 'focusDistance', {min: 2.0, max: 30.0, step: 0.1}),
                folder.addBinding(effect, 'focalLength', {min: 12, max: 200, step: 1}),
                folder.addBinding(effect, 'aperture', {min: 0.7, max: 22.0, step: 0.1}),
                folder.addBinding(effect, 'bladeCount', {min: 0, max: 9, step: 1}),
                folder.addBinding(effect, 'bokehBrightness', {min: 0, max: 5.0, step: 0.1})
            ];

            const presetFolder = folder.addFolder({title: 'Presets', expanded: true});
            const addPresetButton = (title, method) => {
                presetFolder.addButton({title}).on('click', () => {
                    effect[method]();
                    const camTarget = PRESET_CAMERA_TARGETS[method];
                    if (camTarget) {
                        controller.centerX = camTarget.x;
                        controller.centerY = camTarget.y;
                        controller.centerZ = camTarget.z;
                        controller.distance = camTarget.distance;
                        controller.pan = camTarget.pan;
                        controller.tilt = camTarget.tilt;
                    }
                    pane.refresh();
                });
            };
            addPresetButton('Game Default (65mm f/2.0, 10m)', 'setGameDefault');
            addPresetButton('Cinematic (85mm f/1.4, 10m)', 'setCinematic');
            addPresetButton('Portrait (85mm f/1.4, 7.5m)', 'setPortrait');
            addPresetButton('Landscape (24mm f/8.0, 25m)', 'setLandscape');
            addPresetButton('Macro (105mm f/2.0, 4.2m)', 'setMacro');
            addPresetButton('Sports (135mm f/2.8, 18m)', 'setSports');
            addPresetButton('Night Mode (75mm f/1.2, 9m)', 'setNightMode');
        }
    });
};
