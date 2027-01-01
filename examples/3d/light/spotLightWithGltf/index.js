import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Spot Light & glTF 상호작용 예제
 * [EN] Spot Light & glTF Interaction example
 *
 * [KO] 실내 환경(cowboy_town_saloon_2k.hdr)에서 SpotLight의 원뿔 감쇄가 glTF PBR 모델(DamagedHelmet)과 상호작용하는 모습을 시연합니다.
 * [EN] Demonstrates how SpotLight cone attenuation interacts with glTF PBR models (DamagedHelmet) in an indoor HDR environment.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 11.5;
        controller.tilt = -26;
        controller.pan = 0;
        controller.centerY = 0;
        controller.speedDistance = 0.2;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/2k/cowboy_town_saloon_2k.hdr', 40);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, 20);
        redGPUContext.addView(view);

        const light = createSpotLight(scene);
        const floor = createStudioFloor(redGPUContext, scene);
        loadHelmetGrid(redGPUContext, scene);

        const state = {
            animate: true,
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.animate) {
                const sec = time * 0.0008;
                light.lookAt(
                    Math.sin(sec) * 3.4,
                    0,
                    Math.cos(sec * 0.85) * 3.2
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
    const light = new RedGPU.Light.SpotLight('#ff2e93', 60000);
    light.setPosition(0, 4.2, 0);
    light.lookAt(0, 0, 0);
    light.radius = 10;
    light.innerCutoff = 15;
    light.outerCutoff = 30;
    light.enableDebugger = true;
    scene.lightManager.addSpotLight(light);
    return light;
};

const createStudioFloor = (redGPUContext, scene) => {
    const floorMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    floorMat.baseColorFactor = [0.06, 0.07, 0.09, 1.0];
    floorMat.roughnessFactor = 0.94;
    floorMat.metallicFactor = 0.0;

    const floor = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Plane(redGPUContext, 120, 120),
        floorMat
    );
    floor.rotationX = -90;
    floor.y = -1.05;
    scene.addChild(floor);
    return floor;
};

const loadHelmetGrid = (redGPUContext, scene) => {
    const modelUrl = 'https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DamagedHelmet/glTF-Binary/DamagedHelmet.glb';
    const gridSize = 3;
    const spacing = 2.8;

    // [KO] glTF 모델을 1회 로드 후 clone()으로 3x3 그리드 배치
    // [EN] Load glTF model once and clone into a 3x3 grid
    new RedGPU.GLTFLoader(
        redGPUContext,
        modelUrl,
        (result) => {
            const baseMesh = result.resultMesh;
            for (let row = 0; row < gridSize; row++) {
                for (let col = 0; col < gridSize; col++) {
                    const mesh = row === 0 && col === 0 ? baseMesh : baseMesh.clone();
                    const x = col * spacing - ((gridSize - 1) * spacing) / 2;
                    const z = row * spacing - ((gridSize - 1) * spacing) / 2;
                    mesh.setPosition(x, 0, z);
                    scene.addChild(mesh);
                }
            }
        },
        RedGPUExampleHelper.loadingProgressInfoHandler
    );
};

const renderTestPane = (redGPUContext, light, ibl, floor, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const config = {
                color: {r: light.color.r, g: light.color.g, b: light.color.b}
            };

            const lightFolder = pane.addFolder({title: 'SpotLight Control', expanded: true});
            lightFolder.addBinding(state, 'animate');
            lightFolder.addBinding(config, 'color', {picker: 'inline', view: 'color'}).on('change', (ev) => {
                const {r, g, b} = ev.value;
                light.color.setColorByRGB(Math.floor(r), Math.floor(g), Math.floor(b));
            });
            lightFolder.addBinding(light, 'lumen', {min: 0, max: 250000, step: 1000});
            lightFolder.addBinding(light, 'radius', {min: 2, max: 40, step: 0.5});
            lightFolder.addBinding(light, 'enableDebugger');

            const coneFolder = lightFolder.addFolder({title: 'Cone Settings', expanded: true});
            coneFolder.addBinding(light, 'innerCutoff', {min: 0, max: 90, step: 0.5}).on('change', () => {
                if (light.innerCutoff > light.outerCutoff) light.outerCutoff = light.innerCutoff;
                pane.refresh();
            });
            coneFolder.addBinding(light, 'outerCutoff', {min: 0, max: 90, step: 0.5}).on('change', () => {
                if (light.outerCutoff < light.innerCutoff) light.innerCutoff = light.outerCutoff;
                pane.refresh();
            });

            const stopAnim = () => {
                state.animate = false;
                pane.refresh();
            };
            const transformFolder = lightFolder.addFolder({title: 'Transform', expanded: false});
            transformFolder.addBinding(light, 'x', {min: -10, max: 10, step: 0.1}).on('change', stopAnim);
            transformFolder.addBinding(light, 'y', {min: 1, max: 15, step: 0.1}).on('change', stopAnim);
            transformFolder.addBinding(light, 'z', {min: -10, max: 10, step: 0.1}).on('change', stopAnim);

            const dirFolder = lightFolder.addFolder({title: 'Direction Vector', expanded: false});
            dirFolder.addBinding(light, 'directionX', {min: -1, max: 1, step: 0.01}).on('change', stopAnim);
            dirFolder.addBinding(light, 'directionY', {min: -1, max: 1, step: 0.01}).on('change', stopAnim);
            dirFolder.addBinding(light, 'directionZ', {min: -1, max: 1, step: 0.01}).on('change', stopAnim);

            const floorFolder = pane.addFolder({title: 'Floor', expanded: true});
            floorFolder.addBinding(floor, 'visible');

            const iblFolder = pane.addFolder({title: 'IBL', expanded: true});
            iblFolder.addBinding(ibl, 'luminance', {min: 0, max: 1000, step: 10});
        }
    });
};
