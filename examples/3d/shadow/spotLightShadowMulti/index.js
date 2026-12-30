import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] SpotLight Shadow (Multi) 예제
 * [EN] SpotLight Shadow (Multi) Example
 *
 * [KO] 단일 2D Shadow Atlas에 최대 64개의 SpotLight 그림자와 100개의 캐스터를 동시 패킹하여 렌더링합니다.
 * [EN] Packs and renders up to 64 simultaneous SpotLight shadows and 100 casters in a single 2D Shadow Atlas.
 */

const MAX_SPOT_LIGHTS = 64;
const INITIAL_SPOT_LIGHTS = 64;

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 72;
        controller.tilt = -38;
        controller.speedDistance = 1.0;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        redGPUContext.addView(view);

        createFloor(redGPUContext, scene);
        const casters = createCasterField(redGPUContext, scene);
        const spotLightEntries = createSpotLightPool();

        const state = {
            spotLightCount: INITIAL_SPOT_LIGHTS,
            castShadow: true,
            shadowMapSize: 256,
            shadowBias: 0.00005,
            enableDebugger: false,
            animateLights: true,
        };

        applySpotLightState(scene, spotLightEntries, state);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const t = time * 0.001;
            for (let i = 0; i < casters.length; i++) {
                casters[i].rotationY = t * 25 + i * 11;
            }
            if (state.animateLights) {
                for (let i = 0; i < state.spotLightCount; i++) {
                    const entry = spotLightEntries[i];
                    const swayX = Math.sin(t * 0.9 + entry.phase) * 3.0;
                    const swayZ = Math.cos(t * 0.7 + entry.phase) * 3.0;
                    entry.light.lookAt(entry.baseX + swayX, 0, entry.baseZ + swayZ);
                }
            }
        });

        renderTestPane(redGPUContext, scene, spotLightEntries, state);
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
        new RedGPU.Primitive.Ground(redGPUContext, 120, 120),
        floorMaterial
    );
    floorMesh.receiveShadow = true;
    scene.addChild(floorMesh);
};

const createCasterField = (redGPUContext, scene) => {
    const casters = [];
    const boxGeometry = new RedGPU.Primitive.Box(redGPUContext, 1.6, 3.2, 1.6);
    const sphereGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 1.0, 16, 16);

    const boxMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    boxMaterial.baseColorFactor = [0.82, 0.80, 0.76, 1.0];
    boxMaterial.roughnessFactor = 0.5;

    const sphereMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    sphereMaterial.baseColorFactor = [0.35, 0.65, 0.88, 1.0];
    sphereMaterial.roughnessFactor = 0.3;

    const gridCols = 10;
    const gridRows = 10;
    const spacing = 8.5;

    for (let gx = 0; gx < gridCols; gx++) {
        for (let gz = 0; gz < gridRows; gz++) {
            const isBox = (gx + gz) % 2 === 0;
            const mesh = new RedGPU.Display.Mesh(
                redGPUContext,
                isBox ? boxGeometry : sphereGeometry,
                isBox ? boxMaterial : sphereMaterial
            );
            mesh.x = (gx - (gridCols - 1) * 0.5) * spacing;
            mesh.y = isBox ? 1.6 : 2.2;
            mesh.z = (gz - (gridRows - 1) * 0.5) * spacing;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            scene.addChild(mesh);
            casters.push(mesh);
        }
    }

    return casters;
};

const createSpotLightPool = () => {
    const palette = [
        '#ffffff', '#ffbb88', '#88ccff', '#ffcc66',
        '#ff88aa', '#88ffcc', '#bbaaff', '#ffe0a0'
    ];
    const entries = [];
    const cols = 8;
    const rows = 8;
    const spacing = 10.5;

    for (let i = 0; i < MAX_SPOT_LIGHTS; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const baseX = (col - (cols - 1) * 0.5) * spacing;
        const baseZ = (row - (rows - 1) * 0.5) * spacing;
        const color = palette[i % palette.length];

        const light = new RedGPU.Light.SpotLight(color, 30000);
        light.setPosition(baseX, 11, baseZ);
        light.lookAt(baseX, 0, baseZ);
        light.radius = 26;
        light.innerCutoff = 12;
        light.outerCutoff = 38;
        light.castShadow = true;
        light.shadowMapSize = 256;
        light.enableDebugger = false;

        entries.push({
            light,
            baseX,
            baseZ,
            phase: i * 0.55,
            active: false,
        });
    }

    return entries;
};

const applySpotLightState = (scene, spotLightEntries, state) => {
    for (let i = 0; i < spotLightEntries.length; i++) {
        const entry = spotLightEntries[i];
        const shouldBeActive = i < state.spotLightCount;

        if (shouldBeActive && !entry.active) {
            scene.lightManager.addSpotLight(entry.light);
            entry.active = true;
        } else if (!shouldBeActive && entry.active) {
            scene.lightManager.removeSpotLight(entry.light);
            entry.active = false;
        }

        entry.light.castShadow = state.castShadow;
        entry.light.shadowMapSize = state.shadowMapSize;
        entry.light.shadowBias = state.shadowBias;
        entry.light.enableDebugger = state.enableDebugger;
    }
};

const renderTestPane = (redGPUContext, scene, spotLightEntries, state) => {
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

            const batchFolder = pane.addFolder({title: 'Multi SpotLight Shadow', expanded: true});
            batchFolder.addBinding(state, 'spotLightCount', {
                min: 1,
                max: MAX_SPOT_LIGHTS,
                step: 1
            }).on('change', () => {
                applySpotLightState(scene, spotLightEntries, state);
            });
            batchFolder.addBinding(state, 'castShadow').on('change', () => {
                applySpotLightState(scene, spotLightEntries, state);
            });
            batchFolder.addBinding(state, 'shadowMapSize', {
                options: {
                    '128': 128,
                    '256': 256,
                    '512': 512,
                }
            }).on('change', () => {
                applySpotLightState(scene, spotLightEntries, state);
            });
            batchFolder.addBinding(state, 'shadowBias', {min: 0.0, max: 0.002, step: 0.00001}).on('change', () => {
                applySpotLightState(scene, spotLightEntries, state);
            });
            batchFolder.addBinding(state, 'enableDebugger').on('change', () => {
                applySpotLightState(scene, spotLightEntries, state);
            });
            batchFolder.addBinding(state, 'animateLights');
        }
    });
};
