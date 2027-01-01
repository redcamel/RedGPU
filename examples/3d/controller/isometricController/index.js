import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] IsometricController 예제
 * [EN] IsometricController example
 *
 * [KO] 직교 투영(OrthographicCamera)을 사용하여 고정된 각도의 아이소메트릭(쿼터뷰) 시점을 제공하는 IsometricController의 사용법을 시연합니다.
 * [EN] Demonstrates how to use IsometricController, which provides a fixed-angle isometric (quarter-view) perspective using orthographic projection (OrthographicCamera).
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.IsometricController(redGPUContext);

        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        const skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        skybox.blur = 0.9;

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
    // [KO] 직교 투영 시점이 돋보이는 아이소메트릭 시티 블록 디오라마 구성
    // [EN] Build a structured isometric city-block diorama to highlight orthographic projection
    const boxGeometry = new RedGPU.Primitive.Box(redGPUContext, 1, 1, 1);

    const plazaMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    plazaMaterial.baseColorFactor = [0.22, 0.26, 0.34, 1.0];
    plazaMaterial.metallicFactor = 0.25;
    plazaMaterial.roughnessFactor = 0.65;

    const palette = [
        [0.92, 0.34, 0.34, 1.0],
        [0.96, 0.62, 0.24, 1.0],
        [0.92, 0.78, 0.32, 1.0],
        [0.28, 0.78, 0.56, 1.0],
        [0.24, 0.66, 0.94, 1.0],
        [0.54, 0.44, 0.94, 1.0],
        [0.86, 0.88, 0.92, 1.0]
    ];

    const buildingMaterials = palette.map((color, i) => {
        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = color;
        material.metallicFactor = i % 2 === 0 ? 0.65 : 0.25;
        material.roughnessFactor = i % 2 === 0 ? 0.25 : 0.45;
        return material;
    });

    // 중앙 플라자 베이스 플레이트
    const basePlate = new RedGPU.Display.Mesh(redGPUContext, boxGeometry, plazaMaterial);
    basePlate.setScale(19, 0.2, 19);
    basePlate.setPosition(0, 0.1, 0);
    scene.addChild(basePlate);

    // 원점 기준 레드/에메랄드 마커
    const redMarker = new RedGPU.Display.Mesh(redGPUContext, boxGeometry, buildingMaterials[0]);
    redMarker.setScale(1.1, 1.1, 1.1);
    redMarker.setPosition(1, 0.75, 0);
    scene.addChild(redMarker);

    const greenMarker = new RedGPU.Display.Mesh(redGPUContext, boxGeometry, buildingMaterials[3]);
    greenMarker.setScale(1.1, 1.1, 1.1);
    greenMarker.setPosition(-1, 0.75, 0);
    scene.addChild(greenMarker);

    // 4개 사분면 아이소메트릭 건축 블록 배치
    const heights = [
        [3.4, 2.0, 1.4],
        [2.2, 4.8, 2.6],
        [1.6, 2.8, 1.8]
    ];

    const quadrants = [
        [1, 1],
        [-1, 1],
        [1, -1],
        [-1, -1]
    ];

    quadrants.forEach(([sx, sz], qIndex) => {
        for (let r = 0; r < 3; r++) {
            for (let c = 0; c < 3; c++) {
                const height = heights[r][c] + ((qIndex + r + c) % 3) * 0.45;
                const width = (r === 1 && c === 1) ? 1.65 : 1.35;
                const material = buildingMaterials[(qIndex * 2 + r + c) % buildingMaterials.length];
                const mesh = new RedGPU.Display.Mesh(redGPUContext, boxGeometry, material);
                mesh.setScale(width, height, width);
                mesh.setPosition(
                    sx * (3.2 + c * 2.2),
                    0.2 + height * 0.5,
                    sz * (3.2 + r * 2.2)
                );
                scene.addChild(mesh);
            }
        }
    });
};

const renderTestPane = (redGPUContext, controller) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const controller2 = new RedGPU.Camera.IsometricController(redGPUContext);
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
                    'zoom', 'zoomInterpolation', 'speedZoom', 'minZoom', 'maxZoom',
                    'viewHeight', 'viewHeightInterpolation',
                    'moveSpeed', 'moveSpeedInterpolation',
                    'mouseMoveSpeed', 'mouseMoveSpeedInterpolation'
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

            const movementFolder = pane.addFolder({title: 'Movement', expanded: true});
            movementFolder.addBinding(controller, 'moveSpeed', {min: 1, max: 100, step: 1});
            movementFolder.addBinding(controller, 'moveSpeedInterpolation', {min: 0.001, max: 0.3, step: 0.001});
            movementFolder.addBinding(controller, 'mouseMoveSpeed', {min: 0.1, max: 10, step: 0.1});
            movementFolder.addBinding(controller, 'mouseMoveSpeedInterpolation', {min: 0.001, max: 0.3, step: 0.001});

            const zoomFolder = pane.addFolder({title: 'Zoom', expanded: true});
            zoomFolder.addBinding(controller, 'zoom', {min: 0.1, max: 10, step: 0.1});
            zoomFolder.addBinding(controller, 'zoomInterpolation', {min: 0.001, max: 0.3, step: 0.001});
            zoomFolder.addBinding(controller, 'speedZoom', {min: 0.01, max: 1.0, step: 0.01});
            zoomFolder.addBinding(controller, 'minZoom', {min: 0.1, max: 2, step: 0.1});
            zoomFolder.addBinding(controller, 'maxZoom', {min: 1, max: 20, step: 0.1});

            const viewFolder = pane.addFolder({title: 'View', expanded: true});
            viewFolder.addBinding(controller, 'viewHeight', {min: 1, max: 100, step: 1});
            viewFolder.addBinding(controller, 'viewHeightInterpolation', {min: 0.001, max: 0.3, step: 0.001});

            const targetFolder = pane.addFolder({title: 'Target Position', expanded: false});
            targetFolder.addBinding(controller, 'targetX', {readonly: true});
            targetFolder.addBinding(controller, 'targetY', {readonly: true});
            targetFolder.addBinding(controller, 'targetZ', {readonly: true});

            const keyBindings = controller.keyNameMapper;
            const keyBindingsFolder = pane.addFolder({title: 'Key Bindings', expanded: false});
            for (const key in keyBindings) {
                keyBindingsFolder.addBinding(keyBindings, key).on('change', (ev) => {
                    controller[`set${key.charAt(0).toUpperCase()}${key.slice(1)}Key`](ev.value);
                });
            }

            const controlFolders = [movementFolder, zoomFolder, viewFolder, targetFolder, keyBindingsFolder];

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
                controller.zoom = 1;
                controller.viewHeight = 15;
                controller.moveSpeed = 20;
                controller.mouseMoveSpeed = 1;
                pane.refresh();
            });
        }
    });
};

