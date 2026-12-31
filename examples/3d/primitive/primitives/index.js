import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Primitives 예제
 * [EN] Primitives example
 *
 * [KO] RedGPU에서 제공하는 기본 프리미티브 지오메트리들을 토폴로지별로 한눈에 비교합니다.
 * [EN] Compares all basic primitive geometries provided by RedGPU across different topologies at a glance.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 20;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 1.0;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        createPrimitives(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createPrimitives = (redGPUContext, scene) => {
    const pbrMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    pbrMaterial.baseColorFactor = [0.85, 0.72, 0.45, 1.0];
    pbrMaterial.metallicFactor = 0.85;
    pbrMaterial.roughnessFactor = 0.2;

    const uvMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    uvMaterial.baseColorTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/UV_Grid_Sm.jpg');
    uvMaterial.metallicFactor = 0.05;
    uvMaterial.roughnessFactor = 0.45;

    const wireframeMaterial = new RedGPU.Material.ColorMaterial(redGPUContext, '#38bdf8');
    const pointMaterial = new RedGPU.Material.ColorMaterial(redGPUContext, '#ffffff');

    const gap = 3.5;
    const wireframeY = 5.25;
    const pbrY = 1.75;
    const uvY = -1.75;
    const pointY = -5.25;

    // [KO] RedGPU 기본 제공 프리미티브 지오메트리 목록 정의
    // [EN] Define the list of built-in primitive geometries in RedGPU
    const primitives = [
        {name: 'Box', constructor: RedGPU.Primitive.Box, args: [redGPUContext, 1, 1, 1, 2, 2, 2]},
        {
            name: 'RoundedBox',
            constructor: RedGPU.Primitive.RoundedBox,
            args: [redGPUContext, 1, 1, 1, 1, 1, 1, 0.25, 8]
        },
        {name: 'Circle', constructor: RedGPU.Primitive.Circle, args: [redGPUContext, 1, 64]},
        {name: 'Cone', constructor: RedGPU.Primitive.Cone, args: [redGPUContext, 1, 2, 32]},
        {name: 'Cylinder', constructor: RedGPU.Primitive.Cylinder, args: [redGPUContext, 0.5, 1, 2, 64, 64]},
        {name: 'Capsule', constructor: RedGPU.Primitive.Capsule, args: [redGPUContext, 0.5, 1, 32, 1, 12]},
        {name: 'Plane', constructor: RedGPU.Primitive.Plane, args: [redGPUContext, 2, 2, 10, 10]},
        {name: 'Ground', constructor: RedGPU.Primitive.Ground, args: [redGPUContext, 2, 2, 10, 10]},
        {name: 'Sphere', constructor: RedGPU.Primitive.Sphere, args: [redGPUContext, 1, 32, 32]},
        {name: 'Torus', constructor: RedGPU.Primitive.Torus, args: [redGPUContext, 0.7, 0.3, 32, 32]},
        {name: 'TorusKnot', constructor: RedGPU.Primitive.TorusKnot, args: [redGPUContext, 0.5, 0.2, 128, 64, 2, 3]},
        {name: 'Ring', constructor: RedGPU.Primitive.Ring, args: [redGPUContext, 0.5, 1, 64, 1]}
    ];

    // [KO] 토폴로지(TRIANGLE_LIST, LINE_LIST, POINT_LIST)별로 프리미티브 행 생성 및 배치
    // [EN] Create and arrange rows of primitives for each topology (TRIANGLE_LIST, LINE_LIST, POINT_LIST)
    const createRow = (rowMaterial, yPos, topology = null) => {
        primitives.forEach((primitive, index) => {
            const geometry = new primitive.constructor(...primitive.args);
            const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, rowMaterial);
            if (topology) mesh.primitiveState.topology = topology;

            const xPos = -gap * (primitives.length - 1) / 2 + index * gap;
            mesh.setPosition(xPos, yPos, 0);
            scene.addChild(mesh);

            if (yPos === wireframeY) {
                const primitiveName = new RedGPU.Display.TextField3D(redGPUContext);
                primitiveName.setPosition(xPos, wireframeY + 2.2, 0);
                primitiveName.text = primitive.name;
                primitiveName.color = '#cbd5e1';
                primitiveName.background = 'rgba(20, 24, 34, 0.85)';
                primitiveName.padding = '8px 22px';
                primitiveName.borderRadius = 10;
                primitiveName.fontSize = 36;
                primitiveName.worldSize = 0.55;
                scene.addChild(primitiveName);
            }
        });

        const topologyName = new RedGPU.Display.TextField3D(redGPUContext);
        topologyName.setPosition(-gap * primitives.length / 2 - 2.5, yPos, 0);
        topologyName.text = topology || RedGPU.GPU_PRIMITIVE_TOPOLOGY.TRIANGLE_LIST;
        topologyName.color = '#cbd5e1';
        topologyName.background = 'rgba(20, 24, 34, 0.85)';
        topologyName.padding = '8px 22px';
        topologyName.borderRadius = 10;
        topologyName.fontSize = 36;
        topologyName.worldSize = 0.65;
        scene.addChild(topologyName);
    };

    createRow(wireframeMaterial, wireframeY, RedGPU.GPU_PRIMITIVE_TOPOLOGY.LINE_LIST);
    createRow(pbrMaterial, pbrY);
    createRow(uvMaterial, uvY);
    createRow(pointMaterial, pointY, RedGPU.GPU_PRIMITIVE_TOPOLOGY.POINT_LIST);
};

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext);
};
