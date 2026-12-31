import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Distance Culling 예제
 * [EN] Distance Culling example
 *
 * [KO] 카메라와의 거리에 따라 객체를 렌더링에서 제외하는 Distance Culling 기능과 드로우콜 최적화 효과를 시연합니다.
 * [EN] Demonstrates Distance Culling, which excludes objects from rendering based on their distance from the camera.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.speedDistance = 1;
        controller.distance = 35;
        controller.tilt = -35;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 1.0;
        view.grid = true;

        // [KO] 거리 기반 컬링 활성화 및 임계 거리 설정
        // [EN] Enable distance culling and set threshold distance
        view.useDistanceCulling = true;
        view.distanceCulling = 60;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);

        // [KO] 거리별 색상 구분이 적용된 테스트 메시 군집 생성
        // [EN] Create a grid of test meshes with distance-based color coding
        const meshes = createTestMeshes(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, meshes, view);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createTestMeshes = (redGPUContext, scene) => {
    const geometry = new RedGPU.Primitive.Box(redGPUContext, 2, 2, 2);
    const createZoneMaterial = (baseColorFactor, metallicFactor = 0.15, roughnessFactor = 0.3) => {
        const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
        mat.baseColorFactor = baseColorFactor;
        mat.metallicFactor = metallicFactor;
        mat.roughnessFactor = roughnessFactor;
        return mat;
    };
    const materialDefault = createZoneMaterial([0.14, 0.17, 0.22, 1.0], 0.2, 0.45);
    const materialNear = createZoneMaterial([0.78, 0.22, 0.14, 1.0]);
    const materialMid = createZoneMaterial([0.20, 0.56, 0.38, 1.0]);
    const materialFar = createZoneMaterial([0.14, 0.36, 0.68, 1.0]);

    const meshes = [];
    const gridSize = 15;

    for (let x = -gridSize; x <= gridSize; x++) {
        for (let z = -gridSize; z <= gridSize; z++) {
            const distFromOrigin = Math.sqrt(x * x + z * z);
            let material = materialDefault;
            if (distFromOrigin < 3) material = materialNear;
            else if (distFromOrigin < 8) material = materialMid;
            else if (distFromOrigin < 12) material = materialFar;

            const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
            mesh.setPosition(x * 5, 0, z * 5);
            mesh.setRotation(Math.random() * 360, Math.random() * 360, Math.random() * 360);
            scene.addChild(mesh);
            meshes.push(mesh);
        }
    }

    return meshes;
};

const renderTestPane = (redGPUContext, meshes, view) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const cullingFolder = pane.addFolder({title: 'Distance Culling', expanded: true});

            const distanceCullingBinding = cullingFolder.addBinding(view, 'distanceCulling', {
                min: 10,
                max: 150,
                step: 1
            });

            cullingFolder.addBinding(view, 'useDistanceCulling').on('change', (evt) => {
                distanceCullingBinding.disabled = !evt.value;
            });

            cullingFolder.addBinding(meshes[0], 'enableDebugger').on('change', (evt) => {
                meshes.forEach((mesh) => {
                    mesh.enableDebugger = evt.value;
                });
            });

            distanceCullingBinding.disabled = !view.useDistanceCulling;

            const statsFolder = pane.addFolder({title: 'Statistics', expanded: true});
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'num3DObjects', {
                readonly: true,
                interval: 100
            });
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'numDrawCalls', {
                readonly: true,
                interval: 100
            });

            const cameraFolder = pane.addFolder({title: 'Camera Presets', expanded: true});
            cameraFolder.addButton({title: 'Reset Camera'}).on('click', () => {
                view.camera.distance = 35;
                view.camera.tilt = -35;
                view.camera.pan = 0;
                pane.refresh();
            });
            cameraFolder.addButton({title: 'Move Close'}).on('click', () => {
                view.camera.distance = 15;
                pane.refresh();
            });
            cameraFolder.addButton({title: 'Move Far'}).on('click', () => {
                view.camera.distance = 90;
                pane.refresh();
            });
        }
    });
};
