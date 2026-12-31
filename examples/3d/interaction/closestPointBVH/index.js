import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Closest Point BVH (최근접 표면 점 · 스냅) 예제
 * [EN] Closest Point BVH (Closest Surface Point & Snap) Example
 *
 * [KO] 13만+ 삼각형 고폴리곤 메쉬에서 GeometryBVH.closestPointToPoint()로 가장 가까운 표면 점과 최단 거리를 실시간 탐색합니다.
 * [EN] Demonstrates real-time closest surface point and distance queries on a 130K+ triangle mesh using GeometryBVH.closestPointToPoint().
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 13;
        controller.tilt = -20;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 30000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.7;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight();
        scene.lightManager.addDirectionalLight(directionalLight);

        // [KO] 131,072 삼각형 고폴리곤 TorusKnot과 GeometryBVH 구축
        // [EN] Build a 131,072-triangle TorusKnot and its GeometryBVH
        const highPolyGeometry = new RedGPU.Primitive.TorusKnot(redGPUContext, 2.6, 0.72, 256, 256, 2, 3);
        const bvh = highPolyGeometry.computeBVH();

        const targetMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        targetMaterial.baseColorFactor = [0.35, 0.68, 0.95, 1.0];
        targetMaterial.roughnessFactor = 0.35;
        targetMaterial.metallicFactor = 0.25;

        const targetMesh = new RedGPU.Display.Mesh(redGPUContext, highPolyGeometry, targetMaterial);
        scene.addChild(targetMesh);

        // [KO] 기준점 프로브 구체, 표면 스냅 마커 구체, 두 점을 잇는 재사용 연결봉 구성
        // [EN] Create probe sphere, closest-surface snap marker, and reusable connector cylinder
        const probeMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.22, 20, 20),
            new RedGPU.Material.ColorMaterial(redGPUContext, '#38bdf8')
        );
        scene.addChild(probeMesh);

        const snapMarker = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.16, 16, 16),
            new RedGPU.Material.ColorMaterial(redGPUContext, '#ff3b5c')
        );
        scene.addChild(snapMarker);

        const connectorPivot = new RedGPU.Display.Mesh(redGPUContext);
        const connectorRod = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Cylinder(redGPUContext, 0.035, 0.035, 1, 12, 1),
            new RedGPU.Material.ColorMaterial(redGPUContext, '#facc15')
        );
        connectorRod.rotationX = 90;
        connectorPivot.addChild(connectorRod);
        scene.addChild(connectorPivot);

        const state = {
            autoOrbit: true,
            maxDistance: 10.0,
            probeX: 4.5,
            probeY: 1.5,
            probeZ: 0.0,
            triangles: bvh ? bvh.triangleCount : 0,
            found: false,
            distance: 0,
            faceIndex: -1,
            queryMs: 0,
        };

        // [KO] Zero-GC를 위한 재사용 좌표·결과 버퍼
        // [EN] Reusable query point and result buffers for Zero-GC execution
        const queryPoint = [0, 0, 0];
        const closestResult = {
            point: new Float32Array(3),
            distance: 0,
            faceIndex: -1,
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.autoOrbit) {
                const angle = time * 0.001;
                const orbitRadius = 4.6 + Math.sin(time * 0.0019) * 1.2;
                state.probeX = Number((Math.cos(angle) * orbitRadius).toFixed(2));
                state.probeY = Number((Math.sin(time * 0.0015) * 2.4).toFixed(2));
                state.probeZ = Number((Math.sin(angle) * orbitRadius).toFixed(2));
            }

            probeMesh.setPosition(state.probeX, state.probeY, state.probeZ);

            if (bvh) {
                queryPoint[0] = state.probeX;
                queryPoint[1] = state.probeY;
                queryPoint[2] = state.probeZ;

                const startTime = performance.now();
                const hit = bvh.closestPointToPoint(queryPoint, closestResult, state.maxDistance);
                state.queryMs = Number((performance.now() - startTime).toFixed(3));

                if (hit) {
                    const hitX = hit.point[0];
                    const hitY = hit.point[1];
                    const hitZ = hit.point[2];

                    state.found = true;
                    state.distance = Number(hit.distance.toFixed(3));
                    state.faceIndex = hit.faceIndex;

                    snapMarker.visible = true;
                    snapMarker.setPosition(hitX, hitY, hitZ);

                    if (hit.distance > 1e-4) {
                        connectorPivot.visible = true;
                        connectorPivot.setPosition(
                            (state.probeX + hitX) * 0.5,
                            (state.probeY + hitY) * 0.5,
                            (state.probeZ + hitZ) * 0.5
                        );
                        connectorPivot.lookAt(hitX, hitY, hitZ);
                        connectorRod.scaleY = hit.distance;
                    } else {
                        connectorPivot.visible = false;
                    }
                } else {
                    state.found = false;
                    state.distance = 0;
                    state.faceIndex = -1;
                    snapMarker.visible = false;
                    connectorPivot.visible = false;
                }
            }
        });

        renderTestPane(redGPUContext, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const probeFolder = pane.addFolder({title: 'Probe Point', expanded: true});
            probeFolder.addBinding(state, 'autoOrbit');
            probeFolder.addBinding(state, 'maxDistance', {min: 0.5, max: 15, step: 0.1});
            probeFolder.addBinding(state, 'probeX', {min: -7, max: 7, step: 0.05});
            probeFolder.addBinding(state, 'probeY', {min: -7, max: 7, step: 0.05});
            probeFolder.addBinding(state, 'probeZ', {min: -7, max: 7, step: 0.05});

            const statsFolder = pane.addFolder({title: 'GeometryBVH.closestPointToPoint', expanded: true});
            statsFolder.addBinding(state, 'triangles', {readonly: true});
            statsFolder.addBinding(state, 'found', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'distance', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'faceIndex', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'queryMs', {readonly: true, interval: 100});
        }
    });
};
