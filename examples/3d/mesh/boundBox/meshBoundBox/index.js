import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Mesh Bounding Box 예제
 * [EN] Mesh Bounding Box example
 *
 * [KO] drawDebugger.debugMode로 메시의 바운딩 박스(OBB, AABB, BOTH)와 계층 구조의 결합 바운딩 박스(COMBINED_AABB)를 시각화합니다.
 * [EN] Visualizes mesh bounding boxes (OBB, AABB, BOTH) and hierarchy-combined bounds (COMBINED_AABB) via drawDebugger.debugMode.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1.6;
        controller.distance = 17.5;
        controller.tilt = -22;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/cowboy_town_saloon_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.88;
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 4가지 바운딩 박스 디버그 모드(OBB / AABB / BOTH / COMBINED_AABB)를 1열 비교 배치
        // [EN] Arrange all 4 bounding box debug modes (OBB / AABB / BOTH / COMBINED_AABB) in a single row
        const rowMeshes = createBoundingTestRow(redGPUContext, scene);
        const {parentMesh, childMesh} = createCombinedBoundingTest(redGPUContext, scene, 7.2);
        const rotatingMeshes = [...rowMeshes, parentMesh];

        const state = {autoRotate: true};
        let lastTime = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min((time - lastTime) * 0.001, 0.05) : 0;
            lastTime = time;

            if (state.autoRotate) {
                // [KO] 회전에 따라 OBB는 메시와 함께 회전하고, AABB는 축 정렬을 유지한 채 크기가 변함
                // [EN] As meshes rotate, OBB rotates with the mesh while AABB stays axis-aligned and resizes
                const step = 28 * deltaTime;
                for (let i = 0, len = rotatingMeshes.length; i < len; i++) {
                    const mesh = rotatingMeshes[i];
                    mesh.rotationX = (mesh.rotationX + step) % 360;
                    mesh.rotationY = (mesh.rotationY + step) % 360;
                    mesh.rotationZ = (mesh.rotationZ + step * 0.5) % 360;
                }
                childMesh.rotationY = (childMesh.rotationY + 90 * deltaTime) % 360;
            }
        });

        renderTestPane(redGPUContext, rotatingMeshes, childMesh, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSampleMesh = (redGPUContext, geometry, baseColorFactor = [0.68, 0.54, 0.94, 1.0]) => {
    const material = new RedGPU.Material.PBRMaterial(redGPUContext);
    material.baseColorFactor = baseColorFactor;
    material.metallicFactor = 0.6;
    material.roughnessFactor = 0.25;
    return new RedGPU.Display.Mesh(redGPUContext, geometry, material);
};

const createLabel = (redGPUContext, scene, text, x, y, z) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext, text);
    label.useBillboard = true;
    label.setPosition(x, y, z);
    label.fontSize = 28;
    label.worldSize = 0.48;
    label.color = '#e2e8f0';
    label.background = 'transparent';
    scene.addChild(label);
};

const createBoundingTestRow = (redGPUContext, scene) => {
    const barGeometry = new RedGPU.Primitive.Box(redGPUContext, 2.4, 1.0, 1.0);
    const items = [
        {x: -7.2, debugMode: 'OBB', text: 'OBB', color: [0.24, 0.66, 0.94, 1.0]},
        {x: -2.4, debugMode: 'AABB', text: 'AABB', color: [0.28, 0.80, 0.56, 1.0]},
        {x: 2.4, debugMode: 'BOTH', text: 'BOTH', color: [0.76, 0.52, 0.94, 1.0]},
    ];

    return items.map(({x, debugMode, text, color}) => {
        const mesh = createSampleMesh(redGPUContext, barGeometry, color);
        mesh.setPosition(x, 2.0, 0);
        mesh.setRotation(25, 35, 15);
        mesh.enableDebugger = true;
        mesh.drawDebugger.debugMode = debugMode;
        scene.addChild(mesh);

        createLabel(redGPUContext, scene, text, x, 4.3, 0);
        return mesh;
    });
};

const createCombinedBoundingTest = (redGPUContext, scene, xOffset) => {
    const parentMesh = createSampleMesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 1.6, 1.6, 1.6),
        [0.94, 0.58, 0.24, 1.0]
    );
    parentMesh.setPosition(xOffset, 2.0, 0);
    scene.addChild(parentMesh);

    const childMesh = createSampleMesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.55, 24, 24),
        [0.94, 0.30, 0.30, 1.0]
    );
    childMesh.x = 1.9;
    parentMesh.addChild(childMesh);

    // [KO] COMBINED_AABB: 부모와 모든 자식을 감싸는 통합 AABB 표시
    // [EN] COMBINED_AABB: shows a single AABB enclosing the parent and all of its children
    parentMesh.enableDebugger = true;
    parentMesh.drawDebugger.debugMode = 'COMBINED_AABB';

    createLabel(redGPUContext, scene, 'COMBINED_AABB', xOffset, 4.3, 0);
    return {parentMesh, childMesh};
};

const renderTestPane = (redGPUContext, rotatingMeshes, childMesh, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(state, 'autoRotate');
            pane.addButton({title: 'Reset'}).on('click', () => {
                state.autoRotate = true;
                rotatingMeshes.forEach((mesh, i) => {
                    if (i < 3) mesh.setRotation(25, 35, 15);
                    else mesh.setRotation(0, 0, 0);
                });
                childMesh.setRotation(0, 0, 0);
                pane.refresh();
            });
        }
    });
};
