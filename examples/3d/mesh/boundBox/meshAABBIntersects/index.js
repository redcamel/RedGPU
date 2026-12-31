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
        controller.distance = 15;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/pisa.hdr', 38000);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 1.0;
        redGPUContext.addView(view);

        const fixedMesh = createTestMesh(redGPUContext, scene, 3, PBR_FIXED, COLOR_FIXED, -2, 'Fixed Mesh', 2.5);
        const movingMesh = createTestMesh(redGPUContext, scene, 2, PBR_MOVING, COLOR_MOVING, 2, 'Moving Mesh', 2.0);

        const statusLabel = new RedGPU.Display.TextField3D(redGPUContext, 'No Intersection');
        statusLabel.setPosition(0, 5, 0);
        statusLabel.fontSize = 42;
        statusLabel.worldSize = 1.3;
        statusLabel.color = '#e2e8f0';
        statusLabel.background = 'rgba(15, 18, 28, 0.78)';
        statusLabel.padding = '8px 20px';
        statusLabel.borderRadius = '12px';
        scene.addChild(statusLabel);

        let wasIntersecting = false;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            movingMesh.rotationX += 0.3;
            movingMesh.rotationY += 0.3;
            movingMesh.rotationZ += 0.3;
            movingMesh.x = Math.sin(time * 0.001) * 5;
            movingMesh.z = Math.cos(time * 0.001) * 3;

            // [KO] 월드 공간 AABB 간 교차 판정 (상태가 바뀔 때만 시각 피드백 갱신)
            // [EN] Test world-space AABB intersection (update visual feedback only on state change)
            const isIntersecting = fixedMesh.boundingAABB.intersects(movingMesh.boundingAABB);
            if (isIntersecting !== wasIntersecting) {
                wasIntersecting = isIntersecting;
                statusLabel.text = isIntersecting ? 'INTERSECTION DETECTED!' : 'No Intersection';
                statusLabel.color = isIntersecting ? COLOR_HIT : '#e2e8f0';
                fixedMesh.material.baseColorFactor = isIntersecting ? PBR_HIT : PBR_FIXED;
                movingMesh.material.baseColorFactor = isIntersecting ? PBR_HIT : PBR_MOVING;
            }
        });

        renderTestPane(redGPUContext);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createTestMesh = (redGPUContext, scene, size, pbrColor, labelColor, x, text, labelY) => {
    const material = new RedGPU.Material.PBRMaterial(redGPUContext);
    material.baseColorFactor = pbrColor;
    material.metallicFactor = 0.55;
    material.roughnessFactor = 0.28;

    const mesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, size, size, size),
        material
    );
    mesh.setPosition(x, 0, 0);
    mesh.enableDebugger = true;
    mesh.drawDebugger.debugMode = 'AABB';
    scene.addChild(mesh);

    const label = new RedGPU.Display.TextField3D(redGPUContext, text);
    label.setPosition(0, labelY, 0);
    label.color = labelColor;
    label.background = 'rgba(15, 18, 28, 0.78)';
    label.padding = '5px 12px';
    label.borderRadius = '8px';
    label.fontSize = 14;
    label.worldSize = 0.7;
    mesh.addChild(label);

    return mesh;
};

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext);
};
