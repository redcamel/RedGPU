import {mat4, vec3} from "gl-matrix";
import RedGPUContext from "../context/RedGPUContext";
import View3D from "../display/view/View3D";
import PointLight from "../light/lights/PointLight";
import SpotLight from "../light/lights/SpotLight";
import {GPU_ALLOCATION_CATEGORY} from "../resources/core/resourceManager/ResourceManager";
import validateUintRange from "../runtimeChecker/validateFunc/validateUintRange";
import calculateTextureByteSize from "../utils/texture/calculateTextureByteSize";
import LocalShadowAtlasPacker, {LocalShadowTileRect} from "./localShadowAtlasPacker";

const DEG2RAD = Math.PI / 180;
const HALF_PI = Math.PI * 0.5;
const POINT_FACE_COUNT = 6;
const FLOATS_PER_ENTRY = 20; // mat4x4<f32> (16) + vec4<f32> atlasRect (4) = 80 bytes
const BYTES_PER_ENTRY = FLOATS_PER_ENTRY * Float32Array.BYTES_PER_ELEMENT;

const POINT_FACE_DIRS: readonly (readonly [number, number, number])[] = Object.freeze([
    Object.freeze([1, 0, 0] as const),   // 0: +X
    Object.freeze([-1, 0, 0] as const),  // 1: -X
    Object.freeze([0, 1, 0] as const),   // 2: +Y
    Object.freeze([0, -1, 0] as const),  // 3: -Y
    Object.freeze([0, 0, 1] as const),   // 4: +Z
    Object.freeze([0, 0, -1] as const),  // 5: -Z
]);

const POINT_FACE_UPS: readonly (readonly [number, number, number])[] = Object.freeze([
    Object.freeze([0, 1, 0] as const),   // 0: +X
    Object.freeze([0, 1, 0] as const),   // 1: -X
    Object.freeze([0, 0, -1] as const),  // 2: +Y
    Object.freeze([0, 0, 1] as const),   // 3: -Y
    Object.freeze([0, 1, 0] as const),   // 4: +Z
    Object.freeze([0, 1, 0] as const),   // 5: -Z
]);

const g_projMat = mat4.create();
const g_viewMat = mat4.create();
const g_pos = vec3.create();
const g_target = vec3.create();
const g_up = vec3.create();

type LocalShadowLight = SpotLight | PointLight;

/**
 * [KO] Shadow Atlas에 배치된 단일 로컬 그림자 타일의 런타임 메타데이터입니다.
 * [EN] Runtime metadata for a single local shadow tile packed into the Shadow Atlas.
 *
 * @category Shadow
 */
export interface LocalShadowTileInfo {
    /**
     * [KO] 아틀라스 내 타일 픽셀 및 UV 영역
     * [EN] Tile pixel and UV bounds within the atlas
     */
    rect: LocalShadowTileRect;
    /**
     * [KO] 광원의 뷰-투영(View-Projection) 행렬
     * [EN] Light view-projection matrix
     */
    viewProjectionMatrix: mat4;
    /**
     * [KO] 광원 월드 X 좌표
     * [EN] Light world X coordinate
     */
    lightX: number;
    /**
     * [KO] 광원 월드 Y 좌표
     * [EN] Light world Y coordinate
     */
    lightY: number;
    /**
     * [KO] 광원 월드 Z 좌표
     * [EN] Light world Z coordinate
     */
    lightZ: number;
    /**
     * [KO] 광원 최대 도달 반경
     * [EN] Light maximum radius
     */
    lightRadius: number;
    /**
     * [KO] 광원 조사 방향 X 성분
     * [EN] Light direction X component
     */
    dirX: number;
    /**
     * [KO] 광원 조사 방향 Y 성분
     * [EN] Light direction Y component
     */
    dirY: number;
    /**
     * [KO] 광원 조사 방향 Z 성분
     * [EN] Light direction Z component
     */
    dirZ: number;
}

