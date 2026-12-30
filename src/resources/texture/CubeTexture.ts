import RedGPUContext from "../../context/RedGPUContext";
import calculateTextureByteSize from "../../utils/texture/calculateTextureByteSize";
import getMipLevelCount from "../../utils/texture/getMipLevelCount";
import getPreferredSrgbFormat from "../../utils/texture/getPreferredSrgbFormat";
import loadImageToImageBitmap from "../../utils/texture/textureParser/imageBitmap/loadImageToImageBitmap";
import imageBitmapToGPUTexture from "../../utils/texture/textureParser/imageBitmap/imageBitmapToGPUTexture";
import ManagementResourceBase from "../core/ManagementResourceBase";
import ResourceStateCubeTexture from "../core/resourceManager/resourceState/texture/ResourceStateCubeTexture";
import {isAbortError, linkAbortSignal, throwIfAborted} from "../../utils/abort/abortUtils";

const MANAGED_STATE_KEY = 'managedCubeTextureState'
/**
 * [KO] 큐브 텍스처 소스 정보 타입입니다. 6개의 이미지 URL 배열이거나 `srcList`와 `cacheKey`를 포함하는 객체입니다.
 * [EN] Cube texture source information type. Can be an array of 6 image URLs or an object containing `srcList` and `cacheKey`.
 *
 * @category Texture
 */
export type CubeSrcInfo = string[] | { srcList: string[], cacheKey: string }

/**
 * [KO] `CubeTexture` 생성자 옵션 인터페이스입니다.
 * [EN] Options interface for the `CubeTexture` constructor.
 * @category Texture
 */
export interface CubeTextureOptions {
    /**
     * [KO] 밉맵 생성 여부 (기본값: `true`)
     * [EN] Whether to generate mipmaps (default: `true`)
     */
    useMipMap?: boolean;
    /**
     * [KO] 로드 완료 콜백
     * [EN] Load completion callback
     */
    onLoad?: (cubeTextureInstance?: CubeTexture) => void;
    /**
     * [KO] 로드 실패 콜백
     * [EN] Load error callback
     */
    onError?: (error: Error) => void;
    /**
     * [KO] GPU 텍스처 픽셀 포맷 (기본값: 선호 캔버스 포맷의 `-srgb`)
     * [EN] GPU texture pixel format (default: preferred canvas format with `-srgb`)
     */
    format?: GPUTextureFormat;
    /**
     * [KO] 비동기 큐브 텍스처 로딩 취소를 위한 `AbortSignal` (선택)
     * [EN] Optional `AbortSignal` to cancel asynchronous cube texture loading
     */
    signal?: AbortSignal;
}

/**
 * [KO] 6면(+X, -X, +Y, -Y, +Z, -Z) 이미지를 로드하여 GPU 큐브맵(`cube`) 텍스처로 관리하는 클래스입니다.
 * [EN] Class that loads 6 face (+X, -X, +Y, -Y, +Z, -Z) images and manages them as a GPU cubemap (`cube`) texture.
 *
 * ### Example
 * ```typescript
 * const texture = new RedGPU.Resource.CubeTexture(redGPUContext, [
 *     'right.png', 'left.png',
 *     'top.png', 'bottom.png',
 *     'front.png', 'back.png'
 * ]);
 * ```
 *
 * @see [SkyBox basic example](/RedGPU/examples/3d/skybox/skybox/)
 * @see [SkyBox transition example](/RedGPU/examples/3d/skybox/transition/skyboxTransition/)
 * @category Texture
 */
class CubeTexture extends ManagementResourceBase<ResourceStateCubeTexture> {
    /**
     * [KO] 큐브 텍스처의 기본 `GPUTextureViewDescriptor` 설정입니다.
     * [EN] Default `GPUTextureViewDescriptor` configuration for cube textures.
     */
    static defaultViewDescriptor: GPUTextureViewDescriptor = {
        dimension: 'cube',
        aspect: 'all',
        baseMipLevel: 0,
        mipLevelCount: 1,
        baseArrayLayer: 0,
        arrayLayerCount: 6,
    }
    #gpuTexture: GPUTexture | null = null
    #srcList: string[]
    #mipLevelCount: number = 0
    #useMipmap: boolean
    #videoMemorySize: number = 0
    #format: GPUTextureFormat
    #onLoad?: (cubeTextureInstance?: CubeTexture) => void;
    #onError?: (error: Error) => void;
    #abortController: AbortController | null = null;
    #unlinkAbortSignal: (() => void) | null = null;
    #externalSignal?: AbortSignal;

