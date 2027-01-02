import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] World To Local 예제
 * [EN] World To Local example
 *
 * [KO] 월드 좌표계와 로컬 좌표계 간의 변환(worldToLocal, localToWorld)을 시연합니다.
 * [EN] Demonstrates transformation between world and local coordinate systems (worldToLocal, localToWorld).
 */

const LOCAL_INPUT = [-1, 1, 0];
const WORLD_INPUT = [3, 0, 1];
const LOCAL_INPUT_MAG = Math.hypot(LOCAL_INPUT[0], LOCAL_INPUT[1], LOCAL_INPUT[2]);
const WORLD_INPUT_MAG = Math.hypot(WORLD_INPUT[0], WORLD_INPUT[1], WORLD_INPUT[2]);

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 16;
        controller.tilt = -32;
        controller.speedDistance = 0.3;

        const scene = new RedGPU.Display.Scene();
        const directionalLight = new RedGPU.Light.DirectionalLight([-1, -1.5, -1], '#fff7eb', 80000);
        scene.lightManager.addDirectionalLight(directionalLight);
        scene.lightManager.hemisphereLight = new RedGPU.Light.HemisphereLight('#c8dff8', '#1e2433', 18000);

        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/the_sky_is_on_fire_1k.hdr');
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture);
        view.skybox.blur = 0.88;
        view.grid = true;
        redGPUContext.addView(view);

        const {parentMesh, localToWorldMesh, worldToLocalMesh} = createTestMeshes(redGPUContext, scene);
        const overlayBoxes = createOverlayBoxes();

        const state = {autoRotate: true};
        let lastTime = 0;
        let lastRefresh = 0;
        let refreshRotationPane = null;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            const deltaTime = lastTime ? Math.min((time - lastTime) * 0.001, 0.05) : 0;
            lastTime = time;

            if (state.autoRotate) {
                parentMesh.rotationX = (parentMesh.rotationX + 42 * deltaTime) % 360;
                parentMesh.rotationY = (parentMesh.rotationY + 18 * deltaTime) % 360;
                if (refreshRotationPane && time - lastRefresh > 60) {
                    lastRefresh = time;
                    refreshRotationPane();
                }
            }

            // [KO] 매 프레임 DOM 재생성 없이 textContent만 갱신하여 좌표 변환 결과 표시
            // [EN] Update coordinate readout via textContent without recreating DOM per frame
            updateCoordinateTests(parentMesh, localToWorldMesh, worldToLocalMesh, view, overlayBoxes);
        });

        refreshRotationPane = renderTestPane(redGPUContext, parentMesh, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createTestMeshes = (redGPUContext, scene) => {
    const createSphereMat = (baseColorFactor) => {
        const mat = new RedGPU.Material.PBRMaterial(redGPUContext);
        mat.baseColorFactor = baseColorFactor;
        mat.metallicFactor = 0.68;
        mat.roughnessFactor = 0.22;
        return mat;
    };

    const armMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    armMaterial.baseColorFactor = [0.76, 0.80, 0.86, 1.0];
    armMaterial.metallicFactor = 0.7;
    armMaterial.roughnessFactor = 0.28;

    const parentMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 1.0, 32, 32),
        createSphereMat([0.92, 0.30, 0.28, 1.0])
    );
    scene.addChild(parentMesh);

    const localToWorldMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.55, 24, 24),
        createSphereMat([0.22, 0.80, 0.54, 1.0])
    );
    localToWorldMesh.setPosition(-5.5, 1.2, 1.2);
    parentMesh.addChild(localToWorldMesh);

    const worldToLocalMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.55, 24, 24),
        createSphereMat([0.22, 0.58, 0.94, 1.0])
    );
    worldToLocalMesh.setPosition(5.5, -1.2, -1.2);
    parentMesh.addChild(worldToLocalMesh);

    const arm = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Box(redGPUContext, 0.1, 0.1, Math.hypot(11.0, 2.4, 2.4)),
        armMaterial
    );
    arm.lookAt(5.5, -1.2, -1.2);
    parentMesh.addChild(arm);

    return {parentMesh, localToWorldMesh, worldToLocalMesh};
};

const createOverlayCard = (className, title, lineCount) => {
    const box = document.createElement('div');
    box.className = `coord-box ${className}`;

    const titleEl = document.createElement('div');
    titleEl.className = 'coord-box-title';
    titleEl.textContent = title;
    box.appendChild(titleEl);

    const lines = [];
    for (let i = 0; i < lineCount; i++) {
        const line = document.createElement('div');
        box.appendChild(line);
        lines.push(line);
    }

    document.body.appendChild(box);
    return {box, lines};
};

