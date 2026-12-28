import RedGPUContext from "../../context/RedGPUContext";
import calculateTextureByteSize from "../../utils/texture/calculateTextureByteSize";
import {IPostEffectResult} from "./types";
import RedGPUObject from "../../base/RedGPUObject";
import validateUintRange from "../../runtimeChecker/validateFunc/validateUintRange";
import consoleAndThrowError from "../../utils/consoleAndThrowError";
import {GPU_ALLOCATION_CATEGORY} from "../../resources/core/resourceManager/ResourceManager";

/**
 * [KO] 후처리 과정에서 생성되는 임시 텍스처를 재사용하여 비디오 메모리 점유율과 할당 오버헤드를 줄이는 텍스처 풀 클래스입니다.
 * [EN] Texture pool class that reuses temporary textures generated during post-processing to reduce video memory occupancy and allocation overhead.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] View3D의 postEffectManager를 통해 접근
 * // [EN] Access via View3D's postEffectManager
 * const texturePool = view.postEffectManager.texturePool;
 * ```
 *
 * @category PostEffect
 */
class PostEffectTexturePool extends RedGPUObject {

    #pool: Map<string, GPUTexture[]> = new Map();
    #activeTextures: Set<GPUTexture> = new Set();
    #textureToKey: WeakMap<GPUTexture, string> = new WeakMap();
    #textureToResult: WeakMap<GPUTexture, IPostEffectResult> = new WeakMap();
    #videoMemorySize: number = 0;

    #peakActiveCount: number = 0;
    #allocationCount: number = 0;
    #requestCount: number = 0;

    /**
     * [KO] PostEffectTexturePool 인스턴스를 생성합니다.
     * [EN] Creates a PostEffectTexturePool instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    constructor(redGPUContext: RedGPUContext) {
        super(redGPUContext);
    }

    /**
     * [KO] 풀 내의 전체 비디오 메모리 사용량(바이트)을 반환합니다.
     * [EN] Returns the total video memory usage (in bytes) in the pool.
     *
     * @returns
     * [KO] 비디오 메모리 사용량 (단위: 바이트)
     * [EN] Video memory usage (unit: bytes)
     */
    get videoMemorySize(): number {
        return this.#videoMemorySize;
    }

    /**
     * [KO] 풀 내의 전체 텍스처 개수(활성 + 유휴)를 반환합니다.
     * [EN] Returns the total number of textures in the pool (active + idle).
     *
     * @returns
     * [KO] 전체 텍스처 수
     * [EN] Total texture count
     */
    get totalCount(): number {
        return this.activeCount + this.idleCount;
    }

    /**
     * [KO] 현재 사용 중인 활성 텍스처 개수를 반환합니다.
     * [EN] Returns the number of currently active textures.
     *
     * @returns
     * [KO] 활성 텍스처 수
     * [EN] Active texture count
     */
    get activeCount(): number {
        return this.#activeTextures.size;
    }

    /**
     * [KO] 풀에서 대기 중인 유휴 텍스처 개수를 반환합니다.
     * [EN] Returns the number of idle textures waiting in the pool.
     *
     * @returns
     * [KO] 유휴 텍스처 수
     * [EN] Idle texture count
     */
    get idleCount(): number {
        let count = 0;
        for (const list of this.#pool.values()) {
            count += list.length;
        }
        return count;
    }

    /**
     * [KO] 역대 최대 동시 활성 텍스처 수를 반환합니다.
     * [EN] Returns the historical peak number of concurrently active textures.
     *
     * @returns
     * [KO] 최대 활성 텍스처 수
     * [EN] Peak active texture count
     */
    get peakActiveCount(): number {
        return this.#peakActiveCount;
    }

    /**
     * [KO] 신규로 생성된 총 텍스처 할당 횟수를 반환합니다.
     * [EN] Returns the total number of newly allocated textures.
     *
     * @returns
     * [KO] 총 생성 횟수
     * [EN] Total allocation count
     */
    get allocationCount(): number {
        return this.#allocationCount;
    }

