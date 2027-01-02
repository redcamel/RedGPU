import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] InstancedMesh Simple 예제
 * [EN] InstancedMesh Simple example
 *
 * [KO] InstancingMesh를 사용하여 단일 드로우콜로 대량의 Plane 인스턴스를 렌더링하는 방법을 시연합니다.
 * [EN] Demonstrates how to render a massive number of Plane instances in a single draw call using InstancingMesh.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.speedDistance = 10;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight());

        const ibl = new RedGPU.Resource.IBL(
            redGPUContext,
            '../../../assets/hdr/the_sky_is_on_fire_1k.hdr'
        );
        view.ibl = ibl;
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.9;
        view.skybox = skybox;

        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = [0.95, 0.78, 0.42, 1.0];
        material.metallicFactor = 0.9;
        material.roughnessFactor = 0.22;

        // [KO] 대량 인스턴스 렌더링을 위한 InstancingMesh 생성 및 초기화
        // [EN] Create and initialize InstancingMesh for massive instance rendering
        const {mesh, initializeInstances} = createInstancedTest(redGPUContext, scene, material);
        const state = {animate: true};

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min(time - lastTime, 50) : 0;
            lastTime = time;
            if (state.animate) {
                mesh.rotationY += deltaTime * 0.005;
            }
        });

        renderTestPane(redGPUContext, view, mesh, initializeInstances, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createInstancedTest = (redGPUContext, scene, material) => {
    const limitSize = RedGPU.Display.InstancingMesh.getLimitSize(redGPUContext);
    const maxInstanceCount = redGPUContext.detector.isMobile ? 100000 : Math.min(limitSize, 1000000);
    const instanceCount = redGPUContext.detector.isMobile ? 20000 : 200000;

    const mesh = new RedGPU.Display.InstancingMesh(
        redGPUContext,
        maxInstanceCount,
        instanceCount,
        new RedGPU.Primitive.Plane(redGPUContext),
        material
    );
    mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
    scene.addChild(mesh);

    let initializedCount = 0;

    const initializeInstances = () => {
        const targetCount = mesh.instanceCount;
        if (targetCount <= initializedCount) return;

        for (let i = initializedCount; i < targetCount; i++) {
            const child = mesh.instanceChildren[i];
            child.setPosition(
                Math.random() * 900 - 450,
                Math.random() * 900 - 450,
                Math.random() * 900 - 450
            );
            child.setScale(Math.random() * 2 + 1);
            child.setRotation(
                Math.random() * 360,
                Math.random() * 360,
                Math.random() * 360
            );
        }
        initializedCount = targetCount;
    };

    initializeInstances();
    return {mesh, initializeInstances};
};

const renderTestPane = (redGPUContext, view, mesh, initializeInstances, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'InstancingMesh', expanded: true});
            folder.addBinding(mesh, 'instanceCount', {
                min: 100,
                max: mesh.maxInstanceCount,
                step: 100
            }).on('change', initializeInstances);
            folder.addBinding(mesh, 'maxInstanceCount', {
                readonly: true,
                format: (v) => `${Math.floor(v).toLocaleString()}`
            });
            folder.addBinding({getLimitSize: RedGPU.Display.InstancingMesh.getLimitSize(redGPUContext)}, 'getLimitSize', {
                readonly: true,
                format: (v) => `${Math.floor(v).toLocaleString()}`
            });
            folder.addBinding(state, 'animate');

            const statsFolder = pane.addFolder({title: 'Statistics', expanded: true});
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'numDrawCalls', {
                readonly: true,
                interval: 100
            });
            statsFolder.addBinding(view.renderViewStateData.renderResults, 'numInstances', {
                readonly: true,
                interval: 100
            });
        }
    });
};