const createOverlayBoxes = () => {
    const parentCard = createOverlayCard('coord-box-parent', 'Parent Mesh', 2);
    const l2wCard = createOverlayCard('coord-box-l2w', 'localToWorld(-1, 1, 0)', 3);
    l2wCard.lines[2].className = 'coord-box-acc';
    const w2lCard = createOverlayCard('coord-box-w2l', 'worldToLocal(3, 0, 1)', 3);
    w2lCard.lines[2].className = 'coord-box-acc';
    return {parentCard, l2wCard, w2lCard};
};

const updateCoordinateTests = (parentMesh, localToWorldMesh, worldToLocalMesh, view, overlayBoxes) => {
    const {parentCard, l2wCard, w2lCard} = overlayBoxes;

    const parentScreen = parentMesh.getScreenPoint(view);
    parentCard.box.style.left = `${parentScreen[0]}px`;
    parentCard.box.style.top = `${parentScreen[1]}px`;
    parentCard.lines[0].textContent = `World: (${parentMesh.x.toFixed(1)}, ${parentMesh.y.toFixed(1)}, ${parentMesh.z.toFixed(1)})`;
    parentCard.lines[1].textContent = `Rot: (${parentMesh.rotationX.toFixed(0)}°, ${parentMesh.rotationY.toFixed(0)}°, ${parentMesh.rotationZ.toFixed(0)}°)`;

    const worldOut = localToWorldMesh.localToWorld(LOCAL_INPUT[0], LOCAL_INPUT[1], LOCAL_INPUT[2]);
    const backLocal = localToWorldMesh.worldToLocal(worldOut[0], worldOut[1], worldOut[2]);
    const l2wErr = Math.hypot(backLocal[0] - LOCAL_INPUT[0], backLocal[1] - LOCAL_INPUT[1], backLocal[2] - LOCAL_INPUT[2]);
    const l2wPct = (l2wErr / LOCAL_INPUT_MAG) * 100;
    const l2wScreen = localToWorldMesh.getScreenPoint(view);
    l2wCard.box.style.left = `${l2wScreen[0]}px`;
    l2wCard.box.style.top = `${l2wScreen[1]}px`;
    l2wCard.lines[0].textContent = `World: (${worldOut[0].toFixed(2)}, ${worldOut[1].toFixed(2)}, ${worldOut[2].toFixed(2)})`;
    l2wCard.lines[1].textContent = `Screen: (${l2wScreen[0].toFixed(0)}, ${l2wScreen[1].toFixed(0)})`;
    l2wCard.lines[2].textContent = `Round-trip error: ${l2wPct.toFixed(4)}%`;

    const localOut = worldToLocalMesh.worldToLocal(WORLD_INPUT[0], WORLD_INPUT[1], WORLD_INPUT[2]);
    const backWorld = worldToLocalMesh.localToWorld(localOut[0], localOut[1], localOut[2]);
    const w2lErr = Math.hypot(backWorld[0] - WORLD_INPUT[0], backWorld[1] - WORLD_INPUT[1], backWorld[2] - WORLD_INPUT[2]);
    const w2lPct = (w2lErr / WORLD_INPUT_MAG) * 100;
    const w2lScreen = worldToLocalMesh.getScreenPoint(view);
    w2lCard.box.style.left = `${w2lScreen[0]}px`;
    w2lCard.box.style.top = `${w2lScreen[1]}px`;
    w2lCard.lines[0].textContent = `Local: (${localOut[0].toFixed(2)}, ${localOut[1].toFixed(2)}, ${localOut[2].toFixed(2)})`;
    w2lCard.lines[1].textContent = `Screen: (${w2lScreen[0].toFixed(0)}, ${w2lScreen[1].toFixed(0)})`;
    w2lCard.lines[2].textContent = `Round-trip error: ${w2lPct.toFixed(4)}%`;
};

const renderTestPane = (redGPUContext, parentMesh, state) => {
    let rotFolder = null;
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addBinding(state, 'autoRotate');
            rotFolder = pane.addFolder({title: 'Parent Rotation', expanded: true});
            rotFolder.addBinding(parentMesh, 'rotationX', {min: 0, max: 360, step: 1});
            rotFolder.addBinding(parentMesh, 'rotationY', {min: 0, max: 360, step: 1});
            rotFolder.addBinding(parentMesh, 'rotationZ', {min: 0, max: 360, step: 1});
            pane.addButton({title: 'Reset'}).on('click', () => {
                state.autoRotate = true;
                parentMesh.setRotation(0, 0, 0);
                pane.refresh();
            });
        }
    });
    return () => {
        if (rotFolder) rotFolder.refresh();
    };
};
