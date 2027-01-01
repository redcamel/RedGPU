import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] FollowController 예제
 * [EN] FollowController example
 *
 * [KO] 지정된 타겟 메시(Mesh)의 이동과 회전을 부드럽게 추적하는 3인칭 시점 카메라 컨트롤러(FollowController)의 사용법을 시연합니다.
 * [EN] Demonstrates how to use FollowController, a third-person camera controller that smoothly tracks the movement and rotation of a specified target Mesh.
 */

const container = document.createElement('div');
document.body.appendChild(container);

const canvas = document.createElement('canvas');
container.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        // [KO] 진행 방향(-Z)이 명확한 비행체 타겟 및 자식 편대 드론 구성
        // [EN] Build a directional craft target (-Z forward) and a child wingman drone
        const targetMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        targetMaterial.baseColorFactor = [0.94, 0.28, 0.28, 1.0];
        targetMaterial.metallicFactor = 0.78;
        targetMaterial.roughnessFactor = 0.22;

        const wingMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        wingMaterial.baseColorFactor = [0.88, 0.90, 0.94, 1.0];
        wingMaterial.metallicFactor = 0.7;
        wingMaterial.roughnessFactor = 0.25;

        const targetMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 1.1, 0.5, 2.0),
            targetMaterial
        );

        const noseMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Cylinder(redGPUContext, 0.04, 0.42, 0.85, 16),
            wingMaterial
        );
        noseMesh.z = -1.4;
        noseMesh.rotationX = -90;
        targetMesh.addChild(noseMesh);

        const wingMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 3.0, 0.12, 0.65),
            wingMaterial
        );
        wingMesh.z = 0.1;
        targetMesh.addChild(wingMesh);

        const targetMaterial2 = new RedGPU.Material.PBRMaterial(redGPUContext);
        targetMaterial2.baseColorFactor = [0.22, 0.86, 0.48, 1.0];
        targetMaterial2.metallicFactor = 0.78;
        targetMaterial2.roughnessFactor = 0.22;

        const targetMesh2 = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.9, 0.4, 1.4),
            targetMaterial2
        );
        targetMesh2.z = -3.2;
        targetMesh2.y = 0.5;
        targetMesh.addChild(targetMesh2);

        const controller = new RedGPU.Camera.FollowController(redGPUContext, targetMesh);
        controller.distance = 10;
        controller.height = 3.5;

        const controller2 = new RedGPU.Camera.FollowController(redGPUContext, targetMesh2);
        controller2.distance = 7;
        controller2.height = 2.5;

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.88;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);
        scene.addChild(targetMesh);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.axis = true;
        view.grid = true;
        view.ibl = ibl;
        view.skybox = skybox;
        redGPUContext.addView(view);

        const view2 = new RedGPU.Display.View3D(redGPUContext, scene, controller2);
        view2.axis = true;
        view2.grid = true;
        view2.ibl = ibl;
        view2.skybox = skybox;
        redGPUContext.addView(view2);

        const updateLayout = () => {
            const isPortrait = window.innerWidth < window.innerHeight;
            if (isPortrait) {
                view.setSize('100%', '50%');
                view.setPosition(0, 0);
                view2.setSize('100%', '50%');
                view2.setPosition(0, '50%');
            } else {
                view.setSize('50%', '100%');
                view.setPosition(0, 0);
                view2.setSize('50%', '100%');
                view2.setPosition('50%', 0);
            }
        };
        updateLayout();
        redGPUContext.onResize = updateLayout;

        createSampleMeshes(redGPUContext, scene);

        const orbitRadius = 20;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const angle = time * 0.0005;
            const nextAngle = angle + 0.08;

            const x = Math.sin(angle) * orbitRadius;
            const z = Math.cos(angle) * orbitRadius;
            const y = 6 + Math.sin(angle * 2) * 3;
            targetMesh.setPosition(x, y, z);

            const nextX = Math.sin(nextAngle) * orbitRadius;
            const nextZ = Math.cos(nextAngle) * orbitRadius;
            const nextY = 6 + Math.sin(nextAngle * 2) * 3;
            targetMesh.lookAt(nextX, nextY, nextZ);
        });

        renderTestPane(redGPUContext, controller, container);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSampleMeshes = (redGPUContext, scene) => {
    // [KO] 원형 비행 궤도를 따라 12개의 게이트 링 및 중앙 랜드마크 배치
    // [EN] Place 12 gate rings along the circular flight path and a central landmark
    const palette = [
        [0.92, 0.34, 0.34, 1.0],
        [0.96, 0.62, 0.24, 1.0],
        [0.24, 0.66, 0.94, 1.0],
        [0.28, 0.78, 0.56, 1.0],
        [0.54, 0.44, 0.94, 1.0]
    ];

    const gateMaterials = palette.map((color) => {
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = color;
        material.metallicFactor = 0.8;
        material.roughnessFactor = 0.22;
        return material;
    });

    const pylonMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    pylonMaterial.baseColorFactor = [0.24, 0.28, 0.36, 1.0];
    pylonMaterial.metallicFactor = 0.55;
    pylonMaterial.roughnessFactor = 0.38;

    const corePylon = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Cylinder(redGPUContext, 1.6, 2.4, 8, 24),
        pylonMaterial
    );
    corePylon.y = 4;
    scene.addChild(corePylon);

    const coreSphere = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 2.2, 32, 32),
        gateMaterials[2]
    );
    coreSphere.y = 10;
    scene.addChild(coreSphere);

    const gateGeometry = new RedGPU.Primitive.Torus(redGPUContext, 4.2, 0.28, 18, 42);
    const pylonGeometry = new RedGPU.Primitive.Box(redGPUContext, 0.8, 1, 0.8);
    const gateCount = 12;
    const orbitRadius = 20;

    for (let i = 0; i < gateCount; i++) {
        const angle = (i / gateCount) * Math.PI * 2;
        const x = Math.sin(angle) * orbitRadius;
        const z = Math.cos(angle) * orbitRadius;
        const y = 6 + Math.sin(angle * 2) * 3;

        const gateHolder = new RedGPU.Display.Mesh(redGPUContext);
        gateHolder.setPosition(x, y, z);
        gateHolder.lookAt(
            Math.sin(angle + 0.1) * orbitRadius,
            y,
            Math.cos(angle + 0.1) * orbitRadius
        );

        const gate = new RedGPU.Display.Mesh(redGPUContext, gateGeometry, gateMaterials[i % gateMaterials.length]);
        gate.rotationX = 90;
        gateHolder.addChild(gate);
        scene.addChild(gateHolder);

        const pylonHeight = Math.max(0.5, y - 4.2);
        const pylon = new RedGPU.Display.Mesh(redGPUContext, pylonGeometry, pylonMaterial);
        pylon.scaleY = pylonHeight;
        pylon.setPosition(x, pylonHeight * 0.5, z);
        scene.addChild(pylon);
    }
};