    /**
     * [KO] 텍스처 재사용 적중률(0 ~ 1)을 반환합니다.
     * [EN] Returns the texture reuse hit rate (0 ~ 1).
     *
     * @returns
     * [KO] 적중률 (0 ~ 1)
     * [EN] Hit rate (0 ~ 1)
     */
    get hitRate(): number {
        if (this.#requestCount === 0) return 0;
        return (this.#requestCount - this.#allocationCount) / this.#requestCount;
    }

    /**
     * [KO] 해상도 및 포맷 키별 텍스처 풀의 상세 상태 목록을 반환합니다.
     * [EN] Returns the detailed status list of the texture pool by resolution and format key.
     *
     * @returns
     * [KO] 풀의 상세 상태 객체 배열
     * [EN] Array of detailed pool status objects
     */
    getDetails() {
        const details = [];
        for (const [key, list] of this.#pool) {
            let activeCount = 0;
            for (const t of this.#activeTextures) {
                if (this.#textureToKey.get(t) === key) activeCount++;
            }
            details.push({
                key,
                total: list.length + activeCount,
                active: activeCount,
                idle: list.length
            });
        }
        return details;
    }

    /**
     * [KO] 지정된 크기와 포맷의 텍스처를 풀에서 가져오거나 새로 할당하여 반환합니다.
     * [EN] Retrieves a texture of the specified size and format from the pool or allocates a new one.
     *
     * @param width -
     * [KO] 텍스처 너비 (단위: 픽셀)
     * [EN] Texture width (in pixels)
     * @param height -
     * [KO] 텍스처 높이 (단위: 픽셀)
     * [EN] Texture height (in pixels)
     * @param format -
     * [KO] 텍스처 포맷
     * [EN] Texture format
     * @param useStorage -
     * [KO] `GPUTextureUsage.STORAGE_BINDING` 포함 여부 (`false` 설정 시 렌더 패스 타겟의 하드웨어 DCC 압축 유지)
     * [EN] Whether to include `GPUTextureUsage.STORAGE_BINDING` (set to `false` to preserve hardware DCC compression on render pass targets)
     * @returns
     * [KO] 할당된 텍스처 및 뷰 결과 객체 (`IPostEffectResult`)
     * [EN] Allocated texture and view result object (`IPostEffectResult`)
     */
    allocResult(
        width: number,
        height: number,
        format: GPUTextureFormat = 'rgba16float',
        useStorage: boolean = true
    ): IPostEffectResult {
        const texture = this.#alloc(width, height, format, useStorage);
        const result = this.#textureToResult.get(texture);
        if (!result) {
            consoleAndThrowError('PostEffectTexturePool: Failed to resolve allocated texture result.');
        }
        return result;
    }

    /**
     * [KO] 사용이 끝난 특정 텍스처를 풀로 반환합니다.
     * [EN] Releases a specific texture back to the pool.
     *
     * @param texture -
     * [KO] 반환할 `GPUTexture` 인스턴스
     * [EN] `GPUTexture` instance to release
     */
    release(texture: GPUTexture): void {
        if (this.#activeTextures.has(texture)) {
            this.#activeTextures.delete(texture);
            const key = this.#textureToKey.get(texture);
            if (key) {
                const list = this.#pool.get(key);
                if (list) list.push(texture);
            }
        }
    }

    /**
     * [KO] 현재 활성 상태인 모든 텍스처를 풀로 반환합니다.
     * [EN] Releases all currently active textures back to the pool.
     */
    releaseAll(): void {
        for (const texture of this.#activeTextures) {
            const key = this.#textureToKey.get(texture);
            if (key) {
                const list = this.#pool.get(key);
                if (list) list.push(texture);
            }
        }
        this.#activeTextures.clear();
    }

    /**
     * [KO] 풀에 있는 모든 텍스처를 파기하고 통계 상태를 초기화합니다.
     * [EN] Destroys all textures in the pool and resets statistics.
     */
    clear(): void {
        this.releaseAll();
        for (const list of this.#pool.values()) {
            for (let i = 0, len = list.length; i < len; i++) {
                list[i].destroy();
            }
        }
        this.#pool.clear();
        this.#videoMemorySize = 0;
        this.#peakActiveCount = 0;
        this.#allocationCount = 0;
        this.#requestCount = 0;
    }

    #alloc(
        width: number,
        height: number,
        format: GPUTextureFormat = 'rgba16float',
        useStorage: boolean = true
    ): GPUTexture {
        validateUintRange(width, 1);
        validateUintRange(height, 1);
        const {resourceManager} = this
        this.#requestCount++;
        const key = `${width}x${height}_${format}_${useStorage ? 'STORAGE' : 'RENDER'}`;
        let list = this.#pool.get(key);
        if (!list) {
            list = [];
            this.#pool.set(key, list);
        }

        let texture: GPUTexture;
        const recycled = list.shift();
        if (recycled) {
            texture = recycled;
        } else {
            this.#allocationCount++;
            const renderTargetUsage = GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING;
            const usage = useStorage
                ? (renderTargetUsage | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST | GPUTextureUsage.STORAGE_BINDING)
                : format === 'rgba8unorm'
                    ? renderTargetUsage
                    : (renderTargetUsage | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST);
            texture = resourceManager.createManagedTexture({
                size: {width, height},
                format,
                usage,
                label: `PostEffectTexturePool_${key}`
            }, GPU_ALLOCATION_CATEGORY.POST_EFFECT);
            this.#videoMemorySize += calculateTextureByteSize(texture);

            const textureView = resourceManager.getGPUResourceBitmapTextureView(texture);
            this.#textureToKey.set(texture, key);
            this.#textureToResult.set(texture, {texture, textureView});
        }
        this.#activeTextures.add(texture);

        if (this.#activeTextures.size > this.#peakActiveCount) {
            this.#peakActiveCount = this.#activeTextures.size;
        }

        return texture;
    }
}

Object.freeze(PostEffectTexturePool);
export default PostEffectTexturePool;
