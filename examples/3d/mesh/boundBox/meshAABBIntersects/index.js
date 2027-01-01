import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Mesh AABB Intersects 예제
 * [EN] Mesh AABB Intersects example
 *
 * [KO] boundingAABB.intersects()로 두 메시 간 AABB(Axis-Aligned Bounding Box) 충돌을 실시간으로 감지합니다.
 * [EN] Detects AABB (Axis-Aligned Bounding Box) collision between two meshes in real-time via boundingAABB.intersects().
 */

const COLOR_FIXED = '#86efac';
const COLOR_MOVING = '#93c5fd';
const COLOR_HIT = '#fb923c';

const PBR_FIXED = [0.28, 0.78, 0.48, 1.0];
const PBR_MOVING = [0.24, 0.64, 0.96, 1.0];
const PBR_HIT = [0.96, 0.34, 0.22, 1.0];

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 1.8;
        controller.distance = 14;
        controller.tilt = -24;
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

        const fixedMesh = createTestMesh(redGPUContext, scene, 2.6, PBR_FIXED, -2.0, 1.5);
        const movingMesh = createTestMesh(redGPUContext, scene, 2.0, PBR_MOVING, 2.4, 1.5);

        createLabel(redGPUContext, scene, 'Fixed Mesh', COLOR_FIXED, -2.0, 3.6, 0, 0.40);
        const movingLabel = createLabel(redGPUContext, scene, 'Moving Mesh', COLOR_MOVING, 2.4, 3.6, 0, 0.40);

        const statusLabel = createLabel(redGPUContext, scene, 'AABB: No Intersection', '#e2e8f0', 0, 5.1, 0, 0.62);

        const state = {autoMove: true};
        let wasIntersecting = false;
        let elapsed = 0;
        let lastTime = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min((time - lastTime) * 0.001, 0.05) : 0;
            lastTime = time;

            if (state.autoMove) {
                elapsed += deltaTime;
                const step = 34 * deltaTime;
                movingMesh.rotationX = (movingMesh.rotationX + step) % 360;
                movingMesh.rotationY = (movingMesh.rotationY + step) % 360;
                movingMesh.rotationZ = (movingMesh.rotationZ + step * 0.6) % 360;
                movingMesh.x = Math.sin(elapsed * 1.1) * 4.8;
                movingMesh.z = Math.cos(elapsed * 1.1) * 2.6;
            }
            movingLabel.setPosition(movingMesh.x, movingMesh.y + 2.2, movingMesh.z);

            // [KO] 월드 공간 AABB 간 교차 판정 (상태가 바뀔 때만 시각 피드백 갱신)
            // [EN] Test world-space AABB intersection (update visual feedback only on state change)
            const isIntersecting = fixedMesh.boundingAABB.intersects(movingMesh.boundingAABB);
            if (isIntersecting !== wasIntersecting) {
                wasIntersecting = isIntersecting;
                statusLabel.text = isIntersecting ? 'AABB: INTERSECTION!' : 'AABB: No Intersection';
                statusLabel.color = isIntersecting ? COLOR_HIT : '#e2e8f0';
                fixedMesh.material.baseColorFactor = isIntersecting ? PBR_HIT : PBR_FIXED;
                movingMesh.material.baseColorFactor = isIntersecting ? PBR_HIT : PBR_MOVING;
            }
        });

        renderTestPane(redGPUContext, movingMesh, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createLabel = (redGPUContext, scene, text, color, x, y, z, worldSize) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext, text);
    label.useBillboard = true;
    label.setPosition(x, y, z);
    label.color = color;
    label.background = 'transparent';
    label.fontSize = 30;
    label.worldSize = worldSize;
    scene.addChild(label);
    return label;
};

const createTestMesh = (redGPUContext, scene, size, pbrColor, x, y) => {
    const material = new RedGPU.Material.PBRMaterial(redGPUContext);
    material.baseColorFactor = pbrColor;
    material.metallicFactor = 0.58;
    material.roughnessFactor = 0.25;

    const mesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, size, size, size),
        material
    );
    mesh.setPosition(x, y, 0);
    mesh.enableDebugger = true;
    mesh.drawDebugger.debugMode = 'AABB';
    scene.addChild(mesh);

    return mesh;
};

const renderTestPane = (redGPUContext, movingMesh, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(state, 'autoMove');

            const movingFolder = pane.addFolder({title: 'Moving Mesh', expanded: true});
            movingFolder.addBinding(movingMesh, 'x', {min: -8, max: 8, step: 0.1});
            movingFolder.addBinding(movingMesh, 'y', {min: 0.5, max: 6, step: 0.1});
            movingFolder.addBinding(movingMesh, 'z', {min: -6, max: 6, step: 0.1});
            movingFolder.addBinding(movingMesh, 'rotationY', {min: 0, max: 360, step: 1});

            pane.addButton({title: 'Reset'}).on('click', () => {
                state.autoMove = true;
                movingMesh.setPosition(2.4, 1.5, 0);
                movingMesh.setRotation(0, 0, 0);
                pane.refresh();
            });
        }
    });
};
