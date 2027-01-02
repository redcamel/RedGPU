import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Skybox Transition With Noise Texture 예제
 * [EN] Skybox Transition With Noise Texture example
 *
 * [KO] 노이즈 텍스처(SimplexTexture)를 마스크로 사용하여 유기적이고 부드러운 스카이박스 전환 효과를 시연합니다.
 * [EN] Demonstrates organic and smooth skybox transition effects using a noise texture (SimplexTexture) as a mask.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const textureOptions = [
    {
        name: 'Cube Texture',
        type: 'cube',
        luminance: 25000,
        paths: [
            "../../../../assets/skybox/px.jpg",
            "../../../../assets/skybox/nx.jpg",
            "../../../../assets/skybox/py.jpg",
            "../../../../assets/skybox/ny.jpg",
            "../../../../assets/skybox/pz.jpg",
            "../../../../assets/skybox/nz.jpg",
        ]
    },
    {
        name: 'HDR - Sky On Fire',
        type: 'hdr',
        luminance: 25000,
        path: '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr'
    },
    {
        name: 'HDR - Cannon Exterior',
        type: 'hdr',
        luminance: 30000,
        path: '../../../../assets/hdr/Cannon_Exterior.hdr'
    },
    {
        name: 'HDR - Field',
        type: 'hdr',
        luminance: 35000,
        path: '../../../../assets/hdr/field.hdr'
    },
    {
        name: 'HDR - Pisa',
        type: 'hdr',
        luminance: 35000,
        path: '../../../../assets/hdr/pisa.hdr'
    }
];

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.tilt = 2;
        controller.pan = 15;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const textureCache = new Map();
        const getOrCreateTexture = (option) => {
            let cached = textureCache.get(option.name);
            if (!cached) {
                cached = option.type === 'cube'
                    ? new RedGPU.Resource.CubeTexture(redGPUContext, option.paths)
                    : new RedGPU.Resource.IBL(redGPUContext, option.path).environmentTexture;
                textureCache.set(option.name, cached);
            }
            return cached;
        };

        // [KO] 초기 스카이박스 생성 및 적용
        // [EN] Create and apply initial skybox
        const initialOption = textureOptions[0];
        const initialTexture = getOrCreateTexture(initialOption);
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, initialTexture, initialOption.luminance);

        // [KO] 전환 마스크용 SimplexTexture 생성
        // [EN] Create SimplexTexture for transition mask
        const noiseTexture = new RedGPU.Resource.SimplexTexture(redGPUContext);
        noiseTexture.frequency = 3.5;
        noiseTexture.octaves = 5;
        noiseTexture.persistence = 0.6;
        const noiseStartTime = performance.now();
        const updateNoisePattern = () => {
            if (transitionState.useNoiseMask) {
                noiseTexture.render(performance.now() - noiseStartTime);
            }
        };

        const transitionState = {
            current: initialOption.name,
            duration: 1600,
            useNoiseMask: true,
            autoCycle: true,
            autoRotate: true,
        };
        let currentIndex = 0;
        let luminanceRafId = 0;
        let cycleElapsed = 0;
        let onTransitionApplied = null;

        const triggerTransition = (index, disableAutoCycle = false) => {
            const option = textureOptions[index];
            if (!option || option.name === transitionState.current) return;

            const skybox = view.skybox;
            if (!skybox) return;

            if (disableAutoCycle) {
                transitionState.autoCycle = false;
            }
            currentIndex = index;
            cycleElapsed = 0;

            const newTexture = getOrCreateTexture(option);
            const duration = transitionState.duration;

            // [KO] 노이즈 마스크 사용 여부에 따라 스카이박스 전환 실행
            // [EN] Execute skybox transition with or without noise mask
            if (transitionState.useNoiseMask) {
                updateNoisePattern();
                skybox.transition(newTexture, duration, noiseTexture);
            } else {
                skybox.transition(newTexture, duration);
            }

            if (luminanceRafId) {
                cancelAnimationFrame(luminanceRafId);
                luminanceRafId = 0;
            }
            const startLuminance = skybox.luminance;
            const targetLuminance = option.luminance;
            const startTimeAnimate = performance.now();

            const animateLuminance = (currentTime) => {
                const progress = Math.min((currentTime - startTimeAnimate) / duration, 1);
                skybox.luminance = startLuminance + (targetLuminance - startLuminance) * progress;
                if (progress < 1) {
                    luminanceRafId = requestAnimationFrame(animateLuminance);
                } else {
                    luminanceRafId = 0;
                }
                if (onTransitionApplied) onTransitionApplied(option.name);
            };
            luminanceRafId = requestAnimationFrame(animateLuminance);

            transitionState.current = option.name;
            if (onTransitionApplied) onTransitionApplied(option.name);
        };

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min(time - lastTime, 50) : 0;
            lastTime = time;
            if (transitionState.autoRotate) {
                controller.pan += deltaTime * 0.008;
            }
            if (transitionState.autoCycle) {
                cycleElapsed += deltaTime;
                if (cycleElapsed >= 3800) {
                    cycleElapsed = 0;
                    const nextIndex = (currentIndex + 1) % textureOptions.length;
                    triggerTransition(nextIndex, false);
                }
            }
        });

        renderTestPane(redGPUContext, view, {
            transitionState,
            noiseTexture,
            updateNoisePattern,
            triggerTransition,
            registerSyncCallback: (cb) => {
                onTransitionApplied = cb;
            }
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, view, config) => {
    const {transitionState, noiseTexture, updateNoisePattern, triggerTransition, registerSyncCallback} = config;

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const skybox = view.skybox;
            if (!skybox) return;

            const transitionFolder = pane.addFolder({title: 'Skybox Transition', expanded: true});
            transitionFolder.addBinding(transitionState, 'duration', {min: 100, max: 3000, step: 100});
            transitionFolder.addBinding(transitionState, 'autoCycle');
            transitionFolder.addBinding(transitionState, 'autoRotate');
            transitionFolder.addBinding(transitionState, 'current', {readonly: true});

            const noiseFolder = transitionFolder.addFolder({title: 'SimplexTexture Mask', expanded: true});
            const noiseControls = [];

            const useNoiseBinding = noiseFolder.addBinding(transitionState, 'useNoiseMask');
            noiseControls.push(
                noiseFolder.addBinding(noiseTexture, 'frequency', {
                    min: 0.1,
                    max: 10,
                    step: 0.1
                }).on('change', updateNoisePattern),
                noiseFolder.addBinding(noiseTexture, 'amplitude', {
                    min: 0.1,
                    max: 2,
                    step: 0.1
                }).on('change', updateNoisePattern),
                noiseFolder.addBinding(noiseTexture, 'octaves', {
                    min: 1,
                    max: 8,
                    step: 1
                }).on('change', updateNoisePattern),
                noiseFolder.addBinding(noiseTexture, 'persistence', {
                    min: 0.1,
                    max: 1,
                    step: 0.1
                }).on('change', updateNoisePattern),
                noiseFolder.addBinding(noiseTexture, 'lacunarity', {
                    min: 1,
                    max: 4,
                    step: 0.1
                }).on('change', updateNoisePattern),
                noiseFolder.addButton({title: 'Randomize Seed'}).on('click', () => {
                    noiseTexture.randomizeSeed();
                    updateNoisePattern();
                })
            );

            const presetFolder = noiseFolder.addFolder({title: 'Presets', expanded: false});
            const presets = [
                {name: 'Smooth Waves', frequency: 2.0, amplitude: 1.0, octaves: 3, persistence: 0.5, lacunarity: 2.0},
                {name: 'Fire Pattern', frequency: 5.0, amplitude: 1.5, octaves: 6, persistence: 0.7, lacunarity: 2.5},
                {name: 'Clouds', frequency: 1.0, amplitude: 0.8, octaves: 4, persistence: 0.4, lacunarity: 1.8},
            ];
            presets.forEach((preset) => {
                noiseControls.push(
                    presetFolder.addButton({title: preset.name}).on('click', () => {
                        noiseTexture.frequency = preset.frequency;
                        noiseTexture.amplitude = preset.amplitude;
                        noiseTexture.octaves = preset.octaves;
                        noiseTexture.persistence = preset.persistence;
                        noiseTexture.lacunarity = preset.lacunarity;
                        updateNoisePattern();
                        pane.refresh();
                    })
                );
            });

            useNoiseBinding.on('change', (ev) => {
                noiseControls.forEach((ctrl) => {
                    ctrl.disabled = !ev.value;
                });
            });

            const transitionButtons = [];
            const updateButtonStates = (currentName) => {
                transitionButtons.forEach(({button, option}) => {
                    button.disabled = option.name === currentName;
                });
                pane.refresh();
            };
            registerSyncCallback(updateButtonStates);

            textureOptions.forEach((option, index) => {
                const button = transitionFolder.addButton({
                    title: `→ ${option.name}`,
                    disabled: transitionState.current === option.name
                }).on('click', () => {
                    triggerTransition(index, true);
                });

                transitionButtons.push({button, option});
            });
        }
    });
};
