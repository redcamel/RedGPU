import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Max Anisotropy 예제
 * [EN] Max Anisotropy example
 *
 * [KO] 단일 OrbitController를 공유하는 3×1 멀티뷰로 maxAnisotropy(1, 4, 16)의 원거리 예각 선명도를 동일 시점에서 1:1 비교합니다.
 * [EN] Compares maxAnisotropy (1, 4, 16) clarity at oblique viewing angles side-by-side in a 3×1 multi-view sharing a single OrbitController.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 6;
        controller.tilt = -8;
        controller.centerY = 0.2;
        controller.speedDistance = 0.25;

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 3500);
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        skybox.blur = 0.85;

        const anisotropyValues = [1, 4, 16];
        const sharedTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/maxAnisotropy/maxAnisotropy.jpg');
        const floorGeometry = new RedGPU.Primitive.Plane(redGPUContext, 1200, 1200);
        const cols = anisotropyValues.length;

        anisotropyValues.forEach((value, index) => {
            const scene = new RedGPU.Display.Scene();

            // [KO] 각 뷰별 maxAnisotropy 설정 (1, 4, 16)
            // [EN] Configure maxAnisotropy per view (1, 4, 16)
            const material = new RedGPU.Material.BitmapMaterial(redGPUContext, sharedTexture);
            material.textureScale = [300, 300];
            material.diffuseTextureSampler.addressModeU = RedGPU.GPU_ADDRESS_MODE.REPEAT;
            material.diffuseTextureSampler.addressModeV = RedGPU.GPU_ADDRESS_MODE.REPEAT;
            material.diffuseTextureSampler.maxAnisotropy = value;

            const floor = new RedGPU.Display.Mesh(redGPUContext, floorGeometry, material);
            floor.rotationX = -90;
            floor.y = -0.6;
            floor.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
            scene.addChild(floor);

            const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
            view.ibl = ibl;
            view.skybox = skybox;
            view.setSize(`${100 / cols}%`, '100%');
            view.setPosition(`${(index * 100) / cols}%`, '0%');
            redGPUContext.addView(view);
        });

        createMultiViewOverlay(anisotropyValues);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createMultiViewOverlay = (anisotropyValues) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = `
        position: fixed;
        inset: 0;
        display: grid;
        grid-template-columns: repeat(${anisotropyValues.length}, 1fr);
        pointer-events: none;
        z-index: 10;
        font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    `;

    anisotropyValues.forEach((value, index) => {
        const cell = document.createElement('div');
        cell.style.cssText = `
            position: relative;
            ${index < anisotropyValues.length - 1 ? 'border-right: 1px solid rgba(255, 255, 255, 0.18);' : ''}
            box-sizing: border-box;
        `;

        const label = document.createElement('div');
        label.style.cssText = `
            position: absolute;
            top: 84px;
            left: 50%;
            transform: translateX(-50%);
            white-space: nowrap;
            font-size: 14px;
            letter-spacing: 0.2px;
            text-shadow: 0 1px 6px rgba(0, 0, 0, 0.55);
        `;
        label.innerHTML = `<span style="color:rgba(255,255,255,0.58);font-weight:500;">maxAnisotropy</span> <span style="color:#ffffff;font-weight:700;margin-left:4px;">${value}x</span>`;
        cell.appendChild(label);
        overlay.appendChild(cell);
    });

    document.body.appendChild(overlay);
};

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext);
};
