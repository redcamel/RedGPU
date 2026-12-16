import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] 파티클 3D Curl Noise · WindManager 바람장 · Plane 바닥 충돌 전용 예제
 * [EN] Particle 3D Curl Noise, WindManager wind field, and Plane floor collision example
 *
 * [KO] GPU Compute Shader 내 비압축성 3D Curl Noise 소용돌이, 씬 전역 바람장 연동, 바닥 반발/마찰/수명 감쇠 충돌을 시연합니다.
 * [EN] Demonstrates GPU Compute 3D Curl Noise turbulence, scene WindManager integration, and floor bounce/friction/lifeLoss collision.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 18;
        controller.tilt = -20;

        const scene = new RedGPU.Display.Scene();
        scene.backgroundColor.setColorByHEX('#07090f');
        scene.useBackgroundColor = true;

        const dirLight = new RedGPU.Light.DirectionalLight();
        dirLight.x = 6;
        dirLight.y = 10;
        dirLight.z = 8;
        scene.lightManager.addDirectionalLight(dirLight);
        scene.lightManager.ambientLight = new RedGPU.Light.AmbientLight('#445566', 0.45);

        // 씬 전역 바람장 초기화
        scene.windManager.enabled = true;
        scene.windManager.directionAngle = 35;
        scene.windManager.strength = 4.5;
        scene.windManager.speed = 2.2;

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        // 시각적 바닥 기준면
        const floor = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 22, 0.2, 22),
            new RedGPU.Material.PhongMaterial(redGPUContext, '#1b2230')
        );
        floor.y = -0.1;
        scene.addChild(floor);

        const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxCount: 15000});
        scene.addChild(emitter);

        const applyPreset = (name) => {
            if (name === 'Bouncing Sparks') {
                floor.visible = true;
                emitter.setPosition(0, 6.0, 0);
                emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;
                emitter.stretchLengthScale = 0.5;
                emitter.stretchSpeedScale = 0.25;
                emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
                emitter.shape.radius = 0.4;
                emitter.shape.angle = 32;
                emitter.emission.rate = 600;
                emitter.lifetimeRange = [2.8, 4.2];
                emitter.speedRange = [2.0, 5.5];
                emitter.startSizeRange = [0.14, 0.24];
                emitter.endSizeRange = [0.03, 0.08];
                emitter.gravity = [0, -12.0, 0];
                emitter.drag = 0.2;

                emitter.forces.curlNoiseStrength = 2.8;
                emitter.forces.curlNoiseFrequency = 0.35;
                emitter.forces.curlNoiseScrollSpeed = 0.5;
                emitter.forces.useWind = false;
                emitter.forces.windMultiplier = 1.0;

                emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
                emitter.collision.planeY = 0.05;
                emitter.collision.bounce = 0.65;
                emitter.collision.friction = 0.22;
                emitter.collision.lifeLoss = 0.15;

                emitter.colorOverLifetime.setGradient([
                    {time: 0.0, color: [1.0, 0.98, 0.82, 1.0]},
                    {time: 0.35, color: [1.0, 0.55, 0.12, 1.0]},
                    {time: 0.8, color: [0.95, 0.18, 0.05, 0.8]},
                    {time: 1.0, color: [0.35, 0.05, 0.02, 0.0]},
                ]);
            } else if (name === 'Curl Turbulence') {
                floor.visible = false;
                emitter.setPosition(0, 2.5, 0);
                emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.BILLBOARD;
                emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
                emitter.shape.radius = 2.2;
                emitter.emission.rate = 1800;
                emitter.lifetimeRange = [3.5, 5.5];
                emitter.speedRange = [0.2, 0.8];
                emitter.startSizeRange = [0.16, 0.28];
                emitter.endSizeRange = [0.02, 0.06];
                emitter.gravity = [0, 0, 0];
                emitter.drag = 0.85;

                emitter.forces.curlNoiseStrength = 7.5;
                emitter.forces.curlNoiseFrequency = 0.28;
                emitter.forces.curlNoiseScrollSpeed = 0.45;
                emitter.forces.useWind = false;

                emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.NONE;

                emitter.colorOverLifetime.setGradient([
                    {time: 0.0, color: [0.85, 1.0, 1.0, 0.0]},
                    {time: 0.15, color: [0.25, 0.88, 1.0, 1.0]},
                    {time: 0.65, color: [0.58, 0.25, 1.0, 0.9]},
                    {time: 1.0, color: [0.15, 0.05, 0.45, 0.0]},
                ]);
            } else {
                // Wind Blown Embers
                floor.visible = true;
                emitter.setPosition(-4.0, 2.2, 0);
                emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;
                emitter.stretchLengthScale = 0.8;
                emitter.stretchSpeedScale = 0.18;
                emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.BOX;
                emitter.shape.boxSize = [1.5, 3.0, 6.0];
                emitter.emission.rate = 900;
                emitter.lifetimeRange = [3.0, 4.8];
                emitter.speedRange = [0.3, 1.2];
                emitter.startSizeRange = [0.16, 0.28];
                emitter.endSizeRange = [0.04, 0.1];
                emitter.gravity = [0, -1.8, 0];
                emitter.drag = 0.45;

                emitter.forces.curlNoiseStrength = 2.2;
                emitter.forces.curlNoiseFrequency = 0.32;
                emitter.forces.curlNoiseScrollSpeed = 0.6;
                emitter.forces.useWind = true;
                emitter.forces.windMultiplier = 1.6;

                emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
                emitter.collision.planeY = 0.05;
                emitter.collision.bounce = 0.45;
                emitter.collision.friction = 0.15;
                emitter.collision.lifeLoss = 0.05;

                emitter.colorOverLifetime.setGradient([
                    {time: 0.0, color: [1.0, 0.95, 0.72, 0.0]},
                    {time: 0.15, color: [1.0, 0.65, 0.18, 1.0]},
                    {time: 0.7, color: [1.0, 0.28, 0.06, 0.85]},
                    {time: 1.0, color: [0.4, 0.08, 0.02, 0.0]},
                ]);
            }
            emitter.reset();
        };

        applyPreset('Bouncing Sparks');

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, scene, emitter, applyPreset);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, scene, emitter, applyPreset) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                preset: 'Bouncing Sparks',
            };

            const presetFolder = pane.addFolder({title: 'Scenario', expanded: true});
            presetFolder.addBinding(state, 'preset', {
                options: {
                    'Bouncing Sparks': 'Bouncing Sparks',
                    'Curl Turbulence': 'Curl Turbulence',
                    'Wind Blown Embers': 'Wind Blown Embers',
                }
            }).on('change', (ev) => {
                applyPreset(ev.value);
                pane.refresh();
            });

            const curlFolder = pane.addFolder({title: '3D Curl Noise', expanded: true});
            curlFolder.addBinding(emitter.forces, 'curlNoiseStrength', {min: 0, max: 15, step: 0.1});
            curlFolder.addBinding(emitter.forces, 'curlNoiseFrequency', {min: 0.05, max: 1.5, step: 0.01});
            curlFolder.addBinding(emitter.forces, 'curlNoiseScrollSpeed', {min: 0, max: 3.0, step: 0.05});

            const windFolder = pane.addFolder({title: 'WindManager', expanded: true});
            windFolder.addBinding(emitter.forces, 'useWind');
            windFolder.addBinding(emitter.forces, 'windMultiplier', {min: 0, max: 5, step: 0.1});
            windFolder.addBinding(scene.windManager, 'directionAngle', {min: 0, max: 360, step: 5});
            windFolder.addBinding(scene.windManager, 'strength', {min: 0, max: 15, step: 0.5});

            const colFolder = pane.addFolder({title: 'Plane Collision', expanded: true});
            colFolder.addBinding(emitter.collision, 'mode', {
                options: {
                    None: RedGPU.Display.PARTICLE_COLLISION_MODE.NONE,
                    Plane: RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE,
                }
            });
            colFolder.addBinding(emitter.collision, 'planeY', {min: -3, max: 4, step: 0.05});
            colFolder.addBinding(emitter.collision, 'bounce', {min: 0, max: 1, step: 0.05});
            colFolder.addBinding(emitter.collision, 'friction', {min: 0, max: 1, step: 0.05});
            colFolder.addBinding(emitter.collision, 'lifeLoss', {min: 0, max: 1, step: 0.05});
        }
    });
};
