import {describe, expect, it, vi} from 'vitest';
import RedGPUContext from '../../../src/context/RedGPUContext';
import ResourceManager, {GPU_ALLOCATION_CATEGORY} from '../../../src/resources/core/resourceManager/ResourceManager';

vi.hoisted(() => {
    const g = globalThis as any;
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
    const mockDevice = {
        createTexture: vi.fn((desc: GPUTextureDescriptor) => {
            const size = desc.size as GPUExtent3DDictStrict;
            return {
                label: desc.label ?? '',
                width: size.width,
                height: size.height ?? 1,
                depthOrArrayLayers: size.depthOrArrayLayers ?? 1,
                mipLevelCount: desc.mipLevelCount ?? 1,
                sampleCount: desc.sampleCount ?? 1,
                dimension: desc.dimension ?? '2d',
                format: desc.format,
                usage: desc.usage,
                createView: vi.fn(),
                destroy: vi.fn(),
            };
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

describe('Phase 4-B Central GPU Allocation Tracker', () => {
    it('tracks texture & buffer allocations by category and returns to 0 B on destroy', () => {
        const mockContext = createMockRedGPUContext();
        const resourceManager = new ResourceManager(mockContext);

        const statsRef = resourceManager.gpuMemoryStats;
        expect(statsRef.totalBytes).toBe(0);
        expect(statsRef.textureBytes).toBe(0);
        expect(statsRef.bufferBytes).toBe(0);

        // 1. G-Buffer texture (256x256 rgba16float = 256*256*8 = 524288 B, 4x MSAA = 2097152 B)
        const gBufferTex = resourceManager.createManagedTexture({
            size: {width: 256, height: 256, depthOrArrayLayers: 1},
            format: 'rgba16float',
            sampleCount: 4,
            usage: 0x10,
            label: 'Test_GBuffer',
        }, GPU_ALLOCATION_CATEGORY.GBUFFER);

        const expectedGBufferBytes = 256 * 256 * 8 * 4;
        expect(resourceManager.gpuMemoryStats).toBe(statsRef); // Zero-GC reusable object
        expect(statsRef.totalBytes).toBe(expectedGBufferBytes);
        expect(statsRef.textureBytes).toBe(expectedGBufferBytes);
        expect(statsRef.bufferBytes).toBe(0);
        expect(statsRef.byCategory.GBUFFER).toBe(expectedGBufferBytes);

        // 2. Shadow texture (1024x1024 depth32float x 4 layers = 16777216 B)
        const shadowTex = resourceManager.createManagedTexture({
            size: {width: 1024, height: 1024, depthOrArrayLayers: 4},
            format: 'depth32float',
            usage: 0x10,
            label: 'Test_Shadow',
        }, GPU_ALLOCATION_CATEGORY.SHADOW);

        const expectedShadowBytes = 1024 * 1024 * 4 * 4;
        expect(statsRef.byCategory.SHADOW).toBe(expectedShadowBytes);
        expect(statsRef.textureBytes).toBe(expectedGBufferBytes + expectedShadowBytes);

        // 3. Buffer allocation (65536 B)
        const profilerBuf = resourceManager.createManagedBuffer({
            size: 65536,
            usage: 0x08,
            label: 'Test_ProfilerBuf',
        }, GPU_ALLOCATION_CATEGORY.PROFILER);

        expect(statsRef.bufferBytes).toBe(65536);
        expect(statsRef.byCategory.PROFILER).toBe(65536);
        expect(statsRef.totalBytes).toBe(expectedGBufferBytes + expectedShadowBytes + 65536);

        // 4. Destroy all resources -> must return cleanly to 0 B
        gBufferTex.destroy();
        shadowTex.destroy();
        profilerBuf.destroy();

        expect(statsRef.totalBytes).toBe(0);
        expect(statsRef.textureBytes).toBe(0);
        expect(statsRef.bufferBytes).toBe(0);
        expect(statsRef.byCategory.GBUFFER).toBe(0);
        expect(statsRef.byCategory.SHADOW).toBe(0);
        expect(statsRef.byCategory.PROFILER).toBe(0);
    });

    it('guards against double destroy() subtraction and duplicate trackExistingTexture() wrapping', () => {
        const mockContext = createMockRedGPUContext();
        const resourceManager = new ResourceManager(mockContext);
        const stats = resourceManager.gpuMemoryStats;

        const texA = resourceManager.createManagedTexture({
            size: {width: 64, height: 64, depthOrArrayLayers: 1},
            format: 'rgba8unorm',
            usage: 0x04,
            label: 'TexA',
        }, GPU_ALLOCATION_CATEGORY.TEXTURE);

        const texB = resourceManager.createManagedTexture({
            size: {width: 64, height: 64, depthOrArrayLayers: 1},
            format: 'rgba8unorm',
            usage: 0x04,
            label: 'TexB',
        }, GPU_ALLOCATION_CATEGORY.TEXTURE);

        const bufA = resourceManager.createManagedBuffer({
            size: 1024,
            usage: 0x40,
            label: 'BufA',
        }, GPU_ALLOCATION_CATEGORY.BUFFER);

        const texBytes = 64 * 64 * 4;
        expect(stats.totalBytes).toBe(texBytes * 2 + 1024);

        // Double destroy on texA & bufA must NOT subtract twice or corrupt texB's accounting
        texA.destroy();
        texA.destroy();
        texA.destroy();
        bufA.destroy();
        bufA.destroy();

        expect(stats.textureBytes).toBe(texBytes);
        expect(stats.bufferBytes).toBe(0);
        expect(stats.totalBytes).toBe(texBytes);
        expect(stats.byCategory.TEXTURE).toBe(texBytes);
        expect(stats.byCategory.BUFFER).toBe(0);

        // trackExistingTexture on already-tracked texB must be a no-op
        resourceManager.trackExistingTexture(texB, GPU_ALLOCATION_CATEGORY.TEXTURE);
        expect(stats.textureBytes).toBe(texBytes);

        // trackExistingTexture on external texture
        const externalDestroy = vi.fn();
        const externalTex: any = {
            width: 32,
            height: 32,
            depthOrArrayLayers: 1,
            sampleCount: 1,
            format: 'rgba8unorm',
            destroy: externalDestroy,
        };
        resourceManager.trackExistingTexture(externalTex, GPU_ALLOCATION_CATEGORY.HZB);
        resourceManager.trackExistingTexture(externalTex, GPU_ALLOCATION_CATEGORY.HZB); // duplicate guard
        const hzbBytes = 32 * 32 * 4;
        expect(stats.byCategory.HZB).toBe(hzbBytes);
        expect(stats.textureBytes).toBe(texBytes + hzbBytes);

        externalTex.destroy();
        externalTex.destroy();
        expect(externalDestroy).toHaveBeenCalledTimes(1);
        expect(stats.byCategory.HZB).toBe(0);

        texB.destroy();
        expect(stats.totalBytes).toBe(0);
    });
});
