import * as RedGPU from "../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js?t=1797481657066";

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
        controller.distance = 16;
        controller.tilt = -20;
        controller.centerY = 2.0;

        const scene = new RedGPU.Display.Scene();

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.x = 6;
        directionalLight.y = 10;
        directionalLight.z = 8;
        scene.lightManager.addDirectionalLight(directionalLight);

        // [KO] 씬 전역 바람장 초기화
        // [EN] Initialize scene global wind field
        scene.windManager.enabled = true;
        scene.windManager.directionAngle = 20;
        scene.windManager.strength = 5.5;
        scene.windManager.speed = 2.2;

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/2k/the_sky_is_on_fire_2k.hdr'
        );
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);

        // [KO] 시각적 바닥 기준면 및 파티클 이미터 생성
        // [EN] Create visual floor plane and particle emitter
        const floorMaterial = new RedGPU.Material.PhongMaterial(redGPUContext, '#131a29');
        floorMaterial.shininess = 48;
        const floor = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 24, 0.2, 24),
            floorMaterial
        );
        floor.y = -0.1;
        scene.addChild(floor);

        const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, {maxParticles: 15000});
        emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(
            redGPUContext,
            '../../../assets/particle/soft_glow.png'
        );
        scene.addChild(emitter);

        const applyPreset = (presetName) => {
            applyScenarioPreset(emitter, floor, presetName);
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

const applyScenarioPreset = (emitter, floor, presetName) => {
    if (presetName === 'Bouncing Sparks') {
        floor.visible = true;
        emitter.setPosition(0, 3.2, 0);
        emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;
        emitter.stretchLengthScale = 0.55;
        emitter.stretchSpeedScale = 0.30;
        emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.CONE;
        emitter.shape.radius = 0.25;
        emitter.shape.angle = 48;
        emitter.emission.rate = 900;
        emitter.lifetimeRange = [2.2, 3.6];
        emitter.speedRange = [3.5, 7.5];
        emitter.startSizeRange = [0.18, 0.32];
        emitter.endSizeRange = [0.04, 0.09];
        emitter.gravity = [0, -14.0, 0];
        emitter.drag = 0.15;

        emitter.forces.curlNoiseStrength = 1.6;
        emitter.forces.curlNoiseFrequency = 0.32;
        emitter.forces.curlNoiseScrollSpeed = 0.45;
        emitter.forces.useWind = false;
        emitter.forces.windMultiplier = 1.0;

        emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
        emitter.collision.planeY = 0.05;
        emitter.collision.bounce = 0.62;
        emitter.collision.friction = 0.18;
        emitter.collision.lifeLoss = 0.12;

        emitter.colorOverLifetime.setGradient([
            {time: 0.0, color: [1.0, 0.98, 0.85, 1.0]},
            {time: 0.25, color: [1.0, 0.62, 0.14, 1.0]},
            {time: 0.72, color: [0.98, 0.22, 0.05, 0.75]},
            {time: 1.0, color: [0.35, 0.05, 0.02, 0.0]},
        ]);
    } else if (presetName === 'Curl Turbulence') {
        floor.visible = false;
        emitter.setPosition(0, 2.2, 0);
        emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.BILLBOARD;
        emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
        emitter.shape.radius = 2.4;
        emitter.emission.rate = 2400;
        emitter.lifetimeRange = [3.0, 4.8];
        emitter.speedRange = [0.2, 0.7];
        emitter.startSizeRange = [0.22, 0.38];
        emitter.endSizeRange = [0.03, 0.08];
        emitter.gravity = [0, 0, 0];
        emitter.drag = 0.8;

        emitter.forces.curlNoiseStrength = 6.8;
        emitter.forces.curlNoiseFrequency = 0.26;
        emitter.forces.curlNoiseScrollSpeed = 0.42;
        emitter.forces.useWind = false;

        emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.NONE;

        emitter.colorOverLifetime.setGradient([
            {time: 0.0, color: [0.85, 1.0, 1.0, 0.0]},
            {time: 0.15, color: [0.22, 0.9, 1.0, 0.95]},
            {time: 0.62, color: [0.55, 0.25, 1.0, 0.75]},
            {time: 1.0, color: [0.18, 0.05, 0.45, 0.0]},
        ]);
    } else {
        // Wind Blown Embers
        floor.visible = true;
        emitter.setPosition(-5.0, 1.6, 0);
        emitter.renderMode = RedGPU.Display.PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD;
        emitter.stretchLengthScale = 0.75;
        emitter.stretchSpeedScale = 0.20;
        emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.BOX;
        emitter.shape.boxSize = [1.5, 2.8, 7.0];
        emitter.emission.rate = 1100;
        emitter.lifetimeRange = [2.8, 4.4];
        emitter.speedRange = [0.4, 1.2];
        emitter.startSizeRange = [0.22, 0.36];
        emitter.endSizeRange = [0.05, 0.12];
        emitter.gravity = [0, -1.6, 0];
        emitter.drag = 0.4;

        emitter.forces.curlNoiseStrength = 2.4;
        emitter.forces.curlNoiseFrequency = 0.30;
        emitter.forces.curlNoiseScrollSpeed = 0.55;
        emitter.forces.useWind = true;
        emitter.forces.windMultiplier = 1.8;

        emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
        emitter.collision.planeY = 0.05;
        emitter.collision.bounce = 0.48;
        emitter.collision.friction = 0.14;
        emitter.collision.lifeLoss = 0.05;

        emitter.colorOverLifetime.setGradient([
            {time: 0.0, color: [1.0, 0.96, 0.75, 0.0]},
            {time: 0.15, color: [1.0, 0.68, 0.2, 1.0]},
            {time: 0.7, color: [1.0, 0.28, 0.06, 0.8]},
            {time: 1.0, color: [0.4, 0.08, 0.02, 0.0]},
        ]);
    }
    emitter.reset();
};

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

            presetFolder.addBinding(emitter.material, 'blendMode', {
                options: RedGPU.Display.PARTICLE_BLEND_MODE,
            });

            const curlNoiseFolder = pane.addFolder({title: '3D Curl Noise', expanded: true});
            curlNoiseFolder.addBinding(emitter.forces, 'curlNoiseStrength', {min: 0, max: 15, step: 0.1});
            curlNoiseFolder.addBinding(emitter.forces, 'curlNoiseFrequency', {min: 0.05, max: 1.5, step: 0.01});
            curlNoiseFolder.addBinding(emitter.forces, 'curlNoiseScrollSpeed', {min: 0, max: 3.0, step: 0.05});

            const windFolder = pane.addFolder({title: 'WindManager', expanded: true});
            windFolder.addBinding(emitter.forces, 'useWind');
            windFolder.addBinding(emitter.forces, 'windMultiplier', {min: 0, max: 5, step: 0.1});
            windFolder.addBinding(scene.windManager, 'directionAngle', {min: 0, max: 360, step: 5});
            windFolder.addBinding(scene.windManager, 'strength', {min: 0, max: 15, step: 0.5});

            const collisionFolder = pane.addFolder({title: 'Plane Collision', expanded: true});
            collisionFolder.addBinding(emitter.collision, 'mode', {
                options: {
                    None: RedGPU.Display.PARTICLE_COLLISION_MODE.NONE,
                    Plane: RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE,
                }
            });
            collisionFolder.addBinding(emitter.collision, 'planeY', {min: -3, max: 4, step: 0.05});
            collisionFolder.addBinding(emitter.collision, 'bounce', {min: 0, max: 1, step: 0.05});
            collisionFolder.addBinding(emitter.collision, 'friction', {min: 0, max: 1, step: 0.05});
            collisionFolder.addBinding(emitter.collision, 'lifeLoss', {min: 0, max: 1, step: 0.05});
        }
    });
};
