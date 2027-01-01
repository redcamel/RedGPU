import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Mesh Hierarchy 예제
 * [EN] Mesh Hierarchy example
 *
 * [KO] 메시 간 부모-자식 계층 구조와 변환(위치·회전·크기) 상속을 시연합니다.
 * [EN] Demonstrates parent-child mesh hierarchy and transform (position, rotation, scale) inheritance.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1.2;
        controller.distance = 13.5;
        controller.pan = 25;
        controller.tilt = -26;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.88;
        view.axis = true;
        view.grid = true;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const armMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        armMaterial.baseColorFactor = [0.76, 0.80, 0.86, 1.0];
        armMaterial.metallicFactor = 0.7;
        armMaterial.roughnessFactor = 0.28;

        const addLabel = (target, text, y) => {
            const label = new RedGPU.Display.TextField3D(redGPUContext);
            label.setPosition(0, y, 0);
            label.text = text;
            label.color = '#e2e8f0';
            label.background = 'transparent';
            label.fontSize = 26;
            label.worldSize = 0.42;
            label.useBillboard = true;
            target.addChild(label);
        };

        // [KO] 1단계: 부모 메시 (그리드 위에 배치)
        // [EN] Level 1: Parent mesh placed on the grid
        const parentMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        parentMaterial.baseColorFactor = [0.20, 0.50, 0.88, 1.0];
        parentMaterial.metallicFactor = 0.6;
        parentMaterial.roughnessFactor = 0.22;
        const parentMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2.2, 2.2, 2.2),
            parentMaterial
        );
        parentMesh.y = 1.1;
        addLabel(parentMesh, 'Parent', 1.65);
        scene.addChild(parentMesh);

        const parentArm = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.14, 0.14, 1),
            armMaterial
        );
        parentMesh.addChild(parentArm);

        // [KO] 2단계: 자식 메시 - 부모의 로컬 좌표계 기준이며 부모의 변환을 상속
        // [EN] Level 2: Child mesh in parent's local space, inheriting parent transforms
        const childMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        childMaterial.baseColorFactor = [0.92, 0.52, 0.24, 1.0];
        childMaterial.metallicFactor = 0.55;
        childMaterial.roughnessFactor = 0.24;
        const childMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 1.4, 1.4, 1.4),
            childMaterial
        );
        childMesh.setPosition(3.6, 0, 0);
        addLabel(childMesh, 'Child', 1.25);
        parentMesh.addChild(childMesh);

        const childArm = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.1, 0.1, 1),
            armMaterial
        );
        childMesh.addChild(childArm);

        // [KO] 3단계: 손자 메시 - 부모와 자식의 변환을 연쇄적으로 상속
        // [EN] Level 3: GrandChild mesh inheriting chained transforms from parent and child
        const grandChildMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        grandChildMaterial.baseColorFactor = [0.22, 0.82, 0.52, 1.0];
        grandChildMaterial.metallicFactor = 0.65;
        grandChildMaterial.roughnessFactor = 0.2;
        const grandChildMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.62, 24, 24),
            grandChildMaterial
        );
        grandChildMesh.setPosition(2.4, 0, 0);
        addLabel(grandChildMesh, 'GrandChild', 1.05);
        childMesh.addChild(grandChildMesh);

        const updateArm = (arm, child) => {
            const dx = child.x;
            const dy = child.y;
            const dz = child.z;
            const len = Math.hypot(dx, dy, dz);
            if (len < 0.001) {
                arm.setScale(0, 0, 0);
                return;
            }
            arm.setPosition(dx * 0.5, dy * 0.5, dz * 0.5);
            arm.setScale(1, 1, len);
            if (Math.abs(dx) < 0.0001 && Math.abs(dz) < 0.0001) {
                arm.setRotation(90, 0, 0);
            } else {
                arm.lookAt(dx, dy, dz);
            }
        };
        updateArm(parentArm, childMesh);
        updateArm(childArm, grandChildMesh);

        const state = {autoRotate: true};
        let lastTime = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min((time - lastTime) * 0.001, 0.05) : 0;
            lastTime = time;
            if (state.autoRotate) {
                parentMesh.rotationY = (parentMesh.rotationY + 24 * deltaTime) % 360;
                childMesh.rotationY = (childMesh.rotationY + 56 * deltaTime) % 360;
                grandChildMesh.rotationY = (grandChildMesh.rotationY + 90 * deltaTime) % 360;
            }
            updateArm(parentArm, childMesh);
            updateArm(childArm, grandChildMesh);
        });

        renderTestPane(redGPUContext, parentMesh, childMesh, grandChildMesh, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, parentMesh, childMesh, grandChildMesh, state) => {
    const addTransformControls = (folder, mesh) => {
        const positionFolder = folder.addFolder({title: 'Position', expanded: false});
        positionFolder.addBinding(mesh, 'x', {min: -10, max: 10, step: 0.1});
        positionFolder.addBinding(mesh, 'y', {min: -10, max: 10, step: 0.1});
        positionFolder.addBinding(mesh, 'z', {min: -10, max: 10, step: 0.1});

        const rotationFolder = folder.addFolder({title: 'Rotation', expanded: true});
        rotationFolder.addBinding(mesh, 'rotationX', {min: 0, max: 360, step: 0.1});
        rotationFolder.addBinding(mesh, 'rotationY', {min: 0, max: 360, step: 0.1});
        rotationFolder.addBinding(mesh, 'rotationZ', {min: 0, max: 360, step: 0.1});

        const scaleFolder = folder.addFolder({title: 'Scale', expanded: false});
        scaleFolder.addBinding(mesh, 'scaleX', {min: 0.1, max: 3, step: 0.1});
        scaleFolder.addBinding(mesh, 'scaleY', {min: 0.1, max: 3, step: 0.1});
        scaleFolder.addBinding(mesh, 'scaleZ', {min: 0.1, max: 3, step: 0.1});
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(state, 'autoRotate');

            addTransformControls(pane.addFolder({title: 'Parent Mesh', expanded: true}), parentMesh);
            addTransformControls(pane.addFolder({title: 'Child Mesh', expanded: false}), childMesh);
            addTransformControls(pane.addFolder({title: 'GrandChild Mesh', expanded: false}), grandChildMesh);

            pane.addButton({title: 'Reset'}).on('click', () => {
                state.autoRotate = true;
                parentMesh.setPosition(0, 1.1, 0);
                parentMesh.setRotation(0, 0, 0);
                parentMesh.setScale(1, 1, 1);
                childMesh.setPosition(3.6, 0, 0);
                childMesh.setRotation(0, 0, 0);
                childMesh.setScale(1, 1, 1);
                grandChildMesh.setPosition(2.4, 0, 0);
                grandChildMesh.setRotation(0, 0, 0);
                grandChildMesh.setScale(1, 1, 1);
                pane.refresh();
            });
        }
    });
};
