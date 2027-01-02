import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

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
        controller.distance = 10.5;
        controller.tilt = -12;
        controller.pan = 16;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.direction = [-0.6, -1.0, -0.8];
        directionalLight.intensity = 1.6;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.9;
        redGPUContext.addView(view);

        const state = {
            mode: 'Thermal Heatmap',
            resolution: 256,
            speed: 1.0,
            animate: true,
        };

        // [KO] 사전 할당된 픽셀 버퍼와 DataTexture 생성
        // [EN] Create a pre-allocated pixel buffer and DataTexture
        let textureSize = state.resolution;
        let pixels = new Uint8Array(textureSize * textureSize * 4);

        const dataTexture = new RedGPU.Resource.DataTexture(
            redGPUContext,
            pixels,
            textureSize,
            textureSize,
            {format: 'rgba8unorm'}
        );

        // [KO] 다크 메탈릭 디스플레이 베젤 프레임
        // [EN] Dark metallic display bezel frame
        const bezelMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        bezelMat.baseColorFactor = [0.10, 0.11, 0.14, 1.0];
        bezelMat.metallicFactor = 0.85;
        bezelMat.roughnessFactor = 0.28;

        const bezel = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 6.36, 6.36, 0.18),
            bezelMat
        );
        bezel.z = -0.11;
        scene.addChild(bezel);

        const material = new RedGPU.Material.BitmapMaterial(redGPUContext, dataTexture);
        const plane = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Plane(redGPUContext, 6, 6),
            material
        );
        scene.addChild(plane);

        // [KO] 매 프레임 수치 배열을 채우고 updateData()로 제자리 업로드
        // [EN] Fill the numeric pixel buffer each frame and upload in-place via updateData()
        const updateFrame = (elapsedSeconds) => {
            fillDynamicPixels(pixels, textureSize, state.mode, elapsedSeconds);
            dataTexture.updateData(pixels, 0, 0, textureSize, textureSize);
        };

        let elapsedSeconds = 0;
        let previousTime = 0;
        updateFrame(0);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = previousTime ? Math.min((time - previousTime) * 0.001, 0.1) : 0;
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
    }
);

const fillDynamicPixels = (pixels, size, mode, elapsedSeconds) => {
    const invSize = 1 / size;
    const center1X = 0.5 + Math.cos(elapsedSeconds * 0.9) * 0.28;
    const center1Y = 0.5 + Math.sin(elapsedSeconds * 1.1) * 0.26;
    const center2X = 0.5 + Math.cos(elapsedSeconds * -1.2 + 2.2) * 0.28;
    const center2Y = 0.5 + Math.sin(elapsedSeconds * 0.8 + 2.4) * 0.26;
    const center3X = 0.5 + Math.cos(elapsedSeconds * 0.7 + 4.3) * 0.24;
    const center3Y = 0.5 + Math.sin(elapsedSeconds * -1.0 + 4.1) * 0.24;

    for (let y = 0; y < size; y++) {
        const v = y * invSize;
        const rowOffset = y * size;
        for (let x = 0; x < size; x++) {
            const u = x * invSize;
            const pixelOffset = (rowOffset + x) * 4;

            if (mode === 'Thermal Heatmap') {
                const d1 = (u - center1X) ** 2 + (v - center1Y) ** 2;
                const d2 = (u - center2X) ** 2 + (v - center2Y) ** 2;
                const d3 = (u - center3X) ** 2 + (v - center3Y) ** 2;
                const heat = Math.min(
                    1,
                    Math.exp(-d1 * 28) * 0.92 + Math.exp(-d2 * 30) * 0.85 + Math.exp(-d3 * 34) * 0.78
                );

                pixels[pixelOffset] = Math.min(255, (heat * 420) | 0);
                pixels[pixelOffset + 1] = Math.min(255, Math.max(0, ((heat - 0.35) * 400) | 0));
                pixels[pixelOffset + 2] = Math.min(
                    255,
                    heat < 0.35 ? (36 + heat * 320) | 0 : Math.max(0, ((heat - 0.78) * 1100) | 0)
                );
            } else {
                const r1 = Math.hypot(u - center1X, v - center1Y);
                const r2 = Math.hypot(u - center2X, v - center2Y);
                const r3 = Math.hypot(u - center3X, v - center3Y);
                const wave = Math.min(
                    1,
                    Math.max(
                        0,
                        (Math.sin(r1 * 40 - elapsedSeconds * 5) +
                            Math.sin(r2 * 40 - elapsedSeconds * 4.2) +
                            Math.sin(r3 * 36 - elapsedSeconds * 3.6)) * 0.18 + 0.5
                    )
                );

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
