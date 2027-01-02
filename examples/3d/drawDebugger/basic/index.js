import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Draw Debugger 예제
 * [EN] Draw Debugger Example
 *
 * [KO] 광원(Directional/Point/Spot) 디버거와 계층형 메시의 바운딩 볼륨(OBB/AABB/COMBINED_AABB) 디버거를 실시간으로 시각화하고 제어합니다.
 * [EN] Visualizes and controls light debuggers (Directional/Point/Spot) and hierarchical mesh bounding volume debuggers (OBB/AABB/COMBINED_AABB) in real time.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

const applyMeshDebugger = (root, enableDebugger, debugMode) => {
    const traverse = (node) => {
        if (node instanceof RedGPU.Display.Mesh && node.name !== 'studioFloor') {
            node.enableDebugger = enableDebugger;
            if (node.drawDebugger) {
                node.drawDebugger.debugMode = debugMode;
            }
        }
        if (node.children) {
            for (let i = 0; i < node.children.length; i++) {
                traverse(node.children[i]);
            }
        }
    };
    traverse(root);
};

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 15.0;
        controller.tilt = -25;
        controller.pan = 16;
        controller.centerY = 1.1;
        controller.minDistance = 4;
        controller.maxDistance = 40;

        redGPUContext.backgroundColor.setColorByHEX('#14161c');
        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
        view.axis = false;
        redGPUContext.addView(view);

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        ibl.intensityMultiplier = 0.22;
        view.ibl = ibl;

        // [KO] 광원(Directional, Point, Spot) 생성 및 디버거 활성화
        // [EN] Create lights (Directional, Point, Spot) and enable debuggers
        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.color.setColorByRGB(210, 220, 245);
        directionalLight.lux = 12000;
        directionalLight.direction = [-0.45, -0.85, -0.35];
        directionalLight.enableDebugger = true;
        scene.lightManager.addDirectionalLight(directionalLight);

        const pointLight = new RedGPU.Light.PointLight();
        pointLight.color.setColorByRGB(255, 80, 55);
        pointLight.lumen = 8000000;
        pointLight.radius = 4.6;
        pointLight.setPosition(-4.2, 2.2, 1.0);
        pointLight.enableDebugger = true;
        scene.lightManager.addPointLight(pointLight);

        const spotLight = new RedGPU.Light.SpotLight();
        spotLight.color.setColorByRGB(60, 165, 255);
        spotLight.lumen = 16000000;
        spotLight.radius = 12.0;
        spotLight.setPosition(5.2, 4.4, 1.2);
        spotLight.direction = [-0.72, -0.66, -0.20];
        spotLight.innerCutoff = 12.0;
        spotLight.outerCutoff = 22.0;
        spotLight.enableDebugger = true;
        scene.lightManager.addSpotLight(spotLight);

        const createPbrMaterial = (baseColorFactor, metallic = 0.5, roughness = 0.28) => {
            const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
            mat.baseColorFactor = baseColorFactor;
            mat.metallicFactor = metallic;
            mat.roughnessFactor = roughness;
            return mat;
        };

        // [KO] 광원 투사(Point/Spot 라이트 풀) 확인용 다크 매트 바닥 (디버거 제외)
        // [EN] Dark matte studio floor to visualize Point/Spot light pools (excluded from mesh debugger)
        const floor = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Ground(redGPUContext, 26, 26),
            createPbrMaterial([0.11, 0.12, 0.15, 1.0], 0.05, 0.72)
        );
        floor.name = 'studioFloor';
        floor.setPosition(0, -0.02, 0);
        scene.addChild(floor);

        // [KO] 중앙 부모-자식 메시 계층 (OBB / AABB / COMBINED_AABB 비교용)
        // [EN] Center parent-child mesh hierarchy for OBB / AABB / COMBINED_AABB inspection
        const centerSphere = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 1.15, 48, 32),
            createPbrMaterial([0.88, 0.90, 0.94, 1.0], 0.65, 0.22)
        );
        centerSphere.setPosition(0, 1.4, 0);
        scene.addChild(centerSphere);

        const orbitingBox = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 0.85, 0.85, 0.85),
            createPbrMaterial([0.98, 0.78, 0.26, 1.0], 0.55, 0.26)
        );
        orbitingBox.setPosition(2.3, 0.85, 0);
        centerSphere.addChild(orbitingBox);

        // [KO] 외곽 회전 메시 4종 (OBB vs AABB 실시간 비교)
        // [EN] Four peripheral rotating meshes comparing OBB vs AABB in real time
        const boxConfigs = [
            {pos: [-3.2, 0.9, -2.6], color: [0.97, 0.44, 0.44, 1.0], tiltX: 22},
            {pos: [3.2, 0.9, -2.6], color: [0.29, 0.87, 0.50, 1.0], tiltX: -18},
            {pos: [-3.2, 0.9, 2.6], color: [0.22, 0.74, 0.97, 1.0], tiltX: 15},
            {pos: [3.2, 0.9, 2.6], color: [0.75, 0.52, 0.99, 1.0], tiltX: -24}
        ];

        const boxGeo = new RedGPU.Primitive.Box(redGPUContext, 0.85, 1.35, 0.85);
        const testBoxes = boxConfigs.map(({pos, color, tiltX}) => {
            const box = new RedGPU.Display.Mesh(redGPUContext, boxGeo, createPbrMaterial(color, 0.45, 0.30));
            box.setPosition(pos[0], pos[1], pos[2]);
            box.rotationX = tiltX;
            scene.addChild(box);
            return box;
        });

        const initialDebugMode = 'OBB';
        applyMeshDebugger(scene, true, initialDebugMode);

        let prevTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;

            centerSphere.rotationY += dt * 18;
            orbitingBox.rotationX += dt * 42;
            orbitingBox.rotationY += dt * 32;
            orbitingBox.rotationZ += dt * 20;

            for (let i = 0; i < testBoxes.length; i++) {
                testBoxes[i].rotationY += dt * (22 + i * 10);
            }
        });

        renderTestPane(redGPUContext, view, initialDebugMode);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, targetView, initialDebugMode) => {
    const state = {
        debugMode: initialDebugMode,
        meshDebugger: true,
        grid: Boolean(targetView.grid),
        axis: Boolean(targetView.axis)
    };

    new RedGPUExampleHelper(redGPUContext, {
        topBar: {
            axis: false,
            grid: false
        },
        gui: (pane) => {
            const fDebugger = pane.addFolder({title: 'Debugger', expanded: true});
            fDebugger.addBinding(state, 'debugMode', {
                options: {
                    OBB: 'OBB',
                    AABB: 'AABB',
                    BOTH: 'BOTH',
                    COMBINED_AABB: 'COMBINED_AABB'
                }
            }).on('change', () => {
                applyMeshDebugger(targetView.scene, state.meshDebugger, state.debugMode);
            });
            fDebugger.addBinding(state, 'meshDebugger').on('change', () => {
                applyMeshDebugger(targetView.scene, state.meshDebugger, state.debugMode);
            });
            fDebugger.addBinding(state, 'grid').on('change', (ev) => {
                targetView.grid = ev.value;
            });
            fDebugger.addBinding(state, 'axis').on('change', (ev) => {
                targetView.axis = ev.value;
            });

            setDirectionalLightPanel(pane, targetView);
            setPointLightPanel(pane, targetView);
            setSpotLightPanel(pane, targetView);
        }
    });
};

