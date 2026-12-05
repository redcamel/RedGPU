import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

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
    wrapper.style.cssText = [
        'position: fixed',
        'left: 20px',
        'top: 80px',
        'padding: 8px',
        'background: rgba(10, 14, 22, 0.84)',
        'border: 1px solid rgba(255, 255, 255, 0.16)',
        'border-radius: 8px',
        'backdrop-filter: blur(6px)',
        'z-index: 10',
        'pointer-events: none',
        'font-family: monospace',
        'color: rgba(255, 255, 255, 0.88)',
        'font-size: 11px',
    ].join(';');

    const title = document.createElement('div');
    title.style.marginBottom = '6px';
    wrapper.appendChild(title);

    const frame = document.createElement('div');
    frame.style.cssText = [
        'width: 220px',
        'height: 110px',
        'background: repeating-conic-gradient(#1a1f2b 0% 25%, #0e121a 0% 50%) 50% / 14px 14px',
        'border-radius: 4px',
        'overflow: hidden',
    ].join(';');

    const img = document.createElement('img');
    img.style.cssText = 'display: block; width: 100%; height: 100%; object-fit: cover;';
    frame.appendChild(img);

    wrapper.appendChild(frame);
    document.body.appendChild(wrapper);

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
        scene.useBackgroundColor = true;

        const dirLight = new RedGPU.Light.DirectionalLight();
        dirLight.x = 6;
        dirLight.y = 10;
        dirLight.z = 8;
        scene.lightManager.addDirectionalLight(dirLight);
        scene.lightManager.ambientLight = new RedGPU.Light.AmbientLight('#556688', 0.6);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        const textures = {};
        for (const [name, preset] of Object.entries(TEXTURE_PRESETS)) {
            textures[name] = new RedGPU.Resource.BitmapTexture(redGPUContext, preset.url);
        }

        const swordRoot = new RedGPU.Display.Group3D();
        swordRoot.y = 2.4;
        scene.addChild(swordRoot);

        const handle = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.16, 1.1, 0.16),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#2c313d')
        );
        handle.y = 0.55;
        swordRoot.addChild(handle);

        const guard = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.85, 0.14, 0.28),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#d9a441')
        );
        guard.y = 1.12;
        swordRoot.addChild(guard);

        const blade = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.22, 3.8, 0.08),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#dce8fa')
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

        const trail = new RedGPU.Display.RibbonTrail(redGPUContext, 160);
        trail.target = tipMarker;
        trail.lifetime = 0.65;
        trail.minVertexDistance = 0.05;
        scene.addChild(trail);

        const preview = createTexturePreviewOverlay();
        const state = {
            preset: 'Lightning Arc',
            speed: 1.0,
            showTexturePreview: true,
        };

        const tipColors = {
            'Lightning Arc': '#7ef9ff',
            'Fire Trail': '#ffaa44',
            'Ink Brush': '#1c1c1e',
            'Energy Streak': '#c58cff',
        };

        const applyPreset = (name) => {
            const p = TEXTURE_PRESETS[name];
            scene.backgroundColor.setColorByHEX(p.bg);
            trail.material.diffuseTexture = textures[name];
            trail.material.blendMode = p.blendMode;
            trail.material.uvTileX = p.uvTileX;
            trail.material.uvScrollSpeed = p.uvScrollSpeed;
            trail.startWidth = p.startWidth;
            trail.endWidth = p.endWidth;
            trail.colorOverLifetime.setGradient(p.gradient);
            tipMarker.material.color.setColorByHEX(tipColors[name]);
            preview.update(name, p.url);
        };

        applyPreset('Lightning Arc');

        let simTime = 0;
        let prevMs = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (timeMs) => {
            const dt = prevMs > 0 ? Math.min(0.05, (timeMs - prevMs) * 0.001) : 0.016;
            prevMs = timeMs;
            simTime += dt * state.speed;

            // 유려한 8자 검무 스윙 (텍스처 UV 스크롤 및 속성별 검기 비교 최적화)
            swordRoot.rotationY = simTime * 195;
            swordRoot.rotationX = 58 + Math.sin(simTime * 2.6) * 32;
            swordRoot.rotationZ = Math.cos(simTime * 1.9) * 28;
        });

        renderTestPane(redGPUContext, trail, state, applyPreset, preview);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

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
            folder.addBinding(state, 'showTexturePreview').on('change', (ev) => {
                preview.wrapper.style.display = ev.value ? 'block' : 'none';
            });
            folder.addButton({title: 'Clear'}).on('click', () => trail.clear());
        }
    });
};
