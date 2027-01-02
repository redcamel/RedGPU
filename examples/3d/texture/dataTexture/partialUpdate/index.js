import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] DataTexture - Partial Update (부분 영역 갱신) 예제
 * [EN] DataTexture - Partial Update (Sub-Region Upload) Example
 *
 * [KO] 전체 텍스처를 다시 올리지 않고 변경된 사각형 영역만 updateData(patch, x, y, width, height)로 부분 업로드합니다. 평면 클릭으로도 원하는 위치에 직접 패치를 찍을 수 있습니다.
 * [EN] Uploads only the modified rectangular sub-region via updateData(patch, x, y, width, height). You can also click the surface to stamp a patch directly at the clicked UV position.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 10.5;
        controller.tilt = -12;
        controller.pan = -16;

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
            patchSize: 32,
            autoPatch: true,
        };

        // [KO] 전체 배경 텍스처(256x256)와 부분 패치용 버퍼 생성
        // [EN] Create the full base texture (256x256) and a small patch buffer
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

        // [KO] 지정한 (u, v) 위치의 작은 사각형 영역만 updateData()로 부분 업로드
        // [EN] Upload only the small rectangular patch at (u, v) via updateData()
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
            hueStep += 0.16;

            dataTexture.updateData(patchPixels, startX, startY, patchSize, patchSize);
        };

        plane.addListener('down', (e) => {
            const u = e.uv ? e.uv[0] : (e.localX / 6 + 0.5);
            const v = e.uv ? e.uv[1] : (0.5 - e.localY / 6);
            stampPatch(u, v);
        });

        const clearTexture = () => {
            dataTexture.updateData(basePixels, 0, 0, TEXTURE_SIZE, TEXTURE_SIZE);
        };

        let prevTime = 0;
        let elapsed = 0;
        let stampAcc = 0;
        const STAMP_INTERVAL = 1 / 20;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const dt = prevTime ? Math.min((time - prevTime) * 0.001, 0.1) : 0;
            prevTime = time;

            if (state.autoPatch) {
                elapsed += dt;
                stampAcc += dt;
                if (stampAcc >= STAMP_INTERVAL) {
                    stampAcc %= STAMP_INTERVAL;
                    const u = 0.5 + Math.cos(elapsed * 1.4) * 0.34;
                    const v = 0.5 + Math.sin(elapsed * 2.1) * 0.34;
                    stampPatch(u, v);
                }
            }
        });

        renderTestPane(redGPUContext, state, {
            onStampRandom: () => stampPatch(Math.random(), Math.random()),
            onClear: clearTexture,
        });
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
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
