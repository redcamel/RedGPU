import {COMMAND_ENCODER_TYPE} from "../../commandEncoderManager/COMMAND_ENCODER_TYPE";
import RedGPUContext from "../../context/RedGPUContext";
import consoleAndThrowError from "../../utils/consoleAndThrowError";
import getMipLevelCount from "../../utils/texture/getMipLevelCount";
import ResourceStateBitmapTexture from "../core/resourceManager/resourceState/texture/ResourceStateBitmapTexture";
import ADirectTexture from "./core/ADirectTexture";

const MANAGED_STATE_KEY = 'managedBitmapTextureState';
const HAVE_CURRENT_DATA = 2;

/**
 * [KO] `VideoTexture` 생성자에 전달할 수 있는 입력 소스 타입입니다.
 * [EN] Input source types accepted by the `VideoTexture` constructor.
 * @category Texture
 */
export type VideoTextureSource = HTMLVideoElement | MediaStream | string;

/**
 * [KO] `VideoTexture` 생성자 옵션 인터페이스입니다.
 * [EN] Options interface for the `VideoTexture` constructor.
 * @category Texture
 */
export interface VideoTextureOptions {
    /**
     * [KO] 밉맵 자동 생성 여부 (기본값: `false`)
     * [EN] Whether to automatically generate mipmaps after each frame upload (default: `false`)
     */
    useMipmap?: boolean;
    /**
     * [KO] GPU 텍스처 포맷 (기본값: `'rgba8unorm'`)
     * [EN] GPU texture format (default: `'rgba8unorm'`)
     */
    format?: GPUTextureFormat;
    /**
     * [KO] 새 비디오 프레임 도착 시 자동 GPU 업로드 여부 (`requestVideoFrameCallback` 사용, 기본값: `true`)
     * [EN] Whether to automatically upload GPU texture when a new video frame arrives via `requestVideoFrameCallback` (default: `true`)
     */
    autoUpdate?: boolean;
    /**
     * [KO] 텍스처 상하 반전 여부 (기본값: `false`)
     * [EN] Whether to flip the texture vertically (default: `false`)
     */
    flipY?: boolean;
    /**
     * [KO] 디버그용 레이블 (선택)
     * [EN] Optional debug label
     */
    label?: string;
}

/**
 * [KO] `<video>` 요소 또는 `MediaStream`(웹캠)을 새 프레임 도착 시에만 GPU 텍스처로 업로드하는 실시간 비디오 텍스처 클래스입니다.
 * [EN] Real-time video texture class that uploads an `HTMLVideoElement` or `MediaStream` (webcam) to a GPU texture only when a new frame arrives.
 *
 * [KO] `ADirectTexture`를 상속하므로 `BitmapMaterial`, `PBRMaterial`, `ShaderMaterial`의 텍스처 슬롯에 직접 바인딩할 수 있습니다.
 * [EN] Extends `ADirectTexture`, allowing direct binding to texture slots of `BitmapMaterial`, `PBRMaterial`, and `ShaderMaterial`.
 *
 * ### Example
 * ```typescript
 * const videoTexture = new RedGPU.Resource.VideoTexture(redGPUContext, videoElement, {
 *     useMipmap: false,
 *     autoUpdate: true,
 * });
 * const material = new RedGPU.Material.BitmapMaterial(redGPUContext, videoTexture);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/texture/videoTexture/"></iframe>
 *
 * @see [VideoTexture example](/RedGPU/examples/3d/texture/videoTexture/)
 * @category Texture
 */
class VideoTexture extends ADirectTexture {
    #video: HTMLVideoElement | null;
    #ownsVideo: boolean = false;
    #width: number = 1;
    #height: number = 1;
    #targetFormat: GPUTextureFormat;
    #useMipmap: boolean = false;
    #autoUpdate: boolean = true;
    #flipY: boolean = false;
    #label: string = '';
    #textureDescriptor: GPUTextureDescriptor | null = null;
    #rvfcHandle: number | null = null;
    #lastVideoTime: number = -1;
    #frameCount: number = 0;
    #destroyed: boolean = false;

