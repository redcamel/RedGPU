import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] 파티클 Flipbook 스프라이트 시트 애니메이션 전용 예제
 * [EN] Particle Flipbook sprite sheet animation example
 *
 * [KO] 4×4 VFX 스프라이트 시트 이미지(BitmapTexture) 기반 타일 UV 애니메이션과 2프레임 블렌딩(useFrameBlend)을 시연합니다.
 * [EN] Demonstrates 4×4 VFX sprite sheet image (BitmapTexture) tile UV animation with 2-frame blending.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const PRESETS = {
    'Explosion (4x4)': {
        url: '../../../assets/particle/flipbook_explosion_4x4.png',
        columns: 4,
        rows: 4,
    },
    'Lightning Arc (4x4)': {
        url: '../../../assets/particle/flipbook_lightning_4x4.png',
        columns: 4,
        rows: 4,
    },
    'Shockwave Nova (4x4)': {
        url: '../../../assets/particle/flipbook_shockwave_4x4.png',
        columns: 4,
        rows: 4,
    },
    'Toon Slash (4x4)': {
        url: '../../../assets/particle/flipbook_slash_4x4.png',
        columns: 4,
        rows: 4,
    },
};

const createSheetPreviewOverlay = () => {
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
        'color: rgba(255, 255, 255, 0.85)',
        'font-size: 11px',
    ].join(';');

    const title = document.createElement('div');
    title.style.marginBottom = '6px';
    wrapper.appendChild(title);

    const frame = document.createElement('div');
    frame.style.cssText = [
        'position: relative',
        'width: 160px',
        'height: 160px',
        'background: #05070c',
        'border-radius: 4px',
        'overflow: hidden',
    ].join(';');

    const img = document.createElement('img');
    img.style.cssText = 'display: block; width: 100%; height: 100%;';
    frame.appendChild(img);

    const grid = document.createElement('div');
    grid.style.cssText = [
        'position: absolute',
        'inset: 0',
        'background-image: linear-gradient(to right, rgba(255,255,255,0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.22) 1px, transparent 1px)',
        'background-size: 25% 25%',
    ].join(';');
    frame.appendChild(grid);

    wrapper.appendChild(frame);
    document.body.appendChild(wrapper);

    const update = (label, url, columns, rows) => {
        title.textContent = label;
        img.src = url;
        grid.style.backgroundSize = `${100 / columns}% ${100 / rows}%`;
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
        scene.backgroundColor.setColorByHEX('#07090f');
        scene.useBackgroundColor = true;

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        const textures = {};
        for (const [name, info] of Object.entries(PRESETS)) {
            textures[name] = new RedGPU.Resource.BitmapTexture(redGPUContext, info.url);
        }

        const previewOverlay = createSheetPreviewOverlay();
        const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext);
        emitter.y = 2.6;
        scene.addChild(emitter);

        const applyPreset = (name) => {
            const info = PRESETS[name];
            emitter.material.diffuseTexture = textures[name];
            emitter.flipbook.set(info.columns, info.rows, emitter.flipbook.useFrameBlend, emitter.flipbook.cycles);

            if (name === 'Explosion (4x4)') {
                emitter.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ALPHA;
                emitter.colorOverLifetime.enabled = false;
                emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
                emitter.shape.radius = 2.6;
                emitter.emission.rate = 14;
                emitter.lifetimeRange = [1.5, 2.1];
                emitter.speedRange = [0.4, 1.3];
                emitter.startSizeRange = [4.0, 5.4];
                emitter.endSizeRange = [5.4, 7.2];
                emitter.gravity = [0, 0.7, 0];
                emitter.drag = 0.45;
                emitter.angularVelocityZRange = [-0.4, 0.4];
            } else if (name === 'Lightning Arc (4x4)') {
                emitter.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE;
                emitter.colorOverLifetime.enabled = true;
                emitter.colorOverLifetime.setGradient([
                    {time: 0.0, color: [0.85, 0.96, 1.0, 1.0]},
                    {time: 0.5, color: [0.45, 0.85, 1.0, 1.0]},
                    {time: 1.0, color: [0.1, 0.35, 1.0, 0.0]},
                ]);
                emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
                emitter.shape.radius = 3.2;
                emitter.emission.rate = 22;
                emitter.lifetimeRange = [0.75, 1.15];
                emitter.speedRange = [0.15, 0.65];
                emitter.startSizeRange = [3.6, 5.0];
                emitter.endSizeRange = [4.2, 5.8];
                emitter.gravity = [0, 0, 0];
                emitter.drag = 0.2;
                emitter.angularVelocityZRange = [-0.2, 0.2];
            } else if (name === 'Shockwave Nova (4x4)') {
                emitter.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE;
                emitter.colorOverLifetime.enabled = true;
                emitter.colorOverLifetime.setGradient([
                    {time: 0.0, color: [1.0, 0.9, 1.0, 1.0]},
                    {time: 0.55, color: [0.75, 0.45, 1.0, 0.95]},
                    {time: 1.0, color: [0.25, 0.85, 1.0, 0.0]},
                ]);
                emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
                emitter.shape.radius = 2.8;
                emitter.emission.rate = 16;
                emitter.lifetimeRange = [1.2, 1.7];
                emitter.speedRange = [0.2, 0.8];
                emitter.startSizeRange = [3.2, 4.4];
                emitter.endSizeRange = [5.2, 6.8];
                emitter.gravity = [0, 0.1, 0];
                emitter.drag = 0.25;
                emitter.angularVelocityZRange = [-0.3, 0.3];
            } else {
                emitter.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ADDITIVE;
                emitter.colorOverLifetime.enabled = false;
                emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
                emitter.shape.radius = 2.4;
                emitter.emission.rate = 18;
                emitter.lifetimeRange = [0.55, 0.85];
                emitter.speedRange = [0.2, 0.7];
                emitter.startSizeRange = [4.5, 6.2];
                emitter.endSizeRange = [5.2, 7.0];
                emitter.gravity = [0, 0, 0];
                emitter.drag = 0.2;
                emitter.angularVelocityZRange = [-0.15, 0.15];
            }

            previewOverlay.update(name, info.url, info.columns, info.rows);
            emitter.reset();
            emitter.burst(6);
        };

        applyPreset('Explosion (4x4)');

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext);

        renderTestPane(redGPUContext, emitter, applyPreset, previewOverlay);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, emitter, applyPreset, previewOverlay) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                preset: 'Explosion (4x4)',
                showSheetPreview: true,
            };

            const fbFolder = pane.addFolder({title: 'Flipbook Animation', expanded: true});
            fbFolder.addBinding(state, 'preset', {
                options: {
                    'Explosion (4x4)': 'Explosion (4x4)',
                    'Lightning Arc (4x4)': 'Lightning Arc (4x4)',
                    'Shockwave Nova (4x4)': 'Shockwave Nova (4x4)',
                    'Toon Slash (4x4)': 'Toon Slash (4x4)',
                }
            }).on('change', (ev) => {
                applyPreset(ev.value);
                pane.refresh();
            });
            fbFolder.addBinding(emitter.flipbook, 'useFrameBlend');
            fbFolder.addBinding(emitter.flipbook, 'cycles', {min: 0.25, max: 4, step: 0.25});
            fbFolder.addBinding(emitter.emission, 'rate', {min: 2, max: 80, step: 1});
            fbFolder.addBinding(state, 'showSheetPreview').on('change', (ev) => {
                previewOverlay.wrapper.style.display = ev.value ? 'block' : 'none';
            });
            fbFolder.addButton({title: 'Burst (25)'}).on('click', () => emitter.burst(25));
            fbFolder.addButton({title: 'Reset'}).on('click', () => emitter.reset());
        }
    });
};