    /**
     * [KO] `CubeTexture` 인스턴스 식별자입니다. 번들러 난독화 환경에서도 안전하게 타입을 판별합니다.
     * [EN] Type guard flag for `CubeTexture` instances, safe under bundler class-name minification.
     */
    get isCubeTexture(): boolean {
        return true;
    }

    /**
     * [KO] CubeTexture 인스턴스를 생성합니다. 동일한 `cacheKey`가 이미 존재할 경우 기존 캐시된 인스턴스를 반환합니다.
     * [EN] Creates a CubeTexture instance. Returns the existing cached instance if the same `cacheKey` already exists.
     *
     * ### Example
     * ```typescript
     * const cubeTexture = new RedGPU.Resource.CubeTexture(
     *     redGPUContext,
     *     ['px.png', 'nx.png', 'py.png', 'ny.png', 'pz.png', 'nz.png'],
     *     {
     *         useMipMap: true,
     *         onLoad: (loadedTexture) => {
     *             console.log('CubeTexture loaded:', loadedTexture);
     *         }
     *     }
     * );
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param srcList -
     * [KO] 6면 큐브 텍스처 소스 정보 (URL 배열 또는 캐시 키 포함 객체)
     * [EN] 6-face cube texture source information (array of URLs or object with cache key)
     * @param options -
     * [KO] 밉맵, 콜백, 포맷, `AbortSignal` 설정 옵션
     * [EN] Options for mipmaps, callbacks, format, and `AbortSignal`
     */
    constructor(
        redGPUContext: RedGPUContext,
        srcList: CubeSrcInfo,
        options?: CubeTextureOptions
    ) {
        super(redGPUContext, MANAGED_STATE_KEY);
        const {
            useMipMap = true,
            onLoad,
            onError,
            format,
            signal
        } = options || {};
        this.#externalSignal = signal;
        this.#onLoad = onLoad
        this.#onError = onError
        this.#useMipmap = useMipMap
        this.#format = format || getPreferredSrgbFormat()
        this.#srcList = this.#getParsedSrc(srcList);
        this.cacheKey = this.#getCacheKey(srcList);
        const {table} = this.targetResourceManagedState
        if (srcList) {
            const target = table.get(this.cacheKey)
            if (target && target.texture instanceof CubeTexture) {
                const targetTexture = target.texture
                this.#onLoad?.(targetTexture)
                return targetTexture
            } else {
                this.srcList = srcList;
                this.#registerResource()
            }
        }
    }

    /**
     * [KO] 현재 밉맵 레벨 개수가 반영된 `GPUTextureViewDescriptor` 객체를 반환합니다.
     * [EN] Returns the `GPUTextureViewDescriptor` object reflecting the current mipmap level count.
     *
     * @returns
     * [KO] `GPUTextureViewDescriptor` 객체
     * [EN] `GPUTextureViewDescriptor` object
     */
    get viewDescriptor() {
        return {
            ...CubeTexture.defaultViewDescriptor,
            mipLevelCount: this.#mipLevelCount
        }
    }

    /**
     * [KO] 텍스처가 점유 중인 비디오 메모리 크기(Byte)를 반환합니다.
     * [EN] Returns the video memory size in bytes occupied by the texture.
     *
     * @returns
     * [KO] 비디오 메모리 사용량 (Byte)
     * [EN] Video memory usage in bytes
     */
    get videoMemorySize(): number {
        return this.#videoMemorySize;
    }

    /**
     * [KO] 생성된 `GPUTexture` 인스턴스를 반환합니다.
     * [EN] Returns the created `GPUTexture` instance.
     *
     * @returns
     * [KO] `GPUTexture` 인스턴스
     * [EN] `GPUTexture` instance
     */
    get gpuTexture(): GPUTexture | null {
        return this.#gpuTexture;
    }

    /**
     * [KO] 생성된 밉맵 레벨 개수를 반환합니다.
     * [EN] Returns the number of generated mipmap levels.
     *
     * @returns
     * [KO] 밉맵 레벨 개수
     * [EN] Number of mipmap levels
     */
    get mipLevelCount(): number {
        return this.#mipLevelCount;
    }

