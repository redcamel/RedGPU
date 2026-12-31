import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Opacity 예제
 * [EN] Opacity example
 *
 * [KO] 2D 객체의 투명도(opacity)를 조절하는 방법을 보여줍니다.
 * [EN] Demonstrates how to control the opacity of 2D objects.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        // 1. [KO] Scene 생성
        // [EN] Create Scene
        const scene = new RedGPU.Display.Scene();

        // 2. [KO] 2D View 생성 및 등록
        // [EN] Create and register 2D View
        const view = new RedGPU.Display.View2D(redGPUContext, scene);
        redGPUContext.addView(view);

        // 3. [KO] 부모 및 자식 객체들 생성
        // [EN] Create parent and child objects
        const parentSprite = createParentSprite2D(redGPUContext, scene);
        parentSprite.x = redGPUContext.screenRectObject.width / 2;
        parentSprite.y = view.screenRectObject.height / 2;
        const childSprite = createChildSprite2D(redGPUContext, parentSprite);
        const childTextField = createChildTextField2D(redGPUContext, parentSprite);
        const childSpriteSheet = createChildSpriteSheet2D(redGPUContext, parentSprite);

        // 4. [KO] 리사이즈 이벤트 처리
        // [EN] Handle resize event
        view.onResize = (resizeEvent) => {
            const {width, height} = resizeEvent.screenRectObject;
            parentSprite.x = width / 2;
            parentSprite.y = height / 2;
        };

        // 5. [KO] 렌더러 시작
        // [EN] Start renderer
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        // 6. [KO] 테스트 GUI 구성
        // [EN] Configure test GUI
        renderTestPane(
            redGPUContext,
            {target: parentSprite, label: 'Sprite2D'},
            [
                {target: childSprite, label: 'Sprite2D'},
                {target: childTextField, label: 'TextField2D'},
                {target: childSpriteSheet, label: 'SpriteSheet2D'}
            ]
        );
    },
    (failReason) => {
        // [KO] 초기화 실패 시 처리
        // [EN] Handle initialization failure
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const createParentSprite2D = (redGPUContext, scene) => {
    const material = new RedGPU.Material.BitmapMaterial(redGPUContext, new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/UV_Grid_Sm.jpg'));
    const sprite2D = new RedGPU.Display.Sprite2D(redGPUContext, material);
    sprite2D.setSize(100, 100);
    scene.addChild(sprite2D);

    const title = new RedGPU.Display.TextField2D(redGPUContext);
    title.text = `Sprite2D<br/>Opacity ${title.opacity}<br/>combinedOpacity ${title.getCombinedOpacity()}`;
    title.fontSize = 12;
    title.y = 85;
    sprite2D.addChild(title);

    return sprite2D;
};

const createChildSprite2D = (redGPUContext, parent) => {
    const material = new RedGPU.Material.ColorMaterial(redGPUContext, '#ff0000');
    const sprite2D = new RedGPU.Display.Sprite2D(redGPUContext, material);
    sprite2D.setSize(75);
    sprite2D.x = 150;
    sprite2D.y = 150;
    parent.addChild(sprite2D);

    const title = new RedGPU.Display.TextField2D(redGPUContext);
    title.text = `Sprite2D<br/>Opacity ${title.opacity}<br/>combinedOpacity ${title.getCombinedOpacity()}`;
    title.fontSize = 12;
    title.y = 72;
    sprite2D.addChild(title);
    return sprite2D;
};

const createChildSpriteSheet2D = (redGPUContext, parent) => {
    const spriteSheetInfo = new RedGPU.Display.SpriteSheetInfo(redGPUContext, '../../../assets/spriteSheet/spriteSheet.png', 5, 3, {frameRate: 24});
    const sprite2D = new RedGPU.Display.SpriteSheet2D(redGPUContext, spriteSheetInfo);
    sprite2D.x = -150;
    sprite2D.y = 150;
    parent.addChild(sprite2D);

    const title = new RedGPU.Display.TextField2D(redGPUContext);
    title.text = `SpriteSheet2D<br/>Opacity ${title.opacity}<br/>combinedOpacity ${title.getCombinedOpacity()}`;
    title.fontSize = 12;
    title.y = 120;
    sprite2D.addChild(title);
    return sprite2D;
};

const createChildTextField2D = (redGPUContext, parent) => {
    const textField2D = new RedGPU.Display.TextField2D(redGPUContext);
    textField2D.x = 0;
    textField2D.y = -150;
    textField2D.text = `TextField2D<br/>Opacity ${textField2D.opacity}<br/>combinedOpacity ${textField2D.getCombinedOpacity()}`;
    parent.addChild(textField2D);
    return textField2D;
};

const renderTestPane = (redGPUContext, parentItem, childItems) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const updateText = ({target, label}) => {
                if (target instanceof RedGPU.Display.TextField2D) {
                    target.text = `${label}<br/>Opacity ${target.opacity.toFixed(2)}<br/>combinedOpacity ${target.getCombinedOpacity().toFixed(2)}`;
                } else {
                    const title = target.children?.find(c => c instanceof RedGPU.Display.TextField2D);
                    if (title) {
                        title.text = `${label}<br/>Opacity ${target.opacity.toFixed(2)}<br/>combinedOpacity ${target.getCombinedOpacity().toFixed(2)}`;
                    }
                }
            };

            const parentFolder = pane.addFolder({title: `Parent ${parentItem.label}`});
            parentFolder.addBinding(parentItem.target, 'opacity', {min: 0, max: 1, step: 0.01}).on('change', () => {
                updateText(parentItem);
                childItems.forEach(updateText);
            });

            childItems.forEach((childItem) => {
                const childFolder = pane.addFolder({title: `Child ${childItem.label}`});
                childFolder.addBinding(childItem.target, 'opacity', {min: 0, max: 1, step: 0.01}).on('change', () => {
                    updateText(childItem);
                });
            });
        }
    });
};
