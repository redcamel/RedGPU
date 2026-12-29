import {mat4, vec3} from 'gl-matrix';
import {describe, expect, it, vi} from 'vitest';
import AABB from '../../../src/bound/AABB';
import GeometryBVH from '../../../src/geometry/bvh/GeometryBVH';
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
});
