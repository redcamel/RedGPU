import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Sprite3D 예제
 * [EN] Sprite3D example
 *
 * [KO] 3D 공간에서 Sprite3D의 빌보드(Billboard), 픽셀 사이즈 모드, 텍스처 종횡비 자동 유지 기능을 시연합니다.
 * [EN] Demonstrates Sprite3D in 3D space, including billboard, pixel size mode, and automatic texture aspect ratio preservation.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 16;
        controller.tilt = -25;
        controller.centerY = 0.9;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.9;
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 머티리얼 생성 (투명 알파 1:1 다이아몬드 + 가로/세로 종횡비 테스트 텍스처)
        // [EN] Create materials (1:1 alpha crystal badge + wide/tall aspect ratio test textures)
        const materialDiamond = new RedGPU.Material.BitmapMaterial(
            redGPUContext,
            new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/2d/crystal_badge.webp')
        );
        const materialH = new RedGPU.Material.BitmapMaterial(
            redGPUContext,
            new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/texture/h_test.jpg')
        );
        const materialV = new RedGPU.Material.BitmapMaterial(
            redGPUContext,
            new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/texture/v_test.jpg')
        );

        const addLabel = (text, x, y, z) => {
            const label = new RedGPU.Display.TextField3D(redGPUContext, text);
            label.fontFamily = 'sans-serif';
            label.fontSize = 15;
            label.color = 'rgba(255, 255, 255, 0.82)';
            label.background = 'transparent';
            label.usePixelSize = true;
            label.setPosition(x, y, z);
            scene.addChild(label);
        };

        // [KO] 중앙 3종: 동일 worldSize(1.3) 종횡비 비교 (Wide / Square / Tall)
        // [EN] Center 3 sprites sharing worldSize(1.3) for aspect ratio comparison
        const mainSprite = new RedGPU.Display.Sprite3D(redGPUContext, materialDiamond);
        mainSprite.setPosition(0, 1.5, 0);
        mainSprite.worldSize = 1.3;
        scene.addChild(mainSprite);
        addLabel('Square (1:1)<br/><span style="font-size:0.75em;color:rgba(255,255,255,0.58)">512×512</span>', 0, 0.15, 0);

        const spriteH = new RedGPU.Display.Sprite3D(redGPUContext, materialH);
        spriteH.setPosition(-3.2, 1.5, 0);
        spriteH.worldSize = 1.3;
        scene.addChild(spriteH);
        addLabel('Wide (2.36:1)<br/><span style="font-size:0.75em;color:rgba(255,255,255,0.58)">707×300</span>', -3.2, 0.15, 0);

        const spriteV = new RedGPU.Display.Sprite3D(redGPUContext, materialV);
        spriteV.setPosition(3.2, 1.5, 0);
        spriteV.worldSize = 1.3;
        scene.addChild(spriteV);
        addLabel('Tall (0.70:1)<br/><span style="font-size:0.75em;color:rgba(255,255,255,0.58)">300×429</span>', 3.2, 0.15, 0);

        // [KO] 주변 8개 다이아몬드 360° 원형 배치 (3D 빌보드 공간감 + 겹침/잘림 방지)
        // [EN] Arrange 8 surrounding diamond sprites in a 360-degree ring for full billboard depth
        const spriteCount = 8;
        const circleRadius = 6.8;

        for (let i = 0; i < spriteCount; i++) {
            const angle = (i / spriteCount) * Math.PI * 2 + Math.PI / spriteCount;
            const instance = new RedGPU.Display.Sprite3D(redGPUContext, materialDiamond);
            instance.setPosition(
                Math.cos(angle) * circleRadius,
                0.85,
                Math.sin(angle) * circleRadius
            );
            instance.worldSize = 1.05;
            scene.addChild(instance);
        }

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, scene, mainSprite);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, scene, firstSprite) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Sprite3D', expanded: true});

            const sprites = scene.children.filter((child) => child instanceof RedGPU.Display.Sprite3D);
            const updateAllSprites = (key, value) => {
                for (let i = 0; i < sprites.length; i++) {
                    sprites[i][key] = value;
                }
            };

            folder.addBinding(firstSprite, 'useBillboard').on('change', (evt) => {
                updateAllSprites('useBillboard', evt.value);
            });

            folder.addBinding(firstSprite, 'usePixelSize').on('change', (evt) => {
                updateAllSprites('usePixelSize', evt.value);
                updateUIState();
            });

            const pixelSizeBinding = folder.addBinding(firstSprite, 'pixelSize', {
                min: 16, max: 512, step: 1
            }).on('change', (evt) => {
                updateAllSprites('pixelSize', evt.value);
            });

            const worldSizeBinding = folder.addBinding(firstSprite, 'worldSize', {
                min: 0.2, max: 5.0, step: 0.1
            }).on('change', (evt) => {
                updateAllSprites('worldSize', evt.value);
            });

            const updateUIState = () => {
                const isPixel = firstSprite.usePixelSize;
                pixelSizeBinding.disabled = !isPixel;
                worldSizeBinding.disabled = isPixel;
                pixelSizeBinding.refresh();
                worldSizeBinding.refresh();
            };

            updateUIState();
        }
    });
};
