import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] PointLight 예제 (Lighting Studio)
 * [EN] PointLight Example (Lighting Studio)
 *
 * [KO] 금속·비금속 구체 그리드 위를 순회하는 PointLight의 거리 감쇄(Attenuation)와 반경(Radius) 효과를 시연합니다.
 * [EN] Demonstrates PointLight distance attenuation and radius over a metallic/dielectric sphere grid.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 44;
        controller.tilt = -34;
        controller.pan = 0;
        controller.centerY = 0;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 30);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 15);
        view.skybox.blur = 0.85;
        redGPUContext.addView(view);

        // [KO] 포인트 라이트 및 다크 스튜디오 구체 그리드 구성
        // [EN] Configure PointLight and dark studio sphere grid
        const light = createPointLight(scene);
        const floor = createStudioEnvironment(redGPUContext, scene);
        createMaterialGrid(redGPUContext, scene);

        const state = {
            animate: true,
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.animate) {
                const sec = time * 0.0007;
                light.x = Math.sin(sec) * 16;
                light.z = Math.cos(sec * 0.85) * 14;
                light.y = 7.5 + Math.sin(sec * 1.4) * 2.5;
            }
        });

        renderTestPane(redGPUContext, light, ibl, floor, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createPointLight = (scene) => {
    const light = new RedGPU.Light.PointLight('#ffb347', 600000);
    light.setPosition(0, 8, 0);
    light.radius = 28;
    light.enableDebugger = true;
    scene.lightManager.addPointLight(light);
    return light;
};

const createStudioEnvironment = (redGPUContext, scene) => {
    const studioMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    studioMaterial.baseColorFactor = [0.06, 0.07, 0.09, 1.0];
    studioMaterial.roughnessFactor = 0.94;
    studioMaterial.metallicFactor = 0.0;

    const floor = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Plane(redGPUContext, 600, 600),
        studioMaterial
    );
    floor.rotationX = -90;
    floor.y = -1.2;
    scene.addChild(floor);
    return floor;
};

const createMaterialGrid = (redGPUContext, scene) => {
    const geometry = new RedGPU.Primitive.Sphere(redGPUContext, 1.2, 24, 24);

    const matNonMetal = new RedGPU.Material.PBRMaterial(redGPUContext);
    matNonMetal.baseColorFactor = [0.18, 0.34, 0.56, 1.0];
    matNonMetal.metallicFactor = 0.0;
    matNonMetal.roughnessFactor = 0.48;

    const matMetal = new RedGPU.Material.PBRMaterial(redGPUContext);
    matMetal.baseColorFactor = [0.86, 0.89, 0.94, 1.0];
    matMetal.metallicFactor = 0.88;
    matMetal.roughnessFactor = 0.16;

    const size = 17;
    const spacing = 4.4;
    for (let x = 0; x < size; x++) {
        for (let z = 0; z < size; z++) {
            const isMetal = (x + z) % 2 === 0;
            const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, isMetal ? matMetal : matNonMetal);
            mesh.x = (x - (size - 1) / 2) * spacing;
            mesh.z = (z - (size - 1) / 2) * spacing;
            scene.addChild(mesh);
        }
    }
};

const renderTestPane = (redGPUContext, light, ibl, floor, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const config = {
                color: {r: light.color.r, g: light.color.g, b: light.color.b}
            };

            const folder = pane.addFolder({title: 'PointLight Control', expanded: true});
            folder.addBinding(state, 'animate');
            folder.addBinding(config, 'color', {picker: 'inline', view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                light.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            folder.addBinding(light, 'lumen', {min: 0, max: 1500000, step: 5000});
            folder.addBinding(light, 'radius', {min: 5, max: 120, step: 1});
            folder.addBinding(light, 'enableDebugger');

            const transformFolder = folder.addFolder({title: 'Transform', expanded: true});
            transformFolder.addBinding(light, 'x', {min: -60, max: 60, step: 0.1}).on('change', () => {
                state.animate = false;
                pane.refresh();
            });
            transformFolder.addBinding(light, 'y', {min: 0, max: 60, step: 0.1}).on('change', () => {
                state.animate = false;
                pane.refresh();
            });
            transformFolder.addBinding(light, 'z', {min: -60, max: 60, step: 0.1}).on('change', () => {
                state.animate = false;
                pane.refresh();
            });

            const floorFolder = pane.addFolder({title: 'Floor', expanded: true});
            floorFolder.addBinding(floor, 'visible');

            const iblFolder = pane.addFolder({title: 'IBL', expanded: true});
            iblFolder.addBinding(ibl, 'luminance', {min: 0, max: 600, step: 10});
        }
    });
};
