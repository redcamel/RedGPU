import RedGPUContext from "../context/RedGPUContext";
import BitmapTexture from "../resources/texture/BitmapTexture";
import CubeTexture from "../resources/texture/CubeTexture";
import RedGPUObject from "../base/RedGPUObject";
import {linkAbortSignal} from "../utils/abort/abortUtils";

/**
 * [KO] `TextureLoader` 진행률 콜백에 전달되는 진행 정보 인터페이스입니다.
 * [EN] Progress information interface passed to `TextureLoader` progress callbacks.
 * @category Loader
 */
export interface TextureLoaderProgressInfo {
    /**
     * [KO] 전체 로딩 대상 텍스처 수
     * [EN] Total number of textures to load
     */
    total: number;
    /**
     * [KO] 현재까지 로딩이 완료된 텍스처 수
     * [EN] Number of textures loaded so far
     */
    loaded: number;
    /**
     * [KO] 전체 진행률 백분율 (`0` ~ `100`)
     * [EN] Overall loading progress percentage (`0` to `100`)
     */
    percent: number;
}

/**
 * [KO] `TextureLoader`에 전달할 단일 텍스처 소스 설정 객체 인터페이스입니다.
 * [EN] Single texture source configuration object interface passed to `TextureLoader`.
 * @category Loader
 */
export interface TextureLoaderSrcInfo {
    /**
     * [KO] 로드할 텍스처 URL 또는 큐브맵 6면 URL 배열
     * [EN] Texture URL or 6-face cubemap URL array to load
     */
    src: string | string[];
    /**
     * [KO] 텍스처 캐시 식별 키 (선택)
     * [EN] Optional texture cache key
     */
    cacheKey?: string;
    /**
     * [KO] 이미지 MIME 타입 (선택)
     * [EN] Optional image MIME type
     */
    mimeType?: string;
    /**
     * [KO] 밉맵 생성 여부 (선택)
     * [EN] Optional flag to generate mipmaps
     */
    useMipmap?: boolean;
    /**
     * [KO] GPU 텍스처 포맷 (`GPUTextureFormat`, 선택)
     * [EN] Optional GPU texture format (`GPUTextureFormat`)
     */
    format?: GPUTextureFormat;

    [key: string]: unknown;
}

/**
 * [KO] `TextureLoader`에 전달 가능한 텍스처 소스 입력 타입입니다.
 * [EN] Texture source input type accepted by `TextureLoader`.
 * @category Loader
 */
export type TextureLoaderSrcInput = string | string[] | TextureLoaderSrcInfo;

const isTextureLoaderSrcInfo = (value: TextureLoaderSrcInput): value is TextureLoaderSrcInfo =>
    typeof value === 'object' && value !== null && !Array.isArray(value) && 'src' in value;

/**
 * [KO] 단일 텍스처 로딩 항목의 소스 정보와 로드 상태를 보관하는 데이터 클래스입니다.
 * [EN] Data class that holds source information and loading status for a single texture loading item.
 *
 * @category Loader
 */
export class TextureLoaderData<TSrcInfo extends TextureLoaderSrcInput = TextureLoaderSrcInput> {
    /**
     * [KO] 텍스처 소스 경로 또는 경로 배열
     * [EN] Texture source path or array of paths
     */
    src: string | string[];
    /**
     * [KO] 생성된 텍스처 인스턴스 (`BitmapTexture`, `CubeTexture`, 또는 로딩 전/실패 시 `null`)
     * [EN] Created texture instance (`BitmapTexture`, `CubeTexture`, or `null` before loading completes or on failure)
     */
    texture: BitmapTexture | CubeTexture | null;
    /**
     * [KO] 텍스처 로딩 완료 여부 (성공 및 실패 포함)
     * [EN] Whether texture loading has finished (including success and failure)
     */
    loadEnd: boolean;
    /**
     * [KO] 텍스처 로딩 성공 여부
     * [EN] Whether texture loading succeeded
     */
    loadSuccess: boolean;
    /**
     * [KO] 원본 소스 설정 정보
     * [EN] Original source configuration information
     */
    srcInfo: TSrcInfo;
    /**
     * [KO] 로더 목록 내 인덱스
     * [EN] Index within the loader list
     */
    idx: number;

