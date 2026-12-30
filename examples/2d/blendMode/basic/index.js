import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Blend Mode 예제
 * [EN] Blend Mode example
 *
 * [KO] 2D 객체의 W3C 표준 블렌딩 모드 16종 + 레거시 2종(총 18종)과 투명도(opacity) 합성 결과를 실시간으로 비교합니다.
 * [EN] Compares all 16 W3C standard 2D blend modes plus 2 legacy modes (18 total) and opacity compositing in real time.
 *
 * [KO] 테스트 오리 이미지(`blendTest_shape.png`)는 W3C Compositing and Blending Level 1 스펙의 공식 `ducky.png` 에셋을 사용합니다 (W3C Software and Document License).
 * [EN] The test duck image (`blendTest_shape.png`) uses the official `ducky.png` asset from the W3C Compositing and Blending Level 1 specification (W3C Software and Document License, https://www.w3.org/TR/compositing-1/).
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
        redGPUContext.backgroundColor.setColorByRGB(255, 132, 255);

        const baseTexture = new RedGPU.Resource.BitmapTexture(
            redGPUContext,
            '../../../assets/blendTest/blendTest_base.png'
        );
        const shapeTexture = new RedGPU.Resource.BitmapTexture(
            redGPUContext,
            '../../../assets/blendTest/blendTest_shape.png'
        );

        // [KO] 상단 원본(Base / Shape) 및 실시간 프리뷰 구성
        // [EN] Build top source (Base / Shape) and interactive preview sprites
        const {baseOrigin, shapeOrigin} = createSourceView(redGPUContext, scene, baseTexture, shapeTexture);
        const {previewBase, previewShape, previewTitle} = createInteractivePreview(
            redGPUContext,
            scene,
            baseTexture,
            shapeTexture
        );

        // [KO] 하단 W3C 16종 + 레거시 2종(총 18종) 블렌드 모드 전체 비교 그리드 생성
        // [EN] Build bottom comparison grid for all 18 blend modes (16 W3C standard + 2 legacy)
        const gridGroup = createBlendModeGrid(redGPUContext, scene, baseTexture, shapeTexture);

        const updateLayout = (width, height) => {
            const centerX = Math.floor(width / 2);
            const topY = Math.max(118, Math.min(155, Math.floor(height * 0.2)));
            const sideGap = Math.min(180, Math.max(135, Math.floor(width * 0.16)));

            previewBase.setPosition(centerX, topY);
            previewShape.setPosition(centerX, topY);
            baseOrigin.setPosition(centerX - sideGap, topY);
            shapeOrigin.setPosition(centerX + sideGap, topY);

            const spacingX = 122;
            const spacingY = 122;
            const maxCols = Math.min(6, Math.max(2, Math.floor((width - 40) / spacingX)));
            const count = gridGroup.children.length;
            const numRows = Math.ceil(count / maxCols);
            const gridHeight = (numRows - 1) * spacingY;
            const gridStartY = Math.max(
                topY + 165,
                Math.floor(topY + 132 + (height - (topY + 132) - gridHeight) / 2)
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

        renderTestPane(redGPUContext, previewShape, previewTitle);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

function createInteractivePreview(redGPUContext, scene, baseTexture, shapeTexture) {
    const baseMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, baseTexture);
    const previewBase = new RedGPU.Display.Sprite2D(redGPUContext, baseMaterial);
    previewBase.setSize(156, 156);
    scene.addChild(previewBase);

    const shapeMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, shapeTexture);
    const previewShape = new RedGPU.Display.Sprite2D(redGPUContext, shapeMaterial);
    previewShape.setSize(156, 156);
    previewShape.blendMode = RedGPU.Material.BLEND_MODE.OVERLAY;
    scene.addChild(previewShape);

    const previewTitle = new RedGPU.Display.TextField2D(redGPUContext);
    previewTitle.text = `Preview (${previewShape.blendMode})`;
    previewTitle.fontFamily = 'SUIT Variable';
    previewTitle.fontSize = 13;
    previewTitle.setPosition(0, 96);
    previewBase.addChild(previewTitle);

    return {previewBase, previewShape, previewTitle};
}

function createSourceView(redGPUContext, scene, baseTexture, shapeTexture) {
    const baseMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, baseTexture);
    const baseOrigin = new RedGPU.Display.Sprite2D(redGPUContext, baseMaterial);
    baseOrigin.setSize(112, 112);
    scene.addChild(baseOrigin);

    const shapeMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, shapeTexture);
    const shapeOrigin = new RedGPU.Display.Sprite2D(redGPUContext, shapeMaterial);
    shapeOrigin.setSize(112, 112);
    scene.addChild(shapeOrigin);

    const baseTitle = new RedGPU.Display.TextField2D(redGPUContext);
    baseTitle.text = 'Base Origin';
    baseTitle.fontFamily = 'SUIT Variable';
    baseTitle.fontSize = 12;
    baseTitle.setPosition(0, 72);
    baseOrigin.addChild(baseTitle);

    const shapeTitle = new RedGPU.Display.TextField2D(redGPUContext);
    shapeTitle.text = 'Shape Origin';
    shapeTitle.fontFamily = 'SUIT Variable';
    shapeTitle.fontSize = 12;
    shapeTitle.setPosition(0, 72);
    shapeOrigin.addChild(shapeTitle);

    return {baseOrigin, shapeOrigin};
}

function createBlendModeGrid(redGPUContext, scene, baseTexture, shapeTexture) {
    const rootGroup = new RedGPU.Display.Group3D();
    scene.addChild(rootGroup);

    const sharedBaseMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, baseTexture);
    const sharedShapeMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, shapeTexture);

    Object.entries(RedGPU.Material.BLEND_MODE).forEach(([key, value]) => {
        const tileGroup = new RedGPU.Display.Group3D();
        rootGroup.addChild(tileGroup);

        const baseSprite = new RedGPU.Display.Sprite2D(redGPUContext, sharedBaseMaterial);
        baseSprite.setSize(94, 94);
        tileGroup.addChild(baseSprite);

        const shapeSprite = new RedGPU.Display.Sprite2D(redGPUContext, sharedShapeMaterial);
        shapeSprite.setSize(94, 94);
        shapeSprite.blendMode = value;
        tileGroup.addChild(shapeSprite);

        const title = new RedGPU.Display.TextField2D(redGPUContext);
        title.text = key;
        title.fontSize = 11;
        title.setPosition(0, 60);
        baseSprite.addChild(title);
    });

    return rootGroup;
}

const renderTestPane = (redGPUContext, previewShape, previewTitle) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const blendConfig = {
                blendMode: RedGPU.Material.BLEND_MODE[previewShape.blendMode],
            };
            const folder = pane.addFolder({title: '2D Object BlendMode', expanded: true});

            folder.addBinding(blendConfig, 'blendMode', {
                options: RedGPU.Material.BLEND_MODE,
            }).on('change', (ev) => {
                previewShape.blendMode = ev.value;
                previewTitle.text = `Preview (${previewShape.blendMode})`;
            });

            folder.addBinding(previewShape.material, 'opacity', {min: 0, max: 1, step: 0.01});
        }
    });
};
