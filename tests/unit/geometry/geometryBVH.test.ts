import {mat4, vec3} from 'gl-matrix';
import {describe, expect, it, vi} from 'vitest';
import AABB from '../../../src/bound/AABB';
import GeometryBVH, {BVH_SHAPECAST_RESULT, BVHClosestPointResult} from '../../../src/geometry/bvh/GeometryBVH';
import {closestPointOnTriangle, distSqPointToAABB, triangleIntersectsAABB} from '../../../src/geometry/bvh/bvhMath';
import Ray from '../../../src/math/Ray';
import Raycaster3D from '../../../src/picking/Raycaster3D';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

// 구면 격자(Indexed Grid Sphere) 생성 헬퍼 — 원하는 삼각형 수로 생성 가능
const createIndexedSphereGrid = (segU: number, segV: number, radius: number = 2) => {
    const stride = 8; // pos(3), normal(3), uv(2)
    const verts: number[] = [];
    const indices: number[] = [];

    for (let v = 0; v <= segV; v++) {
        const theta = (v / segV) * Math.PI;
        const sinT = Math.sin(theta);
        const cosT = Math.cos(theta);
        for (let u = 0; u <= segU; u++) {
            const phi = (u / segU) * Math.PI * 2;
            const nx = sinT * Math.cos(phi);
            const ny = cosT;
            const nz = sinT * Math.sin(phi);
            verts.push(nx * radius, ny * radius, nz * radius, nx, ny, nz, u / segU, v / segV);
        }
    }

    const row = segU + 1;
    for (let v = 0; v < segV; v++) {
        for (let u = 0; u < segU; u++) {
            const a = v * row + u;
            const b = a + row;
            const c = b + 1;
            const d = a + 1;
            indices.push(a, c, b);
            indices.push(a, d, c);
        }
    }

    return {
        vertexData: new Float32Array(verts),
        indexData: new Uint32Array(indices),
        stride,
        vertexCount: verts.length / stride,
        triCount: indices.length / 3,
    };
};