    /**
     * [KO] 새로운 TextureLoaderData 인스턴스를 생성합니다.
     * [EN] Creates a new TextureLoaderData instance.
     *
     * @param src -
     * [KO] 텍스처 소스 경로 또는 데이터
     * [EN] Texture source path or data
     * @param srcInfo -
     * [KO] 원본 소스 설정 정보
     * [EN] Original source configuration information
     * @param idx -
     * [KO] 로더 목록 내 인덱스
     * [EN] Index within the loader list
     */
    constructor(src: string | string[], srcInfo: TSrcInfo, idx: number) {
        this.src = src;
        this.texture = null;
        this.loadEnd = false;
        this.loadSuccess = false;
        this.srcInfo = srcInfo;
        this.idx = idx;
    }
}

const DEFAULT_MAX_CONCURRENCY = 4;
const CONTEXT_SHARED_MAX_CONCURRENCY = 4;

interface SharedTextureQueue {
    activeCount: number;
    waiters: Array<() => void>;
}

const CONTEXT_TEXTURE_QUEUES = new WeakMap<RedGPUContext, SharedTextureQueue>();

const getSharedTextureQueue = (redGPUContext: RedGPUContext): SharedTextureQueue => {
    let queue = CONTEXT_TEXTURE_QUEUES.get(redGPUContext);
    if (!queue) {
        queue = {activeCount: 0, waiters: []};
        CONTEXT_TEXTURE_QUEUES.set(redGPUContext, queue);
    }
    return queue;
};

/**
 * [KO] 다수의 2D 비트맵 텍스처(`BitmapTexture`) 및 큐브 텍스처(`CubeTexture`)를 일괄 비동기 로드하고 진행률을 추적하는 로더 클래스입니다.
 * [EN] Loader class that asynchronously batch-loads multiple 2D bitmap textures (`BitmapTexture`) and cube textures (`CubeTexture`) and tracks loading progress.
 *
 * ### Example
 * ```typescript
 * const textureLoader = new TextureLoader(
 *     redGPUContext,
 *     ['assets/diffuse.png', 'assets/normal.png'],
 *     (loader) => {
 *         const diffuseTexture = loader.getTextureByIndex(0);
 *     },
 *     (progress) => {
 *         console.log(progress.percent);
 *     }
 * );
 * ```
 *
 * @category Loader
 */
export default class TextureLoader<TSrcInfo extends TextureLoaderSrcInput = TextureLoaderSrcInput> extends RedGPUObject {
    /**
     * [KO] 로드 대상 텍스처 데이터(`TextureLoaderData`) 목록
     * [EN] List of target texture data (`TextureLoaderData`)
     */
    textures: TextureLoaderData<TSrcInfo>[] = [];
    #loaded = 0;
    #nextIndex = 0;
    #activeCount = 0;
    #maxConcurrency = DEFAULT_MAX_CONCURRENCY;
    #isPumping = false;
    #isQueuedForSharedSlot = false;
    #sharedQueue: SharedTextureQueue;
    #srcInfoList;
    #callback;
    #progressCallback;
    #abortController: AbortController = new AbortController();
    #unlinkAbortSignal: (() => void) | null = null;

