import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] RibbonTrail 텍스처 및 UV 스크롤 활용 전용 예제
 * [EN] RibbonTrail texture & UV scroll showcase example
 *
 * [KO] diffuseTexture, uvTileX, uvScrollSpeed, blendMode 조합만으로 번개·화염·먹물 브러시·에너지 스트릭 궤적을 연출합니다.
 * [EN] Demonstrates lightning, fire, ink brush, and energy streak trails using diffuseTexture, uvTileX, uvScrollSpeed, and blendMode.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const TEXTURE_PRESETS = {
    'Lightning Arc': {
        url: '../../../assets/particle/ribbon_lightning.png',
        bg: '#060912',
        blendMode: RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE,
        uvTileX: 2.5,
        uvScrollSpeed: 3.5,
        startWidth: 1.9,
        endWidth: 0.25,
        gradient: [
            {time: 0.0, color: [1.0, 1.0, 1.0, 1.0]},
            {time: 0.55, color: [0.55, 0.88, 1.0, 0.95]},
            {time: 1.0, color: [0.15, 0.35, 1.0, 0.0]},
        ],
    },
    'Fire Trail': {
        url: '../../../assets/particle/ribbon_fire.png',
        bg: '#0c0705',
        blendMode: RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE,
        uvTileX: 2.0,
        uvScrollSpeed: 2.6,
        startWidth: 2.1,
        endWidth: 0.15,
        gradient: [
            {time: 0.0, color: [1.0, 0.98, 0.88, 1.0]},
            {time: 0.45, color: [1.0, 0.68, 0.35, 0.95]},
            {time: 1.0, color: [0.65, 0.12, 0.05, 0.0]},
        ],
    },
    'Ink Brush': {
        url: '../../../assets/particle/ribbon_ink.png',
        bg: '#ebe4d4',
        blendMode: RedGPU.Display.PARTICLE_BLEND_MODE.ALPHA,
        uvTileX: 1.8,
        uvScrollSpeed: 0.0,
        startWidth: 1.85,
        endWidth: 0.05,
        gradient: [
            {time: 0.0, color: [1.0, 1.0, 1.0, 1.0]},
            {time: 0.72, color: [1.0, 1.0, 1.0, 0.95]},
            {time: 1.0, color: [1.0, 1.0, 1.0, 0.0]},
        ],
    },
    'Energy Streak': {
        url: '../../../assets/particle/ribbon_streak.png',
        bg: '#07090f',
        blendMode: RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE,
        uvTileX: 2.2,
        uvScrollSpeed: 2.8,
        startWidth: 1.7,
        endWidth: 0.0,
        gradient: [
            {time: 0.0, color: [1.0, 0.95, 1.0, 1.0]},
            {time: 0.35, color: [0.35, 0.85, 1.0, 0.95]},
            {time: 0.75, color: [0.75, 0.2, 1.0, 0.55]},
            {time: 1.0, color: [0.25, 0.05, 0.55, 0.0]},
        ],
    },
};

