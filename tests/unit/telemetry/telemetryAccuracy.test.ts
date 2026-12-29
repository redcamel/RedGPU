import {describe, expect, it, vi} from 'vitest';
import DirectionalShadowManager from '../../../src/shadow/DirectionalShadowManager';
import {collectStats} from '../../../inspector/src/utils/collectStats';

vi.mock('../../../src/resources/core/resourceManager/ResourceManager', () => ({
    GPU_ALLOCATION_CATEGORY: {SHADOW: 'SHADOW'},
}));

describe('Phase 4-A Telemetry Accuracy Invariants', () => {
    it('does not inflate num3DObjects during shadow pass while still counting draw calls and triangles', () => {
        const renderResults = {
            num3DGroups: 0,
            num3DObjects: 3,
            numDrawCalls: 3,
            numInstances: 0,
            numDirtyPipelines: 0,
            numTriangles: 30,
            numPoints: 90
        };

        const mockPassEncoder: any = {
            setPipeline: vi.fn(),
            setVertexBuffer: vi.fn(),
            setBindGroup: vi.fn(),
            setIndexBuffer: vi.fn(),
            drawIndexed: vi.fn(),
            draw: vi.fn()
        };

        const mockCaster = {
            globalVertexSlotIndex: 0,
            combinedBoundingAABB: {
                centerX: 0,
                centerY: 0,
                centerZ: 0,
                geometryRadius: 1
            },
            geometry: {
                vertexBuffer: {gpuBuffer: {}, vertexCount: 24, triangleCount: 12},
                indexBuffer: {gpuBuffer: {}, indexCount: 36, triangleCount: 12, format: 'uint16'}
            },
            gpuRenderInfo: {
                shadowPipeline: {},
                vertexUniformBindGroup: {}
            }
        };

        const directionalShadowManager = new DirectionalShadowManager();
        directionalShadowManager.castingList.push(mockCaster as never);
        directionalShadowManager.cascadeBoundingSpheres.set([
            0, 0, 0, 100,
            0, 0, 0, 100,
            0, 0, 0, 100,
            0, 0, 0, 100
        ]);
        directionalShadowManager.cascadeLightDistances.set([50, 50, 50, 50]);

        const mockView: any = {
            renderViewStateData: {renderResults, currentRenderPassEncoder: null},
            getCascadeUniformBindGroup: vi.fn(() => ({})),
            scene: {
                lightManager: {directionalLights: []},
                shadowManager: {
                    directionalShadowManager
                }
            }
        };

        // Simulate 4 shadow cascades rendering the same caster
        for (let c = 0; c < 4; c++) {
            directionalShadowManager.render(mockView, mockPassEncoder, c);
        }

        // num3DObjects must remain unchanged (no 4x inflation)
        expect(renderResults.num3DObjects).toBe(3);
        // Shadow draw calls & triangles are accurately accumulated across all 4 cascades
        expect(renderResults.numDrawCalls).toBe(3 + 4);
        expect(renderResults.numTriangles).toBe(30 + 48);
        expect(renderResults.numPoints).toBe(90 + 144);
    });

    it('includes managedTextureArrayState and uses ResourceManager.gpuMemoryStats as SSOT for totalUsedVideoMemory', () => {
        const sharedScene = {
            shadowManager: {
                directionalShadowManager: {
                    videoMemorySize: 16 * 1024 * 1024 // 16 MB CSM
                }
            }
        };
        const separateScene = {
            shadowManager: {
                directionalShadowManager: {
                    videoMemorySize: 4 * 1024 * 1024 // 4 MB CSM
                }
            }
        };

        const makeView = (name: string, scene: unknown, viewVram: number) => ({
            name,
            scene,
            renderViewStateData: {
                usedVideoMemory: viewVram,
                renderResults: {
                    num3DGroups: 0,
                    num3DObjects: 1,
                    numInstances: 0,
                    numDrawCalls: 1,
                    numTriangles: 12,
                    numPoints: 36
                },
                commandBatchStats: null
            }
        });

        const ssotTotalBytes = 28 * 1024 * 1024 + 5544;
        const mockContext: any = {
            destroyed: false,
            sizeManager: {pixelRectArray: [0, 0, 1280, 720]},
            viewList: [
                makeView('ViewA', sharedScene, 1024),
                makeView('ViewB', sharedScene, 2048),
                makeView('ViewC', separateScene, 512)
            ],
            resourceManager: {
                gpuMemoryStats: {
                    totalBytes: ssotTotalBytes,
                    textureBytes: ssotTotalBytes - 960,
                    bufferBytes: 960,
                    byCategory: {
                        TEXTURE: 8 * 1024 * 1024 + 1000,
                        GBUFFER: 3584,
                        SHADOW: 20 * 1024 * 1024,
                        POST_EFFECT: 0,
                        PICKING: 0,
                        HZB: 0,
                        BUFFER: 960,
                        PROFILER: 0,
                        OTHER: 0
                    }
                },
                managedBitmapTextureState: {table: new Map([['a', {}]]), videoMemory: 1000},
                managedTextureArrayState: {table: new Map([['arr1', {}], ['arr2', {}]]), videoMemory: 8 * 1024 * 1024},
                managedCubeTextureState: {table: new Map(), videoMemory: 0},
                managedHDRTextureState: {table: new Map(), videoMemory: 0},
                managedUniformBufferState: {table: new Map(), videoMemory: 256},
                managedVertexBufferState: {table: new Map(), videoMemory: 512},
                managedIndexBufferState: {table: new Map(), videoMemory: 128},
                managedStorageBufferState: {table: new Map(), videoMemory: 64},
                resources: new Map()
            }
        };

        const stats = collectStats(mockContext, 1000);
        expect(stats.resourceStats?.textureArray).toEqual({
            count: 2,
            videoMemory: 8 * 1024 * 1024
        });
        expect(stats.gpuMemoryStats).toBeDefined();
        expect(stats.gpuMemoryStats!.totalBytes).toBe(ssotTotalBytes);
        expect(stats.gpuMemoryStats).not.toBe(mockContext.resourceManager.gpuMemoryStats); // immutable snapshot for Zustand
        expect(stats.gpuMemoryStats!.textureBytes + stats.gpuMemoryStats!.bufferBytes).toBe(stats.gpuMemoryStats!.totalBytes);
        const categorySum = Object.values(stats.gpuMemoryStats!.byCategory).reduce((acc, v) => acc + v, 0);
        expect(categorySum).toBe(ssotTotalBytes);
    });
});
