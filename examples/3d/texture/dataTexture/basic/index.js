import * as RedGPU from "../../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] DataTexture - Basic (프로시저럴 생성 & 리사이즈) 예제
 * [EN] DataTexture - Basic (Procedural Generation & Resize) Example
 *
 * [KO] 이미지 파일 없이 순수 Uint8Array로 DataTexture를 생성하고 resize()로 해상도를 실시간 전환합니다.
 * [EN] Creates a DataTexture directly from a pure Uint8Array without image files and dynamically changes resolution with resize().
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 8;
        controller.tilt = -22;
        controller.pan = 24;

        const scene = new RedGPU.Display.Scene();
        scene.lightManager.addDirectionalLight(new RedGPU.Light.DirectionalLight([-1, -2, -1]));

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        redGPUContext.addView(view);

        const state = {
            pattern: 'Checker LUT',
            resolution: 128,
            cells: 8,
            rotate: true,
        };

        // [KO] 순수 Uint8Array 수치 데이터로 DataTexture 생성
        // [EN] Create a DataTexture directly from a pure Uint8Array numeric buffer
        let pixels = new Uint8Array(state.resolution * state.resolution * 4);
        fillProceduralPixels(pixels, state.resolution, state.pattern, state.cells);

        const dataTexture = new RedGPU.Resource.DataTexture(
            redGPUContext,
            pixels,
            state.resolution,
            state.resolution,
            {
                format: 'rgba8unorm',
                useMipmap: false,
                label: 'BasicDataTexture',
            }
        );

        // [KO] 동일한 DataTexture를 BitmapMaterial과 PBRMaterial에 각각 바인딩
        // [EN] Bind the same DataTexture to both BitmapMaterial and PBRMaterial
        const box = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2.6, 2.6, 2.6),
            new RedGPU.Material.BitmapMaterial(redGPUContext, dataTexture)
        );
        box.x = -1.9;
        scene.addChild(box);

        const sphereMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        sphereMat.baseColorTexture = dataTexture;
        sphereMat.roughnessFactor = 0.35;

        const sphere = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 1.55, 48, 48),
            sphereMat
        );
        sphere.x = 2.0;
        scene.addChild(sphere);

        // [KO] 해상도나 패턴 변경 시 새 배열을 채워 dataTexture.resize()로 반영
        // [EN] Refill buffer and apply via dataTexture.resize() when resolution or pattern changes
        const rebuild = () => {
            const size = state.resolution;
            if (pixels.byteLength !== size * size * 4) {
                pixels = new Uint8Array(size * size * 4);
            }
            fillProceduralPixels(pixels, size, state.pattern, state.cells);
            dataTexture.resize(size, size, pixels);
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.rotate) {
                const sec = time * 0.001;
                box.rotationY = sec * 24;
                sphere.rotationY = -sec * 20;
            }
        });

        renderTestPane(redGPUContext, state, rebuild);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const fillProceduralPixels = (pixels, size, pattern, cells) => {
    const inv = 1 / size;
    for (let y = 0; y < size; y++) {
        const v = y * inv;
        const row = y * size;
        for (let x = 0; x < size; x++) {
            const u = x * inv;
            const off = (row + x) * 4;
            if (pattern === 'Checker LUT') {
                const cx = Math.floor(u * cells);
                const cy = Math.floor(v * cells);
                const mul = ((cx + cy) & 1) === 0 ? 1.0 : 0.32;
                pixels[off] = (u * 255 * mul) | 0;
                pixels[off + 1] = (v * 255 * mul) | 0;
                pixels[off + 2] = ((1 - u * 0.5) * 240 * mul) | 0;
            } else if (pattern === 'Radial Gradient') {
                const d = Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 2.0);
                const invD = 1 - d;
                pixels[off] = (30 + invD * 225) | 0;
                pixels[off + 1] = (60 + invD * 170) | 0;
                pixels[off + 2] = (120 + d * 135) | 0;
            } else {
                const band = Math.floor(u * cells) / Math.max(1, cells - 1);
                pixels[off] = (band * 255) | 0;
                pixels[off + 1] = ((1 - band * 0.6) * 210) | 0;
                pixels[off + 2] = (255 - band * 180) | 0;
            }
            pixels[off + 3] = 255;
        }
    }
};

const renderTestPane = (redGPUContext, state, onRebuild) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'DataTexture Basic', expanded: true});
            folder.addBinding(state, 'pattern', {
                options: {
                    'Checker LUT': 'Checker LUT',
                    'Radial Gradient': 'Radial Gradient',
                    'Stepped Ramp': 'Stepped Ramp',
                },
            }).on('change', onRebuild);
            folder.addBinding(state, 'resolution', {
                options: {
                    '16 x 16': 16,
                    '64 x 64': 64,
                    '128 x 128': 128,
                    '256 x 256': 256,
                },
            }).on('change', onRebuild);
            folder.addBinding(state, 'cells', {min: 2, max: 16, step: 1}).on('change', onRebuild);
            folder.addBinding(state, 'rotate');
        },
    });
};