    /**
     * [KO] 새로운 TextureLoader 인스턴스를 생성하고 텍스처 목록 로딩을 시작합니다.
     * [EN] Creates a new TextureLoader instance and starts loading the texture list.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param srcInfoList -
     * [KO] 로드할 텍스처 소스 정보 배열 (기본값: `[]`)
     * [EN] Array of texture source information to load (default: `[]`)
     * @param callback -
     * [KO] 모든 텍스처 로딩이 완료되었을 때 호출되는 콜백 함수
     * [EN] Callback function invoked when all textures have finished loading
     * @param progressCallback -
     * [KO] 개별 텍스처 로딩 진행 시 호출되는 진행률 콜백 함수 (선택)
     * [EN] Progress callback function invoked as individual textures load (optional)
     * @param maxConcurrency -
     * [KO] 이 로더 인스턴스에서 동시에 로드할 최대 텍스처 수 (기본값: `4`, 동일 `RedGPUContext` 전역 상한과 함께 적용)
     * [EN] Maximum number of textures to load concurrently in this loader instance (default: `4`, also bounded by the per-`RedGPUContext` shared limit)
     * @param signal -
     * [KO] 배치 텍스처 로딩 취소를 위한 `AbortSignal` (선택)
     * [EN] Optional `AbortSignal` to cancel batch texture loading
     */
    constructor(
        redGPUContext: RedGPUContext,
        srcInfoList: TSrcInfo[] = [],
        callback: (result: TextureLoader<TSrcInfo>) => void,
        progressCallback?: (info: TextureLoaderProgressInfo) => void,
        maxConcurrency: number = DEFAULT_MAX_CONCURRENCY,
        signal?: AbortSignal
    ) {
        super(redGPUContext);
        this.#srcInfoList = srcInfoList;
        this.#callback = callback;
        this.#progressCallback = progressCallback;
        this.#maxConcurrency = Math.max(1, Math.floor(maxConcurrency) || DEFAULT_MAX_CONCURRENCY);
        this.#sharedQueue = getSharedTextureQueue(redGPUContext);
        this.#unlinkAbortSignal = linkAbortSignal(signal, this.#abortController);
        if (this.#abortController.signal.aborted) {
            this.#unlinkAbortSignal?.();
            this.#unlinkAbortSignal = null;
            return;
        }
        if (this.#srcInfoList.length) {
            this.textures = new Array(this.#srcInfoList.length);
            this.#checkProgress();
            this.#pumpQueue();
        } else {
            this.#reportCompletion();
        }
    }

    /**
     * [KO] 진행 중인 모든 텍스처 로딩을 취소하고 대기열 처리를 중단합니다.
     * [EN] Aborts all in-flight texture loading requests and stops processing the queue.
     */
    abort(): void {
        if (!this.#abortController.signal.aborted) {
            this.#abortController.abort();
        }
        this.#unlinkAbortSignal?.();
        this.#unlinkAbortSignal = null;
    }

    /**
     * [KO] 지정된 인덱스에 해당하는 로드된 텍스처 인스턴스를 반환합니다.
     * [EN] Returns the loaded texture instance corresponding to the specified index.
     *
     * @param index -
     * [KO] 조회할 텍스처 인덱스
     * [EN] Texture index to retrieve
     * @returns
     * [KO] 텍스처 인스턴스 (`BitmapTexture`, `CubeTexture`, 로딩 전/실패 시 `null`, 또는 인덱스 범위 초과 시 `undefined`)
     * [EN] Texture instance (`BitmapTexture`, `CubeTexture`, `null` before loading completes or on failure, or `undefined` if index is out of range)
     */
    getTextureByIndex(index: number) {
        if (this.textures[index]) return this.textures[index].texture;
    }

    #wakeSharedWaiters(): void {
        const sharedQueue = this.#sharedQueue;
        if (this.redGPUContext?.destroyed) {
            sharedQueue.waiters.length = 0;
            return;
        }
        while (
            sharedQueue.activeCount < CONTEXT_SHARED_MAX_CONCURRENCY &&
            sharedQueue.waiters.length > 0
            ) {
            const nextWake = sharedQueue.waiters.shift();
            nextWake?.();
        }
    }

    #pumpQueue(): void {
        if (this.#isPumping || this.#abortController.signal.aborted) return;
        this.#isPumping = true;
        try {
            const total = this.#srcInfoList.length;
            const sharedQueue = this.#sharedQueue;
            while (
                this.#activeCount < this.#maxConcurrency &&
                sharedQueue.activeCount < CONTEXT_SHARED_MAX_CONCURRENCY &&
                this.#nextIndex < total &&
                !this.redGPUContext?.destroyed &&
                !this.#abortController.signal.aborted
                ) {
                const index = this.#nextIndex++;
                this.#activeCount++;
                sharedQueue.activeCount++;
                this.#loadTexture(this.#srcInfoList[index], index);
            }
            if (
                this.#nextIndex < total &&
                this.#activeCount < this.#maxConcurrency &&
                !this.#isQueuedForSharedSlot &&
                !this.redGPUContext?.destroyed &&
                !this.#abortController.signal.aborted
            ) {
                this.#isQueuedForSharedSlot = true;
                sharedQueue.waiters.push(() => {
                    this.#isQueuedForSharedSlot = false;
                    if (!this.#abortController.signal.aborted) {
                        this.#pumpQueue();
                    }
                });
            }
        } finally {
            this.#isPumping = false;
        }
    }

