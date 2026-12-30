import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] PointLight Shadow 예제
 * [EN] PointLight Shadow Example
 *
 * [KO] 단일 2D Shadow Atlas에 6면 큐브맵 타일을 패킹하여 다중 PointLight의 360° 전방위 실시간 그림자를 시연합니다.
 * [EN] Demonstrates 360° omnidirectional real-time shadows from multiple PointLights packed as 6-face cubemap tiles into a single 2D Shadow Atlas.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 22;
        controller.tilt = -28;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 360° 전방위 그림자를 투사하는 2개의 PointLight 구성
        // [EN] Configure two omnidirectional shadow-casting PointLights
        const mainLight = createPointLight(scene, '#fff2dd', 55000, [0, 4.0, 0]);
        const subLight = createPointLight(scene, '#88bbff', 35000, [6, 3.5, -5]);

        createFloorAndWalls(redGPUContext, scene);
        const orbitGroup = createShadowCasters(redGPUContext, scene);
        loadAnimatedGLTF(redGPUContext, scene, [0, 1.0, 0], 1.6);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            orbitGroup.rotationY = time * 0.025;
            mainLight.x = Math.cos(time * 0.0006) * 2.5;
            mainLight.z = Math.sin(time * 0.0006) * 2.5;
            mainLight.y = 3.6 + Math.sin(time * 0.0012) * 0.8;

            subLight.x = Math.cos(-time * 0.00045 + Math.PI) * 6.5;
            subLight.z = Math.sin(-time * 0.00045 + Math.PI) * 6.5;
        });

        renderTestPane(redGPUContext, scene, mainLight, subLight);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createPointLight = (scene, color, lumen, position) => {
    const pointLight = new RedGPU.Light.PointLight(color, lumen);
    pointLight.setPosition(position[0], position[1], position[2]);
    pointLight.radius = 28;
    pointLight.castShadow = true;
    pointLight.enableDebugger = true;
    scene.lightManager.addPointLight(pointLight);
    return pointLight;
};

const createFloorAndWalls = (redGPUContext, scene) => {
    const floorMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    floorMaterial.baseColorFactor = [0.76, 0.77, 0.80, 1.0];
    floorMaterial.roughnessFactor = 0.72;

    const floorMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Ground(redGPUContext, 36, 36),
        floorMaterial
    );
    floorMesh.receiveShadow = true;
    scene.addChild(floorMesh);

    const wallMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    wallMaterial.baseColorFactor = [0.68, 0.70, 0.74, 1.0];
    wallMaterial.roughnessFactor = 0.8;

    const wallGeo = new RedGPU.Primitive.Box(redGPUContext, 22, 6, 0.5);
    const wallConfigs = [
        [0, 3, -11, 0],
        [0, 3, 11, 0],
        [-11, 3, 0, 90],
        [11, 3, 0, 90],
    ];
    for (let i = 0; i < wallConfigs.length; i++) {
        const [x, y, z, rotY] = wallConfigs[i];
        const wall = new RedGPU.Display.Mesh(redGPUContext, wallGeo, wallMaterial);
        wall.setPosition(x, y, z);
        wall.rotationY = rotY;
        wall.receiveShadow = true;
        scene.addChild(wall);
    }
};

const createShadowCasters = (redGPUContext, scene) => {
    const orbitGroup = new RedGPU.Display.Group3D();
    scene.addChild(orbitGroup);

    const boxMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    boxMaterial.baseColorFactor = [0.85, 0.32, 0.26, 1.0];
    boxMaterial.roughnessFactor = 0.4;

    const sphereMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    sphereMaterial.baseColorFactor = [0.25, 0.68, 0.9, 1.0];
    sphereMaterial.roughnessFactor = 0.25;

    const pillarMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    pillarMaterial.baseColorFactor = [0.85, 0.82, 0.72, 1.0];
    pillarMaterial.roughnessFactor = 0.55;

    const boxGeo = new RedGPU.Primitive.Box(redGPUContext, 1.8, 1.8, 1.8);
    const sphereGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.95, 24, 24);
    const ringCount = 6;
    for (let i = 0; i < ringCount; i++) {
        const angle = (i / ringCount) * Math.PI * 2;
        const r = 4.8;
        const mesh = new RedGPU.Display.Mesh(
            redGPUContext,
            i % 2 === 0 ? boxGeo : sphereGeo,
            i % 2 === 0 ? boxMaterial : sphereMaterial
        );
        mesh.setPosition(Math.cos(angle) * r, 1.6 + (i % 2) * 0.9, Math.sin(angle) * r);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        orbitGroup.addChild(mesh);
    }

    const pillarGeo = new RedGPU.Primitive.Cylinder(redGPUContext, 0.55, 0.55, 4.5, 20);
    const pillarPositions = [
        [-7.5, 2.25, -7.5],
        [7.5, 2.25, -7.5],
        [-7.5, 2.25, 7.5],
        [7.5, 2.25, 7.5],
    ];
    for (let i = 0; i < pillarPositions.length; i++) {
        const position = pillarPositions[i];
        const pillar = new RedGPU.Display.Mesh(redGPUContext, pillarGeo, pillarMaterial);
        pillar.setPosition(position[0], position[1], position[2]);
        pillar.castShadow = true;
        pillar.receiveShadow = true;
        scene.addChild(pillar);
    }

    return orbitGroup;
};

const loadAnimatedGLTF = (redGPUContext, scene, position, scale) => {
    new RedGPU.GLTFLoader(
        redGPUContext,
        'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/BoxAnimated/glTF-Binary/BoxAnimated.glb',
        (result) => {
            const mesh = result.resultMesh;
            mesh.setPosition(position[0], position[1], position[2]);
            mesh.setScale(scale);
            mesh.setCastShadowRecursively(true);
            mesh.setReceiveShadowRecursively(true);
            scene.addChild(mesh);
        },
        RedGPUExampleHelper.loadingProgressInfoHandler
    );
};

const renderTestPane = (redGPUContext, scene, mainLight, subLight) => {
    const localShadowManager = scene.shadowManager.localShadowManager;
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const atlasFolder = pane.addFolder({title: 'LocalShadowManager', expanded: true});
            atlasFolder.addBinding(localShadowManager, 'atlasSize', {
                options: {
                    '1024': 1024,
                    '2048': 2048,
                    '4096': 4096,
                }
            });

            const addLightFolder = (title, light, expanded) => {
                const folder = pane.addFolder({title, expanded});
                folder.addBinding(light, 'castShadow');
                folder.addBinding(light, 'shadowBias', {min: 0.0, max: 0.002, step: 0.00001});
                folder.addBinding(light, 'shadowMapSize', {
                    options: {
                        '128': 128,
                        '256': 256,
                        '512': 512,
                        '1024': 1024,
                    }
                });
                folder.addBinding(light, 'lumen', {min: 0, max: 200000, step: 1000});
                folder.addBinding(light, 'radius', {min: 5, max: 80, step: 1});
                folder.addBinding(light, 'enableDebugger');
            };

            addLightFolder('Main PointLight', mainLight, true);
            addLightFolder('Sub PointLight', subLight, false);
        }
    });
};
