import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] SpotLight 예제 (Lighting Studio)
 * [EN] SpotLight Example (Lighting Studio)
 *
 * [KO] 금속·비금속 구체 그리드 위를 훑는 SpotLight의 원뿔(innerCutoff/outerCutoff)과 거리 감쇄 효과를 시연합니다.
 * [EN] Demonstrates SpotLight cone falloff (innerCutoff/outerCutoff) and distance attenuation sweeping over a metallic/dielectric sphere grid.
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

        // [KO] 스포트라이트 및 나이트 스튜디오 구체 그리드 구성
        // [EN] Configure SpotLight and night studio sphere grid
        const light = createSpotLight(scene);
        const floor = createStudioEnvironment(redGPUContext, scene);
        createMaterialGrid(redGPUContext, scene);

        const state = {
            animate: true,
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.animate) {
                const sec = time * 0.00075;
                light.lookAt(
                    Math.sin(sec) * 16,
                    0,
                    Math.cos(sec * 0.8) * 14
                );
            }
        });

        renderTestPane(redGPUContext, light, ibl, floor, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSpotLight = (scene) => {
    const light = new RedGPU.Light.SpotLight('#ffb347', 600000);
    light.setPosition(0, 11, 0);
    light.lookAt(0, 0, 0);
    light.radius = 28;
    light.innerCutoff = 14;
    light.outerCutoff = 28;
    light.enableDebugger = true;
    scene.lightManager.addSpotLight(light);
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

            const folder = pane.addFolder({title: 'SpotLight Control', expanded: true});
            folder.addBinding(state, 'animate');
            folder.addBinding(config, 'color', {picker: 'inline', view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                light.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            folder.addBinding(light, 'lumen', {min: 0, max: 1500000, step: 5000});
            folder.addBinding(light, 'radius', {min: 5, max: 120, step: 1});
            folder.addBinding(light, 'enableDebugger');

            const coneFolder = folder.addFolder({title: 'Cone Settings', expanded: true});
            coneFolder.addBinding(light, 'innerCutoff', {min: 0, max: 90, step: 0.5}).on('change', () => {
                if (light.innerCutoff > light.outerCutoff) light.outerCutoff = light.innerCutoff;
                pane.refresh();
            });
            coneFolder.addBinding(light, 'outerCutoff', {min: 0, max: 90, step: 0.5}).on('change', () => {
                if (light.outerCutoff < light.innerCutoff) light.innerCutoff = light.outerCutoff;
                pane.refresh();
            });

            const transformFolder = folder.addFolder({title: 'Transform', expanded: false});
            const stopAnim = () => {
                state.animate = false;
                pane.refresh();
            };
            transformFolder.addBinding(light, 'x', {min: -60, max: 60, step: 0.5}).on('change', stopAnim);
            transformFolder.addBinding(light, 'y', {min: 2, max: 50, step: 0.5}).on('change', stopAnim);
            transformFolder.addBinding(light, 'z', {min: -60, max: 60, step: 0.5}).on('change', stopAnim);

            const dirFolder = folder.addFolder({title: 'Direction Vector', expanded: false});
            dirFolder.addBinding(light, 'directionX', {min: -1, max: 1, step: 0.01}).on('change', stopAnim);
            dirFolder.addBinding(light, 'directionY', {min: -1, max: 1, step: 0.01}).on('change', stopAnim);
            dirFolder.addBinding(light, 'directionZ', {min: -1, max: 1, step: 0.01}).on('change', stopAnim);

            const floorFolder = pane.addFolder({title: 'Floor', expanded: true});
            floorFolder.addBinding(floor, 'visible');

            const iblFolder = pane.addFolder({title: 'IBL', expanded: true});
            iblFolder.addBinding(ibl, 'luminance', {min: 0, max: 600, step: 10});
        }
    });
};
