import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Skybox 예제
 * [EN] Skybox example
 *
 * [KO] 6개의 이미지를 사용하는 큐브 텍스처(CubeTexture)를 통해 배경 스카이박스를 생성하고 제어하는 방법을 시연합니다.
 * [EN] Demonstrates how to create and control a background skybox using a CubeTexture with 6 images.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.tilt = 2;
        controller.pan = 15;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {autoRotate: true};

        // [KO] 6면 큐브 텍스처 기반 스카이박스 생성 및 적용
        // [EN] Create and apply a skybox based on a 6-face CubeTexture
        view.skybox = createSkybox(redGPUContext, controller, state);

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min(time - lastTime, 50) : 0;
            lastTime = time;
            if (state.autoRotate) {
                controller.pan += deltaTime * 0.008;
            }
        });

        renderTestPane(redGPUContext, view, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSkybox = (redGPUContext, controller, state) => {
    const faceSpecs = [
        {label: '+X', path: '../../../assets/skybox/px.jpg', pan: -90, tilt: 0},
        {label: '-X', path: '../../../assets/skybox/nx.jpg', pan: 90, tilt: 0},
        {label: '+Y', path: '../../../assets/skybox/py.jpg', pan: 0, tilt: 85},
        {label: '-Y', path: '../../../assets/skybox/ny.jpg', pan: 0, tilt: -85},
        {label: '+Z', path: '../../../assets/skybox/pz.jpg', pan: 0, tilt: 0},
        {label: '-Z', path: '../../../assets/skybox/nz.jpg', pan: 180, tilt: 0},
    ];

    createImagePreview(faceSpecs, controller, state);

    const cubeTexture = new RedGPU.Resource.CubeTexture(
        redGPUContext,
        faceSpecs.map((face) => face.path)
    );
    return new RedGPU.Display.SkyBox(redGPUContext, cubeTexture);
};

const createImagePreview = (faceSpecs, controller, state) => {
    const container = document.createElement('div');
    container.className = 'skybox-preview';
    document.body.appendChild(container);

    faceSpecs.forEach((face) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'skybox-preview-item';
        button.title = `Look at ${face.label}`;

        const img = document.createElement('img');
        img.src = face.path;
        img.alt = `${face.label} cube face`;

        const label = document.createElement('span');
        label.className = 'skybox-preview-label';
        label.textContent = face.label;

        button.appendChild(img);
        button.appendChild(label);
        button.addEventListener('click', () => {
            state.autoRotate = false;
            controller.pan = face.pan;
            controller.tilt = face.tilt;
        });
        container.appendChild(button);
    });
};

const renderTestPane = (redGPUContext, view, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const skybox = view.skybox;
            if (!skybox) return;

            const folder = pane.addFolder({title: 'SkyBox', expanded: true});
            folder.addBinding(skybox, 'blur', {min: 0, max: 1, step: 0.01});
            folder.addBinding(skybox, 'intensityMultiplier', {min: 0, max: 5, step: 0.1});
            folder.addBinding(skybox, 'opacity', {min: 0, max: 1, step: 0.01});
            folder.addBinding(skybox, 'luminance', {min: 0, max: 100000, step: 100});
            folder.addBinding(state, 'autoRotate');
        }
    });
};
