import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] BVH 3D 캐릭터 컨트롤러 (캡슐 충돌 · 벽 슬라이딩 · 계단 · 경사로 · 천장) 예제
 * [EN] BVH 3D Character Controller (Capsule Collision, Wall Sliding, Stairs, Ramps, Ceiling) Example
 *
 * [KO] 외부 물리 엔진 없이 코어 내장 GeometryBVH만으로 벽 슬라이딩, 2단계 계단 Step-Up, 경사각 제한, 2층 다리, 천장 충돌을 시연합니다.
 * [EN] Demonstrates wall sliding, 2-stage stair step-up, slope limit, upper-floor bridge, and ceiling collision using only built-in GeometryBVH without external physics.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.5;
        controller.tilt = -22;
        controller.pan = 35;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/field.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        redGPUContext.addView(view);

        const hemiLight = new RedGPU.Light.HemisphereLight('#b9d9f5', '#7c634a', 12000);
        scene.lightManager.hemisphereLight = hemiLight;

        const dirLight = new RedGPU.Light.DirectionalLight([-1, -1.6, -0.8], '#fff6e5', 60000);
        scene.lightManager.addDirectionalLight(dirLight);

        const courseGroup = buildObstacleCourse(redGPUContext);
        scene.addChild(courseGroup);

        let characterController = null;
        let characterMesh = null;
        let targetStateName = 'Idle';

        loadCharacter(redGPUContext, scene, controller, courseGroup, () => targetStateName, (ctrl, mesh) => {
            characterController = ctrl;
            characterMesh = mesh;
            renderTestPane(redGPUContext, characterController);
        });

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (!characterController || !characterMesh) return;
            characterController.update(view, time);

            controller.centerX = characterMesh.x;
            controller.centerY = characterMesh.y + 1.1;
            controller.centerZ = characterMesh.z;

            if (characterController.isRunning) targetStateName = 'Run';
            else if (characterController.isMoving) targetStateName = 'Walk';
            else targetStateName = 'Idle';
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const buildObstacleCourse = (redGPUContext) => {
    const group = new RedGPU.Display.Group3D();

    const makeBox = (w, h, d, hex, pos, rot = [0, 0, 0]) => {
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        const color = new RedGPU.Color.ColorRGB();
        color.setColorByHEX(hex);
        const linearColor = color.rgbNormalLinear;
        material.baseColorFactor = [linearColor[0], linearColor[1], linearColor[2], 1.0];
        material.roughnessFactor = 0.65;
        material.metallicFactor = 0.05;
        const mesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, w, h, d),
            material
        );
        mesh.setPosition(pos[0], pos[1], pos[2]);
        mesh.setRotation(rot[0], rot[1], rot[2]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.addChild(mesh);
        return mesh;
    };

    // 메인 바닥 (상단 y = 0)
    makeBox(36, 1, 36, '#6f7782', [0, -0.5, 0]);

    // 6단 계단 (각 0.25m, Step-Up 등반 → 2층 y = 1.5)
    for (let i = 0; i < 6; i++) {
        const h = 0.25 * (i + 1);
        makeBox(4.0, h, 0.7, '#d99b52', [0, h * 0.5, -3.5 - i * 0.7]);
    }

    // 2층 플랫폼 (상단 y = 1.5) + 연결 다리
    makeBox(6.0, 0.4, 5.0, '#5a9bd4', [0, 1.3, -10.0]);
    makeBox(6.0, 0.3, 2.4, '#4c86ba', [6.0, 1.35, -10.0]);
    makeBox(5.0, 0.4, 5.0, '#5a9bd4', [11.5, 1.3, -10.0]);

    // 25° 완만한 경사로 (오르기 가능)
    makeBox(3.6, 0.3, 5.5, '#59b377', [-5.5, 0.65, -5.8], [25, 0, 0]);

    // 60° 급경사 벽 (maxSlopeAngle 45° 초과 → 차단 & 슬라이딩)
    makeBox(3.6, 0.3, 4.0, '#d9534f', [5.5, 1.4, -4.5], [60, 0, 0]);

    // 벽 슬라이딩용 코너 벽 & 기둥
    makeBox(6.0, 3.2, 0.6, '#8d99ae', [-8.0, 1.6, 2.0]);
    makeBox(0.6, 3.2, 6.0, '#8d99ae', [-10.7, 1.6, -1.0]);
    makeBox(1.4, 3.2, 1.4, '#9b8ec4', [4.5, 1.6, 2.5]);

    // 낮은 천장 아치 (하단 y = 2.1 → 점프 시 천장 충돌 체험)
    makeBox(0.6, 2.4, 0.6, '#a8b2c1', [8.0, 1.2, 2.0]);
    makeBox(0.6, 2.4, 0.6, '#a8b2c1', [12.0, 1.2, 2.0]);
    makeBox(4.8, 0.4, 2.2, '#e07a5f', [10.0, 2.3, 2.0]);

    return group;
};

