import RedGPUContext from "../../../context/RedGPUContext";
import getAbsoluteURL from "../../../utils/file/getAbsoluteURL";
import calculateTextureByteSize from "../../../utils/texture/calculateTextureByteSize";
import ManagementResourceBase from "../../core/ManagementResourceBase";
import ResourceStateHDRTexture from "../../core/resourceManager/resourceState/texture/ResourceStateHDRTexture";
import HDRLoader, {HDRRawRGBEData} from "./HDRLoader";
import {rgbeToFloat16Linear} from "./tone/rgbeToFloat16Linear";
import {isAbortError, linkAbortSignal, throwIfAborted} from "../../../utils/abort/abortUtils";

const MANAGED_STATE_KEY = 'managedHDRTextureState'
/**
 * [KO] HDR 텍스처 소스 정보 타입입니다. 이미지 URL 문자열이거나 src와 cacheKey를 가진 객체일 수 있습니다.
 * [EN] HDR texture source information type. Can be an image URL string or an object with src and cacheKey.
 */
export type HDRSrcInfo = string | { src: string, cacheKey: string }

/**
 * [KO] `HDRTexture` 생성자 옵션 인터페이스입니다.
 * [EN] Options interface for the `HDRTexture` constructor.
 * @category Texture
 */
export interface HDRTextureOptions {
    /**
     * [KO] 로드 완료 콜백
     * [EN] Load completion callback
     */
    onLoad?: (textureInstance?: HDRTexture) => void;
    /**
     * [KO] 에러 콜백
     * [EN] Error callback
     */
    onError?: (error: Error) => void;
    /**
     * [KO] 비동기 HDR 텍스처 로딩 취소를 위한 `AbortSignal` (선택)
     * [EN] Optional `AbortSignal` to cancel asynchronous HDR texture loading
     */
    signal?: AbortSignal;
}

/**
 * [KO] Radiance HDR(.hdr) 파일을 사용하는 2D 텍스처 클래스입니다.
 * [EN] 2D texture class that uses Radiance HDR (.hdr) files.
 *
 * [KO] .hdr 파일을 로드하여 rgba16float 포맷의 2D GPUTexture를 생성합니다. 라이트맵, 투영 텍스처 또는 IBL의 원천 데이터로 사용됩니다.
 * [EN] Loads .hdr files to create a 2D GPUTexture in rgba16float format. Used as source data for lightmaps, projected textures, or IBL.
 *
 * ### Example
 * ```typescript
 * const texture = new RedGPU.Resource.HDRTexture(redGPUContext, 'path/to/image.hdr');
 * ```
 * @category Texture
 */
class HDRTexture extends ManagementResourceBase<ResourceStateHDRTexture> {
    #gpuTexture: GPUTexture | null = null
    #src: string = ''
    #videoMemorySize: number = 0
    #hdrLoader: HDRLoader = new HDRLoader()
    #format: GPUTextureFormat = 'rgba16float'
    #onLoad?: (textureInstance?: HDRTexture) => void;
    #onError?: (error: Error) => void;
    #width: number = 0;
    #height: number = 0;
    #abortController: AbortController | null = null;
    #unlinkAbortSignal: (() => void) | null = null;
    #externalSignal?: AbortSignal;

