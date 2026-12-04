import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] ParticleMaterial & Color over Lifetime (1D LUT) 전용 예제
 * [EN] ParticleMaterial & Color over Lifetime (1D LUT) example
 *
 * [KO] ParticleMaterial의 3종 블렌드 프리셋(Additive, Alpha, Premultiplied)과 64×1 DataTexture 1D LUT 기반 수명별 다중 색상/알파 보간을 시연합니다.
 * [EN] Demonstrates ParticleMaterial blend presets (Additive, Alpha, Premultiplied) and 64×1 DataTexture 1D LUT Color over Lifetime gradients.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const COLOR_PRESETS = {
    Fire: {
        blendMode: 'additive',
        stops: [
            {time: 0.0, color: [1.0, 1.0, 0.9, 0.0]},
            {time: 0.15, color: [1.0, 0.82, 0.25, 1.0]},
            {time: 0.55, color: [1.0, 0.3, 0.04, 0.85]},
            {time: 1.0, color: [0.25, 0.04, 0.01, 0.0]},
        ],
    },
    'Fire to Smoke': {
        blendMode: 'premultiplied',
        stops: [
            {time: 0.0, color: [1.0, 0.95, 0.7, 0.0]},
            {time: 0.15, color: [1.0, 0.6, 0.1, 0.15]},
            {time: 0.45, color: [0.35, 0.15, 0.1, 0.7]},
            {time: 0.75, color: [0.18, 0.18, 0.2, 0.65]},
            {time: 1.0, color: [0.1, 0.1, 0.12, 0.0]},
        ],
    },
    Plasma: {
        blendMode: 'additive',
        stops: [
            {time: 0.0, color: [0.9, 0.95, 1.0, 0.0]},
            {time: 0.2, color: [0.25, 0.75, 1.0, 1.0]},
            {time: 0.65, color: [0.65, 0.15, 1.0, 0.85]},
            {time: 1.0, color: [0.1, 0.0, 0.35, 0.0]},
        ],
    },
    Aurora: {
        blendMode: 'additive',
        stops: [
            {time: 0.0, color: [0.15, 1.0, 0.65, 0.0]},
            {time: 0.3, color: [0.1, 0.95, 0.85, 0.9]},
            {time: 0.7, color: [0.3, 0.4, 1.0, 0.65]},
            {time: 1.0, color: [0.45, 0.1, 0.85, 0.0]},
        ],
    },
    Rainbow: {
        blendMode: 'alpha',
        stops: [
            {time: 0.0, color: [1.0, 0.2, 0.2, 0.0]},
            {time: 0.2, color: [1.0, 0.85, 0.1, 0.95]},
            {time: 0.45, color: [0.2, 0.95, 0.4, 0.9]},
            {time: 0.7, color: [0.2, 0.6, 1.0, 0.85]},
            {time: 1.0, color: [0.7, 0.2, 1.0, 0.0]},
        ],
    },
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 16;
        controller.tilt = -16;

        const scene = new RedGPU.Display.Scene();
        scene.backgroundColor.setColorByHEX('#0b0e14');
        scene.useBackgroundColor = true;

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        const emitter = createMaterialEmitter(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext);

        renderTestPane(redGPUContext, emitter);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const applyColorPreset = (emitter, presetName) => {
    if (presetName === 'Off') {
        emitter.colorOverLifetime.enabled = false;
        return;
    }
    const preset = COLOR_PRESETS[presetName];
    if (!preset) return;
    emitter.material.blendMode = preset.blendMode;
    emitter.colorOverLifetime.setGradient(preset.stops);
};

const createMaterialEmitter = (redGPUContext, scene) => {
    const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxParticles: 6000});
    emitter.y = 0.5;
    emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
    emitter.shape.radius = 0.8;
    emitter.shape.angle = 18;
    emitter.shape.height = 0;
    emitter.shape.randomizeDirection = 0.15;

    emitter.emission.rate = 500;
    emitter.speedRange = [2.2, 4.2];
    emitter.startSizeRange = [0.6, 1.1];
    emitter.endSizeRange = [1.6, 2.4];
    emitter.gravity = [0, 1.2, 0];
    emitter.drag = 0.35;

    emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/particle/particle2.png');
    applyColorPreset(emitter, 'Fire');

    scene.addChild(emitter);
    return emitter;
};

const renderTestPane = (redGPUContext, emitter) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                preset: 'Fire',
                texture: '../../../assets/particle/particle2.png',
            };

            const matFolder = pane.addFolder({title: 'ParticleMaterial & Color LUT', expanded: true});
            matFolder.addBinding(state, 'preset', {
                options: {
                    Fire: 'Fire',
                    'Fire to Smoke': 'Fire to Smoke',
                    Plasma: 'Plasma',
                    Aurora: 'Aurora',
                    Rainbow: 'Rainbow',
                    Off: 'Off',
                }
            }).on('change', (ev) => {
                applyColorPreset(emitter, ev.value);
                pane.refresh();
            });
            matFolder.addBinding(emitter.material, 'blendMode', {
                options: RedGPU.Display.PARTICLE_BLEND_MODE,
            });
            matFolder.addBinding(emitter.material, 'opacity', {min: 0, max: 1, step: 0.05});
            matFolder.addBinding(state, 'texture', {
                options: {
                    particle2: '../../../assets/particle/particle2.png',
                    particle: '../../../assets/particle/particle.png',
                }
            }).on('change', (ev) => {
                emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, ev.value);
            });

            const simFolder = pane.addFolder({title: 'Emission', expanded: true});
            simFolder.addBinding(emitter.emission, 'rate', {min: 50, max: 3000, step: 50});
            simFolder.addButton({title: 'Burst (600)'}).on('click', () => emitter.burst(600));
            simFolder.addButton({title: 'Reset'}).on('click', () => emitter.reset());
        }
    });
};
