import * as RedGPU from "../../../../dist/index.js";
import RedGPUExampleHelper from "../../../exampleHelper/dist/index.js";

/**
 * [KO] Shapecast BVH (3D 볼륨 공간 쿼리) 예제
 * [EN] Shapecast BVH (3D Volume Spatial Query) Example
 *
 * [KO] 13만+ 삼각형 고폴리곤 메쉬에 3D 프로브 구체를 대어 GeometryBVH.shapecast()로 겹치는 삼각형을 실시간 탐지합니다.
 * [EN] Demonstrates real-time 3D volume triangle queries on a 130K+ triangle mesh using GeometryBVH.shapecast().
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
        const view = new RedGPU.Display.View3D(redGPUContext, scene, controller);
        view.grid = true;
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

        // [KO] 쉐입캐스트 대상이 되는 3D 프로브 구체 생성 (충돌 시 빨강, 미충돌 시 초록)
        // [EN] Create the 3D probe sphere for shapecast queries (red on overlap, green when clear)
        const probeMaterial = new RedGPU.Material.ColorMaterial(redGPUContext, '#22c55e');
        probeMaterial.opacity = 0.55;
        probeMaterial.transparent = true;

        const probeMesh = new RedGPU.Display.Mesh(
            redGPUContext,
            new RedGPU.Primitive.Sphere(redGPUContext, 1, 24, 24),
            probeMaterial
        );
        scene.addChild(probeMesh);

        const state = {
            autoOrbit: true,
            earlyExit: false,
            probeRadius: 1.1,
            probeX: 2.5,
            probeY: 0.0,
            probeZ: 0.0,
            triangles: bvh ? bvh.triangleCount : 0,
            intersecting: false,
            hitTriangles: 0,
            boundsChecks: 0,
            containedNodes: 0,
            shapecastMs: 0,
        };

        const BVH_RESULT = RedGPU.BVH_SHAPECAST_RESULT;
        const vertexData = bvh ? bvh.vertexData : null;
        const stride = bvh ? bvh.stride : 0;

        let queryX = 0;
        let queryY = 0;
        let queryZ = 0;
        let queryRadiusSq = 1;
        let boundsChecks = 0;
        let containedNodes = 0;
        let hitTriangles = 0;
        let prevIntersecting = false;

        // [KO] Zero-GC를 위해 shapecast 콜백을 렌더 루프 외부에 1회만 생성
        // [EN] Allocate shapecast callbacks once outside the render loop for Zero-GC traversal
        const intersectsBounds = (minX, minY, minZ, maxX, maxY, maxZ) => {
            boundsChecks++;
            const dx = queryX < minX ? minX - queryX : (queryX > maxX ? queryX - maxX : 0);
            const dy = queryY < minY ? minY - queryY : (queryY > maxY ? queryY - maxY : 0);
            const dz = queryZ < minZ ? minZ - queryZ : (queryZ > maxZ ? queryZ - maxZ : 0);
            if (dx * dx + dy * dy + dz * dz > queryRadiusSq) {
                return BVH_RESULT.NOT_INTERSECTED;
            }
            const farX = Math.max(Math.abs(queryX - minX), Math.abs(queryX - maxX));
            const farY = Math.max(Math.abs(queryY - minY), Math.abs(queryY - maxY));
            const farZ = Math.max(Math.abs(queryZ - minZ), Math.abs(queryZ - maxZ));
            if (farX * farX + farY * farY + farZ * farZ <= queryRadiusSq) {
                containedNodes++;
                return BVH_RESULT.CONTAINED;
            }
            return BVH_RESULT.INTERSECTED;
        };

        const intersectsTriangle = (triIndex, i0, i1, i2) => {
            const o0 = i0 * stride;
            const o1 = i1 * stride;
            const o2 = i2 * stride;
            const cx = (vertexData[o0] + vertexData[o1] + vertexData[o2]) / 3;
            const cy = (vertexData[o0 + 1] + vertexData[o1 + 1] + vertexData[o2 + 1]) / 3;
            const cz = (vertexData[o0 + 2] + vertexData[o1 + 2] + vertexData[o2 + 2]) / 3;
            const dx = cx - queryX;
            const dy = cy - queryY;
            const dz = cz - queryZ;
            if (dx * dx + dy * dy + dz * dz <= queryRadiusSq) {
                hitTriangles++;
                return state.earlyExit;
            }
            return false;
        };

        const renderer = new RedGPU.Renderer();
        renderer.start(redGPUContext, (time) => {
            if (state.autoOrbit) {
                const angle = time * 0.0012;
                const orbitRadius = 2.5 + Math.sin(time * 0.0021) * 1.6;
                state.probeX = Number((Math.cos(angle) * orbitRadius).toFixed(2));
                state.probeY = Number((Math.sin(time * 0.0017) * 1.8).toFixed(2));
                state.probeZ = Number((Math.sin(angle) * orbitRadius).toFixed(2));
            }

            probeMesh.setPosition(state.probeX, state.probeY, state.probeZ);
            probeMesh.setScale(state.probeRadius, state.probeRadius, state.probeRadius);

            if (bvh && vertexData) {
                queryX = state.probeX;
                queryY = state.probeY;
                queryZ = state.probeZ;
                queryRadiusSq = state.probeRadius * state.probeRadius;
                boundsChecks = 0;
                containedNodes = 0;
                hitTriangles = 0;

                const startTime = performance.now();
                bvh.shapecast(intersectsBounds, intersectsTriangle);
                state.shapecastMs = Number((performance.now() - startTime).toFixed(3));
                state.boundsChecks = boundsChecks;
                state.containedNodes = containedNodes;
                state.hitTriangles = hitTriangles;
                state.intersecting = hitTriangles > 0;

                if (state.intersecting !== prevIntersecting) {
                    prevIntersecting = state.intersecting;
                    probeMaterial.color.setColorByHEX(state.intersecting ? '#ff3b5c' : '#22c55e');
                }
            }
        });

        renderTestPane(redGPUContext, state);
    },
    (failReason) => {
        console.error('Initialization failed:', failReason);
        const errorMessage = document.createElement('div');
        errorMessage.textContent = failReason;
        document.body.appendChild(errorMessage);
    }
);

const renderTestPane = (redGPUContext, state) => {
    new RedGPUExampleHelper(redGPUContext, {
        gui: (pane) => {
            const probeFolder = pane.addFolder({title: 'Probe Sphere', expanded: true});
            probeFolder.addBinding(state, 'autoOrbit');
            probeFolder.addBinding(state, 'earlyExit');
            probeFolder.addBinding(state, 'probeRadius', {min: 0.3, max: 2.5, step: 0.05});
            probeFolder.addBinding(state, 'probeX', {min: -5, max: 5, step: 0.05});
            probeFolder.addBinding(state, 'probeY', {min: -5, max: 5, step: 0.05});
            probeFolder.addBinding(state, 'probeZ', {min: -5, max: 5, step: 0.05});

            const statsFolder = pane.addFolder({title: 'GeometryBVH.shapecast', expanded: true});
            statsFolder.addBinding(state, 'triangles', {readonly: true});
            statsFolder.addBinding(state, 'intersecting', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'hitTriangles', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'boundsChecks', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'containedNodes', {readonly: true, interval: 100});
            statsFolder.addBinding(state, 'shapecastMs', {readonly: true, interval: 100});
        }
    });
};