    // Zero-GC 재사용 copyExternalImageToTexture 디스크립터
    #copySource: GPUCopyExternalImageSourceInfo | null = null;
    #copyDest: GPUCopyExternalImageDestInfo | null = null;
    #copySize: [number, number, number] = [1, 1, 1];

    /**
     * [KO] `VideoTexture` 인스턴스를 생성합니다.
     * [EN] Creates a `VideoTexture` instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param source -
     * [KO] `HTMLVideoElement`, `MediaStream`, 또는 비디오 URL 문자열
     * [EN] `HTMLVideoElement`, `MediaStream`, or video URL string
     * @param options -
     * [KO] 밉맵, 포맷, 자동 업데이트, 상하 반전, 레이블 옵션
     * [EN] Options for mipmaps, format, auto-update, flipY, and label
     */
    constructor(
        redGPUContext: RedGPUContext,
        source: VideoTextureSource,
        options: VideoTextureOptions = {}
    ) {
        const label = options.label || 'VideoTexture';
        const cacheKey = `${label}_${crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)}`;
        super(redGPUContext, MANAGED_STATE_KEY, cacheKey);

        this.#label = label;
        this.#targetFormat = options.format ?? 'rgba8unorm';
        this.#useMipmap = Boolean(options.useMipmap);
        this.#autoUpdate = options.autoUpdate ?? true;
        this.#flipY = Boolean(options.flipY);

        this.#video = this.#resolveVideoElement(source);
        this.#copySource = {source: this.#video, flipY: this.#flipY};

        this.registerResource();

        const initW = this.#video.videoWidth > 0 ? this.#video.videoWidth : 1;
        const initH = this.#video.videoHeight > 0 ? this.#video.videoHeight : 1;
        this.#createTexture(initW, initH);

        if (this.#video.readyState >= HAVE_CURRENT_DATA && this.#video.videoWidth > 0 && this.#video.videoHeight > 0) {
            this.update(true);
        }

        if (this.#autoUpdate) {
            this.#scheduleVideoFrameCallback();
        }
    }

    /**
     * [KO] 연결된 `HTMLVideoElement`를 반환합니다.
     * [EN] Returns the underlying `HTMLVideoElement`.
     */
    get video(): HTMLVideoElement {
        if (!this.#video) {
            throw new Error('VideoTexture has been destroyed.');
        }
        return this.#video;
    }

    /**
     * [KO] 현재 GPU 텍스처의 가로 해상도(픽셀)를 반환합니다.
     * [EN] Returns the current GPU texture width in pixels.
     */
    get width(): number {
        return this.#width;
    }

    /**
     * [KO] 현재 GPU 텍스처의 세로 해상도(픽셀)를 반환합니다.
     * [EN] Returns the current GPU texture height in pixels.
     */
    get height(): number {
        return this.#height;
    }

    /**
     * [KO] 밉맵 자동 생성 사용 여부를 반환합니다.
     * [EN] Returns whether automatic mipmap generation is enabled.
     */
    get useMipmap(): boolean {
        return this.#useMipmap;
    }

    /**
     * [KO] 새 비디오 프레임 도착 시 자동 GPU 업데이트 여부를 반환하거나 설정합니다.
     * [EN] Gets or sets whether GPU texture updates automatically when a new video frame arrives.
     */
    get autoUpdate(): boolean {
        return this.#autoUpdate;
    }

