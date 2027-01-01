import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Child Method 예제
 * [EN] Child Method example
 *
 * [KO] 컨테이너의 자식 관리 API(addChild, addChildAt, getChildAt, getChildIndex, setChildIndex, swapChildren, swapChildrenAt, removeChildAt, removeAllChildren)를 시연합니다.
 * [EN] Demonstrates container child management APIs (addChild, addChildAt, getChildAt, getChildIndex, setChildIndex, swapChildren, swapChildrenAt, removeChildAt, removeAllChildren).
 */

const LAYOUT_RADIUS = 4.6;
const CHILD_Y = 0.85;

const INITIAL_PALETTE = [
    [0.92, 0.34, 0.34, 1.0],
    [0.96, 0.62, 0.24, 1.0],
    [0.92, 0.78, 0.32, 1.0],
    [0.28, 0.78, 0.56, 1.0],
    [0.24, 0.66, 0.94, 1.0],
    [0.64, 0.48, 0.94, 1.0]
];

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.centerY = 0.85;
        controller.distance = 13.5;
        controller.tilt = -30;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/field.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.88;
        view.grid = true;
        redGPUContext.addView(view);

        populateInitialChildren(redGPUContext, scene);

        let lastTime = 0;
        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min((time - lastTime) * 0.001, 0.05) : 0;
            lastTime = time;
            const ease = deltaTime > 0 ? 1 - Math.pow(0.002, deltaTime) : 1;

            // [KO] 자식 인덱스 순서대로 원형 배치 - 인덱스가 바뀌면 위치가 부드럽게 이동
            // [EN] Arrange children in a circle by index - positions ease when indices change
            const children = scene.children;
            const numChildren = children.length;
            for (let i = 0; i < numChildren; i++) {
                const child = children[i];
                const angle = (i / numChildren) * Math.PI * 2;
                child.setPosition(
                    child.x + (Math.cos(angle) * LAYOUT_RADIUS - child.x) * ease,
                    child.y + (CHILD_Y - child.y) * ease,
                    child.z + (Math.sin(angle) * LAYOUT_RADIUS - child.z) * ease
                );
            }
        });

        renderTestPane(redGPUContext, scene);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const getRandomPBRColor = () => [
    0.25 + Math.random() * 0.7,
    0.25 + Math.random() * 0.7,
    0.25 + Math.random() * 0.7,
    1.0
];

let sharedSphereGeometry = null;

const createChild = (redGPUContext, baseColorFactor = getRandomPBRColor()) => {
    if (!sharedSphereGeometry) {
        sharedSphereGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.85, 32, 32);
    }
    const material = new RedGPU.Material.PBRMaterial(redGPUContext);
    material.baseColorFactor = baseColorFactor;
    material.metallicFactor = 0.65;
    material.roughnessFactor = 0.25;

    const mesh = new RedGPU.Display.Mesh(redGPUContext, sharedSphereGeometry, material);
    mesh.y = CHILD_Y;

    const label = new RedGPU.Display.TextField3D(redGPUContext);
    label.useBillboard = true;
    label.fontSize = 26;
    label.worldSize = 0.42;
    label.color = '#e2e8f0';
    label.background = 'transparent';
    label.y = 1.35;
    mesh.addChild(label);

    return mesh;
};

const populateInitialChildren = (redGPUContext, scene) => {
    scene.removeAllChildren();
    const count = INITIAL_PALETTE.length;
    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const child = createChild(redGPUContext, INITIAL_PALETTE[i]);
        child.setPosition(Math.cos(angle) * LAYOUT_RADIUS, CHILD_Y, Math.sin(angle) * LAYOUT_RADIUS);
        scene.addChild(child);
    }
    relabelChildren(scene);
};

const relabelChildren = (scene) => {
    const children = scene.children;
    for (let i = 0; i < children.length; i++) {
        const label = children[i].children[0];
        if (label) label.text = `Child ${i}`;
    }
};

const renderTestPane = (redGPUContext, scene) => {
    // [KO] 자식 순서를 변경하는 API 호출 후 라벨을 현재 인덱스로 갱신
    // [EN] Refresh labels to current indices after APIs that change child order
    const addOrderButton = (pane, title, action) => {
        pane.addButton({title}).on('click', () => {
            action();
            relabelChildren(scene);
        });
    };

    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const addFolder = pane.addFolder({title: 'Add', expanded: true});
            addOrderButton(addFolder, 'addChild', () => {
                scene.addChild(createChild(redGPUContext));
            });
            addOrderButton(addFolder, 'addChildAt(child, 2)', () => {
                scene.addChildAt(createChild(redGPUContext, [0.95, 0.24, 0.24, 1.0]), 2);
            });

            const queryFolder = pane.addFolder({title: 'Query', expanded: true});
            queryFolder.addButton({title: 'getChildAt(1)'}).on('click', () => {
                const child = scene.getChildAt(1);
                if (child) child.material.baseColorFactor = getRandomPBRColor();
            });
            queryFolder.addButton({title: 'getChildIndex(child0)'}).on('click', () => {
                const firstChild = scene.getChildAt(0);
                if (firstChild) scene.getChildAt(scene.getChildIndex(firstChild)).material.baseColorFactor = getRandomPBRColor();
            });

            const orderFolder = pane.addFolder({title: 'Order', expanded: true});
            addOrderButton(orderFolder, 'setChildIndex(child0, 4)', () => {
                const firstChild = scene.getChildAt(0);
                if (firstChild && scene.numChildren > 4) scene.setChildIndex(firstChild, 4);
            });
            addOrderButton(orderFolder, 'swapChildrenAt(0, 1)', () => {
                scene.swapChildrenAt(0, 1);
            });
            addOrderButton(orderFolder, 'swapChildren(first, last)', () => {
                const numChildren = scene.numChildren;
                if (numChildren > 1) scene.swapChildren(scene.getChildAt(0), scene.getChildAt(numChildren - 1));
            });

            const removeFolder = pane.addFolder({title: 'Remove', expanded: true});
            addOrderButton(removeFolder, 'removeChildAt(1)', () => {
                scene.removeChildAt(1);
            });
            addOrderButton(removeFolder, 'removeAllChildren()', () => {
                scene.removeAllChildren();
            });

            pane.addButton({title: 'Reset'}).on('click', () => {
                populateInitialChildren(redGPUContext, scene);
            });
        }
    });
};
