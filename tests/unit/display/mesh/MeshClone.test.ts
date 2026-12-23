import {describe, expect, it, vi} from 'vitest';
import Group2D from '../../../../src/display/group/Group2D';
import Group3D from '../../../../src/display/group/Group3D';
import Mesh from '../../../../src/display/mesh/Mesh';
import GPU_COMPARE_FUNCTION from '../../../../src/gpuConst/GPU_COMPARE_FUNCTION';
import GPU_CULL_MODE from '../../../../src/gpuConst/GPU_CULL_MODE';
import GPU_FRONT_FACE from '../../../../src/gpuConst/GPU_FRONT_FACE';
import GPU_PRIMITIVE_TOPOLOGY from '../../../../src/gpuConst/GPU_PRIMITIVE_TOPOLOGY';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

function createMockContext(): any {
    let slotCounter = 0;
    const mockVariant = {getVariant: () => ''};
    const mockShaderInfo = {shaderSourceVariant: mockVariant};
    const mockResourceManager = {
        SHADER_INFO_PBR: mockShaderInfo,
        SHADER_INFO_BASIC: mockShaderInfo,
        SHADER_INFO_ONLY_FRAGMENT_PBR: mockShaderInfo,
        SHADER_INFO_ONLY_VERTEX_PBR: mockShaderInfo,
    };
    const mockCtx: any = {
        gpuDevice: {},
        resourceManager: mockResourceManager,
        globalVertexSSBO: {
            allocateSlot: () => slotCounter++,
            releaseSlot: vi.fn(),
        },
        drawBufferManager: {
            allocateDrawCommand: () => ({index: slotCounter++}),
            freeDrawCommand: vi.fn(),
        },
    };
    Object.defineProperty(mockCtx, 'constructor', {value: {name: 'RedGPUContext'}});
    return mockCtx;
}