/**
 * [KO] `SpotLight`(1타일) 및 `PointLight`(6면 큐브맵 6타일)의 그림자를 단일 2D Depth Shadow Atlas(`depth32float`)로 통합 관리하는 클래스입니다.
 * [EN] Manager class that packs `SpotLight` (1 tile) and `PointLight` (6-face cubemap, 6 tiles) shadows into a single 2D Depth Shadow Atlas (`depth32float`).
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] 올바른 접근 방법
 * // [EN] Correct access method
 * const localShadowManager = scene.shadowManager.localShadowManager;
 * localShadowManager.atlasSize = 2048;
 * ```
 *
 * @see [SpotLight Shadow Example](/RedGPU/examples/3d/shadow/spotLightShadow/)
 * @see [PointLight Shadow Example](/RedGPU/examples/3d/shadow/pointLightShadow/)
 * @category Shadow
 */
class LocalShadowManager {
    /**
     * [KO] 단일 Shadow Atlas에 동시에 할당할 수 있는 최대 로컬 그림자 타일 개수입니다. (`64`)
     * [EN] Maximum number of local shadow tiles that can be simultaneously allocated in a single Shadow Atlas. (`64`)
     */
    static readonly MAX_TILES = 64;

    #atlasSize: number = 2048;
    #atlasTexture: GPUTexture | null = null;
    #atlasTextureView: GPUTextureView | null = null;
    #atlasTextureEmpty: GPUTexture | null = null;
    #atlasTextureViewEmpty: GPUTextureView | null = null;
    #localShadowDataBuffer: GPUBuffer | null = null;
    #localShadowDataF32: Float32Array = new Float32Array(LocalShadowManager.MAX_TILES * FLOATS_PER_ENTRY);

    #redGPUContext: RedGPUContext | null = null;
    #videoMemorySize: number = 0;
    #activeTileCount: number = 0;

    #packer: LocalShadowAtlasPacker = new LocalShadowAtlasPacker();
    #tilePool: LocalShadowTileInfo[] = [];
    #batchRects: LocalShadowTileRect[] = [];
    #lightShadowIndexMap: Map<object, number> = new Map();
    #candidates: LocalShadowLight[] = [];

    #sortCamX: number = 0;
    #sortCamY: number = 0;
    #sortCamZ: number = 0;

