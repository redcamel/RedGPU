import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] SpotLight Shadow 예제
 * [EN] SpotLight Shadow Example
 *
 * [KO] 단일 2D Shadow Atlas를 사용해 다중 SpotLight의 실시간 원뿔 그림자를 시연합니다.
 * [EN] Demonstrates real-time cone shadows from multiple SpotLights using a single 2D Shadow Atlas.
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

        // [KO] 그림자를 투사하는 2개의 SpotLight 구성
        // [EN] Configure two shadow-casting SpotLights
        const mainLight = createSpotLight(scene, '#ffffff', 60000, [-7, 11, 7], 35);
        const subLight = createSpotLight(scene, '#ffaa66', 45000, [8, 10, -5], 38);

        createFloor(redGPUContext, scene);
        const centerGroup = createShadowCasters(redGPUContext, scene);
        loadAnimatedGLTF(redGPUContext, scene, [-3.0, 1.2, 1.8], 1.6);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            centerGroup.rotationY = time * 0.03;
            mainLight.x = Math.cos(time * 0.0005) * 8;
            mainLight.z = Math.sin(time * 0.0005) * 8;
            mainLight.lookAt(0, 1, 0);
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

const createSpotLight = (scene, color, lumen, position, outerCutoff) => {
    const spotLight = new RedGPU.Light.SpotLight(color, lumen);
    spotLight.setPosition(position[0], position[1], position[2]);
    spotLight.lookAt(0, 1, 0);
    spotLight.radius = 35;
    spotLight.innerCutoff = 12;
    spotLight.outerCutoff = outerCutoff;
    spotLight.castShadow = true;
    spotLight.enableDebugger = true;
    scene.lightManager.addSpotLight(spotLight);
    return spotLight;
};

const createFloor = (redGPUContext, scene) => {
    const floorMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    floorMaterial.baseColorFactor = [0.75, 0.76, 0.80, 1.0];
    floorMaterial.roughnessFactor = 0.7;

    const floorMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Ground(redGPUContext, 40, 40),
        floorMaterial
    );
    floorMesh.receiveShadow = true;
    scene.addChild(floorMesh);
};

const createShadowCasters = (redGPUContext, scene) => {
    const centerGroup = new RedGPU.Display.Group3D();
    scene.addChild(centerGroup);

    const boxMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    boxMaterial.baseColorFactor = [0.85, 0.3, 0.25, 1.0];
    boxMaterial.roughnessFactor = 0.4;

    const sphereMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    sphereMaterial.baseColorFactor = [0.25, 0.65, 0.9, 1.0];
    sphereMaterial.roughnessFactor = 0.25;

    const pillarMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    pillarMaterial.baseColorFactor = [0.85, 0.82, 0.72, 1.0];
    pillarMaterial.roughnessFactor = 0.55;

    const centerBox = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 2.2, 2.2, 2.2),
        boxMaterial
    );
    centerBox.y = 2.2;
    centerBox.castShadow = true;
    centerBox.receiveShadow = true;
    centerGroup.addChild(centerBox);

    const orbitSphere = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 1.0, 24, 24),
        sphereMaterial
    );
    orbitSphere.setPosition(3.5, 1.6, 0);
    orbitSphere.castShadow = true;
    orbitSphere.receiveShadow = true;
    centerGroup.addChild(orbitSphere);

    const pillarPositions = [
        [-4.5, 2.0, -4.5],
        [4.5, 2.0, -4.5],
        [-4.5, 2.0, 4.5],
        [4.5, 2.0, 4.5],
    ];
    const pillarGeometry = new RedGPU.Primitive.Cylinder(redGPUContext, 0.55, 0.55, 4.0, 20);
    for (let i = 0; i < pillarPositions.length; i++) {
        const pillarMesh = new RedGPU.Display.Mesh(redGPUContext, pillarGeometry, pillarMaterial);
        pillarMesh.setPosition(pillarPositions[i][0], pillarPositions[i][1], pillarPositions[i][2]);
        pillarMesh.castShadow = true;
        pillarMesh.receiveShadow = true;
        scene.addChild(pillarMesh);
    }

    return centerGroup;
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
                    '512': 512,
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
                folder.addBinding(light, 'innerCutoff', {min: 0, max: 89, step: 0.5}).on('change', () => {
                    if (light.innerCutoff > light.outerCutoff) light.outerCutoff = light.innerCutoff;
                    pane.refresh();
                });
                folder.addBinding(light, 'outerCutoff', {min: 1, max: 89, step: 0.5}).on('change', () => {
                    if (light.outerCutoff < light.innerCutoff) light.innerCutoff = light.outerCutoff;
                    pane.refresh();
                });
                folder.addBinding(light, 'enableDebugger');
            };

            addLightFolder('Main SpotLight', mainLight, true);
            addLightFolder('Sub SpotLight', subLight, false);
        }
    });
};