describe('Phase 11 GeometryBVH', () => {
    it('브루트포스 Raycaster3D와 GeometryBVH의 전체 교차 결과(수·거리·좌표·faceIndex·UV)가 100% 일치해야 한다', () => {
        const sphere = createIndexedSphereGrid(32, 24, 3.0);
        const bvh = new GeometryBVH(sphere.vertexData, sphere.stride, sphere.indexData, sphere.vertexCount);

        expect(bvh.triangleCount).toBe(sphere.triCount);
        expect(bvh.nodeCount).toBeGreaterThan(0);
        expect(bvh.byteLength).toBeGreaterThan(0);

        const modelMatrix = mat4.fromRotationTranslationScale(
            mat4.create(),
            [0, 0.3826834, 0, 0.9238795], // 45 deg Y
            [1.5, -0.5, -2.0],
            [1.2, 0.9, 1.1]
        );
        const worldAABB = new AABB(-10, 10, -10, 10, -10, 10);

        const meshNoBVH = {
            modelMatrix,
            boundingAABB: worldAABB,
            geometry: {
                vertexBuffer: {
                    data: sphere.vertexData,
                    vertexCount: sphere.vertexCount,
                    interleavedStruct: {arrayStride: sphere.stride * 4},
                },
                indexBuffer: {data: sphere.indexData},
            },
            children: [],
        } as any;

        const meshWithBVH = {
            ...meshNoBVH,
            geometry: {
                ...meshNoBVH.geometry,
                getOrBuildBVH: () => bvh,
            },
        } as any;

        const raycaster = new Raycaster3D();
        // 여러 각도·위치에서 광선 발사
        const origins: [number, number, number][] = [
            [1.5, -0.5, 10],
            [2.1, 0.4, 10],
            [0.2, -1.3, 10],
            [10, -0.5, -2.0],
        ];
        const dirs: [number, number, number][] = [
            [0, 0, -1],
            [-0.05, -0.08, -1],
            [0.12, 0.06, -1],
            [-1, 0, 0],
        ];

        for (let r = 0; r < origins.length; r++) {
            vec3.set(raycaster.ray.origin, ...origins[r]);
            vec3.normalize(raycaster.ray.direction, dirs[r]);

            raycaster.firstHitOnly = false;
            const bruteHits = raycaster.intersectObject(meshNoBVH);
            const bvhHits = raycaster.intersectObject(meshWithBVH);

            expect(bvhHits.length).toBeGreaterThan(0);
            expect(bvhHits.length).toBe(bruteHits.length);
            for (let i = 0; i < bruteHits.length; i++) {
                expect(bvhHits[i].faceIndex).toBe(bruteHits[i].faceIndex);
                expect(bvhHits[i].distance).toBeCloseTo(bruteHits[i].distance, 4);
                expect(bvhHits[i].point[0]).toBeCloseTo(bruteHits[i].point[0], 4);
                expect(bvhHits[i].point[1]).toBeCloseTo(bruteHits[i].point[1], 4);
                expect(bvhHits[i].point[2]).toBeCloseTo(bruteHits[i].point[2], 4);
                expect(bvhHits[i].uv?.[0]).toBeCloseTo(bruteHits[i].uv?.[0] ?? 0, 4);
                expect(bvhHits[i].uv?.[1]).toBeCloseTo(bruteHits[i].uv?.[1] ?? 0, 4);
            }

            // firstHitOnly=true는 전체 결과의 [0]과 정확히 일치해야 함
            raycaster.firstHitOnly = true;
            const firstHits = raycaster.intersectObject(meshWithBVH);
            expect(firstHits.length).toBe(1);
            expect(firstHits[0].faceIndex).toBe(bruteHits[0].faceIndex);
            expect(firstHits[0].distance).toBeCloseTo(bruteHits[0].distance, 4);
        }
    });

    it('퇴화 삼각형(모든 정점 동일)과 축 평행 광선(dir=0 성분 포함)에서도 무한 재귀·NaN 없이 안전해야 한다', () => {
        const triCount = 200;
        const vertexData = new Float32Array(triCount * 3 * 8); // 전부 (0, 0, 0)
        const bvh = new GeometryBVH(vertexData, 8, null, triCount * 3);

        expect(bvh.triangleCount).toBe(triCount);
        expect(bvh.nodeCount).toBe(1); // centroidExtent < 1e-6 -> 즉시 단일 리프

        const ray = new Ray(vec3.fromValues(0, 0, 5), vec3.fromValues(0, 0, -1));
        let visited = 0;
        bvh.raycast(ray, () => {
            visited++;
            return -1;
        });
        expect(visited).toBe(triCount);
    });

    it('비인덱스 지오메트리와 near 클리핑 + firstHitOnly 조합에서 near 뒤의 가장 가까운 교차점을 놓치지 않아야 한다', () => {
        // z=2에 삼각형 1개, z=-2에 삼각형 1개 (모두 비인덱스)
        const data = new Float32Array([
            // tri 0 (z = 2)
            -2, -2, 2, 0, 0, 1, 0, 0,
            2, -2, 2, 0, 0, 1, 1, 0,
            0, 2, 2, 0, 0, 1, 0.5, 1,
            // tri 1 (z = -2)
            -2, -2, -2, 0, 0, 1, 0, 0,
            2, -2, -2, 0, 0, 1, 1, 0,
            0, 2, -2, 0, 0, 1, 0.5, 1,
        ]);
        const bvh = new GeometryBVH(data, 8, null, 6, {maxLeafTriangles: 1});
        const mesh = {
            modelMatrix: mat4.create(),
            boundingAABB: new AABB(-2, 2, -2, 2, -3, 3),
            geometry: {
                vertexBuffer: {data, vertexCount: 6, interleavedStruct: {arrayStride: 32}},
                indexBuffer: null,
                getOrBuildBVH: () => bvh,
            },
            children: [],
        } as any;

        const raycaster = new Raycaster3D();
        vec3.set(raycaster.ray.origin, 0, 0, 10);
        vec3.set(raycaster.ray.direction, 0, 0, -1);
        raycaster.near = 9; // z=2 (dist=8)는 near 앞이라 제외되고, z=-2 (dist=12)만 남아야 함
        raycaster.far = 20;
        raycaster.firstHitOnly = true;

        const hits = raycaster.intersectObject(mesh);
        expect(hits.length).toBe(1);
        expect(hits[0].faceIndex).toBe(1);
        expect(hits[0].distance).toBeCloseTo(12, 4);
    });

    it('고폴리곤(약 6만+ 삼각형) 메쉬에서 BVH가 브루트포스 대비 대폭 가속되어야 한다', () => {
        const sphere = createIndexedSphereGrid(200, 160, 5.0); // 64,000 triangles
        expect(sphere.triCount).toBe(64000);

        const bvh = new GeometryBVH(sphere.vertexData, sphere.stride, sphere.indexData, sphere.vertexCount);
        const worldAABB = new AABB(-6, 6, -6, 6, -6, 6);
        const baseMesh = {
            modelMatrix: mat4.create(),
            boundingAABB: worldAABB,
            geometry: {
                vertexBuffer: {
                    data: sphere.vertexData,
                    vertexCount: sphere.vertexCount,
                    interleavedStruct: {arrayStride: sphere.stride * 4},
                },
                indexBuffer: {data: sphere.indexData},
            },
            children: [],
        } as any;
        const bvhMesh = {
            ...baseMesh,
            geometry: {...baseMesh.geometry, getOrBuildBVH: () => bvh},
        } as any;

        const raycaster = new Raycaster3D();
        vec3.set(raycaster.ray.origin, 0.3, 0.2, 15);
        vec3.set(raycaster.ray.direction, 0, 0, -1);

        // Warmup
        raycaster.firstHitOnly = true;
        const bvhHit = raycaster.intersectObject(bvhMesh);
        raycaster.firstHitOnly = false;
        const bruteHit = raycaster.intersectObject(baseMesh);
        expect(bvhHit[0].faceIndex).toBe(bruteHit[0].faceIndex);

        const t0 = performance.now();
        raycaster.firstHitOnly = false;
        for (let i = 0; i < 5; i++) raycaster.intersectObject(baseMesh);
        const bruteMs = (performance.now() - t0) / 5;

        const t1 = performance.now();
        raycaster.firstHitOnly = true;
        for (let i = 0; i < 50; i++) raycaster.intersectObject(bvhMesh);
        const bvhMs = (performance.now() - t1) / 50;

        expect(bvhMs).toBeLessThan(bruteMs * 0.2);
    });

    it('shapecast()가 전체 삼각형 및 (triIndex, i0, i1, i2)를 브루트포스와 100% 일치하게 순회해야 한다', () => {
        const sphere = createIndexedSphereGrid(16, 12, 2.5);
        const bvh = new GeometryBVH(sphere.vertexData, sphere.stride, sphere.indexData, sphere.vertexCount);

        expect(bvh.vertexData).toBe(sphere.vertexData);
        expect(bvh.stride).toBe(sphere.stride);
        expect(bvh.indexData).toBe(sphere.indexData);

        const visited = new Set<number>();
        const stopped = bvh.shapecast(
            () => true,
            (triIndex, i0, i1, i2) => {
                visited.add(triIndex);
                const base = triIndex * 3;
                expect(i0).toBe(sphere.indexData[base]);
                expect(i1).toBe(sphere.indexData[base + 1]);
                expect(i2).toBe(sphere.indexData[base + 2]);
                return false;
            }
        );

        expect(stopped).toBe(false);
        expect(visited.size).toBe(sphere.triCount);

        // 특정 로컬 AABB 쿼리: shapecast vs 브루트포스 삼각형 AABB 겹침 100% 일치
        const qMinX = -0.5, qMinY = 0.0, qMinZ = -0.5;
        const qMaxX = 1.8, qMaxY = 2.6, qMaxZ = 1.8;

        const bvhCandidateTris = new Set<number>();
        bvh.shapecast(
            (minX, minY, minZ, maxX, maxY, maxZ) => {
                if (maxX < qMinX || minX > qMaxX || maxY < qMinY || minY > qMaxY || maxZ < qMinZ || minZ > qMaxZ) {
                    return BVH_SHAPECAST_RESULT.NOT_INTERSECTED;
                }
                if (minX >= qMinX && maxX <= qMaxX && minY >= qMinY && maxY <= qMaxY && minZ >= qMinZ && maxZ <= qMaxZ) {
                    return BVH_SHAPECAST_RESULT.CONTAINED;
                }
                return BVH_SHAPECAST_RESULT.INTERSECTED;
            },
            (triIndex, i0, i1, i2) => {
                const vd = bvh.vertexData;
                const st = bvh.stride;
                const x0 = vd[i0 * st], y0 = vd[i0 * st + 1], z0 = vd[i0 * st + 2];
                const x1 = vd[i1 * st], y1 = vd[i1 * st + 1], z1 = vd[i1 * st + 2];
                const x2 = vd[i2 * st], y2 = vd[i2 * st + 1], z2 = vd[i2 * st + 2];
                const tMinX = Math.min(x0, x1, x2), tMaxX = Math.max(x0, x1, x2);
                const tMinY = Math.min(y0, y1, y2), tMaxY = Math.max(y0, y1, y2);
                const tMinZ = Math.min(z0, z1, z2), tMaxZ = Math.max(z0, z1, z2);
                if (tMaxX >= qMinX && tMinX <= qMaxX && tMaxY >= qMinY && tMinY <= qMaxY && tMaxZ >= qMinZ && tMinZ <= qMaxZ) {
                    bvhCandidateTris.add(triIndex);
                }
                return false;
            }
        );

        const bruteTris = new Set<number>();
        for (let t = 0; t < sphere.triCount; t++) {
            const base = t * 3;
            const i0 = sphere.indexData[base] * sphere.stride;
            const i1 = sphere.indexData[base + 1] * sphere.stride;
            const i2 = sphere.indexData[base + 2] * sphere.stride;
            const tMinX = Math.min(sphere.vertexData[i0], sphere.vertexData[i1], sphere.vertexData[i2]);
            const tMaxX = Math.max(sphere.vertexData[i0], sphere.vertexData[i1], sphere.vertexData[i2]);
            const tMinY = Math.min(sphere.vertexData[i0 + 1], sphere.vertexData[i1 + 1], sphere.vertexData[i2 + 1]);
            const tMaxY = Math.max(sphere.vertexData[i0 + 1], sphere.vertexData[i1 + 1], sphere.vertexData[i2 + 1]);
            const tMinZ = Math.min(sphere.vertexData[i0 + 2], sphere.vertexData[i1 + 2], sphere.vertexData[i2 + 2]);
            const tMaxZ = Math.max(sphere.vertexData[i0 + 2], sphere.vertexData[i1 + 2], sphere.vertexData[i2 + 2]);
            if (tMaxX >= qMinX && tMinX <= qMaxX && tMaxY >= qMinY && tMinY <= qMaxY && tMaxZ >= qMinZ && tMinZ <= qMaxZ) {
                bruteTris.add(t);
            }
        }
        expect(bvhCandidateTris.size).toBeGreaterThan(0);
        expect(bvhCandidateTris).toEqual(bruteTris);
    });

    it('shapecast()가 조기 종료(true 반환), CONTAINED 서브트리 전파, 빈 지오메트리를 정확히 처리해야 한다', () => {
        const sphere = createIndexedSphereGrid(12, 8, 2.0);
        const bvh = new GeometryBVH(sphere.vertexData, sphere.stride, sphere.indexData, sphere.vertexCount);

        // 1. 조기 종료 검증
        let visitCount = 0;
        const earlyStopped = bvh.shapecast(
            () => BVH_SHAPECAST_RESULT.INTERSECTED,
            () => {
                visitCount++;
                return visitCount === 5;
            }
        );
        expect(earlyStopped).toBe(true);
        expect(visitCount).toBe(5);

        // 2. CONTAINED 전파 검증: 루트가 CONTAINED 반환 시 bounds 콜백 1회만 호출되고 전체 삼각형 방문
        let boundsChecks = 0;
        let containedTris = 0;
        const containedStopped = bvh.shapecast(
            () => {
                boundsChecks++;
                return BVH_SHAPECAST_RESULT.CONTAINED;
            },
            () => {
                containedTris++;
                return false;
            }
        );
        expect(containedStopped).toBe(false);
        expect(boundsChecks).toBe(1);
        expect(containedTris).toBe(sphere.triCount);

        // 3. 비인덱스 지오메트리(indexData === null) (triIndex, i0, i1, i2) 검증
        const nonIndexedData = new Float32Array([
            0, 0, 0, 0, 0, 1, 0, 0,
            1, 0, 0, 0, 0, 1, 1, 0,
            0, 1, 0, 0, 0, 1, 0, 1,
            2, 0, 0, 0, 0, 1, 0, 0,
            3, 0, 0, 0, 0, 1, 1, 0,
            2, 1, 0, 0, 0, 1, 0, 1,
        ]);
        const nonIndexedBvh = new GeometryBVH(nonIndexedData, 8, null, 6, {maxLeafTriangles: 1});
        expect(nonIndexedBvh.indexData).toBeNull();
        const nonIndexedVisited: [number, number, number, number][] = [];
        nonIndexedBvh.shapecast(
            () => true,
            (triIndex, i0, i1, i2) => {
                nonIndexedVisited.push([triIndex, i0, i1, i2]);
                return false;
            }
        );
        nonIndexedVisited.sort((a, b) => a[0] - b[0]);
        expect(nonIndexedVisited).toEqual([
            [0, 0, 1, 2],
            [1, 3, 4, 5],
        ]);

        // 4. 빈 지오메트리(triCount === 0) 가드
        const emptyBvh = new GeometryBVH(new Float32Array(0), 8, null, 0);
        let emptyCalls = 0;
        const emptyResult = emptyBvh.shapecast(
            () => {
                emptyCalls++;
                return true;
            },
            () => {
                emptyCalls++;
                return true;
            }
        );
        expect(emptyResult).toBe(false);
        expect(emptyCalls).toBe(0);
    });

    it('bvhMath.closestPointOnTriangle()이 7개 보로노이 영역과 퇴화 삼각형에서 정확히 동작해야 한다', () => {
        const out = vec3.create();
        // XY 평면 직각삼각형 A(0,0,0), B(2,0,0), C(0,2,0)
        const testCases: { p: [number, number, number]; expected: [number, number, number] }[] = [
            {p: [-1, -1, 3], expected: [0, 0, 0]},          // Region A
            {p: [4, -1, -2], expected: [2, 0, 0]},          // Region B
            {p: [-1, 4, 1], expected: [0, 2, 0]},           // Region C
            {p: [1, -2, 0], expected: [1, 0, 0]},           // Edge AB
            {p: [-2, 1, 0], expected: [0, 1, 0]},           // Edge AC
            {p: [2, 2, 0], expected: [1, 1, 0]},            // Edge BC
            {p: [0.5, 0.5, 4], expected: [0.5, 0.5, 0]},    // Face ABC interior
        ];

        for (const tc of testCases) {
            const distSq = closestPointOnTriangle(
                tc.p[0], tc.p[1], tc.p[2],
                0, 0, 0,
                2, 0, 0,
                0, 2, 0,
                out
            );
            expect(out[0]).toBeCloseTo(tc.expected[0], 5);
            expect(out[1]).toBeCloseTo(tc.expected[1], 5);
            expect(out[2]).toBeCloseTo(tc.expected[2], 5);
            const expectedDistSq =
                (tc.p[0] - tc.expected[0]) ** 2 +
                (tc.p[1] - tc.expected[1]) ** 2 +
                (tc.p[2] - tc.expected[2]) ** 2;
            expect(distSq).toBeCloseTo(expectedDistSq, 5);
        }

        // 퇴화 삼각형(3정점 동일) NaN 방지
        const degDistSq = closestPointOnTriangle(1, 2, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, out);
        expect(Number.isFinite(degDistSq)).toBe(true);
        expect(degDistSq).toBeCloseTo(14, 5);

        // distSqPointToAABB 내부(0) / 외부
        expect(distSqPointToAABB(0, 0, 0, -1, -1, -1, 1, 1, 1)).toBe(0);
        expect(distSqPointToAABB(4, 0, 0, -1, -1, -1, 1, 1, 1)).toBe(9);
    });

    it('closestPointToPoint()가 고폴리곤 구면에서 브루트포스와 오차 < 1e-5로 일치하고 Zero-GC/maxDistance/가속을 만족해야 한다', () => {
        const sphere = createIndexedSphereGrid(32, 24, 3.0);
        const bvh = new GeometryBVH(sphere.vertexData, sphere.stride, sphere.indexData, sphere.vertexCount);

        const queries: [number, number, number][] = [
            [5.0, 2.0, -1.5],
            [-4.2, -3.1, 2.7],
            [0.4, 0.2, -0.3], // 구면 내부
            [0.0, 3.0, 0.0],  // 정확히 표면 위
        ];

        const reusableOut: BVHClosestPointResult = {
            point: vec3.create(),
            distance: 0,
            faceIndex: -1,
        };
        const tempBrutePt = vec3.create();

        for (const q of queries) {
            // 브루트포스 전수 최근접점 계산
            let bruteBestDistSq = Infinity;
            let bruteX = 0, bruteY = 0, bruteZ = 0;
            for (let t = 0; t < sphere.triCount; t++) {
                const base = t * 3;
                const o0 = sphere.indexData[base] * sphere.stride;
                const o1 = sphere.indexData[base + 1] * sphere.stride;
                const o2 = sphere.indexData[base + 2] * sphere.stride;
                const dSq = closestPointOnTriangle(
                    q[0], q[1], q[2],
                    sphere.vertexData[o0], sphere.vertexData[o0 + 1], sphere.vertexData[o0 + 2],
                    sphere.vertexData[o1], sphere.vertexData[o1 + 1], sphere.vertexData[o1 + 2],
                    sphere.vertexData[o2], sphere.vertexData[o2 + 1], sphere.vertexData[o2 + 2],
                    tempBrutePt
                );
                if (dSq < bruteBestDistSq) {
                    bruteBestDistSq = dSq;
                    bruteX = tempBrutePt[0];
                    bruteY = tempBrutePt[1];
                    bruteZ = tempBrutePt[2];
                }
            }

            const res = bvh.closestPointToPoint(q, reusableOut);
            expect(res).toBe(reusableOut); // Zero-GC 인플레이스 반환 참조 일치
            expect(res!.distance).toBeCloseTo(Math.sqrt(bruteBestDistSq), 5);
            expect(res!.point[0]).toBeCloseTo(bruteX, 4);
            expect(res!.point[1]).toBeCloseTo(bruteY, 4);
            expect(res!.point[2]).toBeCloseTo(bruteZ, 4);
            expect(res!.faceIndex).toBeGreaterThanOrEqual(0);
        }

        // maxDistance 조기 컷 & 경계 & 음수 & 빈 BVH 가드
        expect(bvh.closestPointToPoint([10, 0, 0], undefined, 5.0)).toBeNull();
        expect(bvh.closestPointToPoint([10, 0, 0], undefined, -1)).toBeNull();
        const within = bvh.closestPointToPoint([10, 0, 0], undefined, 7.5);
        expect(within).not.toBeNull();
        expect(within!.distance).toBeCloseTo(7.0, 3);

        const emptyBvh = new GeometryBVH(new Float32Array(0), 8, null, 0);
        expect(emptyBvh.closestPointToPoint([0, 0, 0])).toBeNull();

        // 64,000 삼각형 성능 가속 검증
        const highPoly = createIndexedSphereGrid(200, 160, 5.0);
        const highBvh = new GeometryBVH(highPoly.vertexData, highPoly.stride, highPoly.indexData, highPoly.vertexCount);
        const queryPt = vec3.fromValues(7.2, 3.1, -2.4);

        // Warmup
        highBvh.closestPointToPoint(queryPt, reusableOut);

        const tBrute0 = performance.now();
        let bruteMin = Infinity;
        for (let t = 0; t < highPoly.triCount; t++) {
            const base = t * 3;
            const o0 = highPoly.indexData[base] * highPoly.stride;
            const o1 = highPoly.indexData[base + 1] * highPoly.stride;
            const o2 = highPoly.indexData[base + 2] * highPoly.stride;
            const dSq = closestPointOnTriangle(
                queryPt[0], queryPt[1], queryPt[2],
                highPoly.vertexData[o0], highPoly.vertexData[o0 + 1], highPoly.vertexData[o0 + 2],
                highPoly.vertexData[o1], highPoly.vertexData[o1 + 1], highPoly.vertexData[o1 + 2],
                highPoly.vertexData[o2], highPoly.vertexData[o2 + 1], highPoly.vertexData[o2 + 2],
                tempBrutePt
            );
            if (dSq < bruteMin) bruteMin = dSq;
        }
        const bruteMs = performance.now() - tBrute0;

        const tBvh0 = performance.now();
        for (let i = 0; i < 50; i++) {
            highBvh.closestPointToPoint(queryPt, reusableOut);
        }
        const bvhMs = (performance.now() - tBvh0) / 50;

        expect(reusableOut.distance).toBeCloseTo(Math.sqrt(bruteMin), 5);
        expect(bvhMs).toBeLessThan(bruteMs * 0.2);
    });

    it('bvhMath.triangleIntersectsAABB()가 접촉·내부·관통·대각선 SAT 분리축·0두께·퇴화 삼각형을 정확히 판정해야 한다', () => {
        // 단위 박스 [-1, 1]^3 (중심 0, 반치수 1)
        // 1. 완전 내부 삼각형
        expect(triangleIntersectsAABB(0, 0, 0, 1, 1, 1, -0.5, 0, 0, 0.5, 0, 0, 0, 0.5, 0)).toBe(true);
        // 2. 면 관통 (박스 중심을 가로지르는 큰 삼각형)
        expect(triangleIntersectsAABB(0, 0, 0, 1, 1, 1, -5, -5, 0, 5, -5, 0, 0, 5, 0)).toBe(true);
        // 3. 꼭짓점 경계 접촉 (1, 1, 1)
        expect(triangleIntersectsAABB(0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 2, 1)).toBe(true);
        // 4. 대각선 SAT 분리축: 삼각형 AABB [0, 3.5]^3은 박스와 겹치지만 평면(x+y+z=3.5 > 3.0)이 박스 모서리 (1,1,1) 밖으로 비켜감
        expect(triangleIntersectsAABB(0, 0, 0, 1, 1, 1, 3.5, 0, 0, 0, 3.5, 0, 0, 0, 3.5)).toBe(false);
        // 5. 완전 외부
        expect(triangleIntersectsAABB(0, 0, 0, 1, 1, 1, 5, 5, 5, 6, 5, 5, 5, 6, 5)).toBe(false);
        // 6. 0두께 평면 박스 (hx = 0, x = 0 평면)
        expect(triangleIntersectsAABB(0, 0, 0, 0, 1, 1, -1, 0, 0, 1, 0, 0, 0, 0.5, 0)).toBe(true);
        // 7. 퇴화 삼각형(박스 내부 점 vs 외부 점)
        expect(triangleIntersectsAABB(0, 0, 0, 1, 1, 1, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2)).toBe(true);
        expect(triangleIntersectsAABB(0, 0, 0, 1, 1, 1, 2.0, 0.2, 0.2, 2.0, 0.2, 0.2, 2.0, 0.2, 0.2)).toBe(false);
    });

    it('intersectsSphere() 및 intersectsBox()가 브루트포스와 100% 일치하고 방어 가드를 준수해야 한다', () => {
        const sphere = createIndexedSphereGrid(24, 18, 3.0); // 반지름 3.0 속이 빈 구면
        const bvh = new GeometryBVH(sphere.vertexData, sphere.stride, sphere.indexData, sphere.vertexCount);

        const tempPt = vec3.create();
        const bruteSphere = (c: [number, number, number], r: number): boolean => {
            const rSq = r * r;
            for (let t = 0; t < sphere.triCount; t++) {
                const base = t * 3;
                const o0 = sphere.indexData[base] * sphere.stride;
                const o1 = sphere.indexData[base + 1] * sphere.stride;
                const o2 = sphere.indexData[base + 2] * sphere.stride;
                if (closestPointOnTriangle(
                    c[0], c[1], c[2],
                    sphere.vertexData[o0], sphere.vertexData[o0 + 1], sphere.vertexData[o0 + 2],
                    sphere.vertexData[o1], sphere.vertexData[o1 + 1], sphere.vertexData[o1 + 2],
                    sphere.vertexData[o2], sphere.vertexData[o2 + 1], sphere.vertexData[o2 + 2],
                    tempPt
                ) <= rSq) {
                    return true;
                }
            }
            return false;
        };

        const sphereCases: { c: [number, number, number]; r: number; expected: boolean }[] = [
            {c: [3.5, 0, 0], r: 0.6, expected: true},   // 표면 관통
            {c: [3.5, 0, 0], r: 0.3, expected: false},  // 외부 근접 미충돌
            {c: [0, 0, 0], r: 1.5, expected: false},    // 속이 빈 구면 내부 (AABB 겹침, BVH 미충돌!)
            {c: [0, 3.0, 0], r: 0.0, expected: true},   // 반지름 0 점 접촉
            {c: [10, 10, 10], r: 1.0, expected: false}, // 완전 외부
        ];

        for (const sc of sphereCases) {
            expect(bvh.intersectsSphere(sc.c, sc.r)).toBe(sc.expected);
            expect(bvh.intersectsSphere(sc.c, sc.r)).toBe(bruteSphere(sc.c, sc.r));
        }

        // intersectsSphere 방어 가드 (음수, NaN, 빈 BVH)
        expect(bvh.intersectsSphere([3, 0, 0], -0.5)).toBe(false);
        expect(bvh.intersectsSphere([3, 0, 0], Number.NaN)).toBe(false);

        const bruteBox = (aabb: AABB): boolean => {
            const hx = aabb.xSize * 0.5, hy = aabb.ySize * 0.5, hz = aabb.zSize * 0.5;
            for (let t = 0; t < sphere.triCount; t++) {
                const base = t * 3;
                const o0 = sphere.indexData[base] * sphere.stride;
                const o1 = sphere.indexData[base + 1] * sphere.stride;
                const o2 = sphere.indexData[base + 2] * sphere.stride;
                if (triangleIntersectsAABB(
                    aabb.centerX, aabb.centerY, aabb.centerZ, hx, hy, hz,
                    sphere.vertexData[o0], sphere.vertexData[o0 + 1], sphere.vertexData[o0 + 2],
                    sphere.vertexData[o1], sphere.vertexData[o1 + 1], sphere.vertexData[o1 + 2],
                    sphere.vertexData[o2], sphere.vertexData[o2 + 1], sphere.vertexData[o2 + 2]
                )) {
                    return true;
                }
            }
            return false;
        };

        const boxCases: { aabb: AABB; expected: boolean }[] = [
            {aabb: new AABB(2.5, 3.5, -0.5, 0.5, -0.5, 0.5), expected: true},   // 표면 관통
            {aabb: new AABB(3.2, 4.2, -0.5, 0.5, -0.5, 0.5), expected: false},  // 외부 근접 미충돌
            {aabb: new AABB(-1.0, 1.0, -1.0, 1.0, -1.0, 1.0), expected: false}, // 구면 내부 빈 공간
            {aabb: new AABB(8, 10, 8, 10, 8, 10), expected: false},             // 완전 외부
        ];

        for (const bc of boxCases) {
            expect(bvh.intersectsBox(bc.aabb)).toBe(bc.expected);
            expect(bvh.intersectsBox(bc.aabb)).toBe(bruteBox(bc.aabb));
        }

        // intersectsBox 방어 가드 (빈 AABB, NaN AABB, 빈 BVH)
        expect(bvh.intersectsBox(new AABB(5, -5, -1, 1, -1, 1))).toBe(false);
        expect(bvh.intersectsBox(new AABB(Number.NaN, 1, -1, 1, -1, 1))).toBe(false);

        const emptyBvh = new GeometryBVH(new Float32Array(0), 8, null, 0);
        expect(emptyBvh.intersectsSphere([0, 0, 0], 5)).toBe(false);
        expect(emptyBvh.intersectsBox(new AABB(-5, 5, -5, 5, -5, 5))).toBe(false);
    });
});