    #loadTexture(srcInfo: TSrcInfo, index: number): void {
        const {redGPUContext} = this;
        const srcObj = isTextureLoaderSrcInfo(srcInfo) ? srcInfo : null;
        const srcTarget: string | string[] = srcObj ? srcObj.src : (typeof srcInfo === 'string' || Array.isArray(srcInfo) ? srcInfo : '');
        const isCube = Array.isArray(srcTarget);
        const targetTexture = new TextureLoaderData<TSrcInfo>(srcTarget, srcInfo, index);
        this.textures[index] = targetTexture;

        let settled = false;
        const onSettled = (success: boolean) => {
            if (settled) return;
            settled = true;
            this.#abortController.signal.removeEventListener('abort', onAbortHandler);
            this.#activeCount = Math.max(0, this.#activeCount - 1);
            this.#sharedQueue.activeCount = Math.max(0, this.#sharedQueue.activeCount - 1);
            targetTexture.loadSuccess = success;
            targetTexture.loadEnd = true;
            if (this.redGPUContext?.destroyed) {
                this.#sharedQueue.waiters.length = 0;
                return;
            }
            if (this.#abortController.signal.aborted) {
                this.#wakeSharedWaiters();
                return;
            }
            this.#checkCompletion();
            if (this.#nextIndex < this.#srcInfoList.length) {
                this.#pumpQueue();
            }
            this.#wakeSharedWaiters();
        };
        const onAbortHandler = () => onSettled(false);
        this.#abortController.signal.addEventListener('abort', onAbortHandler, {once: true});
        const onLoadHandler = () => onSettled(true);
        const onErrorHandler = () => onSettled(false);

        try {
            if (!isCube) {
                targetTexture.texture = new BitmapTexture(redGPUContext, {
                    src: srcTarget,
                    cacheKey: srcObj?.cacheKey,
                    mimeType: srcObj?.mimeType
                }, {
                    useMipMap: srcObj?.useMipmap,
                    onLoad: onLoadHandler,
                    onError: onErrorHandler,
                    format: srcObj?.format,
                    usePremultiplyAlpha: false,
                    signal: this.#abortController.signal
                });
            } else {
                const cubeSrc = srcObj?.cacheKey ? {srcList: srcTarget, cacheKey: srcObj.cacheKey} : srcTarget;
                targetTexture.texture = new CubeTexture(redGPUContext, cubeSrc, {
                    useMipMap: srcObj?.useMipmap,
                    onLoad: onLoadHandler,
                    onError: onErrorHandler,
                    format: srcObj?.format,
                    signal: this.#abortController.signal
                });
            }
        } catch {
            onSettled(false);
        }
    }

    #checkProgress() {
        const total = this.#srcInfoList.length;
        const loaded = this.#loaded;
        if (this.#progressCallback) this.#progressCallback.call(this, {
            total,
            loaded,
            percent: Math.min(100, parseFloat(((loaded / total) * 100).toFixed(2)))
        });
    }

    #checkCompletion() {
        this.#loaded++;
        this.#checkProgress();
        if (this.#loaded === this.#srcInfoList.length) {
            this.#reportCompletion();
        }
    }

    #reportCompletion() {
        this.#unlinkAbortSignal?.();
        this.#unlinkAbortSignal = null;
        requestAnimationFrame(() => {
            if (this.redGPUContext?.destroyed || this.#abortController.signal.aborted) return;
            if (typeof this.#callback === 'function') this.#callback.call(this, this);
        });
    }
}
Object.freeze(TextureLoaderData);
Object.freeze(TextureLoader);
