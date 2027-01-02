import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] TextField3D 비교 예제 (World Size vs Pixel Size)
 * [EN] TextField3D Comparison Example (World Size vs Pixel Size)
 *
 * [KO] 깊이별 3쌍의 배치로 월드 단위 크기(worldSize)와 고정 픽셀 크기(usePixelSize)의 원근 크기 차이를 한눈에 비교합니다.
 * [EN] Compares World Size (worldSize) vs fixed Pixel Size (usePixelSize) across 3 depth levels to make perspective scaling immediately visible.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 14.5;
        controller.tilt = -22;
        controller.centerY = 0.8;
        controller.centerZ = -1.5;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.9;
        view.grid = true;
        redGPUContext.addView(view);

        const dirLight = new RedGPU.Light.DirectionalLight();
        dirLight.direction = [-0.6, -1.0, -0.8];
        dirLight.intensity = 1.6;
        scene.lightManager.addDirectionalLight(dirLight);

        const markerGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.34, 24, 24);
        const worldMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        worldMat.baseColorFactor = [1.0, 0.38, 0.38, 1.0];
        worldMat.metallicFactor = 0.35;
        worldMat.roughnessFactor = 0.28;

        const pixelMat = new RedGPU.Material.PBRMaterial(redGPUContext);
        pixelMat.baseColorFactor = [0.22, 0.74, 0.97, 1.0];
        pixelMat.metallicFactor = 0.35;
        pixelMat.roughnessFactor = 0.28;

        // [KO] Z축 깊이별 3쌍 배치: 왼쪽(World Size)은 원근 축소, 오른쪽(Pixel Size)은 화면 크기 고정
        // [EN] 3 depth pairs along Z: left (World Size) shrinks with distance, right (Pixel Size) stays constant on screen
        const depths = [4.2, -1.5, -9.0];
        const xOffsets = [2.4, 4.4, 7.2];
        const worldTexts = [];
        const pixelTexts = [];

        for (let i = 0; i < depths.length; i++) {
            const z = depths[i];
            const xOffset = xOffsets[i];
            const distLabel = z > 0 ? `z +${z}m` : `z ${z}m`;

            // Left: World Size Mode
            const worldMarker = new RedGPU.Display.Mesh(redGPUContext, markerGeo, worldMat);
            worldMarker.setPosition(-xOffset, 0.34, z);
            scene.addChild(worldMarker);

            const textWorld = new RedGPU.Display.TextField3D(
                redGPUContext,
                `<span style="color:#ff6b6b">World Size</span><br/><span style="font-size:0.65em;color:rgba(255,255,255,0.6)">${distLabel}</span>`
            );
            textWorld.fontFamily = 'sans-serif';
            textWorld.fontSize = 24;
            textWorld.setPosition(-xOffset, 1.45, z);
            textWorld.worldSize = 1.15;
            textWorld.background = 'transparent';
            scene.addChild(textWorld);
            worldTexts.push(textWorld);

            // Right: Pixel Size Mode
            const pixelMarker = new RedGPU.Display.Mesh(redGPUContext, markerGeo, pixelMat);
            pixelMarker.setPosition(xOffset, 0.34, z);
            scene.addChild(pixelMarker);

            const textPixel = new RedGPU.Display.TextField3D(
                redGPUContext,
                `<span style="color:#38bdf8">Pixel Size</span><br/><span style="font-size:0.78em;color:rgba(255,255,255,0.6)">${distLabel}</span>`
            );
            textPixel.fontFamily = 'sans-serif';
            textPixel.fontSize = 18;
            textPixel.setPosition(xOffset, 1.45, z);
            textPixel.worldSize = 1.15;
            textPixel.usePixelSize = true;
            textPixel.background = 'transparent';
            scene.addChild(textPixel);
            pixelTexts.push(textPixel);
        }

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, controller, worldTexts, pixelTexts);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, controller, worldTexts, pixelTexts) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const worldTarget = worldTexts[0];
            const pixelTarget = pixelTexts[0];

            const fCamera = pane.addFolder({title: 'Camera Distance', expanded: true});
            fCamera.addBinding(controller, 'distance', {min: 5, max: 35, step: 0.5});

            const fWorld = pane.addFolder({title: 'World Size Mode (Left)', expanded: true});
            fWorld.addBinding(worldTarget, 'worldSize', {min: 0.3, max: 3.5, step: 0.05})
                .on('change', (ev) => {
                    for (let i = 0; i < worldTexts.length; i++) worldTexts[i].worldSize = ev.value;
                });
            fWorld.addBinding(worldTarget, 'useBillboard')
                .on('change', (ev) => {
                    for (let i = 0; i < worldTexts.length; i++) worldTexts[i].useBillboard = ev.value;
                });

            const fPixel = pane.addFolder({title: 'Pixel Size Mode (Right)', expanded: true});
            fPixel.addBinding(pixelTarget, 'usePixelSize')
                .on('change', (ev) => {
                    for (let i = 0; i < pixelTexts.length; i++) pixelTexts[i].usePixelSize = ev.value;
                });
            fPixel.addBinding(pixelTarget, 'fontSize', {min: 12, max: 48, step: 1})
                .on('change', (ev) => {
                    for (let i = 0; i < pixelTexts.length; i++) pixelTexts[i].fontSize = ev.value;
                });
            fPixel.addBinding(pixelTarget, 'useBillboard')
                .on('change', (ev) => {
                    for (let i = 0; i < pixelTexts.length; i++) pixelTexts[i].useBillboard = ev.value;
                });
        }
    });
};
