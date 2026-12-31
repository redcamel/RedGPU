import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Raycasting BVH (고폴리곤 공간 가속) 예제
 * [EN] Raycasting BVH (High-Poly Spatial Acceleration) Example
 *
 * [KO] 13만+ 삼각형 고폴리곤 메쉬에서 GeometryBVH를 사용해 60fps 실시간 정밀 레이캐스팅을 시연합니다.
 * [EN] Demonstrates real-time 60fps precision raycasting on 130K+ triangle meshes using GeometryBVH.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 14;
        controller.tilt = -20;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../../assets/hdr/pisa.hdr', 30000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.7;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight();
        scene.lightManager.addDirectionalLight(directionalLight);

        // 256 x 256 x 2 = 131,072 triangles high-poly TorusKnot
        const highPolyGeometry = new RedGPU.Primitive.TorusKnot(redGPUContext, 2.8, 0.75, 256, 256, 2, 3);
        const buildStart = performance.now();
        const bvh = highPolyGeometry.computeBVH();
        const buildTimeMs = performance.now() - buildStart;

        const material = new RedGPU.Material.PBRMaterial(redGPUContext);
        material.baseColorFactor = [0.35, 0.7, 0.95, 1.0];
        material.roughnessFactor = 0.35;
        material.metallicFactor = 0.25;

        const highPolyMesh = new RedGPU.Display.Mesh(redGPUContext, highPolyGeometry, material);
        highPolyMesh.name = 'HighPolyTorusKnot';
        scene.addChild(highPolyMesh);

        const marker = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 0.14, 16, 16),
            new RedGPU.Material.ColorMaterial(redGPUContext, '#ff3344')
        );
        marker.visible = false;
        scene.addChild(marker);

        const raycaster = new RedGPU.Picking.Raycaster3D();
        raycaster.firstHitOnly = true;

        const stats = {
            triangles: bvh ? bvh.triangleCount : 0,
            bvhNodes: bvh ? bvh.nodeCount : 0,
            bvhMemoryKB: bvh ? Number((bvh.byteLength / 1024).toFixed(1)) : 0,
            buildMs: Number(buildTimeMs.toFixed(2)),
            firstHitOnly: true,
            lastRaycastMs: 0,
            faceIndex: -1,
            distance: 0,
            point: '0.00, 0.00, 0.00',
            localPoint: '0.00, 0.00, 0.00',
            uv: '0.000, 0.000',
        };

        canvas.addEventListener('pointermove', (e) => {
            const rect = canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            raycaster.firstHitOnly = stats.firstHitOnly;
            raycaster.setFromCamera(x, y, view);

            const t0 = performance.now();
            const hits = raycaster.intersectObject(highPolyMesh, false);
            stats.lastRaycastMs = Number((performance.now() - t0).toFixed(3));

            if (hits.length > 0) {
                const hit = hits[0];
                marker.visible = true;
                marker.setPosition(hit.point[0], hit.point[1], hit.point[2]);
                stats.faceIndex = hit.faceIndex ?? -1;
                stats.distance = Number(hit.distance.toFixed(3));
                stats.point = `${hit.point[0].toFixed(2)}, ${hit.point[1].toFixed(2)}, ${hit.point[2].toFixed(2)}`;
                stats.localPoint = `${hit.localPoint[0].toFixed(2)}, ${hit.localPoint[1].toFixed(2)}, ${hit.localPoint[2].toFixed(2)}`;
                stats.uv = hit.uv ? `${hit.uv[0].toFixed(3)}, ${hit.uv[1].toFixed(3)}` : 'N/A';
            } else {
                marker.visible = false;
                stats.faceIndex = -1;
                stats.distance = 0;
                stats.point = '0.00, 0.00, 0.00';
                stats.localPoint = '0.00, 0.00, 0.00';
                stats.uv = '0.000, 0.000';
            }
        });

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            highPolyMesh.rotationY = time * 0.015;
        });

        renderTestPane(redGPUContext, stats);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, stats) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const bvhFolder = pane.addFolder({title: 'GeometryBVH', expanded: true});
            bvhFolder.addBinding(stats, 'triangles', {readonly: true});
            bvhFolder.addBinding(stats, 'bvhNodes', {readonly: true});
            bvhFolder.addBinding(stats, 'bvhMemoryKB', {readonly: true});
            bvhFolder.addBinding(stats, 'buildMs', {readonly: true});
            bvhFolder.addBinding(stats, 'firstHitOnly');
            bvhFolder.addBinding(stats, 'lastRaycastMs', {readonly: true, interval: 100});
            bvhFolder.addBinding(stats, 'faceIndex', {readonly: true, interval: 100});
            bvhFolder.addBinding(stats, 'distance', {readonly: true, interval: 100});
            bvhFolder.addBinding(stats, 'point', {readonly: true, interval: 100});
            bvhFolder.addBinding(stats, 'localPoint', {readonly: true, interval: 100});
            bvhFolder.addBinding(stats, 'uv', {readonly: true, interval: 100});
        }
    });
};
