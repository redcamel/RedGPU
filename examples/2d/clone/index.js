import * as RedGPU from "../../../dist/index.js";
import RedGPUExampleHelper from "../../exampleHelper/dist/index.js";

/**
 * [KO] 2D Display Clone 예제
 * [EN] 2D Display Clone example
 *
 * [KO] Group2D, Sprite2D, SpriteSheet2D, TextField2D, Line2D의 copy()/clone() 복제와 2D 속성(rotation, blendMode, useSmoothing) 격리를 시연합니다.
 * [EN] Demonstrates copy()/clone() across Group2D, Sprite2D, SpriteSheet2D, TextField2D, and Line2D with isolated 2D properties.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View2D(redGPUContext, scene);
        redGPUContext.addView(view);

        const uvTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../assets/UV_Grid_Sm.jpg');
        const sharedSpriteMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, uvTexture);

        // [KO] 상단 행: 2D 표시 객체 5종 원본 생성
        // [EN] Top row: Create 5 original 2D display objects
        const originGroup2D = new RedGPU.Display.Group2D('OriginGroup2D');
        const groupItemA = new RedGPU.Display.Sprite2D(
            redGPUContext,
            new RedGPU.Material.ColorMaterial(redGPUContext, '#4dabf7')
        );
        groupItemA.setSize(64, 64);
        groupItemA.setPosition(-24, -12);
        const groupItemB = new RedGPU.Display.Sprite2D(
            redGPUContext,
            new RedGPU.Material.ColorMaterial(redGPUContext, '#69db7c')
        );
        groupItemB.setSize(48, 48);
        groupItemB.setPosition(24, 16);
        originGroup2D.addChild(groupItemA);
        originGroup2D.addChild(groupItemB);
        scene.addChild(originGroup2D);

        const originSprite2D = new RedGPU.Display.Sprite2D(redGPUContext, sharedSpriteMaterial);
        originSprite2D.setSize(96, 96);
        originSprite2D.setRotation(15);
        scene.addChild(originSprite2D);

        const spriteSheetInfo = new RedGPU.Display.SpriteSheetInfo(
            redGPUContext,
            '../../assets/spriteSheet/spriteSheet.png',
            5, 3, {frameRate: 24}
        );
        const originSpriteSheet2D = new RedGPU.Display.SpriteSheet2D(redGPUContext, spriteSheetInfo);
        originSpriteSheet2D.setScale(0.75, 0.75);
        scene.addChild(originSpriteSheet2D);

        const originTextField2D = new RedGPU.Display.TextField2D(redGPUContext, true);
        originTextField2D.text = 'RedGPU<br/>TextField2D';
        originTextField2D.fontSize = 24;
        originTextField2D.color = '#ffd43b';
        originTextField2D.background = 'rgba(20, 20, 30, 0.85)';
        originTextField2D.padding = 12;
        originTextField2D.borderRadius = 8;
        scene.addChild(originTextField2D);

        const originLine2D = new RedGPU.Display.Line2D(redGPUContext, RedGPU.Display.LINE_TYPE.CATMULL_ROM, '#ff8787');
        originLine2D.addPoint(-50, 25, '#ff6b6b');
        originLine2D.addPoint(-15, -35, '#ffd43b');
        originLine2D.addPoint(20, 30, '#69db7c');
        originLine2D.addPoint(55, -25, '#4dabf7');
        scene.addChild(originLine2D);

        const columnLabels = [
            'Group2D<br/>Recursive + Rotation',
            'Sprite2D<br/>Size + BlendMode',
            'SpriteSheet2D<br/>Shared SheetInfo',
            'TextField2D<br/>Styles + Smoothing',
            'Line2D<br/>Deep-Copied Points',
        ].map((text) => {
            const label = new RedGPU.Display.TextField2D(redGPUContext, true);
            label.text = text;
            label.fontSize = 13;
            label.color = '#e9ecef';
            label.background = 'rgba(15, 18, 28, 0.78)';
            label.padding = 6;
            label.borderRadius = 6;
            scene.addChild(label);
            return label;
        });

        const origins = [
            originGroup2D,
            originSprite2D,
            originSpriteSheet2D,
            originTextField2D,
            originLine2D,
        ];
        const clones = [];

        const layoutRows = (width, height) => {
            const spacing = Math.min(155, width / (origins.length + 2.0));
            const startX = width / 2 - spacing * ((origins.length - 1) / 2);
            const labelY = height / 2 - 205;
            const originY = height / 2 - 90;
            const cloneY = height / 2 + 115;

            columnLabels.forEach((label, index) => {
                label.setPosition(startX + spacing * index, labelY);
            });
            origins.forEach((item, index) => {
                item.setPosition(startX + spacing * index, originY);
            });
            clones.forEach((item, index) => {
                item.setPosition(startX + spacing * index, cloneY);
            });
        };

        // [KO] 하단 행: clone(recursive) 호출로 2D 5종 일괄 복제
        // [EN] Bottom row: Clone all 5 2D objects via clone(recursive)
        const clearClones = () => {
            while (clones.length) {
                const item = clones.pop();
                scene.removeChild(item);
            }
        };

        const cloneAll = (recursive) => {
            clearClones();
            origins.forEach((origin) => {
                const cloned = origin.clone(recursive);
                scene.addChild(cloned);
                clones.push(cloned);
            });
            const {width, height} = view.screenRectObject;
            layoutRows(width, height);
        };

        view.onResize = ({screenRectObject}) => {
            layoutRows(screenRectObject.width, screenRectObject.height);
        };

        cloneAll(true);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            originGroup2D.setRotation(originGroup2D.rotation + 0.6);
            clones.forEach((item) => {
                if (item instanceof RedGPU.Display.Group2D) {
                    item.setRotation(item.rotation - 0.6);
                }
            });
        });

        renderTestPane(redGPUContext, originSprite2D, originTextField2D, cloneAll, clearClones);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, originSprite2D, originTextField2D, cloneAll, clearClones) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const actionFolder = pane.addFolder({title: 'Clone Actions', expanded: true});
            actionFolder.addButton({title: 'Clone All (recursive: true)'}).on('click', () => cloneAll(true));
            actionFolder.addButton({title: 'Clone All (recursive: false)'}).on('click', () => cloneAll(false));
            actionFolder.addButton({title: 'Clear Clones'}).on('click', () => clearClones());

            const spriteFolder = pane.addFolder({title: 'Origin Sprite2D (Isolated)', expanded: true});
            spriteFolder.addBinding(originSprite2D, 'rotation', {min: 0, max: 360, step: 1});
            spriteFolder.addBinding(originSprite2D, 'width', {min: 32, max: 160, step: 1});
            spriteFolder.addBinding(originSprite2D, 'height', {min: 32, max: 160, step: 1});
            spriteFolder.addBinding(originSprite2D, 'blendMode', {
                options: Object.keys(RedGPU.Material.BLEND_MODE).reduce((acc, key) => {
                    acc[key] = key;
                    return acc;
                }, {})
            });

            const textFolder = pane.addFolder({title: 'Origin TextField2D (Isolated)', expanded: true});
            textFolder.addBinding(originTextField2D, 'useSmoothing');
            textFolder.addBinding(originTextField2D, 'fontSize', {min: 14, max: 42, step: 1});
        }
    });
};
