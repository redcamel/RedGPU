import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Mesh Pivot 예제
 * [EN] Mesh Pivot example
 *
 * [KO] 피벗(pivotX/Y/Z)으로 메시의 회전 중심을 변경하고, 부모-자식 계층에서의 동작을 시연합니다.
 * [EN] Demonstrates changing a mesh's rotation center via pivot (pivotX/Y/Z) within a parent-child hierarchy.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1.2;
        controller.distance = 12.5;
        controller.pan = 26;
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

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const addLabel = (target, text, y) => {
            const label = new RedGPU.Display.TextField3D(redGPUContext);
            label.setPosition(0, y, 0);
            label.text = text;
            label.color = '#e2e8f0';
            label.background = 'transparent';
            label.fontSize = 26;
            label.worldSize = 0.40;
            label.useBillboard = true;
            target.addChild(label);
        };

        // [KO] 모서리 피벗(pivotX = -1.2)을 적용한 부모 메시 생성
        // [EN] Create parent mesh with an edge pivot (pivotX = -1.2)
        const parentMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        parentMaterial.baseColorFactor = [0.20, 0.50, 0.88, 1.0];
        parentMaterial.metallicFactor = 0.6;
        parentMaterial.roughnessFactor = 0.22;
        const parentMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2.4, 2.4, 2.4),
            parentMaterial
        );
        parentMesh.y = 1.2;
        parentMesh.pivotX = -1.2;
        addLabel(parentMesh, 'Parent', 1.75);
        scene.addChild(parentMesh);

        // [KO] 오프셋 피벗(pivotX = -0.8)을 적용한 자식 메시 생성
        // [EN] Create child mesh with an offset pivot (pivotX = -0.8)
        const childMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        childMaterial.baseColorFactor = [0.92, 0.42, 0.26, 1.0];
        childMaterial.metallicFactor = 0.55;
        childMaterial.roughnessFactor = 0.24;
        const childMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 1.2, 1.2, 1.2),
            childMaterial
        );
        childMesh.setPosition(3.2, 0.6, 0);
        childMesh.pivotX = -0.8;
        addLabel(childMesh, 'Child', 1.15);
        parentMesh.addChild(childMesh);

        const parentPivotMarker = createPivotMarker(redGPUContext, parentMesh);
        const childPivotMarker = createPivotMarker(redGPUContext, childMesh);

        const animationConfig = {
            isParentRotating: true,
            isChildRotating: true,
            rotationSpeed: 40
        };
        let lastTime = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min((time - lastTime) * 0.001, 0.05) : 0;
            lastTime = time;

            if (animationConfig.isParentRotating) {
                parentMesh.rotationY = (parentMesh.rotationY + animationConfig.rotationSpeed * deltaTime) % 360;
            }
            if (animationConfig.isChildRotating) {
                childMesh.rotationY = (childMesh.rotationY + animationConfig.rotationSpeed * 2 * deltaTime) % 360;
            }

            // [KO] 마커를 현재 피벗 위치에 동기화하여 회전 중심을 시각화
            // [EN] Sync markers to the current pivot to visualize the rotation center
            parentPivotMarker.setPosition(parentMesh.pivotX, parentMesh.pivotY, parentMesh.pivotZ);
            childPivotMarker.setPosition(childMesh.pivotX, childMesh.pivotY, childMesh.pivotZ);
        });

        renderTestPane(redGPUContext, parentMesh, childMesh, animationConfig);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createPivotMarker = (redGPUContext, targetMesh) => {
    const marker = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.18, 16, 16),
        new RedGPU.Material.ColorMaterial(redGPUContext, '#38bdf8')
    );
    marker.depthStencilState.depthCompare = RedGPU.GPU_COMPARE_FUNCTION.ALWAYS;
    targetMesh.addChild(marker);
    return marker;
};

const renderTestPane = (redGPUContext, parentMesh, childMesh, animationConfig) => {
    const addPivotControls = (folder, mesh, rotatingKey) => {
        folder.addBinding(animationConfig, rotatingKey);
        folder.addBinding(mesh, 'pivotX', {min: -2.5, max: 2.5, step: 0.1});
        folder.addBinding(mesh, 'pivotY', {min: -2.5, max: 2.5, step: 0.1});
        folder.addBinding(mesh, 'pivotZ', {min: -2.5, max: 2.5, step: 0.1});
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(animationConfig, 'rotationSpeed', {min: 0, max: 180, step: 1});
            addPivotControls(pane.addFolder({title: 'Parent Pivot', expanded: true}), parentMesh, 'isParentRotating');
            addPivotControls(pane.addFolder({title: 'Child Pivot', expanded: true}), childMesh, 'isChildRotating');

            pane.addButton({title: 'Reset'}).on('click', () => {
                animationConfig.isParentRotating = true;
                animationConfig.isChildRotating = true;
                animationConfig.rotationSpeed = 40;
                parentMesh.setRotation(0, 0, 0);
                parentMesh.pivotX = -1.2;
                parentMesh.pivotY = 0;
                parentMesh.pivotZ = 0;
                childMesh.setRotation(0, 0, 0);
                childMesh.pivotX = -0.8;
                childMesh.pivotY = 0;
                childMesh.pivotZ = 0;
                pane.refresh();
            });
        }
    });
};
