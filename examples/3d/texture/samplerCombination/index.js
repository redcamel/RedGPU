import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Sampler Combination 예제
 * [EN] Sampler Combination example
 *
 * [KO] 단일 OrbitController를 공유하는 4×2 멀티뷰로 minFilter · magFilter · mipmapFilter 8종 전체 조합을 동일 시점에서 1:1 비교합니다.
 * [EN] Compares all 8 combinations of minFilter, magFilter, and mipmapFilter side-by-side in a 4×2 multi-view sharing a single OrbitController.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 3.8;
        controller.tilt = -18;
        controller.centerY = 0.1;
        controller.speedDistance = 0.25;

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 3500);
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        skybox.blur = 0.85;

        const filterModes = [
            RedGPU.GPU_FILTER_MODE.NEAREST,
            RedGPU.GPU_FILTER_MODE.LINEAR
        ];

        const combinations = [];
        filterModes.forEach((mipmapFilter) => {
            filterModes.forEach((minFilter) => {
                filterModes.forEach((magFilter) => {
                    combinations.push({minFilter, magFilter, mipmapFilter});
                });
            });
        });

        // [KO] 근거리(magFilter) · 중거리(mipmapFilter 경계) · 원거리(minFilter) 차이가 극명한 32×32 고대비 체커 텍스처
        // [EN] High-contrast 32×32 checkerboard texture highlighting magFilter (near), mipmapFilter (mid), and minFilter (far)
        const checkerDataUrl = createCheckerboardDataUrl(32, 4);
        const sharedTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, checkerDataUrl);
        const floorGeometry = new RedGPU.Primitive.Plane(redGPUContext, 1200, 1200);

        const cols = 4;
        const rows = 2;

        combinations.forEach((samplerConfig, index) => {
            const col = index % cols;
            const row = Math.floor(index / cols);

            const scene = new RedGPU.Display.Scene();
            const material = new RedGPU.Material.BitmapMaterial(redGPUContext, sharedTexture);
            material.textureScale = [480, 480];
            material.diffuseTextureSampler.minFilter = samplerConfig.minFilter;
            material.diffuseTextureSampler.magFilter = samplerConfig.magFilter;
            material.diffuseTextureSampler.mipmapFilter = samplerConfig.mipmapFilter;
            material.diffuseTextureSampler.addressModeU = RedGPU.GPU_ADDRESS_MODE.REPEAT;
            material.diffuseTextureSampler.addressModeV = RedGPU.GPU_ADDRESS_MODE.REPEAT;

            const floor = new RedGPU.Display.Mesh(redGPUContext, floorGeometry, material);
            floor.rotationX = -90;
            floor.y = -0.6;
            floor.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
            scene.addChild(floor);

            const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
            view.ibl = ibl;
            view.skybox = skybox;
            view.setSize(`${100 / cols}%`, `${100 / rows}%`);
            view.setPosition(`${(col * 100) / cols}%`, `${(row * 100) / rows}%`);
            redGPUContext.addView(view);
        });

        createMultiViewOverlay(combinations, cols, rows);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createCheckerboardDataUrl = (size, cellsPerSide) => {
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const step = size / cellsPerSide;
    for (let y = 0; y < cellsPerSide; y++) {
        for (let x = 0; x < cellsPerSide; x++) {
            const isLight = (x + y) % 2 === 0;
            ctx.fillStyle = isLight ? '#f8fafc' : '#0f172a';
            ctx.fillRect(x * step, y * step, step, step);
        }
    }
    return c.toDataURL('image/png');
};

const createMultiViewOverlay = (combinations, cols, rows) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        display: grid;
        grid-template-columns: repeat(${cols}, 1fr);
        grid-template-rows: repeat(${rows}, 1fr);
        pointer-events: none;
        z-index: 10;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    `;

    const badge = (key, mode) => {
        const isNearest = mode === RedGPU.GPU_FILTER_MODE.NEAREST;
        const color = isNearest ? '#fbbf24' : '#38bdf8';
        return `<span><span style="color:#94a3b8;">${key}</span> <b style="color:${color};">${mode}</b></span>`;
    };

    combinations.forEach(({minFilter, magFilter, mipmapFilter}, index) => {
        const row = Math.floor(index / cols);
        const cell = document.createElement('div');
        cell.style.cssText = `
            position: relative;
            border-right: 1px solid rgba(255, 255, 255, 0.16);
            border-bottom: 1px solid rgba(255, 255, 255, 0.16);
            box-sizing: border-box;
        `;

        const label = document.createElement('div');
        label.style.cssText = `
            position: absolute;
            left: 10px;
            ${row === 0 ? 'bottom: 10px;' : 'top: 10px;'}
            display: flex;
            flex-direction: column;
            gap: 2px;
            padding: 6px 9px;
            border-radius: 7px;
            background: rgba(15, 23, 42, 0.82);
            border: 1px solid rgba(255, 255, 255, 0.14);
            font-size: 11px;
            line-height: 1.3;
            backdrop-filter: blur(6px);
        `;
        label.innerHTML = `${badge('min', minFilter)}${badge('mag', magFilter)}${badge('mip', mipmapFilter)}`;
        cell.appendChild(label);
        overlay.appendChild(cell);
    });

    document.body.appendChild(overlay);
};

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext);
};
