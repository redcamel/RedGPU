import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] PointLight Shadow (Multi) 예제
 * [EN] PointLight Shadow (Multi) Example
 *
 * [KO] 단일 2D Shadow Atlas에 최대 10개(60타일)의 PointLight 전방위 그림자를 동시 패킹하고,
 *      초과 광원은 카메라 거리순으로 자동 우선순위 배정하는 대량 그림자 예제입니다.
 * [EN] Packs up to 10 simultaneous omnidirectional PointLight shadows (60 tiles) into a single 2D Shadow Atlas,
 *      automatically prioritizing lights by camera distance when exceeding the atlas budget.
 */

const MAX_POINT_LIGHTS = 16;
const INITIAL_POINT_LIGHTS = 10;

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 62;
        controller.tilt = -36;
        controller.speedDistance = 1.0;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        createFloor(redGPUContext, scene);
        const casters = createCasterField(redGPUContext, scene);
        const pointLightEntries = createPointLightPool();

        const state = {
            pointLightCount: INITIAL_POINT_LIGHTS,
            castShadow: true,
            shadowMapSize: 256,
            shadowBias: 0.00005,
            enableDebugger: true,
            animateLights: true,
        };

        applyPointLightState(scene, pointLightEntries, state);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.001;
            for (let i = 0; i < casters.length; i++) {
                casters[i].rotationY = t * 22 + i * 13;
            }
            if (state.animateLights) {
                for (let i = 0; i < state.pointLightCount; i++) {
                    const entry = pointLightEntries[i];
                    entry.light.x = entry.baseX + Math.cos(t * 0.8 + entry.phase) * 3.5;
                    entry.light.z = entry.baseZ + Math.sin(t * 0.65 + entry.phase) * 3.5;
                    entry.light.y = 4.2 + Math.sin(t * 1.1 + entry.phase) * 1.2;
                }
            }
        });

        renderTestPane(redGPUContext, scene, pointLightEntries, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createFloor = (redGPUContext, scene) => {
    const floorMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    floorMaterial.baseColorFactor = [0.72, 0.74, 0.78, 1.0];
    floorMaterial.roughnessFactor = 0.75;

    const floorMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Ground(redGPUContext, 110, 110),
        floorMaterial
    );
    floorMesh.receiveShadow = true;
    scene.addChild(floorMesh);
};

const createCasterField = (redGPUContext, scene) => {
    const casters = [];
    const boxGeometry = new RedGPU.Primitive.Box(redGPUContext, 1.6, 3.4, 1.6);
    const sphereGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 1.05, 16, 16);

    const boxMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    boxMaterial.baseColorFactor = [0.84, 0.80, 0.74, 1.0];
    boxMaterial.roughnessFactor = 0.5;

    const sphereMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    sphereMaterial.baseColorFactor = [0.32, 0.66, 0.88, 1.0];
    sphereMaterial.roughnessFactor = 0.28;

    const gridCols = 10;
    const gridRows = 10;
    const spacing = 7.6;

    for (let gx = 0; gx < gridCols; gx++) {
        for (let gz = 0; gz < gridRows; gz++) {
            const isBox = (gx + gz) % 2 === 0;
            const mesh = new RedGPU.Display.Mesh(
                redGPUContext,
                isBox ? boxGeometry : sphereGeometry,
                isBox ? boxMaterial : sphereMaterial
            );
            mesh.x = (gx - (gridCols - 1) * 0.5) * spacing;
            mesh.y = isBox ? 1.7 : 2.3;
            mesh.z = (gz - (gridRows - 1) * 0.5) * spacing;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            scene.addChild(mesh);
            casters.push(mesh);
        }
    }

    return casters;
};

const createPointLightPool = () => {
    const palette = [
        '#fff2dd', '#ffaa77', '#77bbff', '#ffdd66',
        '#ff77aa', '#77ffcc', '#bb99ff', '#ffe4aa'
    ];
    const entries = [];
    const cols = 4;
    const rows = 4;
    const spacing = 16.5;

    for (let i = 0; i < MAX_POINT_LIGHTS; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const baseX = (col - (cols - 1) * 0.5) * spacing;
        const baseZ = (row - (rows - 1) * 0.5) * spacing;
        const color = palette[i % palette.length];

        const light = new RedGPU.Light.PointLight(color, 35000);
        light.setPosition(baseX, 4.2, baseZ);
        light.radius = 24;
        light.castShadow = true;
        light.shadowMapSize = 256;
        light.enableDebugger = true;

        entries.push({
            light,
            baseX,
            baseZ,
            phase: i * 0.7,
            active: false,
        });
    }

    return entries;
};

const applyPointLightState = (scene, pointLightEntries, state) => {
    for (let i = 0; i < pointLightEntries.length; i++) {
        const entry = pointLightEntries[i];
        const shouldBeActive = i < state.pointLightCount;

        if (shouldBeActive && !entry.active) {
            scene.lightManager.addPointLight(entry.light);
            entry.active = true;
        } else if (!shouldBeActive && entry.active) {
            scene.lightManager.removePointLight(entry.light);
            entry.active = false;
        }

        entry.light.castShadow = state.castShadow;
        entry.light.shadowMapSize = state.shadowMapSize;
        entry.light.shadowBias = state.shadowBias;
        entry.light.enableDebugger = state.enableDebugger;
    }
};

const renderTestPane = (redGPUContext, scene, pointLightEntries, state) => {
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

            const batchFolder = pane.addFolder({title: 'Multi PointLight Shadow', expanded: true});
            batchFolder.addBinding(state, 'pointLightCount', {
                min: 1,
                max: MAX_POINT_LIGHTS,
                step: 1
            }).on('change', () => {
                applyPointLightState(scene, pointLightEntries, state);
            });
            batchFolder.addBinding(state, 'castShadow').on('change', () => {
                applyPointLightState(scene, pointLightEntries, state);
            });
            batchFolder.addBinding(state, 'shadowMapSize', {
                options: {
                    '128': 128,
                    '256': 256,
                    '512': 512,
                }
            }).on('change', () => {
                applyPointLightState(scene, pointLightEntries, state);
            });
            batchFolder.addBinding(state, 'shadowBias', {min: 0.0, max: 0.002, step: 0.00001}).on('change', () => {
                applyPointLightState(scene, pointLightEntries, state);
            });
            batchFolder.addBinding(state, 'enableDebugger').on('change', () => {
                applyPointLightState(scene, pointLightEntries, state);
            });
            batchFolder.addBinding(state, 'animateLights');
        }
    });
};
