import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] 3D Display Clone 예제
 * [EN] 3D Display Clone example
 *
 * [KO] Mesh, Group3D, Sprite3D, SpriteSheet3D, TextField3D, Line3D의 copy()/clone() 복제와 리소스 참조 공유·상태 독립 격리를 시연합니다.
 * [EN] Demonstrates copy()/clone() across Mesh, Group3D, Sprite3D, SpriteSheet3D, TextField3D, and Line3D with shared GPU resources and isolated state.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 27;
        controller.tilt = -24;
        controller.pan = 8;
        controller.speedDistance = 0.5;

        const scene = new RedGPU.Display.Scene();
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 1.0;
        view.axis = true;
        view.grid = true;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);

        const crateTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/texture/crate.png');
        const sharedMeshMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        sharedMeshMaterial.baseColorTexture = crateTexture;
        sharedMeshMaterial.roughnessFactor = 0.48;
        sharedMeshMaterial.metallicFactor = 0.1;

        const childMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        childMaterial.baseColorFactor = [0.76, 0.22, 0.13, 1.0];
        childMaterial.roughnessFactor = 0.25;
        childMaterial.metallicFactor = 0.2;

        const spriteTexture = new RedGPU.Resource.BitmapTexture(redGPUContext, '../../../assets/2d/compass_card.webp');

        // [KO] 앞줄(z = -3): 3D 표시 객체 6종 원본 생성
        // [EN] Front row (z = -3): Create 6 original 3D display objects
        const columnX = [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5];

        const originMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 1.8, 1.8, 1.8),
            sharedMeshMaterial
        );
        originMesh.setPosition(columnX[0], 1, -3);
        const childSphere = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.55),
            childMaterial
        );
        childSphere.setPosition(0, 1.5, 0);
        originMesh.addChild(childSphere);
        scene.addChild(originMesh);

        const originGroup = new RedGPU.Display.Group3D('OriginGroup3D');
        originGroup.setPosition(columnX[1], 1, -3);
        const groupBoxA = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 1.1, 1.1, 1.1),
            new RedGPU.Material.ColorMaterial(redGPUContext, '#4dabf7')
        );
        groupBoxA.setPosition(-0.5, 0, 0);
        const groupBoxB = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Cylinder(redGPUContext, 0.45, 0.45, 1.4),
            new RedGPU.Material.ColorMaterial(redGPUContext, '#69db7c')
        );
        groupBoxB.setPosition(0.6, 0.2, 0);
        originGroup.addChild(groupBoxA);
        originGroup.addChild(groupBoxB);
        scene.addChild(originGroup);

        const originSprite3D = new RedGPU.Display.Sprite3D(
            redGPUContext,
            new RedGPU.Material.BitmapMaterial(redGPUContext, spriteTexture)
        );
        originSprite3D.setPosition(columnX[2], 1.2, -3);
        originSprite3D.worldSize = 1.8;
        scene.addChild(originSprite3D);

        const spriteSheetInfo = new RedGPU.Display.SpriteSheetInfo(
            redGPUContext,
            '../../../assets/spriteSheet/spriteSheet.png',
            5, 3, {frameRate: 24}
        );
        const originSpriteSheet3D = new RedGPU.Display.SpriteSheet3D(redGPUContext, spriteSheetInfo);
        originSpriteSheet3D.setPosition(columnX[3], 1.2, -3);
        originSpriteSheet3D.worldSize = 2.0;
        scene.addChild(originSpriteSheet3D);

        const originTextField3D = new RedGPU.Display.TextField3D(redGPUContext, 'RedGPU<br/>TextField3D');
        originTextField3D.setPosition(columnX[4], 1.2, -3);
        originTextField3D.fontSize = 36;
        originTextField3D.color = '#ffd43b';
        originTextField3D.background = 'rgba(20, 20, 30, 0.75)';
        originTextField3D.padding = 12;
        originTextField3D.borderRadius = 8;
        originTextField3D.worldSize = 1.6;
        scene.addChild(originTextField3D);

        const originLine3D = new RedGPU.Display.Line3D(redGPUContext, RedGPU.Display.LINE_TYPE.CATMULL_ROM, '#ff8787');
        originLine3D.setPosition(columnX[5], 0.4, -3);
        originLine3D.addPoint(-1.0, 0, 0, '#ff6b6b');
        originLine3D.addPoint(-0.3, 1.6, 0.6, '#ffd43b');
        originLine3D.addPoint(0.4, 0.4, -0.6, '#69db7c');
        originLine3D.addPoint(1.0, 1.8, 0, '#4dabf7');
        scene.addChild(originLine3D);

        const originLabels = [
            {x: columnX[0], text: 'Mesh<br/>Shared Geo/Mat'},
            {x: columnX[1], text: 'Group3D<br/>Recursive'},
            {x: columnX[2], text: 'Sprite3D<br/>Billboard'},
            {x: columnX[3], text: 'SpriteSheet3D<br/>Shared Sheet'},
            {x: columnX[4], text: 'TextField3D<br/>Own Texture'},
            {x: columnX[5], text: 'Line3D<br/>Deep Points'},
        ];
        originLabels.forEach(({x, text}) => {
            const label = new RedGPU.Display.TextField3D(redGPUContext, text);
            label.setPosition(x, 4.4, 0);
            label.fontSize = 12;
            label.color = '#ffffff';
            label.background = 'rgba(15, 18, 28, 0.85)';
            label.border = '1px solid rgba(255, 255, 255, 0.22)';
            label.padding = 6;
            label.borderRadius = 6;
            label.usePixelSize = true;
            scene.addChild(label);
        });

        const origins = [
            originMesh,
            originGroup,
            originSprite3D,
            originSpriteSheet3D,
            originTextField3D,
            originLine3D,
        ];
        const clones = [];

        // [KO] 뒷줄(z = 3): clone(recursive) 호출로 6종 일괄 복제
        // [EN] Back row (z = 3): Clone all 6 objects via clone(recursive)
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
                cloned.z = 3;
                scene.addChild(cloned);
                clones.push(cloned);
            });
        };

        cloneAll(true);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            originGroup.rotationY += 0.6;
            clones.forEach((item) => {
                if (item instanceof RedGPU.Display.Group3D) {
                    item.rotationY -= 0.6;
                }
            });
        });

        renderTestPane(redGPUContext, originMesh, originSprite3D, sharedMeshMaterial, cloneAll, clearClones);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, originMesh, originSprite3D, sharedMeshMaterial, cloneAll, clearClones) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const actionFolder = pane.addFolder({title: 'Clone Actions', expanded: true});
            actionFolder.addButton({title: 'Clone All (recursive: true)'}).on('click', () => cloneAll(true));
            actionFolder.addButton({title: 'Clone All (recursive: false)'}).on('click', () => cloneAll(false));
            actionFolder.addButton({title: 'Clear Clones'}).on('click', () => clearClones());

            const meshFolder = pane.addFolder({title: 'Origin Mesh (Isolated)', expanded: true});
            meshFolder.addBinding(originMesh, 'rotationY', {min: 0, max: 360, step: 1});
            meshFolder.addBinding(originMesh, 'scaleX', {min: 0.5, max: 2, step: 0.05});
            meshFolder.addBinding(originMesh, 'opacity', {min: 0.1, max: 1, step: 0.05});
            meshFolder.addBinding(originMesh, 'visible');

            const spriteFolder = pane.addFolder({title: 'Origin Sprite3D (Isolated)', expanded: true});
            spriteFolder.addBinding(originSprite3D, 'useBillboard');
            spriteFolder.addBinding(originSprite3D, 'worldSize', {min: 0.5, max: 3, step: 0.1});

            const materialFolder = pane.addFolder({title: 'Shared Material (Synced)', expanded: true});
            materialFolder.addBinding(sharedMeshMaterial, 'opacity', {min: 0.1, max: 1, step: 0.05});
        }
    });
};
