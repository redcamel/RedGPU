import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] SpriteSheet3D 예제
 * [EN] SpriteSheet3D example
 *
 * [KO] 3D 공간에서 SpriteSheet3D의 사용법과 애니메이션 제어, 빌보드 및 픽셀 사이즈 기능을 시연합니다.
 * [EN] Demonstrates the usage of SpriteSheet3D in 3D space, including animation control, billboard, and pixel size features.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 15.5;
        controller.tilt = -24;
        controller.centerY = 0.85;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.9;
        view.grid = true;
        redGPUContext.addView(view);

        // [KO] 스프라이트 시트 정보 및 중앙 히어로 SpriteSheet3D 생성
        // [EN] Create SpriteSheetInfo and center hero SpriteSheet3D
        const spriteSheetInfo = new RedGPU.Display.SpriteSheetInfo(
            redGPUContext,
            '../../../assets/spriteSheet/spriteSheet.png',
            5, 3, {frameRate: 24}
        );

        const mainSpriteSheet = new RedGPU.Display.SpriteSheet3D(redGPUContext, spriteSheetInfo);
        mainSpriteSheet.worldSize = 2.0;
        mainSpriteSheet.y = 1.0;
        scene.addChild(mainSpriteSheet);

        // [KO] 주변 8개 SpriteSheet3D를 360° 원형으로 바닥 위 배치
        // [EN] Arrange 8 surrounding SpriteSheet3D instances in a 360-degree ring above the floor
        const spriteCount = 8;
        const circleRadius = 5.8;

        for (let i = 0; i < spriteCount; i++) {
            const angle = (i / spriteCount) * Math.PI * 2 + Math.PI / spriteCount;
            const instance = new RedGPU.Display.SpriteSheet3D(redGPUContext, spriteSheetInfo);
            instance.worldSize = 1.25;
            instance.setPosition(
                Math.cos(angle) * circleRadius,
                0.65,
                Math.sin(angle) * circleRadius
            );
            scene.addChild(instance);
        }

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, () => {
        });

        renderTestPane(redGPUContext, scene, mainSpriteSheet);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, scene, target) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'SpriteSheet3D', expanded: true});
            const sprites = scene.children.filter((c) => c instanceof RedGPU.Display.SpriteSheet3D);

            const updateAll = (key, value) => {
                for (let i = 0; i < sprites.length; i++) {
                    const c = sprites[i];
                    if (key === 'play') c.play();
                    else if (key === 'pause') c.pause();
                    else if (key === 'stop') c.stop();
                    else c[key] = value;
                }
            };

            folder.addBinding(target, 'useBillboard').on('change', (evt) => {
                updateAll('useBillboard', evt.value);
            });

            folder.addBinding(target, 'usePixelSize').on('change', (evt) => {
                updateAll('usePixelSize', evt.value);
                updateUIState();
            });

            const pixelSizeBinding = folder.addBinding(target, 'pixelSize', {
                min: 16, max: 512, step: 1
            }).on('change', (evt) => {
                updateAll('pixelSize', evt.value);
            });

            const worldSizeBinding = folder.addBinding(target, 'worldSize', {
                min: 0.2, max: 5.0, step: 0.1
            }).on('change', (evt) => {
                const ratio = evt.value / 2.0;
                target.worldSize = evt.value;
                for (let i = 1; i < sprites.length; i++) {
                    sprites[i].worldSize = Math.max(0.2, 1.25 * ratio);
                }
            });

            folder.addBlade({view: 'separator'});

            folder.addBinding(target, 'loop').on('change', (evt) => updateAll('loop', evt.value));
            folder.addBinding(target, 'frameRate', {
                min: 0, max: 60, step: 1
            }).on('change', (evt) => updateAll('frameRate', evt.value));
            folder.addBinding(target, 'startIndex', {
                min: 0, max: 14, step: 1
            }).on('change', (evt) => updateAll('startIndex', evt.value));
            folder.addBinding(target, 'endIndex', {
                min: 0, max: 14, step: 1
            }).on('change', (evt) => updateAll('endIndex', evt.value));

            const btnFolder = folder.addFolder({title: 'Actions', expanded: true});
            ['Play', 'Pause', 'Stop'].forEach((title) => {
                btnFolder.addButton({title}).on('click', () => updateAll(title.toLowerCase()));
            });
            btnFolder.addButton({title: 'Play Reverse'}).on('click', () => {
                const from = target.endIndex;
                const to = target.startIndex;
                for (let i = 0; i < sprites.length; i++) {
                    sprites[i].play(from, to);
                }
                pane.refresh();
            });

            const monitor = pane.addFolder({title: 'Status Monitoring', expanded: false});
            ['state', 'currentIndex', 'startIndex', 'endIndex', 'totalFrame', 'segmentW', 'segmentH'].forEach((key) => {
                monitor.addBinding(target, key, {readonly: true, interval: 100});
            });

            const updateUIState = () => {
                const isPixel = target.usePixelSize;
                pixelSizeBinding.disabled = !isPixel;
                worldSizeBinding.disabled = isPixel;
                pixelSizeBinding.refresh();
                worldSizeBinding.refresh();
            };

            updateUIState();
        }
    });
};
