import {mat4, vec3} from 'gl-matrix';
import {afterEach, describe, expect, it, vi} from 'vitest';
import AABB from '../../../src/bound/AABB';
import Camera2D from '../../../src/camera/camera/Camera2D';
import OrthographicCamera from '../../../src/camera/camera/OrthographicCamera';
import PerspectiveCamera from '../../../src/camera/camera/PerspectiveCamera';
import Raycaster2D from '../../../src/picking/Raycaster2D';
import Raycaster3D from '../../../src/picking/Raycaster3D';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

const createTriangleMesh = (zOffset: number, name: string) => {
    // stride = 8 floats (pos: 0..2, normal: 3..5, uv: 6..7)
    const data = new Float32Array([
        -1, -1, 0, 0, 0, 1, 0, 0,
        1, -1, 0, 0, 0, 1, 1, 0,
        0, 1, 0, 0, 0, 1, 0.5, 1,
    ]);
    const modelMatrix = mat4.fromTranslation(mat4.create(), [0, 0, zOffset]);
    return {
        name,
        modelMatrix,
        boundingAABB: new AABB(-1, 1, -1, 1, zOffset - 0.1, zOffset + 0.1),
        geometry: {
            vertexBuffer: {
                data,
                vertexCount: 3,
                interleavedStruct: {arrayStride: 8 * 4},
            },
            indexBuffer: {
                data: new Uint32Array([0, 1, 2]),
            },
        },
        children: [],
    } as any;
};

describe('Raycaster3D', () => {
    it('intersects meshes along ray, computes hit point/UV, and sorts results nearest-first', () => {
        const raycaster = new Raycaster3D();
        vec3.set(raycaster.ray.origin, 0, 0, 10);
        vec3.set(raycaster.ray.direction, 0, 0, -1);

        const farMesh = createTriangleMesh(-5, 'far');
        const nearMesh = createTriangleMesh(2, 'near');
        const missedMesh = createTriangleMesh(0, 'miss');
        mat4.fromTranslation(missedMesh.modelMatrix, [50, 0, 0]);
        missedMesh.boundingAABB = new AABB(49, 51, -1, 1, -0.1, 0.1);

        const hits = raycaster.intersectObjects([farMesh, missedMesh, nearMesh]);
        expect(hits.length).toBe(2);
        expect(hits[0].object).toBe(nearMesh);
        expect(hits[0].distance).toBeCloseTo(8, 5);
        expect(hits[0].point[2]).toBeCloseTo(2, 5);
        expect(hits[0].uv?.[0]).toBeCloseTo(0.5, 4);
        expect(hits[1].object).toBe(farMesh);
        expect(hits[1].distance).toBeCloseTo(15, 5);
    });

    it('respects near/far clipping range and recursive child traversal flag', () => {
        const raycaster = new Raycaster3D();
        vec3.set(raycaster.ray.origin, 0, 0, 10);
        vec3.set(raycaster.ray.direction, 0, 0, -1);
        raycaster.near = 1;
        raycaster.far = 10;

        const childMesh = createTriangleMesh(5, 'child');
        const outOfRangeMesh = createTriangleMesh(-20, 'tooFar');
        const parent = {
            geometry: null,
            modelMatrix: mat4.create(),
            children: [childMesh, outOfRangeMesh],
        } as any;

        expect(raycaster.intersectObject(parent, false).length).toBe(0);
        const recursiveHits = raycaster.intersectObject(parent, true);
        expect(recursiveHits.length).toBe(1);
        expect(recursiveHits[0].object).toBe(childMesh);
        expect(recursiveHits[0].distance).toBeCloseTo(5, 5);
    });
});