    constructor() {
        for (let i = 0; i < LocalShadowManager.MAX_TILES; i++) {
            this.#tilePool.push({
                rect: {
                    pixelX: 0,
                    pixelY: 0,
                    pixelSize: 0,
                    uvOffsetX: 0,
                    uvOffsetY: 0,
                    uvScaleX: 0,
                    uvScaleY: 0,
                },
                viewProjectionMatrix: mat4.create(),
                lightX: 0,
                lightY: 0,
                lightZ: 0,
                lightRadius: 0,
                dirX: 0,
                dirY: -1,
                dirZ: 0,
            });
        }
        for (let i = 0; i < POINT_FACE_COUNT; i++) {
            this.#batchRects.push({
                pixelX: 0,
                pixelY: 0,
                pixelSize: 0,
                uvOffsetX: 0,
                uvOffsetY: 0,
                uvScaleX: 0,
                uvScaleY: 0,
            });
        }
    }

    /**
     * [KO] Shadow Atlas 가로·세로 픽셀 해상도를 반환합니다. (기본값: `2048`)
     * [EN] Returns the square Shadow Atlas resolution in pixels. (default: `2048`)
     */
    get atlasSize(): number {
        return this.#atlasSize;
    }

    set atlasSize(value: number) {
        validateUintRange(value, 256, 4096);
        if (this.#atlasSize === value) return;
        this.#atlasSize = value;
        if (this.#atlasTexture && this.#redGPUContext) {
            this.#recreateAtlasTexture(this.#redGPUContext);
        }
    }

    /**
     * [KO] 현재 프레임에서 활성화된 로컬 그림자 타일 개수를 반환합니다.
     * [EN] Returns the number of active local shadow tiles in the current frame.
     */
    get activeTileCount(): number {
        return this.#activeTileCount;
    }

    /**
     * [KO] 로컬 그림자 아틀라스가 점유 중인 비디오 메모리 크기(Bytes)를 반환합니다. (비활성 시 `0`)
     * [EN] Returns the video memory size (Bytes) occupied by the local shadow atlas. (`0` when inactive)
     */
    get videoMemorySize(): number {
        return this.#videoMemorySize;
    }

    /**
     * [KO] 메인 셰이더 바인딩용 Shadow Atlas `GPUTextureView`를 반환합니다. (비활성 시 `1×1` 더미 뷰 반환)
     * [EN] Returns the Shadow Atlas `GPUTextureView` for main shader binding (or `1×1` dummy view when inactive).
     */
    get atlasTextureView(): GPUTextureView | null {
        return this.#atlasTextureView || this.#atlasTextureViewEmpty;
    }

    /**
     * [KO] Shadow Atlas 렌더 패스용 `1×1` 더미 뎁스 텍스처 뷰를 반환합니다. (WebGPU 동시 Read/Write 충돌 방지)
     * [EN] Returns the `1×1` dummy depth texture view for Shadow Atlas render passes (prevents WebGPU read/write hazard).
     */
    get atlasTextureViewEmpty(): GPUTextureView | null {
        return this.#atlasTextureViewEmpty;
    }

    /**
     * [KO] `LocalShadowEntry` 배열을 보관하는 GPU Storage Buffer를 반환합니다.
     * [EN] Returns the GPU Storage Buffer holding the `LocalShadowEntry` array.
     */
    get localShadowDataBuffer(): GPUBuffer | null {
        return this.#localShadowDataBuffer;
    }

    /**
     * [KO] 지정된 타일 인덱스의 `LocalShadowTileInfo`를 반환합니다.
     * [EN] Returns the `LocalShadowTileInfo` for the specified tile index.
     *
     * @param tileIndex -
     * [KO] 조회할 타일 인덱스 (`0 .. MAX_TILES - 1`)
     * [EN] Tile index to look up (`0 .. MAX_TILES - 1`)
     * @returns
     * [KO] `LocalShadowTileInfo` 객체
     * [EN] `LocalShadowTileInfo` object
     */
    getTileInfo(tileIndex: number): LocalShadowTileInfo {
        return this.#tilePool[tileIndex];
    }

    /**
     * [KO] 특정 광원에 할당된 Shadow Atlas 엔트리 인덱스를 반환합니다. (미할당 시 `-1`)
     * [EN] Returns the Shadow Atlas entry index assigned to a light (`-1` if not casting shadows).
     *
     * @param light -
     * [KO] 조회할 광원 객체
     * [EN] Light object to query
     * @returns
     * [KO] 아틀라스 엔트리 인덱스 (미할당 시 `-1`)
     * [EN] Atlas entry index (`-1` if unassigned)
     */
    getShadowIndexForLight(light: object): number {
        const idx = this.#lightShadowIndexMap.get(light);
        return idx === undefined ? -1 : idx;
    }

    /**
     * [KO] 현재 씬에 `castShadow === true`인 로컬 광원이 1개 이상 존재하는지 확인합니다.
     * [EN] Checks whether the scene has at least one local light with `castShadow === true`.
     *
     * @param view -
     * [KO] 검사할 대상 `View3D` 인스턴스
     * [EN] Target `View3D` instance to check
     * @returns
     * [KO] 로컬 그림자 캐스터 존재 여부
     * [EN] Whether any local shadow caster exists
     */
    hasAnyLocalShadowCaster(view: View3D): boolean {
        const lightManager = view.scene?.lightManager;
        if (!lightManager) return false;
        const {spotLights, pointLights} = lightManager;
        for (let i = 0, len = spotLights.length; i < len; i++) {
            if (spotLights[i].castShadow) return true;
        }
        for (let i = 0, len = pointLights.length; i < len; i++) {
            if (pointLights[i].castShadow) return true;
        }
        return false;
    }

    /**
     * [KO] 더미 텍스처 및 Storage Buffer 등 기본 GPU 리소스를 초기화합니다.
     * [EN] Initializes baseline GPU resources such as the dummy texture and Storage Buffer.
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     */
    ensureBaseResources(redGPUContext: RedGPUContext): void {
        this.#redGPUContext = redGPUContext;
        const {resourceManager} = redGPUContext;

        if (!this.#atlasTextureEmpty) {
            this.#atlasTextureEmpty = resourceManager.createManagedTexture({
                size: [1, 1, 1],
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
                format: 'depth32float',
                label: 'LocalShadowManager_AtlasEmpty_1x1',
            }, GPU_ALLOCATION_CATEGORY.SHADOW);
            this.#atlasTextureViewEmpty = this.#atlasTextureEmpty.createView({
                label: 'LocalShadowManager_AtlasEmptyView_1x1',
            });
        }

        if (!this.#localShadowDataBuffer) {
            this.#localShadowDataBuffer = resourceManager.createGPUBuffer(
                'LocalShadowManager_DataBuffer',
                {
                    size: LocalShadowManager.MAX_TILES * BYTES_PER_ENTRY,
                    usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
                }
            );
        }
    }

    /**
     * [KO] 현재 뷰의 `castShadow === true` 로컬 광원을 수집해 아틀라스 타일을 배정하고 GPU 버퍼를 갱신합니다.
     * [EN] Collects shadow-casting local lights for the view, allocates atlas tiles, and updates the GPU buffer.
     *
     * @param view -
     * [KO] 대상 `View3D` 인스턴스
     * [EN] Target `View3D` instance
     * @returns
     * [KO] 활성화된 타일 개수
     * [EN] Number of active tiles
     */
    update(view: View3D): number {
        const {redGPUContext, scene, rawCamera} = view;
        this.ensureBaseResources(redGPUContext);

        this.#lightShadowIndexMap.clear();
        this.#activeTileCount = 0;

        const lightManager = scene?.lightManager;
        const candidates = this.#candidates;
        candidates.length = 0;

        if (lightManager) {
            const {spotLights, pointLights} = lightManager;
            for (let i = 0, len = spotLights.length; i < len; i++) {
                const light = spotLights[i];
                if (light.castShadow && light.radius > 0) {
                    candidates.push(light);
                }
            }
            for (let i = 0, len = pointLights.length; i < len; i++) {
                const light = pointLights[i];
                if (light.castShadow && light.radius > 0) {
                    candidates.push(light);
                }
            }
        }

        if (candidates.length === 0) {
            return 0;
        }

        // 활성 캐스터가 처음 등장할 때만 아틀라스 텍스처 지연 생성 (캐스터 0개 시 VRAM 0 B)
        if (!this.#atlasTexture) {
            this.#recreateAtlasTexture(redGPUContext);
        }

        if (candidates.length > 1) {
            this.#sortCamX = rawCamera.x;
            this.#sortCamY = rawCamera.y;
            this.#sortCamZ = rawCamera.z;
            candidates.sort(this.#sortByDistanceCompare);
        }

        // 카메라 거리순 우선순위를 보장하면서 타일 개수(64) 및 아틀라스 면적 예산 내 광원만 원자적 선별
        const maxAtlasArea = this.#atlasSize * this.#atlasSize;
        let usedTiles = 0;
        let usedArea = 0;
        let keptCount = 0;
        for (let i = 0, len = candidates.length; i < len; i++) {
            const light = candidates[i];
            const reqTiles = light instanceof SpotLight ? 1 : POINT_FACE_COUNT;
            if (usedTiles + reqTiles > LocalShadowManager.MAX_TILES) continue;
            const tileSize = Math.min(light.shadowMapSize, this.#atlasSize);
            const reqArea = reqTiles * tileSize * tileSize;
            if (usedArea + reqArea > maxAtlasArea) continue;
            usedTiles += reqTiles;
            usedArea += reqArea;
            candidates[keptCount++] = light;
        }
        candidates.length = keptCount;

        if (candidates.length === 0) {
            return 0;
        }

        if (candidates.length > 1) {
            // 선별된 광원들에 한해 Shelf 패킹 효율 극대화를 위해 타일 크기 내림차순 정렬
            candidates.sort(this.#sortByTileSizeDescCompare);
        }

        this.#packer.reset(this.#atlasSize);
        const dataF32 = this.#localShadowDataF32;

        for (let i = 0, len = candidates.length; i < len; i++) {
            const light = candidates[i];
            const clampedTileSize = Math.min(light.shadowMapSize, this.#atlasSize);

            if (light instanceof SpotLight) {
                if (this.#activeTileCount >= LocalShadowManager.MAX_TILES) continue;
                const tileIndex = this.#activeTileCount;
                const tile = this.#tilePool[tileIndex];

                if (!this.#packer.allocate(clampedTileSize, tile.rect)) {
                    continue;
                }

                this.#computeSpotLightViewProjection(light, tile);
                tile.lightX = light.x;
                tile.lightY = light.y;
                tile.lightZ = light.z;
                tile.lightRadius = light.radius;

                const baseOffset = tileIndex * FLOATS_PER_ENTRY;
                dataF32.set(tile.viewProjectionMatrix, baseOffset);
                dataF32[baseOffset + 16] = tile.rect.uvOffsetX;
                dataF32[baseOffset + 17] = tile.rect.uvOffsetY;
                dataF32[baseOffset + 18] = tile.rect.uvScaleX;
                dataF32[baseOffset + 19] = tile.rect.uvScaleY;

                this.#lightShadowIndexMap.set(light, tileIndex);
                this.#activeTileCount++;
            } else {
                if (this.#activeTileCount + POINT_FACE_COUNT > LocalShadowManager.MAX_TILES) continue;
                if (!this.#packer.allocateBatch(POINT_FACE_COUNT, clampedTileSize, this.#batchRects, 0)) {
                    continue;
                }

                const baseTileIndex = this.#activeTileCount;
                this.#computePointLightFaces(light, baseTileIndex, dataF32);
                this.#lightShadowIndexMap.set(light, baseTileIndex);
                this.#activeTileCount += POINT_FACE_COUNT;
            }
        }

        if (this.#activeTileCount > 0 && this.#localShadowDataBuffer) {
            redGPUContext.gpuDevice.queue.writeBuffer(
                this.#localShadowDataBuffer,
                0,
                dataF32.buffer,
                0,
                this.#activeTileCount * BYTES_PER_ENTRY
            );
        }

        return this.#activeTileCount;
    }

    /**
     * [KO] Shadow Atlas 내 단일 로컬 그림자 타일에 대해 광원 반경 구-구 컬링을 수행하고 깊이 맵을 렌더링합니다.
     * [EN] Performs light-radius sphere culling and renders shadow depth into a single local Shadow Atlas tile.
     *
     * @param view -
     * [KO] 렌더링 대상 View3D 인스턴스
     * [EN] Target View3D instance
     * @param renderPassEncoder -
     * [KO] Shadow Atlas 렌더 패스 인코더
     * [EN] Shadow Atlas render pass encoder
     * @param tileIndex -
     * [KO] 렌더링할 로컬 그림자 타일 인덱스
     * [EN] Local shadow tile index to render
     */
    render(view: View3D, renderPassEncoder: GPURenderPassEncoder, tileIndex: number): void {
        const {renderViewStateData, scene} = view;
        renderViewStateData.currentRenderPassEncoder = renderPassEncoder;
        const {castingList} = scene.shadowManager.directionalShadowManager;
        const len = castingList.length;
        if (!len) return;

        const tileBindGroup = view.getLocalShadowTileUniformBindGroup(tileIndex);
        if (!tileBindGroup) return;

        const tileInfo = this.#tilePool[tileIndex];
        const {lightX, lightY, lightZ, lightRadius, dirX, dirY, dirZ} = tileInfo;
        const {renderResults} = renderViewStateData;

        renderPassEncoder.setBindGroup(0, tileBindGroup);

        for (let i = 0; i < len; i++) {
            const target = castingList[i];
            const {gpuRenderInfo} = target;
            if (!gpuRenderInfo || !gpuRenderInfo.shadowPipeline) continue;

            const currentGeometry = target.geometry;
            if (!currentGeometry) continue;

            const aabb = target.boundingAABB;
            if (aabb) {
                const dx = aabb.centerX - lightX;
                const dy = aabb.centerY - lightY;
                const dz = aabb.centerZ - lightZ;
                const maxDist = lightRadius + aabb.geometryRadius;
                if (dx * dx + dy * dy + dz * dz > maxDist * maxDist) {
                    continue;
                }
                const along = dx * dirX + dy * dirY + dz * dirZ;
                if (along < -aabb.geometryRadius) {
                    continue;
                }
            }

            renderPassEncoder.setPipeline(gpuRenderInfo.shadowPipeline);
            const {gpuBuffer} = currentGeometry.vertexBuffer;
            renderPassEncoder.setVertexBuffer(0, gpuBuffer);
            renderPassEncoder.setBindGroup(1, gpuRenderInfo.vertexUniformBindGroup);

            renderResults.numDrawCalls++;

            if (currentGeometry.indexBuffer) {
                const {indexBuffer} = currentGeometry;
                const {indexCount, triangleCount, gpuBuffer: indexGPUBuffer, format} = indexBuffer;
                renderPassEncoder.setIndexBuffer(indexGPUBuffer, format);
                renderPassEncoder.drawIndexed(indexCount, 1, 0, 0, target.globalVertexSlotIndex);
                renderResults.numTriangles += triangleCount;
                renderResults.numPoints += indexCount;
            } else {
                const {vertexBuffer} = currentGeometry;
                const {vertexCount, triangleCount} = vertexBuffer;
                renderPassEncoder.draw(vertexCount, 1, 0, target.globalVertexSlotIndex);
                renderResults.numTriangles += triangleCount;
                renderResults.numPoints += vertexCount;
            }
        }
    }

    /**
     * [KO] 보유 중인 모든 로컬 그림자 GPU 리소스를 해제합니다.
     * [EN] Releases all GPU resources held by this manager.
     */
    destroy(): void {
        if (this.#atlasTexture) {
            this.#redGPUContext?.commandEncoderManager.addDeferredDestroy(this.#atlasTexture);
            this.#atlasTexture = null;
            this.#atlasTextureView = null;
        }
        if (this.#atlasTextureEmpty) {
            this.#redGPUContext?.commandEncoderManager.addDeferredDestroy(this.#atlasTextureEmpty);
            this.#atlasTextureEmpty = null;
            this.#atlasTextureViewEmpty = null;
        }
        if (this.#localShadowDataBuffer) {
            this.#redGPUContext?.commandEncoderManager.addDeferredDestroy(this.#localShadowDataBuffer);
            this.#localShadowDataBuffer = null;
        }
        this.#videoMemorySize = 0;
        this.#activeTileCount = 0;
        this.#lightShadowIndexMap.clear();
        this.#candidates.length = 0;
        this.#redGPUContext = null;
    }

    #sortByDistanceCompare = (a: LocalShadowLight, b: LocalShadowLight): number => {
        const ax = a.x - this.#sortCamX;
        const ay = a.y - this.#sortCamY;
        const az = a.z - this.#sortCamZ;
        const bx = b.x - this.#sortCamX;
        const by = b.y - this.#sortCamY;
        const bz = b.z - this.#sortCamZ;
        return (ax * ax + ay * ay + az * az) - (bx * bx + by * by + bz * bz);
    };

    #sortByTileSizeDescCompare = (a: LocalShadowLight, b: LocalShadowLight): number => {
        return b.shadowMapSize - a.shadowMapSize;
    };

    #recreateAtlasTexture(redGPUContext: RedGPUContext): void {
        if (this.#atlasTexture) {
            redGPUContext.commandEncoderManager.addDeferredDestroy(this.#atlasTexture);
            this.#atlasTexture = null;
            this.#atlasTextureView = null;
        }
        const size = this.#atlasSize;
        this.#atlasTexture = redGPUContext.resourceManager.createManagedTexture({
            size: [size, size, 1],
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
            format: 'depth32float',
            label: `LocalShadowManager_Atlas_${size}x${size}`,
        }, GPU_ALLOCATION_CATEGORY.SHADOW);
        this.#atlasTextureView = this.#atlasTexture.createView({
            label: `LocalShadowManager_AtlasView_${size}x${size}`,
        });
        this.#videoMemorySize = calculateTextureByteSize(this.#atlasTexture);
    }

    #computeSpotLightViewProjection(light: SpotLight, tile: LocalShadowTileInfo): void {
        const fovy = Math.min(Math.max(light.outerCutoff * 2 * DEG2RAD, 0.05), Math.PI * 0.98);
        const far = Math.max(light.radius, 0.1);
        const near = Math.min(Math.max(far * 0.005, 0.05), 0.5, far * 0.5);

        mat4.perspectiveZO(g_projMat, fovy, 1.0, near, far);

        let dx = light.directionX;
        let dy = light.directionY;
        let dz = light.directionZ;
        const len = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (len > 1e-6) {
            const invLen = 1.0 / len;
            dx *= invLen;
            dy *= invLen;
            dz *= invLen;
        } else {
            dx = 0;
            dy = -1;
            dz = 0;
        }

        tile.dirX = dx;
        tile.dirY = dy;
        tile.dirZ = dz;

        vec3.set(g_pos, light.x, light.y, light.z);
        vec3.set(g_target, light.x + dx, light.y + dy, light.z + dz);
        if (Math.abs(dy) > 0.99) {
            vec3.set(g_up, 0, 0, 1);
        } else {
            vec3.set(g_up, 0, 1, 0);
        }

        mat4.lookAt(g_viewMat, g_pos, g_target, g_up);
        mat4.multiply(tile.viewProjectionMatrix, g_projMat, g_viewMat);
    }

    #computePointLightFaces(light: PointLight, baseTileIndex: number, dataF32: Float32Array): void {
        const far = Math.max(light.radius, 0.1);
        const near = Math.min(Math.max(far * 0.005, 0.05), 0.5, far * 0.5);

        mat4.perspectiveZO(g_projMat, HALF_PI, 1.0, near, far);
        vec3.set(g_pos, light.x, light.y, light.z);

        for (let face = 0; face < POINT_FACE_COUNT; face++) {
            const tileIndex = baseTileIndex + face;
            const tile = this.#tilePool[tileIndex];
            const srcRect = this.#batchRects[face];
            const dstRect = tile.rect;

            dstRect.pixelX = srcRect.pixelX;
            dstRect.pixelY = srcRect.pixelY;
            dstRect.pixelSize = srcRect.pixelSize;
            dstRect.uvOffsetX = srcRect.uvOffsetX;
            dstRect.uvOffsetY = srcRect.uvOffsetY;
            dstRect.uvScaleX = srcRect.uvScaleX;
            dstRect.uvScaleY = srcRect.uvScaleY;

            const dir = POINT_FACE_DIRS[face];
            const up = POINT_FACE_UPS[face];
            vec3.set(g_target, light.x + dir[0], light.y + dir[1], light.z + dir[2]);
            vec3.set(g_up, up[0], up[1], up[2]);
            mat4.lookAt(g_viewMat, g_pos, g_target, g_up);
            mat4.multiply(tile.viewProjectionMatrix, g_projMat, g_viewMat);

            tile.lightX = light.x;
            tile.lightY = light.y;
            tile.lightZ = light.z;
            tile.lightRadius = light.radius;
            tile.dirX = dir[0];
            tile.dirY = dir[1];
            tile.dirZ = dir[2];

            const baseOffset = tileIndex * FLOATS_PER_ENTRY;
            dataF32.set(tile.viewProjectionMatrix, baseOffset);
            dataF32[baseOffset + 16] = dstRect.uvOffsetX;
            dataF32[baseOffset + 17] = dstRect.uvOffsetY;
            dataF32[baseOffset + 18] = dstRect.uvScaleX;
            dataF32[baseOffset + 19] = dstRect.uvScaleY;
        }
    }
}

Object.freeze(LocalShadowManager);
export default LocalShadowManager;
