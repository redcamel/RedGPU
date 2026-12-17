import * as RedGPU from "../../../../../dist/index.js?t=1797481657066";
import RedGPUExampleHelper from "../../../../exampleHelper/dist/index.js?t=1797481657066";

/**
 * [KO] DataTexture - Partial Update (부분 영역 갱신) 예제
 * [EN] DataTexture - Partial Update (Sub-Region Upload) Example
 *
 * [KO] 전체 텍스처를 다시 올리지 않고 변경된 사각형 영역만 updateData(patch, x, y, width, height)로 부분 업로드합니다.
 * [EN] Uploads only the modified rectangular sub-region via updateData(patch, x, y, width, height) instead of re-uploading the entire texture.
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
            patchSize: 32,
            autoPatch: true,
        };

        // [KO] 1. 전체 배경 텍스처(256x256)와 부분 패치용 버퍼 생성
        // [EN] 1. Create the full base texture (256x256) and a small patch buffer
        const TEXTURE_SIZE = 256;
        const basePixels = createBaseGridPixels(TEXTURE_SIZE);
        let patchPixels = new Uint8Array(state.patchSize * state.patchSize * 4);

        const dataTexture = new RedGPU.Resource.DataTexture(
            redGPUContext,
            basePixels,
            TEXTURE_SIZE,
            TEXTURE_SIZE,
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

        // [KO] 2. 지정한 (u, v) 위치의 작은 사각형 영역만 updateData()로 부분 업로드
        // [EN] 2. Upload only the small rectangular patch at (u, v) via updateData()
        let hueStep = 0;
        const stampPatch = (u, v) => {
            const patchSize = state.patchSize;
            const requiredBytes = patchSize * patchSize * 4;
            if (patchPixels.byteLength !== requiredBytes) {
                patchPixels = new Uint8Array(requiredBytes);
            }

            const startX = Math.min(TEXTURE_SIZE - patchSize, Math.max(0, Math.floor(u * TEXTURE_SIZE - patchSize * 0.5)));
            const startY = Math.min(TEXTURE_SIZE - patchSize, Math.max(0, Math.floor(v * TEXTURE_SIZE - patchSize * 0.5)));

            fillPatchPixels(patchPixels, patchSize, hueStep);
            hueStep += 0.08;

            dataTexture.updateData(patchPixels, startX, startY, patchSize, patchSize);
        };

        const clearTexture = () => {
            dataTexture.updateData(basePixels, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.autoPatch) {
                const seconds = time * 0.001;
                const u = 0.5 + Math.cos(seconds * 1.4) * 0.34;
                const v = 0.5 + Math.sin(seconds * 2.1) * 0.34;
                stampPatch(u, v);
            }
        });

        renderTestPane(redGPUContext, state, {
            onStampRandom: () => stampPatch(Math.random(), Math.random()),
            onClear: clearTexture,
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.innerHTML = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createBaseGridPixels = (size) => {
    const pixels = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            const offset = (y * size + x) * 4;
            const isGridLine = x % 32 === 0 || y % 32 === 0;
            pixels[offset] = isGridLine ? 46 : 18;
            pixels[offset + 1] = isGridLine ? 58 : 26;
            pixels[offset + 2] = isGridLine ? 84 : 46;
            pixels[offset + 3] = 255;
        }
    }
    return pixels;
};

const fillPatchPixels = (patchPixels, patchSize, huePhase) => {
    const red = (128 + Math.sin(huePhase) * 120) | 0;
    const green = (128 + Math.sin(huePhase + 2.1) * 120) | 0;
    const blue = (128 + Math.sin(huePhase + 4.2) * 120) | 0;

    for (let y = 0; y < patchSize; y++) {
        for (let x = 0; x < patchSize; x++) {
            const offset = (y * patchSize + x) * 4;
            const isBorder = x === 0 || y === 0 || x === patchSize - 1 || y === patchSize - 1;
            patchPixels[offset] = isBorder ? 255 : red;
            patchPixels[offset + 1] = isBorder ? 255 : green;
            patchPixels[offset + 2] = isBorder ? 255 : blue;
            patchPixels[offset + 3] = 255;
        }
    }
};

const renderTestPane = (redGPUContext, state, handlers) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Partial Update', expanded: true});
            folder.addBinding(state, 'patchSize', {
                options: {
                    '16 x 16': 16,
                    '32 x 32': 32,
                    '64 x 64': 64,
                },
            });
            folder.addBinding(state, 'autoPatch');
            folder.addButton({title: 'Stamp Random Patch'}).on('click', handlers.onStampRandom);
            folder.addButton({title: 'Clear'}).on('click', handlers.onClear);
        },
    });
};