describe('Raycaster3D Multi-View & OrthographicCamera', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    // Multi-View + HiDPI/renderScale 환경에서 PerspectiveCamera 레이 방향 및 메시 교차 검증
    it('computes accurate PerspectiveCamera ray in Multi-View with HiDPI and renderScale', () => {
        vi.stubGlobal('window', {devicePixelRatio: 1.5});
        const camera = new PerspectiveCamera();
        camera.setPosition(0, 0, 10);
        camera.lookAt(0, 0, 0);

        const renderScale = 0.5;
        const dpr = 1.5;
        const cssW = 600;
        const cssH = 400;
        const physW = Math.round(cssW * dpr * renderScale);
        const physH = Math.round(cssH * dpr * renderScale);
        const proj = mat4.perspective(mat4.create(), (Math.PI / 180) * camera.fieldOfView, physW / physH, camera.nearClipping, camera.farClipping);

        const view = {
            rawCamera: camera,
            redGPUContext: {renderScale},
            pixelRectArray: [physW, physH, physW, physH],
            noneJitterProjectionMatrix: proj,
        } as any;

        const raycaster = new Raycaster3D();
        // 우하단 뷰의 뷰 로컬 중앙 CSS 좌표(300, 200) 클릭 시 정면(-Z) 레이 생성
        raycaster.setFromCamera(cssW * 0.5, cssH * 0.5, view);

        expect(raycaster.ray.origin[0]).toBeCloseTo(0, 5);
        expect(raycaster.ray.origin[1]).toBeCloseTo(0, 5);
        expect(raycaster.ray.origin[2]).toBeCloseTo(10, 5);
        expect(raycaster.ray.direction[0]).toBeCloseTo(0, 5);
        expect(raycaster.ray.direction[1]).toBeCloseTo(0, 5);
        expect(raycaster.ray.direction[2]).toBeCloseTo(-1, 5);

        const centerMesh = createTriangleMesh(0, 'center');
        const hits = raycaster.intersectObject(centerMesh);
        expect(hits.length).toBe(1);
        expect(hits[0].distance).toBeCloseTo(10, 4);
    });

    // OrthographicCamera에서 화면 중앙 및 오프셋 지점에 평행 레이가 생성되고 해당 위치 메시와 교차하는지 검증
    it('generates parallel rays for OrthographicCamera across screen offsets in Multi-View', () => {
        vi.stubGlobal('window', {devicePixelRatio: 1.5});
        const camera = new OrthographicCamera();
        camera.left = -10;
        camera.right = 10;
        camera.bottom = -10;
        camera.top = 10;
        camera.nearClipping = 1;
        camera.farClipping = 100;
        camera.setPosition(0, 0, 20);
        camera.lookAt(0, 0, 0);

        const renderScale = 1.0;
        const dpr = 1.5;
        const cssW = 400;
        const cssH = 400;
        const physW = cssW * dpr * renderScale;
        const physH = cssH * dpr * renderScale;
        const proj = mat4.orthoZO(mat4.create(), camera.left, camera.right, camera.bottom, camera.top, camera.nearClipping, camera.farClipping);

        const view = {
            rawCamera: camera,
            redGPUContext: {renderScale},
            pixelRectArray: [physW, 0, physW, physH],
            noneJitterProjectionMatrix: proj,
        } as any;

        const raycaster = new Raycaster3D();
        // 뷰 로컬 X = 75% (ndcX = +0.5 -> worldX = +5), Y = 50% (ndcY = 0 -> worldY = 0)
        raycaster.setFromCamera(cssW * 0.75, cssH * 0.5, view);

        expect(raycaster.ray.origin[0]).toBeCloseTo(5, 4);
        expect(raycaster.ray.origin[1]).toBeCloseTo(0, 4);
        expect(raycaster.ray.origin[2]).toBeCloseTo(19, 4); // camera.z(20) - nearClipping(1)
        expect(raycaster.ray.direction[0]).toBeCloseTo(0, 5);
        expect(raycaster.ray.direction[1]).toBeCloseTo(0, 5);
        expect(raycaster.ray.direction[2]).toBeCloseTo(-1, 5);

        const offsetMesh = createTriangleMesh(0, 'offsetMesh');
        mat4.fromTranslation(offsetMesh.modelMatrix, [5, 0, 0]);
        offsetMesh.boundingAABB = new AABB(4, 6, -1, 1, -0.1, 0.1);

        const hits = raycaster.intersectObject(offsetMesh);
        expect(hits.length).toBe(1);
        expect(hits[0].point[0]).toBeCloseTo(5, 4);
        expect(hits[0].point[2]).toBeCloseTo(0, 4);
    });

    // OrthographicCamera에서 nearClipping 직후 메시가 잘리지 않고 farClipping 외곽은 제외되는지 검증
    it('respects OrthographicCamera nearClipping to farClipping frustum range without double-offsetting near', () => {
        vi.stubGlobal('window', {devicePixelRatio: 1});
        const camera = new OrthographicCamera();
        camera.left = -5;
        camera.right = 5;
        camera.bottom = -5;
        camera.top = 5;
        camera.nearClipping = 10;
        camera.farClipping = 50;
        camera.setPosition(0, 0, 20);
        camera.lookAt(0, 0, 0);

        const proj = mat4.orthoZO(mat4.create(), camera.left, camera.right, camera.bottom, camera.top, camera.nearClipping, camera.farClipping);
        const view = {
            rawCamera: camera,
            redGPUContext: {renderScale: 1},
            pixelRectArray: [0, 0, 200, 200],
            noneJitterProjectionMatrix: proj,
        } as any;

        const raycaster = new Raycaster3D();
        raycaster.setFromCamera(100, 100, view);

        expect(raycaster.near).toBe(0);
        expect(raycaster.far).toBeCloseTo(40, 5);

        // 카메라(z=20)에서 거리 12인 z=8 메시: nearClipping(10) 안쪽이므로 반드시 교차되어야 함
        const nearInsideMesh = createTriangleMesh(8, 'nearInside');
        // 카메라(z=20)에서 거리 60인 z=-40 메시: farClipping(50) 바깥이므로 제외되어야 함
        const farOutsideMesh = createTriangleMesh(-40, 'farOutside');

        const hits = raycaster.intersectObjects([nearInsideMesh, farOutsideMesh]);
        expect(hits.length).toBe(1);
        expect(hits[0].object).toBe(nearInsideMesh);
    });
});

