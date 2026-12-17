import RedGPUContext from "../../context/RedGPUContext";
import ADirectTexture from "./core/ADirectTexture";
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
declare class VideoTexture extends ADirectTexture {
    #private;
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
    constructor(redGPUContext: RedGPUContext, source: VideoTextureSource, options?: VideoTextureOptions);
    /**
     * [KO] 연결된 `HTMLVideoElement`를 반환합니다.
     * [EN] Returns the underlying `HTMLVideoElement`.
     */
    get video(): HTMLVideoElement;
    /**
     * [KO] 현재 GPU 텍스처의 가로 해상도(픽셀)를 반환합니다.
     * [EN] Returns the current GPU texture width in pixels.
     */
    get width(): number;
    /**
     * [KO] 현재 GPU 텍스처의 세로 해상도(픽셀)를 반환합니다.
     * [EN] Returns the current GPU texture height in pixels.
     */
    get height(): number;
    /**
     * [KO] 밉맵 자동 생성 사용 여부를 반환합니다.
     * [EN] Returns whether automatic mipmap generation is enabled.
     */
    get useMipmap(): boolean;
    /**
     * [KO] 새 비디오 프레임 도착 시 자동 GPU 업데이트 여부를 반환하거나 설정합니다.
     * [EN] Gets or sets whether GPU texture updates automatically when a new video frame arrives.
     */
    get autoUpdate(): boolean;
    set autoUpdate(value: boolean);
    /**
     * [KO] 지금까지 GPU로 업로드된 총 비디오 프레임 횟수를 반환합니다.
     * [EN] Returns the total number of video frames uploaded to the GPU so far.
     */
    get frameCount(): number;
    /**
     * [KO] 텍스처 디버그 레이블을 반환합니다.
     * [EN] Returns the debug label of the texture.
     */
    get label(): string;
    /**
     * [KO] 파기 여부를 반환합니다.
     * [EN] Returns whether this video texture has been destroyed.
     */
    get destroyed(): boolean;
    /**
     * [KO] 2D 텍스처 샘플링용 `GPUTextureViewDescriptor`를 반환합니다.
     * [EN] Returns the `GPUTextureViewDescriptor` for 2D texture sampling.
     */
    get viewDescriptor(): GPUTextureViewDescriptor;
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
    update(force?: boolean): boolean;
    /**
     * [KO] 비디오 프레임 콜백을 해제하고 GPU 텍스처 및 VRAM 등록을 안전하게 파기합니다.
     * [EN] Cancels video frame callbacks and safely destroys the GPU texture and VRAM tracking.
     */
    destroy(): void;
    protected registerResource(): void;
    protected unregisterResource(): void;
}
export default VideoTexture;
