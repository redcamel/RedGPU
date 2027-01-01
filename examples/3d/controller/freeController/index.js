import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] FreeController 예제
 * [EN] FreeController example
 *
 * [KO] 키보드(WASD/QE/ZCRF)와 마우스 입력을 사용하여 3D 공간을 자유롭게 이동하고 회전하는 FreeController의 사용법을 시연합니다.
 * [EN] Demonstrates how to use FreeController for free movement and rotation in 3D space using keyboard (WASD/QE/ZCRF) and mouse inputs.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.FreeController(redGPUContext);
        controller.x = 0;
        controller.y = 6;
        controller.z = 24;
        controller.tilt = -10;

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.88;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.axis = true;
        view.grid = true;
        view.ibl = ibl;
        view.skybox = skybox;
        redGPUContext.addView(view);

        createSampleMeshes(redGPUContext, scene);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
        });

        renderTestPane(redGPUContext, controller);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createSampleMeshes = (redGPUContext, scene) => {
    // [KO] 자유 비행 깊이감 확인용 3D 게이트웨이 및 건축 기둥 코스 구성
    // [EN] Build a 3D gateway and architectural pillar course for free-flight depth perception
    const palette = [
        [0.92, 0.34, 0.34, 1.0],
        [0.96, 0.62, 0.24, 1.0],
        [0.24, 0.66, 0.94, 1.0],
        [0.28, 0.78, 0.56, 1.0],
        [0.54, 0.44, 0.94, 1.0]
    ];

    const pillarGeometry = new RedGPU.Primitive.Box(redGPUContext, 1.4, 1, 1.4);
    const gateGeometry = new RedGPU.Primitive.Torus(redGPUContext, 3.2, 0.26, 20, 48);
    const beaconGeometry = new RedGPU.Primitive.Sphere(redGPUContext, 0.75, 24, 24);

    const pillarMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    pillarMaterial.baseColorFactor = [0.24, 0.28, 0.36, 1.0];
    pillarMaterial.metallicFactor = 0.55;
    pillarMaterial.roughnessFactor = 0.38;

    const gateMaterials = palette.map((color) => {
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = color;
        material.metallicFactor = 0.8;
        material.roughnessFactor = 0.22;
        return material;
    });

    // 중앙 랜드마크 타워
    const coreTower = new RedGPU.Display.Mesh(redGPUContext, pillarGeometry, pillarMaterial);
    coreTower.setScale(2.2, 7, 2.2);
    coreTower.setPosition(0, 3.5, -36);
    scene.addChild(coreTower);

    const coreBeacon = new RedGPU.Display.Mesh(redGPUContext, new RedGPU.Primitive.Sphere(redGPUContext, 1.8, 32, 32), gateMaterials[0]);
    coreBeacon.setPosition(0, 9.5, -36);
    scene.addChild(coreBeacon);

    // 전방/후방 비행 게이트웨이 (고도 변화 포함)
    const gateCoords = [
        [0, 5.5, 10],
        [0, 7.0, 0],
        [0, 5.0, -10],
        [0, 8.5, -20],
        [14, 6.0, -12],
        [-14, 6.0, -12],
        [14, 9.0, 4],
        [-14, 9.0, 4]
    ];

    gateCoords.forEach(([x, y, z], index) => {
        const gate = new RedGPU.Display.Mesh(redGPUContext, gateGeometry, gateMaterials[index % gateMaterials.length]);
        gate.setPosition(x, y, z);
        gate.rotationX = 90;
        if (x !== 0) gate.rotationY = 90;
        scene.addChild(gate);
    });

    // 양측 코리더 건축 기둥 및 상단 비콘
    for (let i = 0; i < 8; i++) {
        const z = 14 - i * 7;
        const height = 4 + (i % 3) * 2.5;
        const accentMaterial = gateMaterials[i % gateMaterials.length];

        [-8.5, 8.5].forEach((x) => {
            const pillar = new RedGPU.Display.Mesh(redGPUContext, pillarGeometry, pillarMaterial);
            pillar.scaleY = height;
            pillar.setPosition(x, height * 0.5, z);
            scene.addChild(pillar);

            const beacon = new RedGPU.Display.Mesh(redGPUContext, beaconGeometry, accentMaterial);
            beacon.setPosition(x, height + 1.1, z);
            scene.addChild(beacon);
        });
    }
};

