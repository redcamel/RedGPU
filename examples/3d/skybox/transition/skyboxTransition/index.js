import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Skybox Transition 예제
 * [EN] Skybox Transition example
 *
 * [KO] 스카이박스 간의 부드러운 페이드 전환 효과를 시연합니다.
 * [EN] Demonstrates smooth fade transition effects between skyboxes.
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

        const transitionState = {
            current: initialOption.name,
            duration: 1200,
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

            // [KO] 스카이박스 전환 애니메이션 실행
            // [EN] Execute skybox transition animation
            skybox.transition(newTexture, duration);

            if (luminanceRafId) {
                cancelAnimationFrame(luminanceRafId);
                luminanceRafId = 0;
            }
            const startLuminance = skybox.luminance;
            const targetLuminance = option.luminance;
            const startTime = performance.now();

            const animateLuminance = (currentTime) => {
                const progress = Math.min((currentTime - startTime) / duration, 1);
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
                if (cycleElapsed >= 3500) {
                    cycleElapsed = 0;
                    const nextIndex = (currentIndex + 1) % textureOptions.length;
                    triggerTransition(nextIndex, false);
                }
            }
        });

        renderTestPane(redGPUContext, view, transitionState, triggerTransition, (cb) => {
            onTransitionApplied = cb;
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, view, transitionState, triggerTransition, registerSyncCallback) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const skybox = view.skybox;
            if (!skybox) return;

            const transitionFolder = pane.addFolder({title: 'Skybox Transition', expanded: true});
            transitionFolder.addBinding(transitionState, 'duration', {min: 100, max: 3000, step: 100});
            transitionFolder.addBinding(transitionState, 'autoCycle');
            transitionFolder.addBinding(transitionState, 'autoRotate');
            transitionFolder.addBinding(transitionState, 'current', {readonly: true});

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

            const skyboxFolder = pane.addFolder({title: 'SkyBox', expanded: true});
            skyboxFolder.addBinding(skybox, 'blur', {min: 0, max: 1, step: 0.01});
            skyboxFolder.addBinding(skybox, 'intensityMultiplier', {min: 0, max: 5, step: 0.1});
            skyboxFolder.addBinding(skybox, 'opacity', {min: 0, max: 1, step: 0.01});
            skyboxFolder.addBinding(skybox, 'luminance', {min: 0, max: 100000, step: 100});
        }
    });
};