    set autoUpdate(value: boolean) {
        const next = Boolean(value);
        if (this.#autoUpdate === next) return;
        this.#autoUpdate = next;
        if (next && !this.#destroyed) {
            this.#scheduleVideoFrameCallback();
        } else {
            this.#cancelVideoFrameCallback();
        }
    }

    /**
     * [KO] 지금까지 GPU로 업로드된 총 비디오 프레임 횟수를 반환합니다.
     * [EN] Returns the total number of video frames uploaded to the GPU so far.
     */
    get frameCount(): number {
        return this.#frameCount;
    }

    /**
     * [KO] 텍스처 디버그 레이블을 반환합니다.
     * [EN] Returns the debug label of the texture.
     */
    get label(): string {
        return this.#label;
    }

    /**
     * [KO] 파기 여부를 반환합니다.
     * [EN] Returns whether this video texture has been destroyed.
     */
    get destroyed(): boolean {
        return this.#destroyed;
    }

    /**
     * [KO] 2D 텍스처 샘플링용 `GPUTextureViewDescriptor`를 반환합니다.
     * [EN] Returns the `GPUTextureViewDescriptor` for 2D texture sampling.
     */
    get viewDescriptor(): GPUTextureViewDescriptor {
        return {
            dimension: '2d',
            format: this.format ?? undefined,
            mipLevelCount: this.mipLevelCount,
            baseMipLevel: 0,
            arrayLayerCount: 1,
            baseArrayLayer: 0,
            aspect: 'all',
        };
    }

    /**
     * [KO] 현재 비디오 프레임을 GPU 텍스처로 업로드합니다. 새 프레임이 없거나 준비되지 않은 경우 중복 복사를 생략합니다.
     * [EN] Uploads the current video frame to the GPU texture, skipping redundant copies when no new frame is available or the video is not ready.
     *
     * @param force -
     * [KO] `true`일 경우 `currentTime` 중복 검사를 생략하고 강제 업로드 (기본값: `false`)
     * [EN] When `true`, skips `currentTime` deduplication and forces upload (default: `false`)
     * @returns
     * [KO] 실제 GPU 업로드가 수행되었으면 `true`, 생략되었으면 `false`
     * [EN] `true` if a GPU upload occurred, `false` if skipped
     */
    update(force: boolean = false): boolean {
        if (this.#destroyed || this.redGPUContext?.destroyed) return false;
        const video = this.#video;
        if (!video || video.readyState < HAVE_CURRENT_DATA) return false;

        const vw = video.videoWidth;
        const vh = video.videoHeight;
        if (vw <= 0 || vh <= 0) return false;

        const currentTime = video.currentTime;
        if (!force && currentTime === this.#lastVideoTime && this.#width === vw && this.#height === vh) {
            return false;
        }

        if (this.#width !== vw || this.#height !== vh) {
            const prevTexture = this.gpuTexture;
            this.#createTexture(vw, vh);
            if (prevTexture) {
                this.redGPUContext.commandEncoderManager.addDeferredDestroy(prevTexture);
            }
        }

        const gpuTexture = this.gpuTexture;
        const gpuDevice = this.redGPUContext.gpuDevice;
        if (!gpuTexture || !gpuDevice) return false;

        const copySource = this.#copySource ?? (this.#copySource = {source: video, flipY: this.#flipY});
        copySource.source = video;
        copySource.flipY = this.#flipY;
        const copyDest = this.#copyDest ?? (this.#copyDest = {texture: gpuTexture});
        copyDest.texture = gpuTexture;
        this.#copySize[0] = vw;
        this.#copySize[1] = vh;
        this.#copySize[2] = 1;

        gpuDevice.queue.copyExternalImageToTexture(
            copySource,
            copyDest,
            this.#copySize
        );

        if (this.#useMipmap && this.#textureDescriptor) {
            this.redGPUContext.resourceManager.mipmapGenerator.generateMipmap(
                gpuTexture,
                this.#textureDescriptor,
                true,
                COMMAND_ENCODER_TYPE.RESOURCE
            );
        }

        this.#lastVideoTime = currentTime;
        this.#frameCount++;
        return true;
    }

    /**
     * [KO] 비디오 프레임 콜백을 해제하고 GPU 텍스처 및 VRAM 등록을 안전하게 파기합니다.
     * [EN] Cancels video frame callbacks and safely destroys the GPU texture and VRAM tracking.
     */
    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        this.#cancelVideoFrameCallback();

        if (this.#ownsVideo && this.#video) {
            this.#video.pause();
            this.#video.srcObject = null;
            this.#video.removeAttribute('src');
            this.#video.load();
        }
        this.#video = null;
        this.#textureDescriptor = null;
        this.#copySource = null;
        this.#copyDest = null;

        super.destroy();
    }

    registerResource(): void {
        this.redGPUContext.resourceManager.registerManagementResource(this, new ResourceStateBitmapTexture(this));
    }

    unregisterResource(): void {
        this.redGPUContext.resourceManager.unregisterManagementResource(this);
    }

    #resolveVideoElement(source: VideoTextureSource): HTMLVideoElement {
        if (typeof source === 'string') {
            if (typeof document === 'undefined') {
                consoleAndThrowError('VideoTexture: document is not available to create an HTMLVideoElement from URL.');
            }
            const video = document.createElement('video');
            video.crossOrigin = 'anonymous';
            video.muted = true;
            video.loop = true;
            video.playsInline = true;
            video.autoplay = true;
            video.src = source;
            video.play?.().catch(() => {
            });
            this.#ownsVideo = true;
            return video;
        }

        if (typeof MediaStream !== 'undefined' && source instanceof MediaStream) {
            if (typeof document === 'undefined') {
                consoleAndThrowError('VideoTexture: document is not available to create an HTMLVideoElement from MediaStream.');
            }
            const video = document.createElement('video');
            video.muted = true;
            video.playsInline = true;
            video.autoplay = true;
            video.srcObject = source;
            video.play?.().catch(() => {
            });
            this.#ownsVideo = true;
            return video;
        }

        if (source && typeof source === 'object' && 'readyState' in source && 'videoWidth' in source) {
            this.#ownsVideo = false;
            return source;
        }

        consoleAndThrowError('VideoTexture: source must be an HTMLVideoElement, MediaStream, or URL string.');
    }

