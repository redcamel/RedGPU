import * as RedGPU from "redgpu";
import RedGPUExampleHelper from "@redgpu/example-helper";

/**
 * [KO] Collision BVH (구체 · 박스 정밀 충돌) 예제
 * [EN] Collision BVH (Sphere / Box Precision Collision) Example
 *
 * [KO] 고폴리곤 Torus 링에서 Broad-phase AABB(외곽 와이어프레임)와 GeometryBVH.intersectsSphere() · intersectsBox() 정밀 충돌을 실시간 비교합니다.
 * [EN] Compares Broad-phase AABB (wireframe) against Narrow-phase GeometryBVH.intersectsSphere() and intersectsBox() on a high-poly Torus ring.
 */

const canvas = document.createElement('canvas');
document.body.appendChild(canvas);

RedGPU.init(
    canvas,
    (redGPUContext) => {
        const controller = new RedGPU.Camera.OrbitController(redGPUContext);
        controller.distance = 12;
        controller.tilt = -18;
        controller.pan = 25;

        const scene = new RedGPU.Display.Scene();
        const ibl = new RedGPU.Resource.IBL(redGPUContext, '../../../assets/hdr/pisa.hdr', 30000);
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.ibl = ibl;
        view.skybox = new RedGPU.Display.SkyBox(redGPUContext, ibl.environmentTexture, ibl.luminance);
        view.skybox.blur = 0.7;
        redGPUContext.addView(view);

        const directionalLight = new RedGPU.Light.DirectionalLight();
        scene.lightManager.addDirectionalLight(directionalLight);

        // [KO] 가운데 큰 구멍이 있는 고폴리곤 Torus(36,864 삼각형)와 GeometryBVH + AABB 디버거 구성
        // [EN] Build a high-poly Torus ring (36,864 triangles) with GeometryBVH and AABB debugger
        const torusGeometry = new RedGPU.Primitive.Torus(redGPUContext, 3.2, 0.75, 192, 96);
        const bvh = torusGeometry.computeBVH();
        const targetAABB = torusGeometry.volume;

        const targetMaterial = new RedGPU.Material.PBRMaterial(redGPUContext);
        targetMaterial.baseColorFactor = [0.35, 0.68, 0.95, 1.0];
        targetMaterial.roughnessFactor = 0.35;
        targetMaterial.metallicFactor = 0.25;

        const targetMesh = new RedGPU.Display.Mesh(redGPUContext, torusGeometry, targetMaterial);
        targetMesh.enableDebugger = true;
        scene.addChild(targetMesh);

        // [KO] Sphere(반지름 1) · Box(반치수 1) 프로브 — 빨강(BVH 충돌), 노랑(AABB만 겹침·구멍 통과), 초록(미충돌)
        // [EN] Sphere (radius 1) and Box (half-extent 1) probes — red (BVH hit), yellow (AABB only / hole pass), green (clear)
        const probeMaterial = new RedGPU.Material.ColorMaterial(redGPUContext, '#22c55e');
        probeMaterial.opacity = 0.65;
        probeMaterial.transparent = true;

        const sphereProbe = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 1, 24, 24),
            probeMaterial
        );
        scene.addChild(sphereProbe);

        const boxProbe = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Box(redGPUContext, 2, 2, 2),
            probeMaterial
        );
        boxProbe.visible = false;
        scene.addChild(boxProbe);

        const statusLabel = new RedGPU.Display.TextField3D(redGPUContext);
        statusLabel.text = 'CLEAR';
        statusLabel.color = '#22c55e';
        statusLabel.worldSize = 0.65;
        statusLabel.useBillboard = true;
        scene.addChild(statusLabel);

        const state = {
            probeType: 'Sphere',
            autoOrbit: true,
            probeSize: 0.75,
            probeX: 0.0,
            probeY: 0.0,
            probeZ: 0.0,
            triangles: bvh ? bvh.triangleCount : 0,
            aabbHit: false,
            bvhHit: false,
            queryMs: 0,
        };

        // [KO] Zero-GC를 위한 재사용 좌표 및 AABB 버퍼
        // [EN] Reusable center array and AABB buffer for Zero-GC queries
        const probeCenter = [0, 0, 0];
        const probeAABB = new RedGPU.Bound.AABB(-1, 1, -1, 1, -1, 1);
        let prevColorState = 0;

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.autoOrbit) {
                const angle = time * 0.0014;
                state.probeX = Number((Math.sin(angle * 0.5) * 3.4).toFixed(2));
                state.probeY = Number((Math.sin(angle) * 3.5).toFixed(2));
                state.probeZ = Number((Math.sin(angle) * 0.6).toFixed(2));
            }

            const isSphere = state.probeType === 'Sphere';
            sphereProbe.visible = isSphere;
            boxProbe.visible = !isSphere;

            const activeProbe = isSphere ? sphereProbe : boxProbe;
            activeProbe.setPosition(state.probeX, state.probeY, state.probeZ);
            activeProbe.setScale(state.probeSize, state.probeSize, state.probeSize);
            statusLabel.setPosition(state.probeX, state.probeY + state.probeSize + 0.55, state.probeZ);

            const halfSize = state.probeSize;
            probeAABB.set(
                state.probeX - halfSize, state.probeX + halfSize,
                state.probeY - halfSize, state.probeY + halfSize,
                state.probeZ - halfSize, state.probeZ + halfSize
            );

            // [KO] 1단계 Broad-phase (AABB O(1)) -> 2단계 Narrow-phase (BVH O(log N))
            // [EN] Stage 1 Broad-phase (AABB O(1)) -> Stage 2 Narrow-phase (BVH O(log N))
            const aabbHit = targetAABB.intersects(probeAABB);
            let bvhHit = false;

            const startTime = performance.now();
            if (aabbHit && bvh) {
                if (isSphere) {
                    probeCenter[0] = state.probeX;
                    probeCenter[1] = state.probeY;
                    probeCenter[2] = state.probeZ;
                    bvhHit = bvh.intersectsSphere(probeCenter, halfSize);
                } else {
                    bvhHit = bvh.intersectsBox(probeAABB);
                }
            }
            state.queryMs = Number((performance.now() - startTime).toFixed(3));
            state.aabbHit = aabbHit;
            state.bvhHit = bvhHit;

            const colorState = bvhHit ? 2 : (aabbHit ? 1 : 0);
            if (colorState !== prevColorState) {
                prevColorState = colorState;
                const stateColor = colorState === 2 ? '#ff3b5c' : (colorState === 1 ? '#facc15' : '#22c55e');
                probeMaterial.color.setColorByHEX(stateColor);
                statusLabel.color = stateColor;
                statusLabel.text = colorState === 2 ? 'BVH COLLISION' : (colorState === 1 ? 'AABB ONLY' : 'CLEAR');
            }
        });

        renderTestPane(redGPUContext, state, targetMesh);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
    }
);

const renderTestPane = (redGPUContext, state, targetMesh) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const probeFolder = pane.addFolder({title: 'Probe', expanded: true});
            probeFolder.addBinding(state, 'probeType', {
                options: {Sphere: 'Sphere', Box: 'Box'}
            });
            probeFolder.addBinding(state, 'autoOrbit');
            probeFolder.addBinding(targetMesh, 'enableDebugger');
            probeFolder.addBinding(state, 'probeSize', {min: 0.25, max: 2.0, step: 0.05});
            probeFolder.addBinding(state, 'probeX', {min: -6, max: 6, step: 0.05});
            probeFolder.addBinding(state, 'probeY', {min: -6, max: 6, step: 0.05});
            probeFolder.addBinding(state, 'probeZ', {min: -6, max: 6, step: 0.05});

            const statsFolder = pane.addFolder({title: 'Broad-phase vs BVH', expanded: true});
            statsFolder.addBinding(state, 'triangles', {readonly: true});
            statsFolder.addBinding(state, 'aabbHit', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'bvhHit', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'queryMs', {readonly: true, interval: 100});
        }
    });
};