const loadCharacter = (redGPUContext, scene, controller, courseGroup, getTargetState, onReady) => {
    const MODEL_URL = 'https://threejs.org/examples/models/gltf/Soldier.glb';
    new RedGPU.GLTFLoader(
        redGPUContext,
        MODEL_URL,
        (loader) => {
            const mesh = loader.resultMesh;
            mesh.setPosition(0, 0.1, 2.0);
            mesh.setCastShadowRecursively(true);
            mesh.setReceiveShadowRecursively(true);
            scene.addChild(mesh);

            const characterController = new RedGPU.Charactor.SimpleCharacterController(
                redGPUContext,
                mesh,
                controller,
                {
                    speed: 4.5,
                    runSpeed: 8.5,
                    rotationSpeed: 10.0,
                    gravity: 22.0,
                    jumpForce: 8.5,
                    capsuleRadius: 0.35,
                    capsuleHeight: 1.8,
                    capsuleBottomOffset: 0.0,
                    maxSlopeAngle: 45,
                    stepHeight: 0.35,
                    collisionSubSteps: 4,
                    enableDebugger: true,
                }
            );
            characterController.addCollider(courseGroup);

            const clips = loader.parsingResult.animations;
            if (clips && clips.length > 0) {
                const idleClip = clips[0];
                const runClip = clips[1];
                const walkClip = clips[3] || clips[2];
                idleClip.name = 'Idle';
                walkClip.name = 'Walk';
                runClip.name = 'Run';

                const stateMachine = new RedGPU.AnimStateMachine(idleClip);
                stateMachine.addState(walkClip);
                stateMachine.addState(runClip);

                const pairs = [
                    ['Idle', 'Walk'], ['Idle', 'Run'],
                    ['Walk', 'Idle'], ['Walk', 'Run'],
                    ['Run', 'Idle'], ['Run', 'Walk'],
                ];
                for (let i = 0; i < pairs.length; i++) {
                    const [from, to] = pairs[i];
                    stateMachine.addTransition({
                        fromState: from,
                        toState: to,
                        duration: 0.2,
                        conditions: () => getTargetState() === to,
                    });
                }

                loader.stopAnimation();
                loader.playAnimation(idleClip);
                if (loader.activeAnimations.length > 0) {
                    loader.activeAnimations[0].animStateMachine = stateMachine;
                }
            }

            onReady(characterController, mesh);
        },
        RedGPUExampleHelper.loadingProgressInfoHandler
    );
};

const renderTestPane = (redGPUContext, characterController) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const stateFolder = pane.addFolder({title: 'State (WASD / Shift / Space)', expanded: true});
            stateFolder.addBinding(characterController, 'isMoving', {readonly: true, interval: 60});
            stateFolder.addBinding(characterController, 'isRunning', {readonly: true, interval: 60});
            stateFolder.addBinding(characterController, 'isGrounded', {readonly: true, interval: 60});

            const bvhFolder = pane.addFolder({title: 'BVH Capsule Collision', expanded: true});
            bvhFolder.addBinding(characterController, 'enableDebugger');
            bvhFolder.addBinding(characterController, 'capsuleRadius', {min: 0.15, max: 0.8, step: 0.05});
            bvhFolder.addBinding(characterController, 'capsuleHeight', {min: 1.0, max: 2.6, step: 0.1});
            bvhFolder.addBinding(characterController, 'maxSlopeAngle', {min: 10, max: 75, step: 1});
            bvhFolder.addBinding(characterController, 'stepHeight', {min: 0, max: 0.6, step: 0.05});
            bvhFolder.addBinding(characterController, 'collisionSubSteps', {min: 1, max: 8, step: 1});

            const moveFolder = pane.addFolder({title: 'Movement', expanded: false});
            moveFolder.addBinding(characterController, 'speed', {min: 1, max: 12, step: 0.5});
            moveFolder.addBinding(characterController, 'runSpeed', {min: 3, max: 20, step: 0.5});
            moveFolder.addBinding(characterController, 'jumpForce', {min: 2, max: 16, step: 0.5});
            moveFolder.addBinding(characterController, 'gravity', {min: 5, max: 40, step: 1});
        }
    });
};
