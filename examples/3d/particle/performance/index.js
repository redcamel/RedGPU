import * as RedGPU from "../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] GPU 파티클 대량 성능 벤치마크 예제 (50,000 ~ 200,000 파티클 & 다중 이미터)
 * [EN] GPU Particle high-volume performance benchmark example (50,000 ~ 200,000 particles & multi-emitter)
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 24;
        controller.tilt = -20;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/2k/the_sky_is_on_fire_2k.hdr'
        );
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.grid = true;

        const state = {
            preset: '100k Single Vortex',
            activeEmitters: [],
        };

        const clearEmitters = () => {
            for (const emitter of state.activeEmitters) {
                scene.removeChild(emitter);
                emitter.destroy();
            }
            state.activeEmitters.length = 0;
        };

        const createEmitter = (maxParticles, x, y, z, gradient) => {
            const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxParticles});
            emitter.setPosition(x, y, z);
            emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
            emitter.shape.radius = 2.6;
            emitter.emission.rate = Math.floor(maxParticles / 3.2);
            emitter.lifetimeRange = [2.4, 3.8];
            emitter.speedRange = [0.6, 2.4];
            emitter.startSizeRange = [0.09, 0.16];
            emitter.endSizeRange = [0.02, 0.05];
            emitter.gravity = [0, 0.25, 0];
            emitter.drag = 0.65;
            emitter.forces.curlNoiseStrength = 4.2;
            emitter.forces.curlNoiseFrequency = 0.24;
            emitter.forces.curlNoiseScrollSpeed = 0.35;
            emitter.colorOverLifetime.setGradient(gradient);
            scene.addChild(emitter);
            emitter.burst(Math.floor(maxParticles * 0.4));
            state.activeEmitters.push(emitter);
            return emitter;
        };

        const applyPreset = (name) => {
            clearEmitters();
            const cyanGradient = [
                {time: 0.0, color: [0.9, 1.0, 1.0, 0.0]},
                {time: 0.15, color: [0.22, 0.85, 1.0, 0.9]},
                {time: 0.7, color: [0.5, 0.22, 1.0, 0.65]},
                {time: 1.0, color: [0.1, 0.04, 0.35, 0.0]},
            ];
            const fireGradient = [
                {time: 0.0, color: [1.0, 0.98, 0.8, 0.0]},
                {time: 0.2, color: [1.0, 0.55, 0.12, 0.9]},
                {time: 0.75, color: [0.9, 0.12, 0.25, 0.65]},
                {time: 1.0, color: [0.25, 0.03, 0.08, 0.0]},
            ];

            if (name === '50k Single Vortex') {
                createEmitter(50000, 0, 2.5, 0, cyanGradient);
            } else if (name === '100k Single Vortex') {
                createEmitter(100000, 0, 2.5, 0, cyanGradient);
            } else if (name === '200k Single Vortex') {
                createEmitter(200000, 0, 2.5, 0, fireGradient);
            } else {
                // 4 x 25k Multi-Emitter (Shared ComputePipeline)
                const offsets = [
                    [-6, 2.5, -4],
                    [6, 2.5, -4],
                    [-6, 2.5, 4],
                    [6, 2.5, 4],
                ];
                offsets.forEach(([x, y, z], index) => {
                    createEmitter(25000, x, y, z, index % 2 === 0 ? cyanGradient : fireGradient);
                });
            }
        };

        applyPreset(state.preset);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, state, applyPreset);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, state, applyPreset) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Performance Benchmark', expanded: true});
            folder.addBinding(state, 'preset', {
                options: {
                    '50k Single Vortex': '50k Single Vortex',
                    '100k Single Vortex': '100k Single Vortex',
                    '200k Single Vortex': '200k Single Vortex',
                    '4 x 25k Multi-Emitter': '4 x 25k Multi-Emitter',
                }
            }).on('change', (ev) => {
                applyPreset(ev.value);
            });
            folder.addButton({title: 'Burst All (+10k)'}).on('click', () => {
                state.activeEmitters.forEach((emitter) => emitter.burst(10000));
            });
            folder.addButton({title: 'Reset All'}).on('click', () => {
                state.activeEmitters.forEach((emitter) => emitter.reset());
            });
        }
    });
};