const setSpotLightPanel = (pane, targetView) => {
    const light = targetView.scene.lightManager.spotLights[0];
    const lightFolder = pane.addFolder({title: 'Spot Light', expanded: false});
    const lightConfig = {
        color: {r: light.color.r, g: light.color.g, b: light.color.b}
    };

    lightFolder.addBinding(light, 'enableDebugger');
    lightFolder.addBinding(light, 'radius', {min: 0.5, max: 20, step: 0.1});
    lightFolder.addBinding(light, 'lumen', {min: 0, max: 20000000, step: 100000});
    lightFolder.addBinding(light, 'innerCutoff', {min: 0, max: 90, step: 0.5});
    lightFolder.addBinding(light, 'outerCutoff', {min: 0, max: 90, step: 0.5});

    const positionFolder = lightFolder.addFolder({title: 'Position', expanded: false});
    ['x', 'y', 'z'].forEach((axis) => {
        positionFolder.addBinding(light, axis, {min: -15, max: 15, step: 0.1});
    });

    const directionFolder = lightFolder.addFolder({title: 'Direction', expanded: false});
    ['X', 'Y', 'Z'].forEach((axis) => {
        directionFolder.addBinding(light, `direction${axis}`, {min: -1, max: 1, step: 0.01});
    });

    lightFolder.addBinding(lightConfig, 'color', {
        picker: 'inline',
        view: 'color',
        expanded: false
    }).on('change', (ev) => {
        const {r, g, b} = ev.value;
        light.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
    });
};

const setPointLightPanel = (pane, targetView) => {
    const light = targetView.scene.lightManager.pointLights[0];
    const lightFolder = pane.addFolder({title: 'Point Light', expanded: false});
    const lightConfig = {
        color: {r: light.color.r, g: light.color.g, b: light.color.b}
    };

    lightFolder.addBinding(light, 'enableDebugger');
    ['x', 'y', 'z'].forEach((axis) => {
        lightFolder.addBinding(light, axis, {min: -15, max: 15, step: 0.1});
    });
    lightFolder.addBinding(light, 'radius', {min: 0.5, max: 20, step: 0.1});
    lightFolder.addBinding(light, 'lumen', {min: 0, max: 20000000, step: 100000});

    lightFolder.addBinding(lightConfig, 'color', {
        picker: 'inline',
        view: 'color',
        expanded: false
    }).on('change', (ev) => {
        const {r, g, b} = ev.value;
        light.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
    });
};

const setDirectionalLightPanel = (pane, targetView) => {
    const light = targetView.scene.lightManager.directionalLights[0];
    const lightFolder = pane.addFolder({title: 'Directional Light', expanded: false});
    const lightConfig = {
        color: {r: light.color.r, g: light.color.g, b: light.color.b}
    };

    lightFolder.addBinding(light, 'enableDebugger');
    lightFolder.addBinding(light, 'lux', {min: 0, max: 100000, step: 500});

    const directionFolder = lightFolder.addFolder({title: 'Direction', expanded: false});
    ['X', 'Y', 'Z'].forEach((axis) => {
        directionFolder.addBinding(light, `direction${axis}`, {min: -1, max: 1, step: 0.01});
    });

    lightFolder.addBinding(lightConfig, 'color', {
        picker: 'inline',
        view: 'color',
        expanded: false
    }).on('change', (ev) => {
        const {r, g, b} = ev.value;
        light.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
    });
};
