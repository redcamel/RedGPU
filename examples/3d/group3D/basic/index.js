import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Group3D Basic 예제
 * [EN] Group3D Basic example
 *
 * [KO] Group3D로 3D 객체를 묶고, 계층 구조(Group3D → Mesh → Mesh)를 따라 변환이 전파되는 과정을 시연합니다.
 * [EN] Demonstrates grouping 3D objects with Group3D and transform propagation through the hierarchy (Group3D → Mesh → Mesh).
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1.6;
        controller.distance = 14.5;
        controller.pan = 22;
        controller.tilt = -26;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/field.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.88;
        view.grid = true;
        redGPUContext.addView(view);

        const light = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(light);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const createMat = (color, metallic = 0.65, roughness = 0.24) => {
            const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
            mat.baseColorFactor = color;
            mat.metallicFactor = metallic;
            mat.roughnessFactor = roughness;
            return mat;
        };

        const addLabel = (target, text, y) => {
            const label = new RedGPU.Display.TextField3D(redGPUContext, text);
            label.useBillboard = true;
            label.setPosition(0, y, 0);
            label.color = '#e2e8f0';
            label.background = 'transparent';
            label.fontSize = 26;
            label.worldSize = 0.42;
            target.addChild(label);
        };

        // [KO] Root Group3D: 4종의 이종 프리미티브를 하나의 변환 그룹으로 묶어 일괄 제어
        // [EN] Root Group3D: groups 4 distinct primitives under one transform container
        const rootGroup = new RedGPU.Display.Group3D('RootGroup3D');
        rootGroup.y = 1.6;
        scene.addChild(rootGroup);

        const hub = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.55, 24, 24),
            createMat([0.86, 0.88, 0.92, 1.0], 0.85, 0.18)
        );
        rootGroup.addChild(hub);

        const rootItems = [
            {geo: new RedGPU.Primitive.Box(redGPUContext, 1.2, 1.2, 1.2), color: [0.22, 0.56, 0.92, 1.0], x: 2.3, z: 0},
            {
                geo: new RedGPU.Primitive.Sphere(redGPUContext, 0.72, 24, 24),
                color: [0.94, 0.36, 0.32, 1.0],
                x: -2.3,
                z: 0
            },
            {
                geo: new RedGPU.Primitive.Cylinder(redGPUContext, 0.52, 0.52, 1.3, 24),
                color: [0.24, 0.80, 0.54, 1.0],
                x: 0,
                z: 2.3
            },
            {
                geo: new RedGPU.Primitive.Torus(redGPUContext, 0.58, 0.22, 20, 32),
                color: [0.94, 0.74, 0.28, 1.0],
                x: 0,
                z: -2.3
            },
        ];
        rootItems.forEach(({geo, color, x, z}) => {
            const mesh = new RedGPU.Display.Mesh(redGPUContext, geo, createMat(color));
            mesh.setPosition(x, 0, z);
            rootGroup.addChild(mesh);
        });
        addLabel(rootGroup, 'Root Group3D', 2.0);

        // [KO] Sub Group3D: Root Group3D의 하위 그룹 (상위 그룹의 변환을 상속하며 독립 회전)
        // [EN] Sub Group3D: nested child group inheriting Root Group3D transforms with independent rotation
        const subGroup = new RedGPU.Display.Group3D('SubGroup3D');
        subGroup.setPosition(5.2, 0.4, 0);
        rootGroup.addChild(subGroup);

        const subA = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.75, 0.75, 0.75),
            createMat([0.62, 0.46, 0.94, 1.0])
        );
        subA.setPosition(-0.8, 0, 0);
        subGroup.addChild(subA);

        const subB = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.45, 24, 24),
            createMat([0.24, 0.82, 0.88, 1.0])
        );
        subB.setPosition(0.8, 0, 0);
        subGroup.addChild(subB);
        addLabel(subGroup, 'Sub Group3D', 1.45);

        const state = {autoRotate: true};
        let lastTime = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min((time - lastTime) * 0.001, 0.05) : 0;
            lastTime = time;
            if (state.autoRotate) {
                rootGroup.rotationY = (rootGroup.rotationY + 24 * deltaTime) % 360;
                subGroup.rotationY = (subGroup.rotationY + 72 * deltaTime) % 360;
            }
        });

        renderTestPane(redGPUContext, rootGroup, subGroup, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, rootGroup, subGroup, state) => {
    const addTransformControls = (folder, target) => {
        const positionFolder = folder.addFolder({title: 'Position', expanded: false});
        positionFolder.addBinding(target, 'x', {min: -6, max: 6, step: 0.1});
        positionFolder.addBinding(target, 'y', {min: -4, max: 6, step: 0.1});
        positionFolder.addBinding(target, 'z', {min: -6, max: 6, step: 0.1});

        const rotationFolder = folder.addFolder({title: 'Rotation', expanded: true});
        rotationFolder.addBinding(target, 'rotationX', {min: 0, max: 360, step: 1});
        rotationFolder.addBinding(target, 'rotationY', {min: 0, max: 360, step: 1});
        rotationFolder.addBinding(target, 'rotationZ', {min: 0, max: 360, step: 1});

        const scaleFolder = folder.addFolder({title: 'Scale', expanded: false});
        scaleFolder.addBinding(target, 'scaleX', {min: 0.2, max: 2.5, step: 0.1});
        scaleFolder.addBinding(target, 'scaleY', {min: 0.2, max: 2.5, step: 0.1});
        scaleFolder.addBinding(target, 'scaleZ', {min: 0.2, max: 2.5, step: 0.1});
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(state, 'autoRotate');
            addTransformControls(pane.addFolder({title: 'Root Group3D', expanded: true}), rootGroup);
            addTransformControls(pane.addFolder({title: 'Sub Group3D', expanded: false}), subGroup);

            pane.addButton({title: 'Reset'}).on('click', () => {
                state.autoRotate = true;
                rootGroup.setPosition(0, 1.6, 0);
                rootGroup.setRotation(0, 0, 0);
                rootGroup.setScale(1, 1, 1);
                subGroup.setPosition(5.2, 0.4, 0);
                subGroup.setRotation(0, 0, 0);
                subGroup.setScale(1, 1, 1);
                pane.refresh();
            });
        }
    });
};