const createTexturePreviewOverlay = () => {
    const wrapper = document.createElement('div');
    wrapper.className = 'texture-preview';

    const title = document.createElement('div');
    title.className = 'texture-preview-title';
    wrapper.appendChild(title);

    const frame = document.createElement('div');
    frame.className = 'texture-preview-frame';

    const img = document.createElement('img');
    img.className = 'texture-preview-img';
    frame.appendChild(img);

    wrapper.appendChild(frame);

    const update = (label, url) => {
        title.textContent = `${label} (512x256 Seamless)`;
        img.src = url;
    };

    return {wrapper, update};
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 17;
        controller.tilt = -16;

        const scene = new RedGPU.Display.Scene();

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.x = 6;
        directionalLight.y = 10;
        directionalLight.z = 8;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/the_sky_is_on_fire_1k.hdr',
            15000
        );
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.7;
        view.grid = true;

        const textures = {};
        for (const [name, preset] of Object.entries(TEXTURE_PRESETS)) {
            textures[name] = new RedGPU.Resource.BitmapTexture(redGPUContext, preset.url);
        }

        const {swordRoot, tipMarker} = createSwordRig(redGPUContext, scene);

        const trail = new RedGPU.Display.RibbonTrail(redGPUContext, 160);
        trail.target = tipMarker;
        trail.lifetime = 0.65;
        trail.minVertexDistance = 0.05;
        scene.addChild(trail);

        const preview = createTexturePreviewOverlay();
        const state = {
            preset: 'Lightning Arc',
            speed: 1.0,
        };

        const tipColors = {
            'Lightning Arc': '#7ef9ff',
            'Fire Trail': '#ffaa44',
            'Ink Brush': '#1c1c1e',
            'Energy Streak': '#c58cff',
        };

        const applyPreset = (presetName) => {
            const preset = TEXTURE_PRESETS[presetName];
            trail.material.diffuseTexture = textures[presetName];
            trail.material.blendMode = preset.blendMode;
            trail.material.uvTileX = preset.uvTileX;
            trail.material.uvScrollSpeed = preset.uvScrollSpeed;
            trail.startWidth = preset.startWidth;
            trail.endWidth = preset.endWidth;
            trail.colorOverLifetime.setGradient(preset.gradient);
            tipMarker.material.color.setColorByHEX(tipColors[presetName]);
            preview.update(presetName, preset.url);
        };

        applyPreset('Lightning Arc');

        let simulationTime = 0;
        let previousFrameTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = previousFrameTime > 0 ? Math.min(0.05, (time - previousFrameTime) * 0.001) : 0.016;
            previousFrameTime = time;
            simulationTime += deltaTime * state.speed;

            // 유려한 8자 검무 스윙 (텍스처 UV 스크롤 및 속성별 검기 비교 최적화)
            swordRoot.rotationY = simulationTime * 195;
            swordRoot.rotationX = 58 + Math.sin(simulationTime * 2.6) * 32;
            swordRoot.rotationZ = Math.cos(simulationTime * 1.9) * 28;
        });

        renderTestPane(redGPUContext, trail, state, applyPreset, preview);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSwordRig = (redGPUContext, scene) => {
    const swordRoot = new RedGPU.Display.Group3D();
    scene.addChild(swordRoot);

    const handleMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    handleMat.baseColorFactor = [0.17, 0.19, 0.24, 1.0];
    handleMat.metallicFactor = 0.7;
    handleMat.roughnessFactor = 0.35;
    const handle = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.16, 1.1, 0.16),
        handleMat
    );
    handle.y = 0.55;
    swordRoot.addChild(handle);

    const guardMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    guardMat.baseColorFactor = [0.85, 0.64, 0.25, 1.0];
    guardMat.metallicFactor = 0.92;
    guardMat.roughnessFactor = 0.2;
    const guard = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.85, 0.14, 0.28),
        guardMat
    );
    guard.y = 1.12;
    swordRoot.addChild(guard);

    const bladeMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    bladeMat.baseColorFactor = [0.86, 0.91, 0.98, 1.0];
    bladeMat.metallicFactor = 0.95;
    bladeMat.roughnessFactor = 0.14;
    const blade = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.22, 3.8, 0.08),
        bladeMat
    );
    blade.y = 3.05;
    swordRoot.addChild(blade);

    const tipMarker = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.14, 14, 14),
        new RedGPU.Material.ColorMaterial(redGPUContext, '#7ef9ff')
    );
    tipMarker.y = 4.95;
    swordRoot.addChild(tipMarker);

    return {swordRoot, tipMarker};
};

const renderTestPane = (redGPUContext, trail, state, applyPreset, preview) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Ribbon Trail Texture', expanded: true});
            folder.addBinding(state, 'preset', {
                options: {
                    'Lightning Arc': 'Lightning Arc',
                    'Fire Trail': 'Fire Trail',
                    'Ink Brush': 'Ink Brush',
                    'Energy Streak': 'Energy Streak',
                }
            }).on('change', (ev) => {
                applyPreset(ev.value);
                pane.refresh();
            });
            folder.addBinding(trail.material, 'uvTileX', {min: 0.25, max: 8.0, step: 0.25});
            folder.addBinding(trail.material, 'uvScrollSpeed', {min: -8.0, max: 8.0, step: 0.2});
            folder.addBinding(trail, 'startWidth', {min: 0.2, max: 4.0, step: 0.05});
            folder.addBinding(trail, 'endWidth', {min: 0.0, max: 2.0, step: 0.05});
            folder.addBinding(trail, 'lifetime', {min: 0.2, max: 2.5, step: 0.05});
            folder.addBinding(trail.material, 'blendMode', {
                options: {
                    Additive: RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE,
                    Alpha: RedGPU.Display.PARTICLE_BLEND_MODE.ALPHA,
                    Premultiplied: RedGPU.Display.PARTICLE_BLEND_MODE.PREMULTIPLIED,
                }
            });
            folder.addBinding(state, 'speed', {min: 0.0, max: 2.5, step: 0.1});
            folder.addButton({title: 'Clear'}).on('click', () => trail.clear());

            const previewFolder = pane.addFolder({title: 'Texture Preview', expanded: true});
            previewFolder.element.querySelector('.tp-fldv_c')?.appendChild(preview.wrapper);
        }
    });
};
