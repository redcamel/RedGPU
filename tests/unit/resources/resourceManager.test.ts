import {describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../src/context/RedGPUContext';
import ResourceManager, {
    GPU_ALLOCATION_CATEGORY,
    ImmutableKeyMap,
    type ResourceStateBitmapTexture,
    type ResourceStateCubeTexture,
    type ResourceStateHDRTexture,
    type ResourceStateIndexBuffer,
    type ResourceStateVertexBuffer
} from '../../../src/resources/core/resourceManager/ResourceManager';

vi.hoisted(() => {
    const g = globalThis as Record<string, unknown>;
    if (!g.GPUTexture) {
        g.GPUTexture = class MockGPUTexture {
        };
    }
    g.GPUTextureUsage ??= {COPY_SRC: 1, COPY_DST: 2, TEXTURE_BINDING: 4, STORAGE_BINDING: 8, RENDER_ATTACHMENT: 16};
    g.GPUBufferUsage ??= {
        MAP_READ: 1,
        MAP_WRITE: 2,
        COPY_SRC: 4,
        COPY_DST: 8,
        INDEX: 16,
        VERTEX: 32,
        UNIFORM: 64,
        STORAGE: 128,
        INDIRECT: 256,
        QUERY_RESOLVE: 512
    };
    g.GPUShaderStage ??= {VERTEX: 1, FRAGMENT: 2, COMPUTE: 4};
    g.GPUColorWrite ??= {RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15};
});

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

vi.mock('../../../src/resources/wgslParser/WGSLParser', () => ({
    default: class {
        static registerLibrary() {
        }

        parse() {
            return {
                storage: {
                    globalVertexSSBO: {type: {format: {size: 0, members: {}}}},
                    globalFragmentSSBO_PBR: {type: {format: {size: 0, members: {}}}},
                    globalFragmentSSBO_BuiltIn: {type: {format: {size: 0, members: {}}}},
                }
            };
        }

        destroy() {
        }
    }
}));

function createMockRedGPUContext() {
    const MockGPUTextureCtor = (globalThis as unknown as { GPUTexture: new () => Record<string, unknown> }).GPUTexture;
    const mockDevice = {
        createTexture: vi.fn((desc: GPUTextureDescriptor) => {
            const size = desc.size as GPUExtent3DDictStrict;
            const tex = new MockGPUTextureCtor();
            Object.assign(tex, {
                label: desc.label ?? '',
                width: size.width,
                height: size.height ?? 1,
                depthOrArrayLayers: size.depthOrArrayLayers ?? 1,
                mipLevelCount: desc.mipLevelCount ?? 1,
                sampleCount: desc.sampleCount ?? 1,
                dimension: desc.dimension ?? '2d',
                format: desc.format,
                usage: desc.usage,
                createView: vi.fn((viewDesc?: GPUTextureViewDescriptor) => ({
                    __viewId: Symbol('GPUTextureView'),
                    label: viewDesc?.label ?? '',
                })),
                destroy: vi.fn(),
            });
            return tex;
        }),
        createBuffer: vi.fn((desc: GPUBufferDescriptor) => ({
            label: desc.label ?? '',
            size: desc.size,
            usage: desc.usage,
            mapState: 'unmapped',
            destroy: vi.fn(),
        })),
    };

    const mockContext = Object.create(RedGPUContext.prototype);
    Object.defineProperty(mockContext, 'gpuDevice', {
        get: () => mockDevice,
        configurable: true,
    });
    return mockContext as RedGPUContext;
}

describe('Phase 5 ResourceManager Modernization', () => {
    it('clears #cubeTextureViewCache on cubemap destroy even when dimension is 2d with depthOrArrayLayers=6', () => {
        const mockContext = createMockRedGPUContext();
        const resourceManager = new ResourceManager(mockContext);

        const cubeTex = resourceManager.createManagedTexture({
            size: {width: 64, height: 64, depthOrArrayLayers: 6},
            dimension: '2d',
            format: 'rgba8unorm',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
            label: 'Test_CubeMap',
        }, GPU_ALLOCATION_CATEGORY.TEXTURE);

        const view1 = resourceManager.getGPUResourceCubeTextureView(cubeTex, {
            dimension: 'cube',
            baseMipLevel: 0,
            mipLevelCount: 1,
        });
        const view2 = resourceManager.getGPUResourceCubeTextureView(cubeTex, {
            dimension: 'cube',
            baseMipLevel: 0,
            mipLevelCount: 1,
        });
        expect(view1).toBe(view2);
        expect(cubeTex.createView).toHaveBeenCalledTimes(1);

        // Destroying cubemap must purge #cubeTextureViewCache entry
        cubeTex.destroy();

        const viewAfterDestroy = resourceManager.getGPUResourceCubeTextureView(cubeTex, {
            dimension: 'cube',
            baseMipLevel: 0,
            mipLevelCount: 1,
        });
        expect(viewAfterDestroy).not.toBe(view1);
        expect(cubeTex.createView).toHaveBeenCalledTimes(2);
    });

    it('produces deterministic texture view cache keys regardless of descriptor property order or label', () => {
        const mockContext = createMockRedGPUContext();
        const resourceManager = new ResourceManager(mockContext);

        const tex = resourceManager.createManagedTexture({
            size: {width: 128, height: 128, depthOrArrayLayers: 1},
            format: 'rgba8unorm',
            usage: GPUTextureUsage.TEXTURE_BINDING,
            label: 'OrderTestTex',
        }, GPU_ALLOCATION_CATEGORY.TEXTURE);

        const viewA = resourceManager.getGPUResourceBitmapTextureView(tex, {
            format: 'rgba8unorm',
            dimension: '2d',
            baseMipLevel: 0,
            mipLevelCount: 1,
            label: 'LabelA',
        });
        const viewB = resourceManager.getGPUResourceBitmapTextureView(tex, {
            mipLevelCount: 1,
            baseMipLevel: 0,
            dimension: '2d',
            format: 'rgba8unorm',
            label: 'LabelB',
        });

        expect(viewA).toBe(viewB);
        expect(tex.createView).toHaveBeenCalledTimes(1);

        const viewDifferentMip = resourceManager.getGPUResourceBitmapTextureView(tex, {
            format: 'rgba8unorm',
            dimension: '2d',
            baseMipLevel: 1,
            mipLevelCount: 1,
        });
        expect(viewDifferentMip).not.toBe(viewA);
        expect(tex.createView).toHaveBeenCalledTimes(2);
    });

    it('manages cachedBufferState via type-safe Map API and clears it on destroy()', () => {
        const mockContext = createMockRedGPUContext();
        const resourceManager = new ResourceManager(mockContext);

        const fakeGeometry = {
            vertexBuffer: {},
            indexBuffer: {}
        } as unknown as Parameters<ResourceManager['setCachedBufferState']>[1];
        expect(resourceManager.hasCachedBufferState('PRIMITIVE_BOX')).toBe(false);
        expect(resourceManager.getCachedBufferState('PRIMITIVE_BOX')).toBeUndefined();

        resourceManager.setCachedBufferState('PRIMITIVE_BOX', fakeGeometry);
        expect(resourceManager.hasCachedBufferState('PRIMITIVE_BOX')).toBe(true);
        expect(resourceManager.getCachedBufferState('PRIMITIVE_BOX')).toBe(fakeGeometry);

        resourceManager.destroy();
        expect(resourceManager.hasCachedBufferState('PRIMITIVE_BOX')).toBe(false);
        expect(resourceManager.getCachedBufferState('PRIMITIVE_BOX')).toBeUndefined();
    });

    it('pruneUnusedResources() destroys only unused shared assets and protects active, direct, and cached buffers', () => {
        const mockContext = createMockRedGPUContext();
        const resourceManager = new ResourceManager(mockContext);

        // 1. Unused BitmapTexture (should be pruned)
        const unusedBitmap = {
            isBitmapTexture: true,
            videoMemorySize: 4096,
            destroy: vi.fn(() => {
                resourceManager.managedBitmapTextureState.table.delete('unused_bmp');
            }),
        };
        resourceManager.managedBitmapTextureState.table.set('unused_bmp', {
            texture: unusedBitmap,
            useNum: 0,
        } as unknown as ResourceStateBitmapTexture);

        // 2. Active BitmapTexture (useNum > 0 -> protected)
        const activeBitmap = {
            isBitmapTexture: true,
            videoMemorySize: 8192,
            destroy: vi.fn(),
        };
        resourceManager.managedBitmapTextureState.table.set('active_bmp', {
            texture: activeBitmap,
            useNum: 2,
        } as unknown as ResourceStateBitmapTexture);

        // 3. DirectTexture (useNum === 0, no isBitmapTexture -> protected)
        const directTexture = {
            videoMemorySize: 16384,
            destroy: vi.fn(),
        };
        resourceManager.managedBitmapTextureState.table.set('direct_tex', {
            texture: directTexture,
            useNum: 0,
        } as unknown as ResourceStateBitmapTexture);

        // 4. Unused CubeTexture (should be pruned) & DirectCubeTexture (protected)
        const unusedCube = {
            isCubeTexture: true,
            videoMemorySize: 6144,
            destroy: vi.fn(() => {
                resourceManager.managedCubeTextureState.table.delete('unused_cube');
            }),
        };
        const directCube = {
            videoMemorySize: 6144,
            destroy: vi.fn(),
        };
        resourceManager.managedCubeTextureState.table.set('unused_cube', {
            texture: unusedCube,
            useNum: 0
        } as unknown as ResourceStateCubeTexture);
        resourceManager.managedCubeTextureState.table.set('direct_cube', {
            texture: directCube,
            useNum: 0
        } as unknown as ResourceStateCubeTexture);

        // 5. Unused HDRTexture (should be pruned)
        const unusedHdr = {
            videoMemorySize: 2048,
            destroy: vi.fn(() => {
                resourceManager.managedHDRTextureState.table.delete('unused_hdr');
            }),
        };
        resourceManager.managedHDRTextureState.table.set('unused_hdr', {
            texture: unusedHdr,
            useNum: 0
        } as unknown as ResourceStateHDRTexture);

        // 6. Unused VertexBuffer & IndexBuffer (should be pruned)
        const unusedVB = {
            size: 1024,
            destroy: vi.fn(() => {
                resourceManager.managedVertexBufferState.table.delete('unused_vb');
            }),
        };
        const unusedIB = {
            size: 512,
            destroy: vi.fn(() => {
                resourceManager.managedIndexBufferState.table.delete('unused_ib');
            }),
        };
        resourceManager.managedVertexBufferState.table.set('unused_vb', {
            buffer: unusedVB,
            useNum: 0
        } as unknown as ResourceStateVertexBuffer);
        resourceManager.managedIndexBufferState.table.set('unused_ib', {
            buffer: unusedIB,
            useNum: 0
        } as unknown as ResourceStateIndexBuffer);

        // 7. System cached buffers in #cachedBufferState (direct buffer + Geometry.vertexBuffer/indexBuffer -> protected)
        const gridVB = {size: 48, destroy: vi.fn()};
        const primVB = {size: 256, destroy: vi.fn()};
        const primIB = {size: 128, destroy: vi.fn()};
        const primGeo = {vertexBuffer: primVB, indexBuffer: primIB};

        resourceManager.setCachedBufferState('GRID_VB', gridVB as unknown as Parameters<ResourceManager['setCachedBufferState']>[1]);
        resourceManager.setCachedBufferState('PRIM_BOX', primGeo as unknown as Parameters<ResourceManager['setCachedBufferState']>[1]);

        resourceManager.managedVertexBufferState.table.set('grid_vb', {
            buffer: gridVB,
            useNum: 0
        } as unknown as ResourceStateVertexBuffer);
        resourceManager.managedVertexBufferState.table.set('prim_vb', {
            buffer: primVB,
            useNum: 0
        } as unknown as ResourceStateVertexBuffer);
        resourceManager.managedIndexBufferState.table.set('prim_ib', {
            buffer: primIB,
            useNum: 0
        } as unknown as ResourceStateIndexBuffer);

        // Execute textures-only prune first
        const texResult = resourceManager.pruneUnusedResources({textures: true, buffers: false});
        expect(texResult).toEqual({
            prunedCount: 3,
            freedBytes: 4096 + 6144 + 2048,
            byType: {
                bitmapTexture: 1,
                cubeTexture: 1,
                hdrTexture: 1,
                vertexBuffer: 0,
                indexBuffer: 0,
            },
        });
        expect(unusedBitmap.destroy).toHaveBeenCalledTimes(1);
        expect(unusedCube.destroy).toHaveBeenCalledTimes(1);
        expect(unusedHdr.destroy).toHaveBeenCalledTimes(1);
        expect(activeBitmap.destroy).not.toHaveBeenCalled();
        expect(directTexture.destroy).not.toHaveBeenCalled();
        expect(directCube.destroy).not.toHaveBeenCalled();
        expect(unusedVB.destroy).not.toHaveBeenCalled();

        // Execute buffers-only prune next
        const bufResult = resourceManager.pruneUnusedResources({textures: false, buffers: true});
        expect(bufResult).toEqual({
            prunedCount: 2,
            freedBytes: 1024 + 512,
            byType: {
                bitmapTexture: 0,
                cubeTexture: 0,
                hdrTexture: 0,
                vertexBuffer: 1,
                indexBuffer: 1,
            },
        });
        expect(unusedVB.destroy).toHaveBeenCalledTimes(1);
        expect(unusedIB.destroy).toHaveBeenCalledTimes(1);
        expect(gridVB.destroy).not.toHaveBeenCalled();
        expect(primVB.destroy).not.toHaveBeenCalled();
        expect(primIB.destroy).not.toHaveBeenCalled();
    });

    it('ImmutableKeyMap rejects overwriting an existing key', () => {
        const map = new ImmutableKeyMap<string, number>([['a', 1]]);
        expect(map.get('a')).toBe(1);
        map.set('b', 2);
        expect(map.get('b')).toBe(2);
        expect(() => map.set('a', 99)).toThrow('Cannot change the value of an existing key');
    });

    it('getGPUBindGroupLayout and getGPUShaderModule return undefined on cache miss without throwing', () => {
        const mockContext = createMockRedGPUContext();
        const resourceManager = new ResourceManager(mockContext);

        expect(resourceManager.getGPUBindGroupLayout('NON_EXISTENT_LAYOUT')).toBeUndefined();
        expect(resourceManager.getGPUShaderModule('NON_EXISTENT_SHADER')).toBeUndefined();
    });

    it('preserves uninitialized EmptyResourcePool fallback contracts for bitmap vs cube texture views', () => {
        const mockContext = createMockRedGPUContext();
        const resourceManager = new ResourceManager(mockContext);

        expect(resourceManager.getGPUResourceCubeTextureView(null)).toBeNull();
        expect(() => resourceManager.getGPUResourceBitmapTextureView(null)).toThrow(
            'ResourceManager.emptyBitmapTextureView is not initialized or already destroyed.'
        );
    });
});
