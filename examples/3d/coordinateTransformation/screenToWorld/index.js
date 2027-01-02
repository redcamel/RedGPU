import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Screen To World 예제
 * [EN] Screen To World example
 *
 * [KO] 2D 화면 좌표(마우스 좌표 등)를 3D 월드 좌표로 변환하는 방법을 시연합니다.
 * [EN] Demonstrates how to transform 2D screen coordinates (like mouse coordinates) into 3D world coordinates.
 */

const MAX_MARKERS = 20;

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 15;
        controller.tilt = -38;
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

        createReferenceStage(redGPUContext, scene);
        const demo = setupDemo(redGPUContext, scene, view);

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            updateInfoDisplay(demo);
        });

        renderTestPane(redGPUContext, demo);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const createReferenceStage = (redGPUContext, scene) => {
    const ringMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    ringMat.baseColorFactor = [0.34, 0.42, 0.56, 1.0];
    ringMat.metallicFactor = 0.65;
    ringMat.roughnessFactor = 0.32;

    const ring = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Torus(redGPUContext, 4.5, 0.08, 16, 48),
        ringMat
    );
    ring.y = 0.08;
    scene.addChild(ring);

    const postGeo = new RedGPU.Primitive.Cylinder(redGPUContext, 0.18, 0.24, 1.0, 16);
    const coords = [[4.5, 0], [-4.5, 0], [0, 4.5], [0, -4.5]];
    coords.forEach(([x, z]) => {
        const post = new RedGPU.Display.Mesh(redGPUContext, postGeo, ringMat);
        post.setPosition(x, 0.5, z);
        scene.addChild(post);
    });
};

const setupDemo = (redGPUContext, scene, view) => {
    const targetMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
    targetMaterial.baseColorFactor = [0.94, 0.32, 0.30, 1.0];
    targetMaterial.metallicFactor = 0.72;
    targetMaterial.roughnessFactor = 0.2;

    const targetMesh = new RedGPU.Display.Mesh(
        redGPUContext,
        new RedGPU.Primitive.Sphere(redGPUContext, 0.72, 32, 32),
        targetMaterial
    );
    targetMesh.y = 0.72;
    scene.addChild(targetMesh);

    // [KO] 클릭 위치 마커 풀(Zero-GC 재사용)
    // [EN] Pooled click markers for zero-GC placement
    const markerGeo = new RedGPU.Primitive.Sphere(redGPUContext, 0.32, 20, 20);
    const markerMat = new RedGPU.Material.PBRMaterial(redGPUContext);
    markerMat.baseColorFactor = [0.22, 0.78, 0.56, 1.0];
    markerMat.metallicFactor = 0.68;
    markerMat.roughnessFactor = 0.22;

    const markerPool = [];
    for (let i = 0; i < MAX_MARKERS; i++) {
        const marker = new RedGPU.Display.Mesh(redGPUContext, markerGeo, markerMat);
        marker.visible = false;
        scene.addChild(marker);
        markerPool.push(marker);
    }
    let markerCursor = 0;

    const clearMarkers = () => {
        for (let i = 0; i < MAX_MARKERS; i++) markerPool[i].visible = false;
        markerCursor = 0;
    };

    const mouseData = {
        screenX: 0,
        screenY: 0,
        worldX: 0,
        worldY: 0.72,
        worldZ: 0,
        downX: 0,
        downY: 0,
        markerCount: 0
    };

    canvas.addEventListener('pointermove', (event) => {
        const rect = canvas.getBoundingClientRect();
        mouseData.screenX = event.clientX - rect.left;
        mouseData.screenY = event.clientY - rect.top;

        const worldCoords = view.screenToWorld(mouseData.screenX, mouseData.screenY);
        mouseData.worldX = worldCoords[0];
        mouseData.worldY = worldCoords[1];
        mouseData.worldZ = worldCoords[2];
        targetMesh.setPosition(worldCoords[0], worldCoords[1], worldCoords[2]);
    });

    canvas.addEventListener('pointerdown', (event) => {
        mouseData.downX = event.clientX;
        mouseData.downY = event.clientY;
    });

    canvas.addEventListener('pointerup', (event) => {
        const dist = Math.hypot(event.clientX - mouseData.downX, event.clientY - mouseData.downY);
        if (dist > 5) return;
        const marker = markerPool[markerCursor % MAX_MARKERS];
        marker.setPosition(mouseData.worldX, mouseData.worldY, mouseData.worldZ);
        marker.visible = true;
        markerCursor++;
        mouseData.markerCount = Math.min(markerCursor, MAX_MARKERS);
    });

    const infoPanel = createInfoDisplay();

    return {targetMesh, infoPanel, mouseData, view, clearMarkers};
};

const createInfoDisplay = () => {
    const panel = document.createElement('div');
    panel.className = 'info-panel';

    const title = document.createElement('div');
    title.className = 'info-title';
    title.textContent = 'Screen → World';
    panel.appendChild(title);

    const makeRow = (label) => {
        const row = document.createElement('div');
        row.className = 'info-row';
        const k = document.createElement('span');
        k.className = 'info-key';
        k.textContent = label;
        const v = document.createElement('span');
        v.className = 'info-val';
        row.appendChild(k);
        row.appendChild(v);
        panel.appendChild(row);
        return v;
    };

    const screenVal = makeRow('Screen (CSS)');
    const worldVal = makeRow('World');
    const roundTripVal = makeRow('getScreenPoint');
    const markerVal = makeRow('Pinned Markers');

    const hint = document.createElement('div');
    hint.className = 'info-hint';
    hint.textContent = 'Move mouse to track · Click to pin marker';
    panel.appendChild(hint);

    document.body.appendChild(panel);
    return {screenVal, worldVal, roundTripVal, markerVal};
};

const updateInfoDisplay = (demo) => {
    const {targetMesh, infoPanel, mouseData, view} = demo;
    const screenPt = targetMesh.getScreenPoint(view);
    infoPanel.screenVal.textContent = `(${mouseData.screenX.toFixed(0)}, ${mouseData.screenY.toFixed(0)})`;
    infoPanel.worldVal.textContent = `(${mouseData.worldX.toFixed(2)}, ${mouseData.worldY.toFixed(2)}, ${mouseData.worldZ.toFixed(2)})`;
    infoPanel.roundTripVal.textContent = `(${screenPt[0].toFixed(0)}, ${screenPt[1].toFixed(0)})`;
    infoPanel.markerVal.textContent = `${mouseData.markerCount} / ${MAX_MARKERS}`;
};

const renderTestPane = (redGPUContext, demo) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            pane.addButton({title: 'Clear Markers'}).on('click', () => {
                demo.clearMarkers();
                demo.mouseData.markerCount = 0;
            });
            pane.addButton({title: 'Reset'}).on('click', () => {
                demo.clearMarkers();
                demo.mouseData.markerCount = 0;
                demo.mouseData.worldX = 0;
                demo.mouseData.worldY = 0.72;
                demo.mouseData.worldZ = 0;
                demo.targetMesh.setPosition(0, 0.72, 0);
            });
        }
    });
};