    #createTexture(width: number, height: number): void {
        const resourceManager = this.redGPUContext?.resourceManager;
        if (!resourceManager || this.redGPUContext.destroyed) return;

        this.#width = width;
        this.#height = height;
        const mipLevelCount = this.#useMipmap ? getMipLevelCount(width, height) : 1;
        const descriptor: GPUTextureDescriptor = {
            label: `${this.#label}_${width}x${height}`,
            size: [width, height, 1],
            format: this.#targetFormat,
            mipLevelCount,
            usage:
                GPUTextureUsage.TEXTURE_BINDING |
                GPUTextureUsage.COPY_DST |
                GPUTextureUsage.RENDER_ATTACHMENT,
        };
        this.#textureDescriptor = descriptor;
        const texture = resourceManager.createManagedTexture(descriptor);
        this.setGpuTexture(texture);
    }

    #onVideoFrame = (): void => {
        this.#rvfcHandle = null;
        if (this.#destroyed || !this.#autoUpdate || this.redGPUContext?.destroyed) return;
        this.update(true);
        this.#scheduleVideoFrameCallback();
    };

    #scheduleVideoFrameCallback(): void {
        if (this.#destroyed || !this.#autoUpdate || this.#rvfcHandle !== null) return;
        const video = this.#video;
        if (video && typeof video.requestVideoFrameCallback === 'function') {
            this.#rvfcHandle = video.requestVideoFrameCallback(this.#onVideoFrame);
        }
    }

    #cancelVideoFrameCallback(): void {
        if (this.#rvfcHandle !== null && this.#video && typeof this.#video.cancelVideoFrameCallback === 'function') {
            this.#video.cancelVideoFrameCallback(this.#rvfcHandle);
        }
        this.#rvfcHandle = null;
    }
}

Object.freeze(VideoTexture);
export default VideoTexture;
