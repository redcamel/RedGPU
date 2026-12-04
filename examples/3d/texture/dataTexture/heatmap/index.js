import * as RedGPU from "../../../../../dist/index.js";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js";

/**
 * [KO] DataTexture - Dynamic Heatmap (실시간 수치 스트리밍) 예제
 * [EN] DataTexture - Dynamic Heatmap (Real-Time Numeric Streaming) Example
 *
 * [KO] 매 프레임 사전 할당된 Uint8Array에 열화상·파동 수치를 계산하고 Zero-GC updateData()로 실시간 스트리밍합니다.
 * [EN] Computes live thermal heatmap and wave interference values in a pre-allocated Uint8Array and streams them via Zero-GC updateData().
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 9.5;
        controller.tilt = -24;
        controller.pan = 16;

        const scene = new RedGPU.Display.Scene();
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -2, -1]));

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {
            mode: 'Thermal Heatmap',
            resolution: 256,
            speed: 1.0,
            animate: true,
        };

        // [KO] 실시간 스트리밍용 사전 할당 버퍼와 DataTexture 생성
        // [EN] Create pre-allocated pixel buffer and DataTexture for real-time streaming
        const thermalLut = createThermalLut();
        let texSize = state.resolution;
        let pixels = new Uint8Array(texSize * texSize * 4);

        const dataTexture = new RedGPU.Resource.DataTexture(
            redGPUContext,
            pixels,
            texSize,
            texSize,
            {
                format: 'rgba8unorm',
                useMipmap: false,
                label: 'HeatmapDataTexture',
            }
        );

        const planeMat = new RedGPU.Material.BitmapMaterial(redGPUContext, dataTexture);
        planeMat.useDoubleSide = true;

        const plane = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Plane(redGPUContext, 5.8, 5.8),
            planeMat
        );
        plane.x = -1.6;
        scene.addChild(plane);

        const sphereMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        sphereMat.baseColorTexture = dataTexture;
        sphereMat.roughnessFactor = 0.35;

        const sphere = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 1.7, 48, 48),
            sphereMat
        );
        sphere.x = 2.9;
        scene.addChild(sphere);

        // [KO] 매 프레임 수치 배열을 갱신하고 updateData()로 제자리(In-place) 업로드
        // [EN] Update numeric buffer each frame and upload in-place via updateData()
        const updateFrame = (t) => {
            fillDynamicPixels(pixels, texSize, state.mode, t, thermalLut);
            dataTexture.updateData(pixels, 0, 0, texSize, texSize);
        };

        let elapsed = 0;
        let prevTime = 0;
        updateFrame(0);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = prevTime ? (time - prevTime) * 0.001 : 0;
            prevTime = time;

            if (state.animate) {
                elapsed += dt * state.speed;
                updateFrame(elapsed);
                sphere.rotationY = elapsed * 24;
            }
        });

        renderTestPane(redGPUContext, state, {
            onModeChange: () => updateFrame(elapsed),
            onResolutionChange: (newRes) => {
                texSize = newRes;
                pixels = new Uint8Array(texSize * texSize * 4);
                dataTexture.resize(texSize, texSize, pixels);
                updateFrame(elapsed);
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

const createThermalLut = () => {
    const lut = new Uint8Array(256 * 3);
    for (let i = 0; i < 256; i++) {
        const t = i / 255;
        let r, g, b;
        if (t < 0.25) {
            const k = t / 0.25;
            r = k * 90;
            g = k * 15;
            b = 28 + k * 120;
        } else if (t < 0.55) {
            const k = (t - 0.25) / 0.30;
            r = 90 + k * 145;
            g = 15 + k * 45;
            b = 148 * (1 - k);
        } else if (t < 0.82) {
            const k = (t - 0.55) / 0.27;
            r = 235 + k * 20;
            g = 60 + k * 165;
            b = k * 30;
        } else {
            const k = (t - 0.82) / 0.18;
            r = 255;
            g = 225 + k * 30;
            b = 30 + k * 225;
        }
        lut[i * 3] = Math.min(255, Math.max(0, r | 0));
        lut[i * 3 + 1] = Math.min(255, Math.max(0, g | 0));
        lut[i * 3 + 2] = Math.min(255, Math.max(0, b | 0));
    }
    return lut;
};

const fillDynamicPixels = (pixels, size, mode, t, thermalLut) => {
    const invS = 1 / size;
    const h1x = 0.5 + Math.cos(t * 0.9) * 0.28;
    const h1y = 0.5 + Math.sin(t * 1.1) * 0.28;
    const h2x = 0.5 + Math.cos(t * -1.3 + 2.1) * 0.30;
    const h2y = 0.5 + Math.sin(t * 0.7 + 1.2) * 0.25;
    const h3x = 0.5 + Math.sin(t * 0.6) * 0.22;
    const h3y = 0.5 + Math.cos(t * 1.4) * 0.30;

    for (let y = 0; y < size; y++) {
        const v = y * invS;
        const row = y * size;
        for (let x = 0; x < size; x++) {
            const u = x * invS;
            const off = (row + x) * 4;
            if (mode === 'Thermal Heatmap') {
                const d1 = (u - h1x) * (u - h1x) + (v - h1y) * (v - h1y);
                const d2 = (u - h2x) * (u - h2x) + (v - h2y) * (v - h2y);
                const d3 = (u - h3x) * (u - h3x) + (v - h3y) * (v - h3y);
                const heat = Math.exp(-d1 * 24) * 0.85 + Math.exp(-d2 * 30) * 0.75 + Math.exp(-d3 * 36) * 0.65;
                const lutIdx = Math.min(255, Math.max(0, (heat * 255) | 0)) * 3;
                pixels[off] = thermalLut[lutIdx];
                pixels[off + 1] = thermalLut[lutIdx + 1];
                pixels[off + 2] = thermalLut[lutIdx + 2];
            } else {
                const r1 = Math.hypot(u - h1x, v - h1y);
                const r2 = Math.hypot(u - h2x, v - h2y);
                const w = Math.min(1, Math.max(0, (Math.sin(r1 * 42 - t * 5.0) + Math.sin(r2 * 42 - t * 4.2)) * 0.25 + 0.5));
                pixels[off] = (w * 70) | 0;
                pixels[off + 1] = (90 + w * 165) | 0;
                pixels[off + 2] = (140 + w * 115) | 0;
            }
            pixels[off + 3] = 255;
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