    /**
     * [KO] 6면 이미지 소스 경로 배열을 반환하거나 설정합니다. 값을 변경하면 큐브 텍스처를 비동기로 다시 로드합니다.
     * [EN] Gets or sets the array of 6-face image source paths. Changing this value reloads the cube texture asynchronously.
     *
     * @returns
     * [KO] 이미지 소스 경로 배열 (`string[]`)
     * [EN] Array of image source paths (`string[]`)
     */
    get srcList(): string[] {
        return this.#srcList;
    }

    set srcList(value: CubeSrcInfo) {
        this.#srcList = this.#getParsedSrc(value);
        this.cacheKey = this.#getCacheKey(value);
        if (this.#srcList?.length) this.#loadBitmapTexture(this.#srcList);
    }

    /**
     * [KO] 밉맵 사용 여부를 반환하거나 설정합니다. 값을 변경하면 텍스처를 재생성합니다.
     * [EN] Gets or sets whether mipmaps are used. Changing this value recreates the texture.
     *
     * @returns
     * [KO] 밉맵 사용 여부
     * [EN] Whether mipmaps are used
     */
    get useMipmap(): boolean {
        return this.#useMipmap;
    }

    set useMipmap(value: boolean) {
        if (this.#useMipmap === value) return;
        this.#useMipmap = value;
        if (this.#srcList) this.#loadBitmapTexture(this.#srcList);
    }

    /**
     * [KO] 텍스처 GPU 리소스를 해제하고 리소스 매니저 등록을 취소합니다.
     * [EN] Releases the texture GPU resource and unregisters it from the resource manager.
     */
    destroy() {
        this.#abortController?.abort();
        this.#abortController = null;
        this.#unlinkAbortSignal?.();
        this.#unlinkAbortSignal = null;
        const temp = this.#gpuTexture
        this.#setGpuTexture(null);
        this.notifyUpdate(true)
        this.#unregisterResource()
        this.#srcList.length = 0
        this.cacheKey = ''
        if (temp) {
            this.redGPUContext.commandEncoderManager.addDeferredDestroy(temp)
        }
    }

    /**
     * [KO] 외부에서 생성된 `GPUTexture` 객체를 직접 주입하여 설정합니다.
     * [EN] Directly injects and sets an externally created `GPUTexture` object.
     *
     * @param gpuTexture -
     * [KO] 설정할 `GPUTexture` 객체
     * [EN] `GPUTexture` object to set
     * @param cacheKey -
     * [KO] 캐시 키 (생략 시 UUID 기반 키 사용)
     * [EN] Cache key (uses UUID-based key if omitted)
     * @param useMipmap -
     * [KO] 밉맵 사용 여부 (기본값: `true`)
     * [EN] Whether to use mipmaps (default: `true`)
     */
    setGPUTextureDirectly(
        gpuTexture: GPUTexture,
        cacheKey?: string,
        useMipmap: boolean = true
    ): void {
        if (this.#gpuTexture) {
            this.redGPUContext.commandEncoderManager.addDeferredDestroy(this.#gpuTexture);
            this.targetResourceManagedState.videoMemory -= this.#videoMemorySize;
        }
        this.#gpuTexture = gpuTexture;
        this.#useMipmap = useMipmap
        this.#mipLevelCount = gpuTexture.mipLevelCount;
        this.cacheKey = cacheKey || `direct_${this.uuid}`;
        this.#videoMemorySize = calculateTextureByteSize(gpuTexture);
        this.targetResourceManagedState.videoMemory += this.#videoMemorySize;
        this.notifyUpdate();
    }

    #getCacheKey(srcInfo?: CubeSrcInfo): string {
        if (!srcInfo) return this.uuid;
        if (srcInfo instanceof Array) {
            if (!srcInfo.length) return this.uuid
            return srcInfo.toString();
        } else {
            return srcInfo.cacheKey || srcInfo.srcList.toString();
        }
    }

    #getParsedSrc(srcInfo?: CubeSrcInfo): string[] {
        return srcInfo instanceof Array ? srcInfo : (srcInfo?.srcList ?? [])
    }

    #setGpuTexture(value: GPUTexture | null) {
        this.#gpuTexture = value;
        this.notifyUpdate();
    }

    #registerResource() {
        this.redGPUContext.resourceManager.registerManagementResource(this, new ResourceStateCubeTexture(this));
    }

