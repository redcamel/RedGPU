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
        controller.distance = 19;
        controller.tilt = -16;
        controller.centerX = -0.8;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.85;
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

    const gap = 2.9;
    const wireframeY = 4.65;
    const pbrY = 1.55;
    const uvY = -1.55;
    const pointY = -4.65;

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
    const createRow = (rowMaterial, yPos, rowLabel, topology = null) => {
        primitives.forEach((primitive, index) => {
            const geometry = new primitive.constructor(...primitive.args);
            const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, rowMaterial);
            if (topology) mesh.primitiveState.topology = topology;

            const xPos = -gap * (primitives.length - 1) / 2 + index * gap;
            mesh.setPosition(xPos, yPos, 0);
            scene.addChild(mesh);

            if (yPos === wireframeY) {
                const primitiveName = new RedGPU.Display.TextField3D(redGPUContext);
                primitiveName.setPosition(xPos, wireframeY + 1.9, 0);
                primitiveName.text = primitive.name;
                primitiveName.color = '#e2e8f0';
                primitiveName.background = 'transparent';
                primitiveName.fontSize = 36;
                primitiveName.worldSize = 0.82;
                scene.addChild(primitiveName);
            }
        });

        const topologyName = new RedGPU.Display.TextField3D(redGPUContext);
        topologyName.setPosition(-gap * primitives.length / 2 - 2.2, yPos, 0);
        topologyName.text = rowLabel;
        topologyName.color = '#e2e8f0';
        topologyName.background = 'transparent';
        topologyName.fontSize = 36;
        topologyName.worldSize = 0.92;
        scene.addChild(topologyName);
    };

    createRow(wireframeMaterial, wireframeY, 'Line List', RedGPU.GPU_PRIMITIVE_TOPOLOGY.LINE_LIST);
    createRow(pbrMaterial, pbrY, 'PBR');
    createRow(uvMaterial, uvY, 'UV Grid');
    createRow(pointMaterial, pointY, 'Point List', RedGPU.GPU_PRIMITIVE_TOPOLOGY.POINT_LIST);
};

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext);
};
