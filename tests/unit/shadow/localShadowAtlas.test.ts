import {describe, expect, it, vi} from 'vitest';
import {vec4} from 'gl-matrix';
import LocalShadowAtlasPacker, {LocalShadowTileRect} from '../../../src/shadow/localShadowAtlasPacker';
import LocalShadowManager from '../../../src/shadow/LocalShadowManager';
import PointLight from '../../../src/light/lights/PointLight';
import SpotLight from '../../../src/light/lights/SpotLight';

vi.mock('../../../src/resources/core/resourceManager/ResourceManager', () => ({
    GPU_ALLOCATION_CATEGORY: {SHADOW: 'SHADOW'},
}));
vi.mock('../../../src/display/drawDebugger/light/DrawDebuggerSpotLight', () => ({
    default: class DrawDebuggerSpotLightMock {
    },
}));
vi.mock('../../../src/display/drawDebugger/light/DrawDebuggerPointLight', () => ({
    default: class DrawDebuggerPointLightMock {
    },
}));

const createEmptyRect = (): LocalShadowTileRect => ({
    pixelX: 0,
    pixelY: 0,
    pixelSize: 0,
    uvOffsetX: 0,
    uvOffsetY: 0,
    uvScaleX: 0,
    uvScaleY: 0,
});

const createMockRedGPUContext = () => {
    let createdAtlasCount = 0;
    const writeBufferSpy = vi.fn();
    const createManagedTextureSpy = vi.fn((desc: GPUTextureDescriptor) => {
        const size = Array.isArray(desc.size) ? desc.size : [1, 1, 1];
        if (size[0] > 1) createdAtlasCount++;
        return {
            width: size[0],
            height: size[1],
            depthOrArrayLayers: size[2] ?? 1,
            mipLevelCount: 1,
            format: desc.format,
            createView: vi.fn(() => ({label: `${desc.label}_view`})),
            destroy: vi.fn(),
        };
    });
    const createGPUBufferSpy = vi.fn((_label: string, desc: GPUBufferDescriptor) => ({
        size: desc.size,
        destroy: vi.fn(),
    }));

    return {
        getCreatedAtlasCount: () => createdAtlasCount,
        writeBufferSpy,
        createManagedTextureSpy,
        redGPUContext: {
            gpuDevice: {
                queue: {writeBuffer: writeBufferSpy},
            },
            resourceManager: {
                createManagedTexture: createManagedTextureSpy,
                createGPUBuffer: createGPUBufferSpy,
            },
            commandEncoderManager: {
                addDeferredDestroy: vi.fn(),
            },
        },
    };
};