const renderTestPane = (redGPUContext, controller, container) => {
    new RedGPUExampleHelper(redGPUContext, {
        compareLabel: {
            normalTitle: 'Follow TargetMesh (Controllable)',
            title: 'Follow Child TargetMesh2 (Default)',
            targetContainer: container
        },
        gui: (pane) => {
            const distanceFolder = pane.addFolder({title: 'Distance & Height', expanded: true});
            distanceFolder.addBinding(controller, 'distance', {min: 1, max: 50, step: 0.5});
            distanceFolder.addBinding(controller, 'distanceInterpolation', {min: 0.01, max: 0.3, step: 0.01});
            distanceFolder.addBinding(controller, 'height', {min: -10, max: 20, step: 0.5});
            distanceFolder.addBinding(controller, 'heightInterpolation', {min: 0.01, max: 0.3, step: 0.01});
            distanceFolder.addBinding(controller, 'interpolation', {min: 0.01, max: 0.3, step: 0.01});

            const rotationFolder = pane.addFolder({title: 'Rotation', expanded: true});
            rotationFolder.addBinding(controller, 'pan', {min: -180, max: 180, step: 1});
            rotationFolder.addBinding(controller, 'panInterpolation', {min: 0.01, max: 0.3, step: 0.01});
            rotationFolder.addBinding(controller, 'tilt', {min: -89, max: 89, step: 1});
            rotationFolder.addBinding(controller, 'tiltInterpolation', {min: 0.01, max: 0.3, step: 0.01});
            rotationFolder.addBinding(controller, 'followTargetRotation');

            const offsetFolder = pane.addFolder({title: 'Target Offset', expanded: false});
            offsetFolder.addBinding(controller, 'targetOffsetX', {min: -5, max: 5, step: 0.1});
            offsetFolder.addBinding(controller, 'targetOffsetY', {min: -5, max: 5, step: 0.1});
            offsetFolder.addBinding(controller, 'targetOffsetZ', {min: -5, max: 5, step: 0.1});
            offsetFolder.addButton({title: 'Reset Offset'}).on('click', () => {
                controller.setTargetOffset(0, 0, 0);
                pane.refresh();
            });

            const presetFolder = pane.addFolder({title: 'Presets', expanded: true});
            presetFolder.addButton({title: 'Reset All Delays'}).on('click', () => {
                controller.interpolation = 0.02;
                controller.distanceInterpolation = 0.02;
                controller.heightInterpolation = 0.02;
                controller.panInterpolation = 0.02;
                controller.tiltInterpolation = 0.02;
                pane.refresh();
            });

            presetFolder.addButton({title: 'Behind View'}).on('click', () => {
                controller.distance = 10;
                controller.height = 3.5;
                controller.pan = 0;
                controller.tilt = 15;
                controller.setTargetOffset(0, 0, 0);
                pane.refresh();
            });

            presetFolder.addButton({title: 'Top View'}).on('click', () => {
                controller.distance = 20;
                controller.height = 20;
                controller.pan = 0;
                controller.tilt = 60;
                controller.setTargetOffset(0, 0, 0);
                pane.refresh();
            });

            presetFolder.addButton({title: 'Side View'}).on('click', () => {
                controller.distance = 15;
                controller.height = 5;
                controller.pan = 90;
                controller.tilt = 10;
                controller.setTargetOffset(0, 0, 0);
                pane.refresh();
            });
        }
    });
};