    /**
     * [KO] HDRTexture 인스턴스를 생성합니다.
     * [EN] Creates an HDRTexture instance.
     *
     * ### Example
     * ```typescript
     * const texture = new RedGPU.Resource.HDRTexture(redGPUContext, 'assets/hdr/sky.hdr', {
     *     onLoad: (v) => {
     *         console.log('Loaded:', v);
     *     }
     * });
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param src -
     * [KO] HDR 파일 경로 또는 정보
     * [EN] HDR file path or information
     * @param options -
     * [KO] 로드 완료 및 에러 콜백 옵션
     * [EN] Options for load completion and error callbacks
     */
    constructor(
        redGPUContext: RedGPUContext,
        src: HDRSrcInfo,
        options?: HDRTextureOptions
    ) {
        super(redGPUContext, MANAGED_STATE_KEY);
        const {onLoad, onError, signal} = options || {};
        this.#onLoad = onLoad
        this.#onError = onError
        this.#externalSignal = signal;

        if (src) {
            const parsedSrc = this.#getParsedSrc(src)
            this.#validateHDRFormat(parsedSrc);
            this.#src = parsedSrc;
            this.cacheKey = this.#getCacheKey(src)
            const {table} = this.targetResourceManagedState
            const target = table.get(this.cacheKey)
            if (target) {
                const targetTexture = target.texture
                this.#onLoad?.(targetTexture)
                return targetTexture
            } else {
                this.src = src;
                this.#registerResource()
            }
        }
    }

    /**
     * [KO] 텍스처 가로 크기를 반환합니다.
     * [EN] Returns the texture width.
     *
     * @returns
     * [KO] 가로 크기 (픽셀)
     * [EN] Width in pixels
     */
    get width(): number {
        return this.#width;
    }

    /**
     * [KO] 텍스처 세로 크기를 반환합니다.
     * [EN] Returns the texture height.
     *
     * @returns
     * [KO] 세로 크기 (픽셀)
     * [EN] Height in pixels
     */
    get height(): number {
        return this.#height;
    }

    /**
     * [KO] 비디오 메모리 사용량(byte)을 반환합니다.
     * [EN] Returns the video memory usage in bytes.
     *
     * @returns
     * [KO] 비디오 메모리 사용량 (Bytes)
     * [EN] Video memory usage in bytes
     */
    get videoMemorySize(): number {
        return this.#videoMemorySize;
    }

    /**
     * [KO] GPUTexture 객체를 반환합니다.
     * [EN] Returns the GPUTexture object.
     *
     * @returns
     * [KO] GPUTexture 인스턴스
     * [EN] GPUTexture instance
     */
    get gpuTexture(): GPUTexture | null {
        return this.#gpuTexture;
    }

    /**
     * [KO] 텍스처 소스 경로를 반환합니다.
     * [EN] Returns the texture source path.
     *
     * @returns
     * [KO] 소스 경로
     * [EN] Source path
     */
    get src(): string {
        return this.#src;
    }

    /**
     * [KO] 텍스처 소스 경로 설정 및 로드를 시작합니다.
     * [EN] Sets the texture source path and starts loading.
     *
     * @param value -
     * [KO] 설정할 소스 정보
     * [EN] Source info to set
     */
    set src(value: HDRSrcInfo) {
        const newSrc = this.#getParsedSrc(value)
        this.#validateHDRFormat(newSrc);
        this.#src = newSrc;
        this.cacheKey = this.#getCacheKey(value);
        if (this.#src) this.#loadHDRTexture(this.#src);
    }

    /**
     * [KO] 리소스를 파괴합니다.
     * [EN] Destroys the texture resource.
     */
    destroy() {
        this.#abortController?.abort();
        this.#abortController = null;
        this.#unlinkAbortSignal?.();
        this.#unlinkAbortSignal = null;
        const temp = this.#gpuTexture;
        this.#setGpuTexture(null);
        this.notifyUpdate(true);
        this.#unregisterResource();
        this.#src = '';
        this.cacheKey = '';
        if (temp) {
            this.redGPUContext.commandEncoderManager.addDeferredDestroy(temp);
        }
    }

    #getCacheKey(srcInfo?: HDRSrcInfo): string {
        let result;
        if (!srcInfo) {
            result = this.uuid;
        } else if (typeof srcInfo === 'string') {
            result = getAbsoluteURL(window.location.href, srcInfo);
        } else {
            result = srcInfo.cacheKey || getAbsoluteURL(window.location.href, srcInfo.src);
        }
        return `HDRTexture_${result}`;
    }

