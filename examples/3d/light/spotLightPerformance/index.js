import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] SpotLight Performance(Clustered) 예제
 * [EN] SpotLight Performance(Clustered) example
 *
 * [KO] 32x32 그리드 배치를 통해 최대 1,024개의 스포트라이트가 PBR과 Phong 혼합 오브젝트 및 매트 바닥에 만드는 조명 효과와 퍼포먼스를 시연합니다.
 * [EN] Demonstrates the lighting effects and performance of up to 1,024 spot lights across mixed PBR and Phong spheres on a matte floor through a 32x32 grid.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 64;
        controller.tilt = -38;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        // [KO] 32x32 그리드 형태의 스포트라이트(총 1,024개) 및 바닥/PBR·Phong 혼합 구체 그리드 구성
        // [EN] Create 32x32 grid of SpotLights (total 1,024) and ground / mixed PBR & Phong sphere grid
        const gridSize = 32;
        const spacing = 15;
        const sphereRadius = 3.5;
        const {lights, initialPositions} = createSpotLightGrid(scene, gridSize, spacing);

        createGround(redGPUContext, scene, 640, -sphereRadius);
        createMatchingMeshGrid(redGPUContext, scene, gridSize, spacing, sphereRadius);

        const state = {
            autoAnimate: true,
            spotLightCount: lights.length
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.autoAnimate) {
                animateLights(lights, initialPositions, state.spotLightCount, time);
            }
        });

        renderTestPane(redGPUContext, scene, lights, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const hslToRgb = (h, s, l) => {
    const k = (n) => (n + h * 12) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
};

const createMixedMaterialPool = (redGPUContext) => {
    const pbrCeramic = new RedGPU.Material.PBRMaterial(redGPUContext);
    pbrCeramic.baseColorFactor = [0.86, 0.88, 0.92, 1.0];
    pbrCeramic.metallicFactor = 0.0;
    pbrCeramic.roughnessFactor = 0.14;

    const pbrSatinChrome = new RedGPU.Material.PBRMaterial(redGPUContext);
    pbrSatinChrome.baseColorFactor = [0.88, 0.90, 0.94, 1.0];
    pbrSatinChrome.metallicFactor = 0.55;
    pbrSatinChrome.roughnessFactor = 0.24;

    const pbrMatte = new RedGPU.Material.PBRMaterial(redGPUContext);
    pbrMatte.baseColorFactor = [0.76, 0.78, 0.82, 1.0];
    pbrMatte.metallicFactor = 0.0;
    pbrMatte.roughnessFactor = 0.68;

    const phongHighGloss = new RedGPU.Material.PhongMaterial(redGPUContext, '#dce2ec');
    phongHighGloss.shininess = 128;

    const phongMidGloss = new RedGPU.Material.PhongMaterial(redGPUContext, '#cfd6e2');
    phongMidGloss.shininess = 40;

    const phongSoft = new RedGPU.Material.PhongMaterial(redGPUContext, '#c2c8d4');
    phongSoft.shininess = 12;

    return [pbrCeramic, pbrSatinChrome, pbrMatte, phongHighGloss, phongMidGloss, phongSoft];
};

const createGround = (redGPUContext, scene, size, y) => {
    const material = new RedGPU.Material.PBRMaterial(redGPUContext);
    material.baseColorFactor = [0.10, 0.11, 0.13, 1.0];
    material.roughnessFactor = 0.88;
    material.metallicFactor = 0.0;

    const ground = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Plane(redGPUContext, size, size),
        material
    );
    ground.rotationX = -90;
    ground.y = y;
    scene.addChild(ground);
};

const createSpotLightGrid = (scene, size, spacing) => {
    const lights = [];
    const total = size * size;
    const initialPositions = new Float32Array(total * 3);
    const halfSize = ((size - 1) * spacing) / 2;

    let idx = 0;
    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            const light = new RedGPU.Light.SpotLight();
            const hue = (col * 0.065 + row * 0.048) % 1;
            const [r, g, b] = hslToRgb(hue, 0.88, 0.56);
            light.color.setColorByRGB(r, g, b);
            light.lumen = 36000;
            light.radius = 28;
            light.innerCutoff = 15;
            light.outerCutoff = 26;

            const x = col * spacing - halfSize;
            const z = row * spacing - halfSize;
            const y = 15;
            light.setPosition(x, y, z);
            light.lookAt(x, 0, z);

            const base = idx * 3;
            initialPositions[base] = x;
            initialPositions[base + 1] = y;
            initialPositions[base + 2] = z;

            scene.lightManager.addSpotLight(light);
            lights.push(light);
            idx++;
        }
    }
    return {lights, initialPositions};
};

const createMatchingMeshGrid = (redGPUContext, scene, size, spacing, sphereRadius) => {
    const geometry = new RedGPU.Primitive.Sphere(redGPUContext, sphereRadius, 20, 20, 20);
    const halfSize = ((size - 1) * spacing) / 2;
    const materialPool = createMixedMaterialPool(redGPUContext);

    for (let row = 0; row < size; row++) {
        for (let col = 0; col < size; col++) {
            const mesh = new RedGPU.Display.Mesh(
                redGPUContext,
                geometry,
                materialPool[(row * 3 + col) % materialPool.length]
            );

            mesh.setPosition(
                col * spacing - halfSize,
                0,
                row * spacing - halfSize
            );
            scene.addChild(mesh);
        }
    }
};

const animateLights = (lights, initialPositions, activeCount, time) => {
    const t = time * 0.001;

    for (let i = 0; i < activeCount; i++) {
        const light = lights[i];
        const base = i * 3;

        const offsetX = Math.sin(t + i * 0.1) * 5;
        const offsetZ = Math.cos(t + i * 0.1) * 5;

        light.lookAt(initialPositions[base] + offsetX, 0, initialPositions[base + 2] + offsetZ);
    }
};

const renderTestPane = (redGPUContext, scene, lights, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'SpotLight Performance', expanded: true});
            folder.addBinding(state, 'autoAnimate');
            folder.addBinding(state, 'spotLightCount', {
                min: 0,
                max: scene.lightManager.limitClusterLightCount,
                step: 1
            }).on('change', (ev) => {
                scene.lightManager.removeAllSpotLight();
                for (let i = 0; i < ev.value; i++) {
                    scene.lightManager.addSpotLight(lights[i]);
                }
            });
            folder.addBinding(scene, 'numChildren', {readonly: true});
        }
    });
};
