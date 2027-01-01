import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] PointLight Performance(Clustered) 예제
 * [EN] PointLight Performance(Clustered) example
 *
 * [KO] Clustered Forward Shading을 사용하여 최대 1,024개의 실시간 점광원이 PBR과 Phong 혼합 메시 군집(5,000개)을 효율적으로 렌더링하는 성능을 시연합니다.
 * [EN] Demonstrates rendering up to 1,024 real-time point lights across a mixed PBR and Phong mesh swarm (5,000 instances) using Clustered Forward Shading.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 58;
        controller.tilt = -24;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        // [KO] 최대 1,024개 포인트 라이트 및 PBR/Phong 혼합 메시 군집(5,000개) 생성
        // [EN] Create up to 1,024 PointLights and mixed PBR/Phong mesh swarm (5,000 instances)
        const maxLightCount = scene.lightManager.limitClusterLightCount;
        const {lights, initialPositions} = createPointLights(scene, maxLightCount);
        createOptimizedMeshSwarm(redGPUContext, scene, 5000);

        const state = {
            autoAnimate: true,
            pointLightCount: maxLightCount
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.autoAnimate) {
                animateLights(lights, initialPositions, state.pointLightCount, time);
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

const createPointLights = (scene, count) => {
    const lights = [];
    const initialPositions = new Float32Array(count * 3);
    const range = 80;

    for (let i = 0; i < count; i++) {
        const light = new RedGPU.Light.PointLight();
        const [r, g, b] = hslToRgb((i * 0.61803398875) % 1, 0.9, 0.56);
        light.color.setColorByRGB(r, g, b);
        light.lumen = Math.random() * 6000 + 3000;
        light.radius = Math.random() * 8 + 6;

        const x = Math.random() * range - range / 2;
        const y = Math.random() * range - range / 2;
        const z = Math.random() * range - range / 2;
        light.setPosition(x, y, z);

        const base = i * 3;
        initialPositions[base] = x;
        initialPositions[base + 1] = y;
        initialPositions[base + 2] = z;

        scene.lightManager.addPointLight(light);
        lights.push(light);
    }
    return {lights, initialPositions};
};

const createOptimizedMeshSwarm = (redGPUContext, scene, count) => {
    const geometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.58, 12, 12, 12);
    const materialPool = createMixedMaterialPool(redGPUContext);
    const range = 95;

    for (let i = 0; i < count; i++) {
        const mesh = new RedGPU.Display.Mesh(
            redGPUContext,
            geometry,
            materialPool[i % materialPool.length]
        );

        mesh.setPosition(
            Math.random() * range - range / 2,
            Math.random() * range - range / 2,
            Math.random() * range - range / 2
        );
        mesh.rotationX = Math.random() * 360;
        mesh.rotationY = Math.random() * 360;
        mesh.rotationZ = Math.random() * 360;

        scene.addChild(mesh);
    }
};

const animateLights = (lights, initialPositions, activeCount, time) => {
    const t = time * 0.0005;

    for (let i = 0; i < activeCount; i++) {
        const light = lights[i];
        const base = i * 3;

        light.x = initialPositions[base] + Math.sin(t + i) * 10;
        light.y = initialPositions[base + 1] + Math.cos(t + i * 0.5) * 10;
        light.z = initialPositions[base + 2] + Math.sin(t * 0.8 + i) * 10;
    }
};

const renderTestPane = (redGPUContext, scene, lights, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'PointLight Performance', expanded: true});
            folder.addBinding(state, 'autoAnimate');
            folder.addBinding(state, 'pointLightCount', {
                min: 0,
                max: scene.lightManager.limitClusterLightCount,
                step: 1
            }).on('change', (ev) => {
                scene.lightManager.removeAllPointLight();
                for (let i = 0; i < ev.value; i++) {
                    scene.lightManager.addPointLight(lights[i]);
                }
            });
            folder.addBinding(scene, 'numChildren', {readonly: true});
        }
    });
};