    #getParsedSrc(srcInfo?: HDRSrcInfo): string {
        return typeof srcInfo === 'string' ? srcInfo : (srcInfo?.src ?? '');
    }

    #validateHDRFormat(src: string): void {
        if (!src || typeof src !== 'string') throw new Error('HDR 파일 경로가 필요합니다');
        const cleanSrc = src.split('?')[0].split('#')[0].toLowerCase();
        if (!cleanSrc.endsWith('.hdr')) throw new Error(`지원되지 않는 형식입니다. .hdr 형식만 지원됩니다. 입력된 파일: ${src}`);
    }

    async #loadHDRTexture(src: string) {
        this.#abortController?.abort();
        this.#unlinkAbortSignal?.();
        const abortController = new AbortController();
        this.#abortController = abortController;
        this.#unlinkAbortSignal = linkAbortSignal(this.#externalSignal, abortController);
        const {signal} = abortController;

        try {
            if (this.redGPUContext?.destroyed) return;
            throwIfAborted(signal);
            const hdrRawData = await this.#hdrLoader.loadHDRRawRGBE(src, signal);
            if (this.redGPUContext?.destroyed || signal.aborted) {
                throwIfAborted(signal);
                return;
            }
            this.#width = hdrRawData.width;
            this.#height = hdrRawData.height;
            await this.#createGPUTexture(hdrRawData, signal);
            if (this.redGPUContext?.destroyed || signal.aborted) {
                throwIfAborted(signal);
                return;
            }
            this.#onLoad?.(this);
            this.notifyUpdate();
        } catch (error) {
            if (this.redGPUContext?.destroyed) return;
            if (isAbortError(error) || signal.aborted) {
                if (this.#externalSignal?.aborted && this.#abortController === abortController) {
                    this.#onError?.(error instanceof Error ? error : new Error(String(error)));
                }
                return;
            }
            console.error('HDR loading error:', error);
            this.#onError?.(error instanceof Error ? error : new Error(String(error)));
        } finally {
            if (this.#abortController === abortController) {
                this.#unlinkAbortSignal?.();
                this.#unlinkAbortSignal = null;
            }
        }
    }

    async #createGPUTexture(hdrRawData: HDRRawRGBEData, signal?: AbortSignal) {
        if (this.redGPUContext?.destroyed || signal?.aborted) return;
        const {resourceManager} = this.redGPUContext;
        const oldTexture = this.#gpuTexture;

        const textureDescriptor: GPUTextureDescriptor = {
            size: [this.#width, this.#height, 1],
            format: this.#format,
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
            label: `HDRTexture_2D_${this.#src}`
        };

        const newGPUTexture = resourceManager.createManagedTexture(textureDescriptor);

        await rgbeToFloat16Linear(
            this.redGPUContext,
            hdrRawData.data,
            {
                width: this.#width,
                height: this.#height,
                targetTexture: newGPUTexture
            }
        );

        if (this.redGPUContext?.destroyed || signal?.aborted) {
            try {
                newGPUTexture?.destroy();
            } catch {
            }
            return;
        }

        this.#setGpuTexture(newGPUTexture);

        if (oldTexture) {
            this.redGPUContext.commandEncoderManager.addDeferredDestroy(oldTexture);
        }
    }

    #setGpuTexture(value: GPUTexture | null) {
        this.targetResourceManagedState.videoMemory -= this.#videoMemorySize;
        this.#gpuTexture = value;
        this.#videoMemorySize = value ? calculateTextureByteSize(value) : 0;
        this.targetResourceManagedState.videoMemory += this.#videoMemorySize;
        this.notifyUpdate();
    }

    #registerResource() {
        this.redGPUContext.resourceManager.registerManagementResource(this, new ResourceStateHDRTexture(this));
    }

    #unregisterResource() {
        this.redGPUContext.resourceManager.unregisterManagementResource(this);
    }
}

Object.freeze(HDRTexture)
export default HDRTexture