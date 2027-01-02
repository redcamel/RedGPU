import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Stateful GPU 파티클 기본 예제
 * [EN] Stateful GPU particle basic example
 *
 * [KO] WebGPU Compute Shader 기반 Stateful ParticleEmitter의 기본 물리(중력·저항), 방출 제어(Rate·Burst), Billboard/Mesh 모드, World/Local Space를 시연합니다.
 * [EN] Demonstrates basic physics (gravity, drag), emission control (rate, burst), Billboard/Mesh modes, and World/Local Space of the Stateful GPU ParticleEmitter.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        redGPUContext.backgroundColor.setColorByHEX('#0a0d14');

        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 14;
        controller.tilt = -12;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.intensity = 1.6;
        scene.lightManager.addDirectionalLight(directionalLight);

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/the_sky_is_on_fire_1k.hdr'
        );
        ibl.intensityMultiplier = 0.65;
        view.ibl = ibl;
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.9;
        view.skybox = skybox;

        const {emitter, emitterOrigin, outerRing, innerRing} = createParticleScene(redGPUContext, scene);
        const motionState = {moveOrigin: true};

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            outerRing.rotationX = time * 0.06;
            outerRing.rotationY = time * 0.09;
            innerRing.rotationY = -time * 0.11;
            innerRing.rotationZ = time * 0.07;

            if (motionState.moveOrigin) {
                emitterOrigin.x = Math.sin(time * 0.0016) * 3.4;
                emitterOrigin.y = 1.6 + Math.cos(time * 0.0022) * 1.1;
                emitterOrigin.z = Math.cos(time * 0.0016) * 3.4;
            }
        });

        renderTestPane(redGPUContext, emitter, motionState);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createParticleScene = (redGPUContext, scene) => {
    const coreMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    coreMaterial.baseColorFactor = [0.45, 0.88, 1.0, 1.0];
    coreMaterial.metallicFactor = 0.6;
    coreMaterial.roughnessFactor = 0.15;
    coreMaterial.emissiveFactor = [0.22, 0.78, 1.0];

    const ringMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    ringMaterial.baseColorFactor = [0.78, 0.84, 0.94, 1.0];
    ringMaterial.metallicFactor = 0.92;
    ringMaterial.roughnessFactor = 0.18;

    const emitterOrigin = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.14, 24, 24),
        coreMaterial
    );
    emitterOrigin.y = 1.6;
    scene.addChild(emitterOrigin);

    const innerRing = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Torus(redGPUContext, 0.46, 0.028, 96, 24),
        ringMaterial
    );
    emitterOrigin.addChild(innerRing);

    const outerRing = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Torus(redGPUContext, 0.64, 0.022, 96, 24),
        ringMaterial
    );
    emitterOrigin.addChild(outerRing);

    const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxParticles: 5000});
    emitter.geometry = new RedGPU.Primitive.Box(redGPUContext);
    emitter.emission.rate = 1200;
    emitter.lifetimeRange = [1.0, 2.2];
    emitter.speedRange = [2.2, 5.2];
    emitter.startSizeRange = [0.16, 0.44];
    emitter.endSizeRange = [0.02, 0.08];
    emitter.gravity = [0, -3.2, 0];
    emitter.drag = 0.35;
    emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/particle/particle2.png');
    emitter.colorOverLifetime.setGradient([
        {time: 0.0, color: [1.0, 0.96, 0.82, 1.0]},
        {time: 0.25, color: [1.0, 0.62, 0.18, 0.95]},
        {time: 0.7, color: [0.95, 0.22, 0.06, 0.55]},
        {time: 1.0, color: [0.35, 0.05, 0.02, 0.0]},
    ]);
    emitter.colorOverLifetime.enabled = true;

    emitterOrigin.addChild(emitter);

    return {emitter, emitterOrigin, outerRing, innerRing};
};