    #unregisterResource() {
        this.redGPUContext.resourceManager.unregisterManagementResource(this);
    }

    #createGPUTextureFromImageBitmaps(imgBitmaps: ImageBitmap[]) {
        const {gpuDevice, resourceManager} = this.redGPUContext
        const {mipmapGenerator} = resourceManager
        if (this.#gpuTexture) {
            this.redGPUContext.commandEncoderManager.addDeferredDestroy(this.#gpuTexture)
            this.#gpuTexture = null
        }
        this.#mipLevelCount = 1;
        {
            const firstImgBitmap = imgBitmaps[0]
            const {width: W, height: H} = firstImgBitmap
            const depthOrArrayLayers = 6
            const textureDescriptor: GPUTextureDescriptor = {
                size: [W, H, depthOrArrayLayers],
                format: this.#format,
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC,
                label: `cubeTexture_${this.#srcList?.toString() || this.uuid}`
            };
            if (this.#useMipmap) {
                this.#mipLevelCount = getMipLevelCount(W, H);
                textureDescriptor.mipLevelCount = this.#mipLevelCount
                textureDescriptor.usage |= GPUTextureUsage.RENDER_ATTACHMENT;
            }
            const newGPUTexture = this.redGPUContext.resourceManager.trackExistingTexture(
                imageBitmapToGPUTexture(gpuDevice, imgBitmaps, textureDescriptor)
            )
            this.targetResourceManagedState.videoMemory -= this.#videoMemorySize
            this.#videoMemorySize = calculateTextureByteSize(newGPUTexture)
            this.targetResourceManagedState.videoMemory += this.#videoMemorySize
            if (this.#useMipmap) mipmapGenerator.generateMipmap(newGPUTexture, textureDescriptor)
            this.#setGpuTexture(newGPUTexture)

            imgBitmaps.forEach(bitmap => {
                try {
                    bitmap?.close();
                } catch (e) {
                }
            });
        }
    }

    async #loadBitmapTexture(srcList: string[]) {
        this.#abortController?.abort();
        this.#unlinkAbortSignal?.();
        const abortController = new AbortController();
        this.#abortController = abortController;
        this.#unlinkAbortSignal = linkAbortSignal(this.#externalSignal, abortController);
        const {signal} = abortController;

        try {
            if (this.redGPUContext?.destroyed) return;
            throwIfAborted(signal);
            const imgBitmaps = await loadAndCreateBitmapImages(srcList, signal);
            if (this.redGPUContext?.destroyed || signal.aborted) {
                imgBitmaps.forEach(bitmap => {
                    try {
                        bitmap?.close();
                    } catch {
                    }
                });
                throwIfAborted(signal);
                return;
            }
            this.#createGPUTextureFromImageBitmaps(imgBitmaps)
            this.#onLoad?.(this)
        } catch (error) {
            if (this.redGPUContext?.destroyed) return;
            if (isAbortError(error) || signal.aborted) {
                if (this.#externalSignal?.aborted && this.#abortController === abortController) {
                    this.#onError?.(error instanceof Error ? error : new Error(String(error)));
                }
                return;
            }
            console.error(error);
            this.#onError?.(error instanceof Error ? error : new Error(String(error)))
        } finally {
            if (this.#abortController === abortController) {
                this.#unlinkAbortSignal?.();
                this.#unlinkAbortSignal = null;
            }
        }
    }
}

Object.freeze(CubeTexture)
export default CubeTexture

/**
 * [KO] 이미지 경로 배열로부터 `ImageBitmap` 배열을 비동기로 로드합니다.
 * [EN] Asynchronously loads an array of `ImageBitmap` objects from an array of image paths.
 *
 * @param srcList -
 * [KO] 이미지 경로 배열
 * [EN] Array of image paths
 * @param signal -
 * [KO] 비동기 요청 취소를 위한 `AbortSignal` (선택)
 * [EN] Optional `AbortSignal` to cancel the asynchronous requests
 * @returns
 * [KO] `ImageBitmap` 배열을 담은 `Promise<ImageBitmap[]>`
 * [EN] `Promise<ImageBitmap[]>` containing an array of `ImageBitmap` objects
 */
async function loadAndCreateBitmapImages(srcList: string[], signal?: AbortSignal): Promise<ImageBitmap[]> {
    const loaded: ImageBitmap[] = [];
    try {
        const promises = srcList.map(src =>
            loadImageToImageBitmap(src, 'none', 'premultiply', signal).then(bitmap => {
                loaded.push(bitmap);
                return bitmap;
            })
        );
        return await Promise.all(promises);
    } catch (error) {
        loaded.forEach(bitmap => {
            try {
                bitmap?.close();
            } catch {
            }
        });
        throw error;
    }
}