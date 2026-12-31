import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Tint Basic 예제 (2D)
 * [EN] Tint Basic example (2D)
 *
 * [KO] 2D 객체의 원본(Original)과 틴트(Tint) 프리뷰, 그리고 23종 `TINT_BLEND_MODE` 합성 결과를 실시간으로 비교합니다.
 * [EN] Compares the original 2D sprite, interactive tint preview, and all 23 `TINT_BLEND_MODE` results in real time.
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

        const texture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/UV_Grid_Sm.jpg');

        // [KO] 상단 원본(Original)과 인터랙티브 프리뷰(Preview) 생성
        // [EN] Create top original and interactive preview sprites
        const originalSprite = createLabeledSprite(redGPUContext, texture, 148, 'Original', 92, 13);
        scene.addChild(originalSprite);

        const previewSprite = createLabeledSprite(redGPUContext, texture, 148, 'Preview (MULTIPLY)', 92, 13);
        previewSprite.material.useTint = true;
        previewSprite.material.tintBlendMode = RedGPU.Material.TINT_BLEND_MODE.MULTIPLY;
        previewSprite.material.tint.setColorByRGBA(255, 128, 0, 0.75);
        const previewTitle = previewSprite.children[0];
        scene.addChild(previewSprite);

        // [KO] 하단 23종 TINT_BLEND_MODE 전체 비교 그리드 생성
        // [EN] Create bottom comparison grid for all 23 TINT_BLEND_MODE values
        const {gridGroup, gridMaterials} = createTintModeGrid(redGPUContext, scene, texture);
        const tintMaterials = [previewSprite.material, ...gridMaterials];

        const updateLayout = (width, height) => {
            const centerX = Math.floor(width / 2);
            const topY = Math.max(108, Math.min(148, Math.floor(height * 0.19)));
            const pairGap = Math.min(115, Math.max(88, Math.floor(width * 0.12)));

            originalSprite.setPosition(centerX - pairGap, topY);
            previewSprite.setPosition(centerX + pairGap, topY);

            const spacingX = 112;
            const spacingY = 112;
            const maxCols = Math.min(6, Math.max(2, Math.floor((width - 40) / spacingX)));
            const count = gridGroup.children.length;
            const numRows = Math.ceil(count / maxCols);
            const gridHeight = (numRows - 1) * spacingY;
            const gridStartY = Math.max(
                topY + 158,
                Math.floor(topY + 126 + (height - (topY + 126) - gridHeight) / 2)
            );

            gridGroup.setPosition(centerX, gridStartY, 0);

            for (let i = 0; i < count; i++) {
                const item = gridGroup.children[i];
                const row = Math.floor(i / maxCols);
                const col = i % maxCols;
                const itemsInRow = Math.min(count - row * maxCols, maxCols);
                const startX = -((itemsInRow - 1) * spacingX) / 2;

                item.x = Math.floor(startX + col * spacingX);
                item.y = Math.floor(row * spacingY);
                item.z = 0;
            }
        };

        redGPUContext.onResize = (resizeEvent) => {
            const {width, height} = resizeEvent.screenRectObject;
            updateLayout(width, height);
        };
        updateLayout(redGPUContext.screenRectObject.width, redGPUContext.screenRectObject.height);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, previewSprite, previewTitle, tintMaterials);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

function createLabeledSprite(redGPUContext, texture, size, labelText, labelOffsetY, fontSize) {
    const material = new RedGPU.Material.BitmapMaterial(redGPUContext, texture);
    const sprite = new RedGPU.Display.Sprite2D(redGPUContext, material);
    sprite.setSize(size, size);

    const title = new RedGPU.Display.TextField2D(redGPUContext);
    title.text = labelText;
    title.fontSize = fontSize;
    title.setPosition(0, labelOffsetY);
    sprite.addChild(title);

    return sprite;
}

function createTintModeGrid(redGPUContext, scene, texture) {
    const gridGroup = new RedGPU.Display.Group3D();
    scene.addChild(gridGroup);

    const gridMaterials = [];

    Object.entries(RedGPU.Material.TINT_BLEND_MODE).forEach(([key, value]) => {
        const tileSprite = createLabeledSprite(redGPUContext, texture, 86, key, 56, 11);
        tileSprite.material.useTint = true;
        tileSprite.material.tintBlendMode = value;
        tileSprite.material.tint.setColorByRGBA(255, 128, 0, 0.75);
        gridGroup.addChild(tileSprite);
        gridMaterials.push(tileSprite.material);
    });

    return {gridGroup, gridMaterials};
}

const renderTestPane = (redGPUContext, previewSprite, previewTitle, tintMaterials) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const folder = pane.addFolder({title: 'Material Tint', expanded: true});
            const previewMaterial = previewSprite.material;
            const tintConfig = {
                useTint: previewMaterial.useTint,
                tintBlendMode: RedGPU.Material.TINT_BLEND_MODE[previewMaterial.tintBlendMode],
                tint: {
                    r: previewMaterial.tint.r,
                    g: previewMaterial.tint.g,
                    b: previewMaterial.tint.b,
                    a: previewMaterial.tint.a
                }
            };

            folder.addBinding(tintConfig, 'useTint').on('change', (ev) => {
                tintMaterials.forEach((material) => {
                    material.useTint = ev.value;
                });
            });

            folder.addBinding(tintConfig, 'tintBlendMode', {
                options: RedGPU.Material.TINT_BLEND_MODE
            }).on('change', (ev) => {
                previewMaterial.tintBlendMode = ev.value;
                previewTitle.text = `Preview (${previewMaterial.tintBlendMode})`;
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
                tintMaterials.forEach((material) => {
                    material.tint.setColorByRGBA(r, g, b, a);
                });
            });
        }
    });
};