describe('Raycaster2D Multi-View & renderScale', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    // View2D + Multi-View + HiDPI + renderScale 환경에서 Raycaster2D 교차 정확도 검증
    it('computes accurate Raycaster2D NDC and hits with renderScale and Multi-View', () => {
        vi.stubGlobal('window', {devicePixelRatio: 2});
        const camera = new Camera2D();
        const renderScale = 0.5;
        const dpr = 2;
        const cssW = 400;
        const cssH = 300;
        const physW = cssW * dpr * renderScale;
        const physH = cssH * dpr * renderScale;

        const proj = mat4.ortho(mat4.create(), -0.5, 0.5, -0.5, 0.5, -100000, 100000);
        mat4.translate(proj, proj, [-0.5, 0.5, 0]);
        mat4.scale(proj, proj, [(1 / physW) * dpr * renderScale, (-1 / physH) * dpr * renderScale, 1]);

        const view = {
            rawCamera: camera,
            redGPUContext: {renderScale},
            pixelRectArray: [physW, physH, physW, physH],
            projectionMatrix: proj,
            noneJitterProjectionMatrix: proj,
        } as any;

        const raycaster2D = new Raycaster2D();
        // 뷰 로컬 CSS 좌표 (200, 150) 클릭 -> 2D 월드 (200, 150)에 위치한 메시와 교차
        raycaster2D.setFromCamera(200, 150, view);

        const spriteMesh = {
            is2DMeshType: true,
            width: 100,
            height: 100,
            geometry: {},
            modelMatrix: mat4.fromTranslation(mat4.create(), [200, 150, 0]),
            children: [],
        } as any;

        const hits = raycaster2D.intersectObject(spriteMesh);
        expect(hits.length).toBe(1);
        expect(hits[0].localPoint[0]).toBeCloseTo(0, 4);
        expect(hits[0].localPoint[1]).toBeCloseTo(0, 4);
    });
});