describe('Phase 2-4 Stage 1: Group3D · Group2D · Mesh copy()/clone()', () => {
    it('clones Mesh with forward child order, shared resources, and independent render states / LOD', () => {
        const ctx = createMockContext();
        const sharedGeo: any = {name: 'sharedGeo'};
        const sharedMat: any = {name: 'sharedMat'};
        const lodGeo: any = {
            name: 'lodGeo',
            vertexBuffer: {interleavedStruct: {label: 'BASIC'}},
            resourceManager: ctx.resourceManager,
        };

        const parent = new Mesh(ctx, sharedGeo, sharedMat);
        parent.name = 'HeroMesh';
        parent.visible = false;
        parent.opacity = 0.65;
        parent.setPosition(1, 2, 3);
        parent.setRotation(10, 20, 30);
        parent.setScale(2, 3, 4);
        parent.pivotX = 0.5;
        parent.pivotY = -0.5;
        parent.pivotZ = 1.5;
        parent.castShadow = true;
        parent.receiveShadow = true;
        parent.ignoreFrustumCulling = true;
        parent.useScreenSpaceSizeCulling = true;
        parent.minScreenSpaceSize = 0.05;
        parent.enableWaterInteraction = true;
        parent.waterWaveStrength = 2.5;
        parent.primitiveState.cullMode = GPU_CULL_MODE.FRONT;
        parent.primitiveState.frontFace = GPU_FRONT_FACE.CW;
        parent.primitiveState.topology = GPU_PRIMITIVE_TOPOLOGY.LINE_LIST;
        parent.depthStencilState.depthWriteEnabled = false;
        parent.depthStencilState.depthCompare = GPU_COMPARE_FUNCTION.ALWAYS;
        parent.depthStencilState.stencilFront = {compare: 'equal', passOp: 'keep'};
        parent.LODManager.addLOD(25, lodGeo, sharedMat);

        const childA = new Mesh(ctx, sharedGeo, sharedMat);
        childA.name = 'A';
        const childB = new Mesh(ctx, sharedGeo, sharedMat);
        childB.name = 'B';
        const childC = new Mesh(ctx, sharedGeo, sharedMat);
        childC.name = 'C';
        parent.addChild(childA);
        parent.addChild(childB);
        parent.addChild(childC);

        const cloned = parent.clone(true);

        expect(cloned).not.toBe(parent);
        expect(cloned.parent).toBeNull();
        expect(cloned.name).toBe('HeroMesh');
        expect(cloned.geometry).toBe(sharedGeo);
        expect(cloned.material).toBe(sharedMat);
        expect(cloned.visible).toBe(false);
        expect(cloned.opacity).toBeCloseTo(0.65);
        expect([cloned.x, cloned.y, cloned.z]).toEqual([1, 2, 3]);
        expect([cloned.rotationX, cloned.rotationY, cloned.rotationZ]).toEqual([10, 20, 30]);
        expect([cloned.scaleX, cloned.scaleY, cloned.scaleZ]).toEqual([2, 3, 4]);
        expect([cloned.pivotX, cloned.pivotY, cloned.pivotZ]).toEqual([0.5, -0.5, 1.5]);
        expect(cloned.castShadow).toBe(true);
        expect(cloned.receiveShadow).toBe(true);
        expect(cloned.ignoreFrustumCulling).toBe(true);
        expect(cloned.useScreenSpaceSizeCulling).toBe(true);
        expect(cloned.minScreenSpaceSize).toBeCloseTo(0.05);
        expect(cloned.enableWaterInteraction).toBe(true);
        expect(cloned.waterWaveStrength).toBeCloseTo(2.5);
        expect(cloned.primitiveState.cullMode).toBe(GPU_CULL_MODE.FRONT);
        expect(cloned.primitiveState.frontFace).toBe(GPU_FRONT_FACE.CW);
        expect(cloned.primitiveState.topology).toBe(GPU_PRIMITIVE_TOPOLOGY.LINE_LIST);
        expect(cloned.depthStencilState.depthWriteEnabled).toBe(false);
        expect(cloned.depthStencilState.depthCompare).toBe(GPU_COMPARE_FUNCTION.ALWAYS);
        expect(cloned.depthStencilState.stencilFront).toEqual({compare: 'equal', passOp: 'keep'});
        expect(cloned.depthStencilState.stencilFront).not.toBe(parent.depthStencilState.stencilFront);
        expect(cloned.LODManager.LODList).toHaveLength(1);
        expect(cloned.LODManager.LODList[0].distance).toBe(25);
        expect(cloned.LODManager.LODList[0].geometry).toBe(lodGeo);

        // Forward child order preserved [A, B, C]
        expect(cloned.children.map((c: any) => c.name)).toEqual(['A', 'B', 'C']);
        expect(cloned.children[0]).not.toBe(childA);

        // Mutation isolation
        parent.setPosition(99, 99, 99);
        parent.primitiveState.cullMode = GPU_CULL_MODE.BACK;
        expect(cloned.x).toBe(1);
        expect(cloned.primitiveState.cullMode).toBe(GPU_CULL_MODE.FRONT);
    });

    it('supports recursive=false on Mesh.clone()', () => {
        const ctx = createMockContext();
        const parent = new Mesh(ctx, null, null);
        parent.addChild(new Mesh(ctx, null, null));

        const shallow = parent.clone(false);
        expect(shallow.children).toHaveLength(0);
    });

    it('clones Group3D and Group2D hierarchies including Group2D.rotation sync', () => {
        const ctx = createMockContext();
        const root = new Group3D('RootGroup');
        root.setPosition(4, 5, 6);
        root.setRotation(15, 25, 35);
        root.setScale(1.5, 2.5, 3.5);
        root.pivotX = 2;
        root.visible = false;

        const leaf3d = new Mesh(ctx, null, null);
        leaf3d.name = 'Leaf3D';
        const nestedLeaf = new Mesh(ctx, null, null);
        nestedLeaf.name = 'NestedLeaf';
        leaf3d.addChild(nestedLeaf);
        root.addChild(leaf3d);

        const clonedRoot = root.clone(true);
        expect(clonedRoot).toBeInstanceOf(Group3D);
        expect(clonedRoot.name).toBe('RootGroup');
        expect(clonedRoot.visible).toBe(false);
        expect([clonedRoot.x, clonedRoot.y, clonedRoot.z]).toEqual([4, 5, 6]);
        expect(clonedRoot.pivotX).toBe(2);
        expect(clonedRoot.children).toHaveLength(1);
        expect(clonedRoot.children[0].name).toBe('Leaf3D');
        expect(clonedRoot.children[0].children).toHaveLength(1);
        expect(clonedRoot.children[0].children[0].name).toBe('NestedLeaf');

        const g2d = new Group2D('Root2D');
        g2d.setPosition(10, 20);
        g2d.setRotation(45);
        g2d.setScale(2, 3);
        const leaf2d = new Mesh(ctx, null, null);
        leaf2d.name = 'Leaf2D';
        g2d.addChild(leaf2d);

        const clonedG2d = g2d.clone(true);
        expect(clonedG2d).toBeInstanceOf(Group2D);
        expect(clonedG2d.name).toBe('Root2D');
        expect(clonedG2d.rotation).toBe(45);
        expect(clonedG2d.rotationZ).toBe(45);
        expect([clonedG2d.x, clonedG2d.y]).toEqual([10, 20]);
        expect([clonedG2d.scaleX, clonedG2d.scaleY]).toEqual([2, 3]);
        expect(clonedG2d.children).toHaveLength(1);
        expect(clonedG2d.children[0].name).toBe('Leaf2D');
    });

    it('guards against self-copy on Mesh and Group3D without corrupting children or LODs', () => {
        const ctx = createMockContext();
        const mesh = new Mesh(ctx, null, null);
        mesh.name = 'SelfMesh';
        const child = new Mesh(ctx, null, null);
        child.name = 'Child';
        mesh.addChild(child);

        expect(mesh.copy(mesh)).toBe(mesh);
        expect(mesh.children).toHaveLength(1);
        expect(mesh.children[0]).toBe(child);

        const group = new Group3D('SelfGroup');
        group.addChild(mesh);
        expect(group.copy(group)).toBe(group);
        expect(group.children).toHaveLength(1);
    });

    it('throws explicit error instead of silently downgrading unimplemented Mesh subclasses', () => {
        const ctx = createMockContext();

        class CustomUnimplementedMesh extends Mesh {
        }

        const sub = new CustomUnimplementedMesh(ctx, null, null);
        expect(() => sub.clone()).toThrow();
    });
});
