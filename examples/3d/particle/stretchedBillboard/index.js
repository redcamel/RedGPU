import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] 파티클 Stretched Billboard 전용 예제
 * [EN] Particle Stretched Billboard example
 *
 * [KO] 속도 벡터 방향으로 정렬되고 속력에 비례해 신장되는 Stretched Billboard 파티클(스파크 분수 · 폭우 빗줄기 프리셋)을 시연합니다.
 * [EN] Demonstrates velocity-aligned Stretched Billboard particles with Sparks Fountain and Rain presets.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 20;
        controller.tilt = -18;

        const scene = new RedGPU.Display.Scene();
        scene.backgroundColor.setColorByHEX('#080a10');
        scene.useBackgroundColor = true;

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        view.axis = false;
        redGPUContext.addView(view);

        const emitter = createStretchedEmitter(redGPUContext, scene);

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

const applyPreset = (emitter, presetName) => {
    if (presetName === 'Rain') {
        emitter.setPosition(0, 14, 0);
        emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.BOX;
        emitter.shape.boxSize = [24, 1, 24];
        emitter.shape.randomizeDirection = 0.0;
        emitter.emission.rate = 2500;
        emitter.lifeRange = [0.9, 1.3];
        emitter.speedRange = [0.0, 0.5];
        emitter.startSizeRange = [0.03, 0.05];
        emitter.endSizeRange = [0.03, 0.05];
        emitter.gravity = [3.0, -32.0, 0.0];
        emitter.drag = 0.0;
        emitter.stretchLengthScale = 2.0;
        emitter.stretchSpeedScale = 1.1;
        emitter.startAlpha = 0.85;
        emitter.endAlpha = 0.35;
    } else {
        // Sparks Fountain
        emitter.setPosition(0, 0.5, 0);
        emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
        emitter.shape.radius = 0.25;
        emitter.shape.angle = 35;
        emitter.shape.height = 0;
        emitter.shape.randomizeDirection = 0.15;
        emitter.emission.rate = 1200;
        emitter.lifeRange = [0.9, 1.8];
        emitter.speedRange = [10.0, 20.0];
        emitter.startSizeRange = [0.06, 0.12];
        emitter.endSizeRange = [0.02, 0.04];
        emitter.gravity = [0.0, -18.0, 0.0];
        emitter.drag = 0.25;
        emitter.stretchLengthScale = 1.5;
        emitter.stretchSpeedScale = 1.3;
        emitter.startAlpha = 1.0;
        emitter.endAlpha = 0.0;
    }
    emitter.reset();
};

const createStretchedEmitter = (redGPUContext, scene) => {
    const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {
        maxParticles: 10000,
        simulationSpace: RedGPU.Display.PARTICLE_SIMULATION_SPACE.WORLD,
    });
    emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;

    const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/particle/particle2.png');
    emitter.material.diffuseTexture = texture;
    emitter.material.blendColorState.dstFactor = RedGPU.GPU_BLEND_FACTOR.ONE;

    applyPreset(emitter, 'Sparks Fountain');
    scene.addChild(emitter);
    return emitter;
};

const renderTestPane = (redGPUContext, emitter) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                preset: 'Sparks Fountain',
            };
            const presetInfo = {
                shape: '',
                speedRange: '',
                gravity: '',
                sizeRange: '',
                lifeRange: '',
            };
            const syncPresetInfo = () => {
                const s = emitter.shape;
                presetInfo.shape = s.type === RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE
                    ? `cone (r:${s.radius}, angle:${s.angle}°)`
                    : `box (${s.boxSize.join(' x ')})`;
                presetInfo.speedRange = `${emitter.speedRange[0]} ~ ${emitter.speedRange[1]} m/s`;
                presetInfo.gravity = `[${emitter.gravity.join(', ')}]`;
                presetInfo.sizeRange = `${emitter.startSizeRange[0]}~${emitter.startSizeRange[1]} -> ${emitter.endSizeRange[0]}~${emitter.endSizeRange[1]}`;
                presetInfo.lifeRange = `${emitter.lifeRange[0]} ~ ${emitter.lifeRange[1]} s`;
            };
            syncPresetInfo();

            const folder = pane.addFolder({title: 'Stretched Billboard', expanded: true});
            folder.addBinding(state, 'preset', {
                options: {
                    'Sparks Fountain': 'Sparks Fountain',
                    'Rain': 'Rain',
                }
            }).on('change', (ev) => {
                applyPreset(emitter, ev.value);
                syncPresetInfo();
                pane.refresh();
            });
            folder.addBinding(emitter, 'renderMode', {
                options: {
                    stretchedBillboard: RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD,
                    billboard: RedGPU.Display.PARTICLE_RENDER_MODE.BILLBOARD,
                }
            });
            folder.addBinding(emitter, 'stretchLengthScale', {min: 0.1, max: 10, step: 0.1});
            folder.addBinding(emitter, 'stretchSpeedScale', {min: 0, max: 5, step: 0.1});
            folder.addBinding(emitter.emission, 'rate', {min: 100, max: 6000, step: 100});
            folder.addBinding(emitter, 'drag', {min: 0, max: 3, step: 0.05});
            folder.addButton({title: 'Burst (800)'}).on('click', () => emitter.burst(800));
            folder.addButton({title: 'Reset'}).on('click', () => emitter.reset());

            const infoFolder = pane.addFolder({title: 'Preset Details', expanded: true});
            infoFolder.addBinding(presetInfo, 'shape', {readonly: true});
            infoFolder.addBinding(presetInfo, 'speedRange', {readonly: true});
            infoFolder.addBinding(presetInfo, 'gravity', {readonly: true});
            infoFolder.addBinding(presetInfo, 'sizeRange', {readonly: true});
            infoFolder.addBinding(presetInfo, 'lifeRange', {readonly: true});
        }
    });
};
