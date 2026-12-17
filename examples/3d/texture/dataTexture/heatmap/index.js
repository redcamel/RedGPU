import * as RedGPU from "../../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] DataTexture - Dynamic Heatmap (실시간 수치 스트리밍) 예제
 * [EN] DataTexture - Dynamic Heatmap (Real-Time Numeric Streaming) Example
 *
 * [KO] 사전 할당된 Uint8Array에 열화상·파동 수치를 계산하고 updateData()로 GPU 텍스처를 매 프레임 갱신합니다.
 * [EN] Computes live thermal heatmap and wave values into a pre-allocated Uint8Array and uploads them each frame via updateData().
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8.5;
        controller.tilt = -20;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {
            mode: 'Thermal Heatmap',
            resolution: 256,
            speed: 1.0,
            animate: true,
        };

        // [KO] 1. 사전 할당된 픽셀 버퍼와 DataTexture 생성
        // [EN] 1. Create a pre-allocated pixel buffer and DataTexture
        let textureSize = state.resolution;
        let pixels = new Uint8Array(textureSize * textureSize * 4);

        const dataTexture = new RedGPU.Resource.DataTexture(
            redGPUContext,
            pixels,
            textureSize,
            textureSize,
            {format: 'rgba8unorm'}
        );

        const material = new RedGPU.Material.BitmapMaterial(redGPUContext, dataTexture);
        material.useDoubleSide = true;

        const plane = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Plane(redGPUContext, 6, 6),
            material
        );
        scene.addChild(plane);

        // [KO] 2. 매 프레임 수치 배열을 채우고 updateData()로 제자리 업로드
        // [EN] 2. Fill the numeric pixel buffer each frame and upload in-place via updateData()
        const updateFrame = (elapsedSeconds) => {
            fillDynamicPixels(pixels, textureSize, state.mode, elapsedSeconds);
            dataTexture.updateData(pixels, 0, 0, textureSize, textureSize);
        };

        let elapsedSeconds = 0;
        let previousTime = 0;
        updateFrame(0);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = previousTime ? (time - previousTime) * 0.001 : 0;
            previousTime = time;

            if (state.animate) {
                elapsedSeconds += deltaTime * state.speed;
                updateFrame(elapsedSeconds);
            }
        });

        renderTestPane(redGPUContext, state, {
            onModeChange: () => updateFrame(elapsedSeconds),
            onResolutionChange: (nextResolution) => {
                textureSize = nextResolution;
                pixels = new Uint8Array(textureSize * textureSize * 4);
                dataTexture.resize(textureSize, textureSize, pixels);
                updateFrame(elapsedSeconds);
            },
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const fillDynamicPixels = (pixels, size, mode, elapsedSeconds) => {
    const invSize = 1 / size;
    const center1X = 0.5 + Math.cos(elapsedSeconds * 0.9) * 0.28;
    const center1Y = 0.5 + Math.sin(elapsedSeconds * 1.1) * 0.28;
    const center2X = 0.5 + Math.cos(elapsedSeconds * -1.3 + 2.1) * 0.30;
    const center2Y = 0.5 + Math.sin(elapsedSeconds * 0.7 + 1.2) * 0.25;

    for (let y = 0; y < size; y++) {
        const v = y * invSize;
        const rowOffset = y * size;
        for (let x = 0; x < size; x++) {
            const u = x * invSize;
            const pixelOffset = (rowOffset + x) * 4;

            if (mode === 'Thermal Heatmap') {
                const distSq1 = (u - center1X) ** 2 + (v - center1Y) ** 2;
                const distSq2 = (u - center2X) ** 2 + (v - center2Y) ** 2;
                const heat = Math.min(1, Math.exp(-distSq1 * 24) * 0.9 + Math.exp(-distSq2 * 28) * 0.85);

                pixels[pixelOffset] = Math.min(255, (heat * 420) | 0);
                pixels[pixelOffset + 1] = Math.min(255, Math.max(0, ((heat - 0.35) * 400) | 0));
                pixels[pixelOffset + 2] = Math.min(255, heat < 0.35 ? (40 + heat * 320) | 0 : Math.max(0, ((heat - 0.78) * 1100) | 0));
            } else {
                const radius1 = Math.hypot(u - center1X, v - center1Y);
                const radius2 = Math.hypot(u - center2X, v - center2Y);
                const wave = Math.min(1, Math.max(0, (Math.sin(radius1 * 42 - elapsedSeconds * 5) + Math.sin(radius2 * 42 - elapsedSeconds * 4.2)) * 0.25 + 0.5));

                pixels[pixelOffset] = (wave * 70) | 0;
                pixels[pixelOffset + 1] = (90 + wave * 165) | 0;
                pixels[pixelOffset + 2] = (140 + wave * 115) | 0;
            }
            pixels[pixelOffset + 3] = 255;
        }
    }
};

const renderTestPane = (redGPUContext, state, handlers) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Dynamic Heatmap', expanded: true});
            folder.addBinding(state, 'mode', {
                options: {
                    'Thermal Heatmap': 'Thermal Heatmap',
                    'Wave Interference': 'Wave Interference',
                },
            }).on('change', handlers.onModeChange);
            folder.addBinding(state, 'resolution', {
                options: {
                    '64 x 64': 64,
                    '128 x 128': 128,
                    '256 x 256': 256,
                    '512 x 512': 512,
                },
            }).on('change', (ev) => handlers.onResolutionChange(ev.value));
            folder.addBinding(state, 'speed', {min: 0.2, max: 3.0, step: 0.1});
            folder.addBinding(state, 'animate');
        },
    });
};
