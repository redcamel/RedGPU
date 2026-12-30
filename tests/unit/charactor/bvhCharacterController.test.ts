import {describe, expect, it, vi} from 'vitest';
import {mat4, vec3} from 'gl-matrix';
import GeometryBVH from '../../../src/geometry/bvh/GeometryBVH';
import {closestPointSegmentSegment, closestPointSegmentTriangle} from '../../../src/geometry/bvh/bvhMath';
import {
    CapsuleCollisionResult,
    resolveCapsuleBVHCollision
} from '../../../src/charactor/core/resolveCapsuleBVHCollision';
import SimpleCharacterController from '../../../src/charactor/SimpleCharacterController';
import RedGPUContext from '../../../src/context/RedGPUContext';
import Mesh from '../../../src/display/mesh/Mesh';
import Object3DContainer from '../../../src/display/mesh/core/Object3DContainer';

vi.hoisted(() => {
    const g = globalThis as Record<string, unknown>;
    if (!g.GPUTextureUsage) {
        g.GPUTextureUsage = {
            COPY_SRC: 1,
            COPY_DST: 2,
            TEXTURE_BINDING: 4,
            STORAGE_BINDING: 8,
            RENDER_ATTACHMENT: 16,
        };
    }
    if (!g.GPUBufferUsage) {
        g.GPUBufferUsage = {
            MAP_READ: 1,
            MAP_WRITE: 2,
            COPY_SRC: 4,
            COPY_DST: 8,
            INDEX: 16,
            VERTEX: 32,
            UNIFORM: 64,
            STORAGE: 128,
            INDIRECT: 256,
            QUERY_RESOLVE: 512,
        };
    }
});
vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

const createBoxMeshMock = (
    width: number,
    height: number,
    depth: number,
    pos: [number, number, number] = [0, 0, 0],
    rot: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1]
): Mesh => {
    const hw = width * 0.5;
    const hh = height * 0.5;
    const hd = depth * 0.5;

    // 8 vertices, stride = 3
    const vertices = new Float32Array([
        -hw, -hh, -hd, // 0
        hw, -hh, -hd, // 1
        hw, hh, -hd, // 2
        -hw, hh, -hd, // 3
        -hw, -hh, hd, // 4
        hw, -hh, hd, // 5
        hw, hh, hd, // 6
        -hw, hh, hd, // 7
    ]);
    // 12 triangles (CCW outward)
    const indices = new Uint16Array([
        // +Y top
        3, 7, 6, 3, 6, 2,
        // -Y bottom
        0, 1, 5, 0, 5, 4,
        // +Z front
        4, 5, 6, 4, 6, 7,
        // -Z back
        1, 0, 3, 1, 3, 2,
        // +X right
        5, 1, 2, 5, 2, 6,
        // -X left
        0, 4, 7, 0, 7, 3,
    ]);

    const bvh = new GeometryBVH(vertices, 3, indices, 8);
    const mesh = Object.create(Mesh.prototype) as Record<string, unknown>;
    const defineProp = (key: string, value: unknown) => {
        Object.defineProperty(mesh, key, {
            value,
            writable: true,
            configurable: true,
            enumerable: true,
        });
    };
    defineProp('visible', true);
    defineProp('x', pos[0]);
    defineProp('y', pos[1]);
    defineProp('z', pos[2]);
    defineProp('rotationX', rot[0]);
    defineProp('rotationY', rot[1]);
    defineProp('rotationZ', rot[2]);
    defineProp('scaleX', scale[0]);
    defineProp('scaleY', scale[1]);
    defineProp('scaleZ', scale[2]);
    defineProp('pivotX', 0);
    defineProp('pivotY', 0);
    defineProp('pivotZ', 0);
    defineProp('dirtyTransform', true);
    defineProp('modelMatrix', mat4.create());
    defineProp('children', []);
    defineProp('parent', undefined);
    defineProp('geometry', {
        bvh,
        computeBVH: () => bvh,
    });
    return mesh as unknown as Mesh;
};

const createEmptyResult = (): CapsuleCollisionResult => ({
    collided: false,
    hitFloor: false,
    hitWall: false,
    hitCeiling: false,
    segAX: 0,
    segAY: 0,
    segAZ: 0,
    segBX: 0,
    segBY: 0,
    segBZ: 0,
    maxWallContactY: -Infinity,
});