describe('Phase 9-A SpotLight Shadow Atlas', () => {
    describe('LocalShadowAtlasPacker', () => {
        it('2048x2048 아틀라스에 512x512 타일을 정확히 16개 비중복 패킹하고 17번째는 거부해야 한다', () => {
            const packer = new LocalShadowAtlasPacker();
            packer.reset(2048);

            const rects: LocalShadowTileRect[] = [];
            for (let i = 0; i < 16; i++) {
                const r = createEmptyRect();
                expect(packer.allocate(512, r)).toBe(true);
                expect(r.pixelSize).toBe(512);
                expect(r.uvScaleX).toBeCloseTo(0.25, 6);
                expect(r.uvScaleY).toBeCloseTo(0.25, 6);
                rects.push(r);
            }

            // 17번째는 공간 부족으로 false
            expect(packer.allocate(512, createEmptyRect())).toBe(false);

            // 모든 타일 픽셀 영역이 서로 겹치지 않아야 함
            for (let i = 0; i < rects.length; i++) {
                for (let j = i + 1; j < rects.length; j++) {
                    const a = rects[i];
                    const b = rects[j];
                    const overlap =
                        a.pixelX < b.pixelX + b.pixelSize &&
                        a.pixelX + a.pixelSize > b.pixelX &&
                        a.pixelY < b.pixelY + b.pixelSize &&
                        a.pixelY + a.pixelSize > b.pixelY;
                    expect(overlap).toBe(false);
                }
            }
        });

        it('allocateBatch는 잔여 공간이 부족하면 부분 할당 없이 원자적으로 롤백해야 한다', () => {
            const packer = new LocalShadowAtlasPacker();
            packer.reset(1024); // 512x512 타일 최대 4개 수용 가능

            const list = Array.from({length: 6}, createEmptyRect);
            // 6개 연속 요청 -> 불가 -> 롤백
            expect(packer.allocateBatch(6, 512, list, 0)).toBe(false);

            // 롤백되었으므로 4개는 여전히 처음(0, 0)부터 정상 할당 가능해야 함
            const single = createEmptyRect();
            expect(packer.allocate(512, single)).toBe(true);
            expect(single.pixelX).toBe(0);
            expect(single.pixelY).toBe(0);
        });
    });

    describe('SpotLight 그림자 API', () => {
        it('기본값이 안전하게 설정되고 유효성 검증을 통과해야 한다', () => {
            const light = new SpotLight('#ffffff', 1000);
            expect(light.castShadow).toBe(false);
            expect(light.shadowBias).toBe(0.00005);
            expect(light.shadowMapSize).toBe(512);

            light.castShadow = true;
            light.shadowBias = 0.001;
            light.shadowMapSize = 1024;
            expect(light.castShadow).toBe(true);
            expect(light.shadowBias).toBe(0.001);
            expect(light.shadowMapSize).toBe(1024);

            expect(() => {
                light.shadowMapSize = 64;
            }).toThrow();
        });
    });

    describe('LocalShadowManager', () => {
        it('castShadow가 활성화된 광원이 없으면 아틀라스 텍스처를 생성하지 않고 VRAM 0B를 유지해야 한다', () => {
            if (typeof globalThis.GPUTextureUsage === 'undefined') {
                (globalThis as unknown as Record<string, unknown>).GPUTextureUsage = {
                    RENDER_ATTACHMENT: 16,
                    TEXTURE_BINDING: 4,
                };
            }
            if (typeof globalThis.GPUBufferUsage === 'undefined') {
                (globalThis as unknown as Record<string, unknown>).GPUBufferUsage = {
                    STORAGE: 128,
                    COPY_DST: 8,
                };
            }

            const mock = createMockRedGPUContext();
            const manager = new LocalShadowManager();
            const spot = new SpotLight('#ffffff', 1000);
            spot.castShadow = false;

            const fakeView = {
                redGPUContext: mock.redGPUContext,
                scene: {lightManager: {spotLights: [spot], pointLights: []}},
                rawCamera: {x: 0, y: 0, z: 10},
            };

            const tileCount = manager.update(fakeView as never);
            expect(tileCount).toBe(0);
            expect(manager.videoMemorySize).toBe(0);
            expect(mock.getCreatedAtlasCount()).toBe(0);
            expect(manager.getShadowIndexForLight(spot)).toBe(-1);

            manager.destroy();
        });

        it('castShadow=true SpotLight에 타일을 할당하고 오른손 WebGPU NDC [0, 1] 투영 행렬을 생성해야 한다', () => {
            const mock = createMockRedGPUContext();
            const manager = new LocalShadowManager();

            const spot1 = new SpotLight('#ffffff', 2000);
            spot1.setPosition(0, 6, 0);
            spot1.lookAt(0, 0, 0);
            spot1.radius = 20;
            spot1.outerCutoff = 35;
            spot1.castShadow = true;

            const spot2 = new SpotLight('#ffaa00', 1500);
            spot2.setPosition(5, 5, 5);
            spot2.lookAt(0, 0, 0);
            spot2.radius = 25;
            spot2.castShadow = true;

            const fakeView = {
                redGPUContext: mock.redGPUContext,
                scene: {lightManager: {spotLights: [spot1, spot2], pointLights: []}},
                rawCamera: {x: 0, y: 5, z: 10},
            };

            const tileCount = manager.update(fakeView as never);
            expect(tileCount).toBe(2);
            expect(mock.getCreatedAtlasCount()).toBe(1);
            expect(manager.videoMemorySize).toBeGreaterThan(0);
            expect(mock.writeBufferSpy).toHaveBeenCalledTimes(1);

            const idx1 = manager.getShadowIndexForLight(spot1);
            const idx2 = manager.getShadowIndexForLight(spot2);
            expect(idx1).toBeGreaterThanOrEqual(0);
            expect(idx2).toBeGreaterThanOrEqual(0);
            expect(idx1).not.toBe(idx2);

            // spot1(0,6,0 -> 0,0,0) 정면의 원점(0,0,0)이 NDC 중심 (0, 0) 및 z ∈ (0, 1)로 투영되어야 함
            const tile1 = manager.getTileInfo(idx1);
            const clip = vec4.transformMat4(vec4.create(), vec4.fromValues(0, 0, 0, 1), tile1.viewProjectionMatrix);
            const ndcX = clip[0] / clip[3];
            const ndcY = clip[1] / clip[3];
            const ndcZ = clip[2] / clip[3];
            expect(ndcX).toBeCloseTo(0, 4);
            expect(ndcY).toBeCloseTo(0, 4);
            expect(ndcZ).toBeGreaterThan(0);
            expect(ndcZ).toBeLessThan(1);

            manager.destroy();
        });
    });

    describe('Phase 9-B PointLight 6-Face Omnidirectional Shadow', () => {
        it('PointLight 그림자 기본값 및 유효성 검증이 정상 동작해야 한다', () => {
            const light = new PointLight('#ffffff', 1000);
            expect(light.castShadow).toBe(false);
            expect(light.shadowBias).toBe(0.00005);
            expect(light.shadowMapSize).toBe(512);

            light.castShadow = true;
            light.shadowBias = 0.0002;
            light.shadowMapSize = 256;
            expect(light.castShadow).toBe(true);
            expect(light.shadowBias).toBe(0.0002);
            expect(light.shadowMapSize).toBe(256);

            expect(() => {
                light.shadowMapSize = 64;
            }).toThrow();
        });

        it('PointLight 1개에 연속 6타일을 할당하고 6개 축(+X,-X,+Y,-Y,+Z,-Z) 점이 모두 NDC 중심 (0, 0), z ∈ (0, 1)로 투영되어야 한다', () => {
            const mock = createMockRedGPUContext();
            const manager = new LocalShadowManager();

            const point = new PointLight('#ffffff', 3000);
            point.setPosition(1, 2, 3);
            point.radius = 20;
            point.castShadow = true;

            const fakeView = {
                redGPUContext: mock.redGPUContext,
                scene: {lightManager: {spotLights: [], pointLights: [point]}},
                rawCamera: {x: 0, y: 5, z: 10},
            };

            const tileCount = manager.update(fakeView as never);
            expect(tileCount).toBe(6);

            const baseIdx = manager.getShadowIndexForLight(point);
            expect(baseIdx).toBe(0);

            const axisTargets: [number, number, number][] = [
                [6, 2, 3],   // 0: +X
                [-4, 2, 3],  // 1: -X
                [1, 7, 3],   // 2: +Y
                [1, -3, 3],  // 3: -Y
                [1, 2, 8],   // 4: +Z
                [1, 2, -2],  // 5: -Z
            ];
            for (let face = 0; face < 6; face++) {
                const tile = manager.getTileInfo(baseIdx + face);
                const [tx, ty, tz] = axisTargets[face];
                const clip = vec4.transformMat4(vec4.create(), vec4.fromValues(tx, ty, tz, 1), tile.viewProjectionMatrix);
                const ndcX = clip[0] / clip[3];
                const ndcY = clip[1] / clip[3];
                const ndcZ = clip[2] / clip[3];
                expect(ndcX).toBeCloseTo(0, 4);
                expect(ndcY).toBeCloseTo(0, 4);
                expect(ndcZ).toBeGreaterThan(0);
                expect(ndcZ).toBeLessThan(1);
            }

            manager.destroy();
        });

        it('SpotLight와 PointLight가 혼합된 씬에서 비중복 패킹되고 잔여 공간이 6타일 미만인 PointLight는 원자적으로 스킵되어야 한다', () => {
            const mock = createMockRedGPUContext();
            const manager = new LocalShadowManager();
            manager.atlasSize = 1024; // 512x512 기준 4타일, 256x256 기준 16타일 수용

            const spot = new SpotLight('#ffffff', 2000);
            spot.setPosition(0, 5, 0);
            spot.lookAt(0, 0, 0);
            spot.radius = 20;
            spot.shadowMapSize = 256;
            spot.castShadow = true;

            const nearPoint = new PointLight('#ffaa66', 2000);
            nearPoint.setPosition(0, 2, 0);
            nearPoint.radius = 20;
            nearPoint.shadowMapSize = 256;
            nearPoint.castShadow = true;

            const farPoint = new PointLight('#66aaff', 2000);
            farPoint.setPosition(0, 2, -50);
            farPoint.radius = 20;
            farPoint.shadowMapSize = 256;
            farPoint.castShadow = true;

            // 총 요청: 1 + 6 + 6 = 13타일 (1024x1024 / 256x256 = 16타일 내 수용 가능)
            const fakeViewFit = {
                redGPUContext: mock.redGPUContext,
                scene: {lightManager: {spotLights: [spot], pointLights: [nearPoint, farPoint]}},
                rawCamera: {x: 0, y: 2, z: 5},
            };
            expect(manager.update(fakeViewFit as never)).toBe(13);
            expect(manager.getShadowIndexForLight(spot)).toBeGreaterThanOrEqual(0);
            expect(manager.getShadowIndexForLight(nearPoint)).toBeGreaterThanOrEqual(0);
            expect(manager.getShadowIndexForLight(farPoint)).toBeGreaterThanOrEqual(0);

            // 아틀라스를 512x512로 축소하면 256x256 타일 최대 4개 -> PointLight(6타일)는 원자적 스킵, SpotLight(1타일)만 배정
            manager.atlasSize = 512;
            expect(manager.update(fakeViewFit as never)).toBe(1);
            expect(manager.getShadowIndexForLight(spot)).toBe(0);
            expect(manager.getShadowIndexForLight(nearPoint)).toBe(-1);
            expect(manager.getShadowIndexForLight(farPoint)).toBe(-1);

            manager.destroy();
        });
    });
});