const renderTestPane = (redGPUContext, emitter, motionState) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                texture: '../../../assets/particle/particle2.png',
                geometry: 'Box',
                gravityY: emitter.gravity[1],
                lifeMin: emitter.lifetimeRange[0],
                lifeMax: emitter.lifetimeRange[1],
                speedMin: emitter.speedRange[0],
                speedMax: emitter.speedRange[1],
                startSizeMax: emitter.startSizeRange[1],
                endSizeMax: emitter.endSizeRange[1],
            };

            const playbackFolder = pane.addFolder({title: 'Playback & Emission', expanded: true});
            playbackFolder.addBinding(motionState, 'moveOrigin');
            playbackFolder.addBinding(emitter.emission, 'rate', {min: 0, max: 5000, step: 10});
            playbackFolder.addBinding(emitter.emission, 'duration', {min: 0.5, max: 15, step: 0.5});
            playbackFolder.addBinding(emitter.emission, 'loop');
            playbackFolder.addButton({title: 'Burst (500)'}).on('click', () => emitter.burst(500));
            playbackFolder.addButton({title: 'Play'}).on('click', () => emitter.play());
            playbackFolder.addButton({title: 'Pause'}).on('click', () => emitter.pause());
            playbackFolder.addButton({title: 'Stop (Clear)'}).on('click', () => emitter.stop(true));
            playbackFolder.addButton({title: 'Reset'}).on('click', () => emitter.reset());

            const coreFolder = pane.addFolder({title: 'Core Settings', expanded: true});
            coreFolder.addBinding(emitter, 'maxParticles', {min: 100, max: 50000, step: 100});
            coreFolder.addBinding(emitter, 'simulationSpace', {
                options: {
                    world: RedGPU.Display.PARTICLE_SIMULATION_SPACE.WORLD,
                    local: RedGPU.Display.PARTICLE_SIMULATION_SPACE.LOCAL,
                }
            });
            const renderModeBinding = coreFolder.addBinding(emitter, 'renderMode', {
                options: {
                    billboard: RedGPU.Display.PARTICLE_RENDER_MODE.BILLBOARD,
                    mesh: RedGPU.Display.PARTICLE_RENDER_MODE.MESH,
                }
            });
            const geometryBinding = coreFolder.addBinding(state, 'geometry', {
                options: {Box: 'Box', Sphere: 'Sphere', Plane: 'Plane'}
            });
            geometryBinding.hidden = emitter.renderMode !== RedGPU.Display.PARTICLE_RENDER_MODE.MESH;
            geometryBinding.on('change', (ev) => {
                emitter.geometry = new RedGPU.Primitive[ev.value](redGPUContext);
            });
            renderModeBinding.on('change', (ev) => {
                geometryBinding.hidden = ev.value !== RedGPU.Display.PARTICLE_RENDER_MODE.MESH;
            });
            const texturePreviewFrame = document.createElement('div');
            texturePreviewFrame.className = 'texture-preview-frame';
            const texturePreviewImg = document.createElement('img');
            texturePreviewImg.className = 'texture-preview-img';
            texturePreviewImg.src = state.texture;
            texturePreviewFrame.appendChild(texturePreviewImg);

            coreFolder.addBinding(emitter.material, 'blendMode', {
                options: RedGPU.Display.PARTICLE_BLEND_MODE,
            });
            coreFolder.addBinding(state, 'texture', {
                options: {
                    particle2: '../../../assets/particle/particle2.png',
                    particle: '../../../assets/particle/particle.png',
                }
            }).on('change', (ev) => {
                texturePreviewImg.src = ev.value;
                emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, ev.value);
            });
            coreFolder.element.querySelector('.tp-fldv_c')?.appendChild(texturePreviewFrame);

            const physicsFolder = pane.addFolder({title: 'Physics & Lifecycle', expanded: true});
            physicsFolder.addBinding(state, 'gravityY', {min: -20, max: 20, step: 0.1}).on('change', (ev) => {
                emitter.gravity = [0, ev.value, 0];
            });
            physicsFolder.addBinding(emitter, 'drag', {min: 0, max: 5, step: 0.05});
            physicsFolder.addBinding(state, 'lifeMin', {min: 0.1, max: 10, step: 0.1}).on('change', () => {
                emitter.lifetimeRange = [state.lifeMin, Math.max(state.lifeMax, state.lifeMin)];
            });
            physicsFolder.addBinding(state, 'lifeMax', {min: 0.1, max: 10, step: 0.1}).on('change', () => {
                emitter.lifetimeRange = [Math.min(state.lifeMin, state.lifeMax), state.lifeMax];
            });
            physicsFolder.addBinding(state, 'speedMin', {min: 0, max: 20, step: 0.1}).on('change', () => {
                emitter.speedRange = [state.speedMin, Math.max(state.speedMax, state.speedMin)];
            });
            physicsFolder.addBinding(state, 'speedMax', {min: 0, max: 20, step: 0.1}).on('change', () => {
                emitter.speedRange = [Math.min(state.speedMin, state.speedMax), state.speedMax];
            });
            physicsFolder.addBinding(state, 'startSizeMax', {min: 0.05, max: 3, step: 0.05}).on('change', (ev) => {
                emitter.startSizeRange = [ev.value * 0.5, ev.value];
            });
            physicsFolder.addBinding(state, 'endSizeMax', {min: 0, max: 3, step: 0.05}).on('change', (ev) => {
                emitter.endSizeRange = [0, ev.value];
            });
            physicsFolder.addBinding(emitter, 'startAlpha', {min: 0, max: 1, step: 0.05});
            physicsFolder.addBinding(emitter, 'endAlpha', {min: 0, max: 1, step: 0.05});
        }
    });
};
