import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Sprite3D 비교 예제 (World Size vs Standard Mesh vs Pixel Size)
 * [EN] Sprite3D Comparison Example (World Size vs Standard Mesh vs Pixel Size)
 *
 * [KO] 깊이별 3단계 배치로 월드 단위 크기(worldSize), 기준 3D 메쉬, 고정 픽셀 크기(pixelSize) 모드의 원근 크기 차이를 비교 시연합니다.
 * [EN] Compares World Size (worldSize), Standard 3D Mesh, and fixed Pixel Size (pixelSize) across 3 depth levels to visualize perspective scaling.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 16.5;
        controller.tilt = -24;
        controller.centerY = 0.9;
        controller.centerZ = -1.5;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight();
        directionalLight.direction = [-0.6, -1.0, -0.8];
        directionalLight.intensity = 1.6;
        scene.lightManager.addDirectionalLight(directionalLight);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.9;
        view.grid = true;
        redGPUContext.addView(view);

        const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/2d/crystal_badge.webp');
        const spriteMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);

        const refGeo = new RedGPU.Primitive.Box(redGPUContext, 1.6, 1.6, 1.6);
        const refMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        refMaterial.baseColorFactor = [0.82, 0.85, 0.90, 1.0];
        refMaterial.metallicFactor = 0.55;
        refMaterial.roughnessFactor = 0.28;

        // [KO] Z축 3단계 깊이별 3열 비교 배치 (왼쪽: World Size, 중앙: Standard Mesh, 오른쪽: Pixel Size)
        // [EN] 3-depth x 3-column layout (Left: World Size, Center: Standard Mesh, Right: Pixel Size)
        const depths = [4.0, -2.0, -9.0];
        const xOffsets = [4.2, 5.2, 6.4];
        const worldSprites = [];
        const pixelSprites = [];

        for (let i = 0; i < depths.length; i++) {
            const z = depths[i];
            const xOffset = xOffsets[i];

            const spriteWorld = new RedGPU.Display.Sprite3D(redGPUContext, spriteMaterial);
            spriteWorld.worldSize = 1.6;
            spriteWorld.setPosition(-xOffset, 0.8, z);
            scene.addChild(spriteWorld);
            worldSprites.push(spriteWorld);

            const refBox = new RedGPU.Display.Mesh(redGPUContext, refGeo, refMaterial);
            refBox.setPosition(0, 0.8, z);
            scene.addChild(refBox);

            const spritePixel = new RedGPU.Display.Sprite3D(redGPUContext, spriteMaterial);
            spritePixel.usePixelSize = true;
            spritePixel.pixelSize = 72;
            spritePixel.setPosition(xOffset, 0.8, z);
            scene.addChild(spritePixel);
            pixelSprites.push(spritePixel);
        }

        const addHeader = (title, sub, x, color) => {
            const label = new RedGPU.Display.TextField3D(
                redGPUContext,
                `<b style="color:${color}">${title}</b><br/><span style="font-size:0.72em;color:rgba(255,255,255,0.65)">${sub}</span>`
            );
            label.fontFamily = 'sans-serif';
            label.fontSize = 18;
            label.background = 'transparent';
            label.usePixelSize = true;
            label.setPosition(x, 3.6, -9.0);
            scene.addChild(label);
        };

        addHeader('World Size', 'Scales with Distance', -6.4, '#ff6b6b');
        addHeader('Standard Mesh', '1.6m Reference Box', 0, '#ffffff');
        addHeader('Pixel Size', 'Fixed Screen Pixels', 6.4, '#38bdf8');

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, worldSprites, pixelSprites);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, worldSprites, pixelSprites) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const worldTarget = worldSprites[0];
            const pixelTarget = pixelSprites[0];

            const fWorld = pane.addFolder({title: 'World Size Mode (Left)', expanded: true});
            fWorld.addBinding(worldTarget, 'worldSize', {min: 0.4, max: 4.0, step: 0.1})
                .on('change', (ev) => {
                    for (let i = 0; i < worldSprites.length; i++) worldSprites[i].worldSize = ev.value;
                });
            fWorld.addBinding(worldTarget, 'useBillboard')
                .on('change', (ev) => {
                    for (let i = 0; i < worldSprites.length; i++) worldSprites[i].useBillboard = ev.value;
                });

            const fPixel = pane.addFolder({title: 'Pixel Size Mode (Right)', expanded: true});
            fPixel.addBinding(pixelTarget, 'pixelSize', {min: 24, max: 256, step: 1})
                .on('change', (ev) => {
                    for (let i = 0; i < pixelSprites.length; i++) pixelSprites[i].pixelSize = ev.value;
                });
            fPixel.addBinding(pixelTarget, 'useBillboard')
                .on('change', (ev) => {
                    for (let i = 0; i < pixelSprites.length; i++) pixelSprites[i].useBillboard = ev.value;
                });
        }
    });
};
