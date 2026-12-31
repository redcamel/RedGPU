import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] 2D Object Tint 예제
 * [EN] 2D Object Tint example
 *
 * [KO] 다양한 2D 객체(ColorMaterial, BitmapMaterial, SpriteSheet2D, TextField2D)에 틴트를 일괄 적용하고 비교합니다.
 * [EN] Demonstrates batch applying and comparing tint colors across various 2D objects (ColorMaterial, BitmapMaterial, SpriteSheet2D, TextField2D).
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View2D(redGPUContext, scene);
        view.toneMappingManager.mode = RedGPU.ToneMapping.TONE_MAPPING_MODE.LINEAR;
        redGPUContext.addView(view);

        // [KO] 4종 2D 객체(Color, Bitmap, SpriteSheet2D, TextField2D) 생성 및 틴트 일괄 설정
        // [EN] Create four 2D objects (Color, Bitmap, SpriteSheet2D, TextField2D) and apply tint
        const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/UV_Grid_Sm.jpg');

        const sprite2DColor = new RedGPU.Display.Sprite2D(
            redGPUContext,
            new RedGPU.Material.ColorMaterial(redGPUContext, '#cf8989')
        );
        sprite2DColor.setSize(160, 160);

        const sprite2DBitmap = new RedGPU.Display.Sprite2D(
            redGPUContext,
            new RedGPU.Material.BitmapMaterial(redGPUContext, texture)
        );
        sprite2DBitmap.setSize(160, 160);

        const spriteSheetInfo = new RedGPU.Display.SpriteSheetInfo(
            redGPUContext,
            '../../../assets/spriteSheet/spriteSheet.png',
            5,
            3,
            {frameRate: 24}
        );
        const spriteSheet2D = new RedGPU.Display.SpriteSheet2D(redGPUContext, spriteSheetInfo);

        const textField2D = new RedGPU.Display.TextField2D(redGPUContext);
        textField2D.text = 'RedGPU';
        textField2D.fontSize = 36;
        textField2D.fontWeight = 'bold';

        const tintTargets = [sprite2DColor, sprite2DBitmap, spriteSheet2D, textField2D];
        const targetLabels = ['ColorMaterial', 'BitmapMaterial', 'SpriteSheet2D', 'TextField2D'];

        tintTargets.forEach((target, index) => {
            target.material.useTint = true;
            target.material.tint.setColorByRGBA(255, 128, 0, 0.85);

            const label = new RedGPU.Display.TextField2D(redGPUContext);
            label.text = targetLabels[index];
            label.fontSize = 13;
            label.setPosition(0, 102);
            target.addChild(label);

            scene.addChild(target);
        });

        const updateLayout = (width, height) => {
            const centerX = Math.floor(width / 2);
            const centerY = Math.floor(height / 2);
            const cols = width >= 900 ? 4 : 2;
            const rows = Math.ceil(tintTargets.length / cols);
            const gapX = 210;
            const gapY = 230;
            const startX = centerX - ((cols - 1) * gapX) / 2;
            const startY = centerY - ((rows - 1) * gapY) / 2;

            tintTargets.forEach((target, index) => {
                const col = index % cols;
                const row = Math.floor(index / cols);
                target.setPosition(Math.floor(startX + col * gapX), Math.floor(startY + row * gapY));
            });
        };

        redGPUContext.onResize = (resizeEvent) => {
            const {width, height} = resizeEvent.screenRectObject;
            updateLayout(width, height);
        };
        updateLayout(redGPUContext.screenRectObject.width, redGPUContext.screenRectObject.height);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, tintTargets);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, tintTargets) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: '2D Objects Tint', expanded: true});
            const firstMaterial = tintTargets[0].material;
            const tintConfig = {
                useTint: firstMaterial.useTint,
                tintBlendMode: RedGPU.Material.TINT_BLEND_MODE[firstMaterial.tintBlendMode],
                tint: {
                    r: firstMaterial.tint.r,
                    g: firstMaterial.tint.g,
                    b: firstMaterial.tint.b,
                    a: firstMaterial.tint.a
                }
            };

            folder.addBinding(tintConfig, 'useTint').on('change', (ev) => {
                tintTargets.forEach((target) => {
                    target.material.useTint = ev.value;
                });
            });

            folder.addBinding(tintConfig, 'tintBlendMode', {
                options: RedGPU.Material.TINT_BLEND_MODE
            }).on('change', (ev) => {
                tintTargets.forEach((target) => {
                    target.material.tintBlendMode = ev.value;
                });
            });

            folder.addBlade({view: 'separator'});

            folder.addBinding(tintConfig, 'tint', {
                picker: 'inline',
                view: 'color',
                expanded: true
            }).on('change', (ev) => {
                const r = Math.floor(ev.value.r);
                const g = Math.floor(ev.value.g);
                const b = Math.floor(ev.value.b);
                const a = ev.value.a;
                tintTargets.forEach((target) => {
                    target.material.tint.setColorByRGBA(r, g, b, a);
                });
            });
        }
    });
};