describe('Phase 15 GeometryBVH Capsule Character Controller', () => {
    it('computes accurate segment-segment and segment-triangle closest points (Zero-GC)', () => {
        const p1 = vec3.create();
        const p2 = vec3.create();

        // 꼬인 두 선분: X축 (-1..1, 0, 0) vs Z축 (0, 2, -1..1) -> 최단 거리 2
        const skewDistSq = closestPointSegmentSegment(-1, 0, 0, 1, 0, 0, 0, 2, -1, 0, 2, 1, p1, p2);
        expect(skewDistSq).toBeCloseTo(4, 5);
        expect(p1[1]).toBeCloseTo(0, 5);
        expect(p2[1]).toBeCloseTo(2, 5);

        // 삼각형 (0,0,0), (2,0,0), (0,0,2)을 수직 관통하는 선분 (0.5, -1, 0.5) -> (0.5, 1, 0.5)
        const pierceDistSq = closestPointSegmentTriangle(
            0.5, -1, 0.5, 0.5, 1, 0.5,
            0, 0, 0, 2, 0, 0, 0, 0, 2,
            p1, p2
        );
        expect(pierceDistSq).toBe(0);
        expect(p1[1]).toBeCloseTo(0, 5);
        expect(p2[1]).toBeCloseTo(0, 5);

        // 삼각형 위 0.5m 떠 있는 수직 선분
        const hoverDistSq = closestPointSegmentTriangle(
            0.5, 0.5, 0.5, 0.5, 2.0, 0.5,
            0, 0, 0, 2, 0, 0, 0, 0, 2,
            p1, p2
        );
        expect(hoverDistSq).toBeCloseTo(0.25, 5);
        expect(p1[1]).toBeCloseTo(0.5, 5);
        expect(p2[1]).toBeCloseTo(0, 5);
    });

    it('resolves floor landing, wall sliding, slope classification, ceiling, and non-uniform scale accurately', () => {
        const res = createEmptyResult();

        // 1) 바닥: 중심 y=-0.5, 높이 1 -> 상단면 y=0
        const floor = createBoxMeshMock(20, 1, 20, [0, -0.5, 0]);
        resolveCapsuleBVHCollision([floor], 0, 0.2, 0, 0, 1.3, 0, 0, 1.0, 0, 0.35, 45, res);
        expect(res.collided).toBe(true);
        expect(res.hitFloor).toBe(true);
        expect(res.segAY).toBeCloseTo(0.35, 4);

        // 2) 수직 벽: 중심 z=-2.5, 두께 1 -> 앞면 z=-2.0
        const wall = createBoxMeshMock(10, 4, 1, [0, 2, -2.5]);
        resolveCapsuleBVHCollision([wall], 0.4, 0.5, -1.8, 0.4, 1.6, -1.8, 0, 1.05, -1.0, 0.35, 45, res);
        expect(res.collided).toBe(true);
        expect(res.hitWall).toBe(true);
        expect(res.segAZ).toBeCloseTo(-1.65, 4);
        expect(res.segAX).toBeCloseTo(0.4, 4); // X축 슬라이딩 보존

        // 3) 천장: 중심 y=2.5, 높이 1 -> 하단면 y=2.0
        const ceiling = createBoxMeshMock(10, 1, 10, [0, 2.5, 0]);
        resolveCapsuleBVHCollision([ceiling], 0, 0.8, 0, 0, 1.85, 0, 0, 1.0, 0, 0.35, 45, res);
        expect(res.collided).toBe(true);
        expect(res.hitCeiling).toBe(true);
        expect(res.segBY).toBeCloseTo(1.65, 4);

        // 4) 경사로 분류: 30° 통과(hitFloor) vs 60° 급경사(hitWall)
        const gentleRamp = createBoxMeshMock(6, 0.2, 6, [0, 0, 0], [30, 0, 0]);
        resolveCapsuleBVHCollision([gentleRamp], 0, 0.35, 0, 0, 1.45, 0, 0, 1.5, 0, 0.35, 45, res);
        expect(res.hitFloor).toBe(true);

        const steepRamp = createBoxMeshMock(6, 0.2, 6, [0, 0, 0], [60, 0, 0]);
        resolveCapsuleBVHCollision([steepRamp], 0, 0.35, 0, 0, 1.45, 0, 0, 1.5, 0, 0.35, 45, res);
        expect({hitFloor: res.hitFloor, hitWall: res.hitWall, segAY: res.segAY, segAZ: res.segAZ}).toMatchObject({
            hitFloor: false,
            hitWall: true,
        });

        // 5) 비균등 스케일 (4, 1, 0.5) 바닥: 높이 1 * scaleY 1 -> 상단 y=0.5, 중심 y=0
        const scaledFloor = createBoxMeshMock(2, 1, 2, [0, 0, 0], [0, 0, 0], [4, 1, 0.5]);
        resolveCapsuleBVHCollision([scaledFloor], 3.0, 0.7, 0, 3.0, 1.8, 0, 3.0, 1.5, 0, 0.35, 45, res);
        expect(res.hitFloor).toBe(true);
        expect(res.segAY).toBeCloseTo(0.85, 4);
    });

    it('excludes targetMesh itself on addCollider(scene), climbs stairs via Step-Up, and blends with getFloorHeight', () => {
        const keyboardKeyBuffer: Record<string, boolean> = {};
        const redGPUContext = Object.create(RedGPUContext.prototype) as Record<string, unknown>;
        Object.defineProperty(redGPUContext, 'keyboardKeyBuffer', {value: keyboardKeyBuffer, configurable: true});
        const typedContext = redGPUContext as unknown as ConstructorParameters<typeof SimpleCharacterController>[0];
        const view = {redGPUContext: typedContext} as unknown as Parameters<SimpleCharacterController['update']>[0];
        const camera = {} as unknown as ConstructorParameters<typeof SimpleCharacterController>[2];

        const player = createBoxMeshMock(0.7, 1.8, 0.7, [0, 0, 0]);
        const playerChild = createBoxMeshMock(0.2, 0.2, 0.2, [0, 1, 0]);
        (playerChild as unknown as { parent: Object3DContainer }).parent = player;
        (player as unknown as { children: Object3DContainer[] }).children = [playerChild];

        const floor = createBoxMeshMock(20, 1, 20, [0, -0.5, 0]);
        // z = -1.5 ~ -4.5 구간에 높이 0.25m 계단 1단 (상단 y = 0.25)
        const step = createBoxMeshMock(6, 0.25, 3, [0, 0.125, -3.0]);

        const fakeScene = {
            children: [player, floor, step],
        } as unknown as Object3DContainer;

        const controller = new SimpleCharacterController(typedContext, player, camera, {
            speed: 4.0,
            gravity: 20.0,
            capsuleRadius: 0.35,
            capsuleHeight: 1.8,
            capsuleBottomOffset: 0.0,
            stepHeight: 0.35,
            orientRotationToMovement: false,
        });

        controller.addCollider(fakeScene);
        // player 및 playerChild는 자동 제외되어야 함
        expect(controller.colliders.length).toBe(2);
        expect(controller.colliders).not.toContain(player);
        expect(controller.colliders).not.toContain(playerChild);

        // W 키를 누르고 -Z 방향(계단 쪽)으로 이동
        keyboardKeyBuffer['w'] = true;
        let t = 0;
        controller.update(view, t);
        for (let i = 0; i < 40; i++) {
            t += 16;
            controller.update(view, t);
        }

        // 계단(z=-1.5)을 넘어 올라갔고 y ≈ 0.25에 안착
        expect(player.z).toBeLessThan(-1.7);
        expect(player.y).toBeCloseTo(0.25, 2);
        expect(controller.isGrounded).toBe(true);

        // getFloorHeight 병행: 지형 높이가 1.0이면 하한 클램프 동작
        controller.getFloorHeight = () => 1.0;
        t += 16;
        controller.update(view, t);
        expect(player.y).toBeGreaterThanOrEqual(1.0);

        controller.removeCollider(step);
        expect(controller.colliders.length).toBe(1);
        controller.clearColliders();
        expect(controller.colliders.length).toBe(0);
    });

    it('never climbs a tall vertical pillar when pushing or orbiting around its corners', () => {
        const keyboardKeyBuffer: Record<string, boolean> = {};
        const redGPUContext = Object.create(RedGPUContext.prototype) as Record<string, unknown>;
        Object.defineProperty(redGPUContext, 'keyboardKeyBuffer', {value: keyboardKeyBuffer, configurable: true});
        const typedContext = redGPUContext as unknown as ConstructorParameters<typeof SimpleCharacterController>[0];
        const view = {redGPUContext: typedContext} as unknown as Parameters<SimpleCharacterController['update']>[0];
        const camera = {} as unknown as ConstructorParameters<typeof SimpleCharacterController>[2];

        const player = createBoxMeshMock(0.7, 1.8, 0.7, [0.5, 0, 1.5]);
        const floor = createBoxMeshMock(20, 1, 20, [0, -0.5, 0]);
        // 높이 3.2m 수직 기둥 (예제의 보라색 기둥과 동일)
        const pillar = createBoxMeshMock(1.4, 3.2, 1.4, [0, 1.6, 0]);

        const controller = new SimpleCharacterController(typedContext, player, camera, {
            speed: 5.0,
            gravity: 22.0,
            capsuleRadius: 0.35,
            capsuleHeight: 1.8,
            stepHeight: 0.35,
            orientRotationToMovement: false,
        });
        controller.addCollider(floor);
        controller.addCollider(pillar);

        // 기둥 모서리 방향으로 대각선 이동 (W + A) 60프레임 지속
        keyboardKeyBuffer['w'] = true;
        keyboardKeyBuffer['a'] = true;
        let t = 0;
        controller.update(view, t);
        for (let i = 0; i < 60; i++) {
            t += 16;
            controller.update(view, t);
            // 절대 기둥을 타고 올라가면 안 됨 (y ≈ 0 유지)
            expect(player.y).toBeLessThan(0.05);
            expect(player.y).toBeGreaterThan(-0.05);
        }
    });
});
