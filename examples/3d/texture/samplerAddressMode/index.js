import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Sampler Address Mode 예제
 * [EN] Sampler Address Mode example
 *
 * [KO] 텍스처 샘플러의 Address Mode(clamp-to-edge, repeat, mirror-repeat) 3x3 전체 조합을 비교합니다.
 * [EN] Compares all 3x3 combinations of Texture Sampler Address Modes (clamp-to-edge, repeat, mirror-repeat).
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 12.6;
        controller.tilt = 0;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 3500);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.85;
        redGPUContext.addView(view);

        createAddressModeGrid(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createCellLabel = (redGPUContext, modeU, modeV) => {
    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.text =
        `<span style="display:inline-block;text-shadow:0 2px 10px rgba(0,0,0,0.25);color:#fff;">` +
        `${modeU}<br/>${modeV}` +
        `</span>`;
    label.fontSize = 48;
    label.letterSpacing = 0.4;
    label.lineHeight = 1.32;
    label.padding = '6px 18px';
    label.worldSize = 0.60;
    label.useBillboard = true;
    return label;
};

const createAddressModeGrid = (redGPUContext, scene) => {
    const addressModes = [
        RedGPU.GPU_ADDRESS_MODE.CLAMP_TO_EDGE,
        RedGPU.GPU_ADDRESS_MODE.REPEAT,
        RedGPU.GPU_ADDRESS_MODE.MIRRORED_REPEAT
    ];

    const tileSize = 2.95;
    const spacingX = 3.50;
    const spacingY = 3.85;
    const offsetY = 0.20;

    const geometry = new RedGPU.Primitive.Plane(redGPUContext, tileSize, tileSize);
    const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/texture/crate.png');

    addressModes.forEach((modeV, rowIndex) => {
        addressModes.forEach((modeU, colIndex) => {
            const x = (colIndex - 1) * spacingX;
            const y = (1 - rowIndex) * spacingY + offsetY;

            // [KO] 샘플러의 addressModeU, addressModeV 조합 설정
            // [EN] Set addressModeU and addressModeV combination on the sampler
            const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);
            material.textureScale = [2, 2];
            material.diffuseTextureSampler.addressModeU = modeU;
            material.diffuseTextureSampler.addressModeV = modeV;

            const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
            mesh.setPosition(x, y, 0);
            mesh.primitiveState.cullMode = RedGPU.GPU_CULL_MODE.NONE;
            scene.addChild(mesh);

            const label = createCellLabel(redGPUContext, modeU, modeV);
            label.setPosition(x, y - tileSize * 0.5 - 0.42, 0.05);
            scene.addChild(label);
        });
    });
};

const renderTestPane = (redGPUContext) => {
    new RedGPUExampleHelper(redGPUContext);
};
