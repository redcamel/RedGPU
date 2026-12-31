import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Soft Particle 깊이 버퍼 경계 페이드 전용 예제
 * [EN] Soft Particle depth-buffer edge fade example
 *
 * [KO] 바닥·벽·기둥 메쉬와 교차하는 연기 파티클에 softParticleDistance를 적용해 날카로운 직선 절단(Hard Edge)을 제거합니다.
 * [EN] Eliminates hard intersection edges on smoke particles passing through floor, walls, and pillars using softParticleDistance.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 16;
        controller.tilt = -22;
        controller.pan = 25;

        const scene = new RedGPU.Display.Scene();

        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.x = 6;
        directionalLight.y = 10;
        directionalLight.z = 8;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/the_sky_is_on_fire_1k.hdr',
            15000
        );
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.7;

        createSceneGeometry(redGPUContext, scene);
        const emitter = createSoftSmokeEmitter(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, emitter);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSceneGeometry = (redGPUContext, scene) => {
    const floorMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    floorMat.baseColorFactor = [0.17, 0.20, 0.26, 1.0];
    floorMat.metallicFactor = 0.35;
    floorMat.roughnessFactor = 0.55;
    const floor = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 24, 0.5, 24),
        floorMat
    );
    floor.y = -0.25;
    scene.addChild(floor);

    const wallMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    wallMat.baseColorFactor = [0.26, 0.31, 0.39, 1.0];
    wallMat.metallicFactor = 0.45;
    wallMat.roughnessFactor = 0.42;
    const backWall = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 12, 5.5, 0.6),
        wallMat
    );
    backWall.y = 2.75;
    backWall.z = -1.8;
    scene.addChild(backWall);

    const pillarMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    pillarMat.baseColorFactor = [0.38, 0.44, 0.54, 1.0];
    pillarMat.metallicFactor = 0.68;
    pillarMat.roughnessFactor = 0.28;
    const pillarPositions = [
        [-2.8, 2.2, 0.6],
        [2.8, 2.2, 0.6],
        [0, 1.5, 2.4],
    ];
    for (const [x, y, z] of pillarPositions) {
        const pillar = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 1.6, y * 2, 1.6),
            pillarMat
        );
        pillar.setPosition(x, y, z);
        scene.addChild(pillar);
    }
};

const createSoftSmokeEmitter = (redGPUContext, scene) => {
    const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext);
    emitter.y = 1.0;
    emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.BOX;
    emitter.shape.boxSize = [8.0, 1.4, 6.0];

    emitter.emission.rate = 28;
    emitter.lifetimeRange = [4.0, 6.0];
    emitter.speedRange = [0.2, 0.6];
    emitter.startSizeRange = [3.0, 4.2];
    emitter.endSizeRange = [4.8, 6.4];
    emitter.gravity = [0, 0.22, 0];
    emitter.drag = 0.3;
    emitter.angularVelocityZRange = [-0.25, 0.25];

    emitter.material.diffuseTexture = new RedGPU.Resource.BitmapTexture(
        redGPUContext,
        '../../../assets/particle/smoke_puff.png'
    );
    emitter.material.blendMode = RedGPU.Display.PARTICLE_BLEND_MODE.ALPHA;
    emitter.softParticleDistance = 2.0;

    emitter.colorOverLifetime.setGradient([
        {time: 0.0, color: [1.0, 0.94, 0.82, 0.0]},
        {time: 0.2, color: [0.96, 0.9, 0.78, 0.78]},
        {time: 0.75, color: [0.78, 0.82, 0.9, 0.62]},
        {time: 1.0, color: [0.6, 0.68, 0.78, 0.0]},
    ]);

    scene.addChild(emitter);
    emitter.burst(40);
    return emitter;
};

const renderTestPane = (redGPUContext, emitter) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const state = {
                useSoftParticle: true,
                softDistance: emitter.softParticleDistance,
            };

            const softFolder = pane.addFolder({title: 'Soft Particle', expanded: true});
            softFolder.addBinding(state, 'useSoftParticle').on('change', (ev) => {
                emitter.softParticleDistance = ev.value ? state.softDistance : 0;
            });
            softFolder.addBinding(state, 'softDistance', {min: 0.1, max: 6.0, step: 0.1}).on('change', (ev) => {
                if (state.useSoftParticle) {
                    emitter.softParticleDistance = ev.value;
                }
            });
            softFolder.addBinding(emitter.material, 'blendMode', {
                options: RedGPU.Display.PARTICLE_BLEND_MODE,
            });
            softFolder.addBinding(redGPUContext.antialiasingManager, 'useMSAA');
            softFolder.addBinding(emitter.emission, 'rate', {min: 5, max: 120, step: 5});
            softFolder.addButton({title: 'Burst (45)'}).on('click', () => emitter.burst(45));
        }
    });
};