const renderTestPane = (redGPUContext, controller) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const controller2 = new RedGPU.Camera.FreeController(redGPUContext);
            const view1 = redGPUContext.viewList[0];
            const view2 = new RedGPU.Display.View3D(redGPUContext, view1.scene, controller2);
            view2.axis = true;
            view2.grid = true;
            view2.ibl = view1.ibl;
            view2.skybox = view1.skybox;

            const setSingleViewLayout = (view) => {
                view.setSize('100%', '100%');
                view.setPosition(0, 0);
            };

            const setSplitViewLayout = (firstView, secondView, isMobile) => {
                if (isMobile) {
                    firstView.setSize('100%', '50%');
                    firstView.setPosition(0, 0);
                    secondView.setSize('100%', '50%');
                    secondView.setPosition(0, '50%');
                } else {
                    firstView.setSize('50%', '100%');
                    firstView.setPosition(0, 0);
                    secondView.setSize('50%', '100%');
                    secondView.setPosition('50%', 0);
                }
            };

            const syncControllers = (source, target) => {
                [
                    'x', 'y', 'z',
                    'pan', 'tilt',
                    'moveSpeed', 'moveSpeedInterpolation', 'maxAcceleration',
                    'rotationSpeed', 'rotationSpeedInterpolation', 'mouseSensitivity'
                ].forEach((prop) => {
                    target[prop] = source[prop];
                });

                const sourceKeyMapper = source.keyNameMapper;
                for (const key in sourceKeyMapper) {
                    target[`set${key.charAt(0).toUpperCase()}${key.slice(1)}Key`](sourceKeyMapper[key]);
                }
            };

            const setFoldersHidden = (folders, hidden) => {
                folders.forEach((folder) => {
                    folder.hidden = hidden;
                });
            };

            const testModeFolder = pane.addFolder({title: 'Test Mode', expanded: true});
            const testModes = {testMode: 'singleView'};

            const positionFolder = pane.addFolder({title: 'Position', expanded: true});
            positionFolder.addBinding(controller, 'x', {min: -100, max: 100, step: 0.1});
            positionFolder.addBinding(controller, 'y', {min: -100, max: 100, step: 0.1});
            positionFolder.addBinding(controller, 'z', {min: -100, max: 100, step: 0.1});

            const movementFolder = pane.addFolder({title: 'Movement', expanded: true});
            movementFolder.addBinding(controller, 'moveSpeed', {min: 1, max: 100, step: 1});
            movementFolder.addBinding(controller, 'moveSpeedInterpolation', {min: 0.001, max: 0.3, step: 0.001});
            movementFolder.addBinding(controller, 'maxAcceleration', {min: 0.1, max: 10, step: 0.1});

            const rotationFolder = pane.addFolder({title: 'Rotation', expanded: true});
            rotationFolder.addBinding(controller, 'pan', {min: -360, max: 360, step: 1});
            rotationFolder.addBinding(controller, 'tilt', {min: -89.9, max: 89.9, step: 1});
            rotationFolder.addBinding(controller, 'rotationSpeed', {min: 1, max: 360, step: 1});
            rotationFolder.addBinding(controller, 'rotationSpeedInterpolation', {min: 0.001, max: 0.3, step: 0.001});
            rotationFolder.addBinding(controller, 'mouseSensitivity', {min: 0.01, max: 1.0, step: 0.01});

            const keyBindings = controller.keyNameMapper;
            const keyBindingsFolder = pane.addFolder({title: 'Key Bindings', expanded: false});
            for (const key in keyBindings) {
                keyBindingsFolder.addBinding(keyBindings, key).on('change', (ev) => {
                    controller[`set${key.charAt(0).toUpperCase()}${key.slice(1)}Key`](ev.value);
                });
            }

            const controlFolders = [positionFolder, movementFolder, rotationFolder, keyBindingsFolder];

            const testModeHandlers = {
                singleView: () => {
                    setSingleViewLayout(view1);
                    setFoldersHidden(controlFolders, false);
                },
                multiViewSharedControl: () => {
                    setSplitViewLayout(view1, view2, redGPUContext.detector.isMobile);
                    redGPUContext.addView(view2);
                    view2.camera = controller;
                    setFoldersHidden(controlFolders, false);
                },
                multiViewIndependentControl: () => {
                    setSplitViewLayout(view1, view2, redGPUContext.detector.isMobile);
                    redGPUContext.addView(view2);
                    view2.camera = controller2;
                    syncControllers(controller, controller2);
                    setFoldersHidden(controlFolders, true);
                }
            };

            testModeFolder.addBinding(testModes, 'testMode', {
                options: {
                    singleView: 'singleView',
                    multiViewSharedControl: 'multiViewSharedControl',
                    multiViewIndependentControl: 'multiViewIndependentControl'
                }
            }).on('change', (ev) => {
                redGPUContext.removeAllViews();
                redGPUContext.addView(view1);
                view1.camera = controller;
                testModeHandlers[ev.value]();
            });

            pane.addButton({title: 'Reset'}).on('click', () => {
                controller.x = 0;
                controller.y = 6;
                controller.z = 24;
                controller.pan = 0;
                controller.tilt = -10;
                pane.refresh();
            });
        }
    });
};

