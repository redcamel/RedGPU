import RedGPUContext from "../../context/RedGPUContext";
import ADirectTexture from "./core/ADirectTexture";
/**
 * [KO] `CanvasTexture` 생성자에 전달할 수 있는 캔버스 소스 타입입니다.
 * [EN] Canvas source types accepted by the `CanvasTexture` constructor.
 * @category Texture
 */
export type CanvasTextureSource = HTMLCanvasElement | OffscreenCanvas;
/**
 * [KO] `CanvasTexture` 생성자 옵션 인터페이스입니다.
 * [EN] Options interface for the `CanvasTexture` constructor.
 * @category Texture
 */
export interface CanvasTextureOptions {
    /**
     * [KO] 밉맵 자동 생성 여부 (기본값: `false`)
     * [EN] Whether to automatically generate mipmaps after each `update()` (default: `false`)
     */
    useMipmap?: boolean;
    /**
     * [KO] GPU 텍스처 포맷 (기본값: `'rgba8unorm'`)
     * [EN] GPU texture format (default: `'rgba8unorm'`)
     */
    format?: GPUTextureFormat;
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
 * [KO] `HTMLCanvasElement` 또는 `OffscreenCanvas`의 2D 드로잉을 제자리(In-place, Zero-GC)로 GPU 텍스처에 업로드하는 동적 캔버스 텍스처 클래스입니다.
 * [EN] Dynamic canvas texture class that uploads `HTMLCanvasElement` or `OffscreenCanvas` 2D drawings in-place (Zero-GC) to a GPU texture.
 *
 * [KO] `ADirectTexture`를 상속하므로 `BitmapMaterial`, `PBRMaterial`, `ShaderMaterial`의 텍스처 슬롯에 직접 바인딩할 수 있습니다.
 * [EN] Extends `ADirectTexture`, allowing direct binding to texture slots of `BitmapMaterial`, `PBRMaterial`, and `ShaderMaterial`.
 *
 * ### Example
 * ```typescript
 * const canvasTexture = new RedGPU.Resource.CanvasTexture(redGPUContext, canvas2d, {
 *     useMipmap: false,
 * });
 * const material = new RedGPU.Material.BitmapMaterial(redGPUContext, canvasTexture);
 * // [KO] 2D 캔버스 드로잉 후 Zero-GC 갱신
 * // [EN] Upload updated 2D canvas content in-place
 * canvasTexture.update();
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/texture/canvasTexture/basic/"></iframe>
 *
 * @see [CanvasTexture Basic example](/RedGPU/examples/3d/texture/canvasTexture/basic/)
 * @see [CanvasTexture Media Wall example](/RedGPU/examples/3d/texture/canvasTexture/mediaWall/)
 * @category Texture
 */
declare class CanvasTexture extends ADirectTexture {
    #private;
    /**
     * [KO] `CanvasTexture` 인스턴스를 생성합니다.
     * [EN] Creates a `CanvasTexture` instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param source -
     * [KO] `HTMLCanvasElement` 또는 `OffscreenCanvas` 인스턴스
     * [EN] `HTMLCanvasElement` or `OffscreenCanvas` instance
     * @param options -
     * [KO] 밉맵, 포맷, 상하 반전, 레이블 옵션
     * [EN] Options for mipmaps, format, flipY, and label
     */
    constructor(redGPUContext: RedGPUContext, source: CanvasTextureSource, options?: CanvasTextureOptions);
    /**
     * [KO] 연결된 캔버스(`HTMLCanvasElement` 또는 `OffscreenCanvas`)를 반환합니다.
     * [EN] Returns the underlying canvas (`HTMLCanvasElement` or `OffscreenCanvas`).
     */
    get source(): CanvasTextureSource;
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
     * [KO] 텍스처 상하 반전 여부를 반환합니다.
     * [EN] Returns whether the texture is vertically flipped.
     */
    get flipY(): boolean;
    /**
     * [KO] 텍스처 디버그 레이블을 반환합니다.
     * [EN] Returns the debug label of the texture.
     */
    get label(): string;
    /**
     * [KO] 지금까지 GPU로 업로드된 총 갱신 횟수를 반환합니다.
     * [EN] Returns the total number of GPU uploads performed so far.
     */
    get updateCount(): number;
    /**
     * [KO] 파기 여부를 반환합니다.
     * [EN] Returns whether this canvas texture has been destroyed.
     */
    get destroyed(): boolean;
    /**
     * [KO] 2D 텍스처 샘플링용 `GPUTextureViewDescriptor`를 반환합니다.
     * [EN] Returns the `GPUTextureViewDescriptor` for 2D texture sampling.
     */
    get viewDescriptor(): GPUTextureViewDescriptor;
    /**
     * [KO] 현재 캔버스 내용을 Zero-GC 방식으로 GPU 텍스처에 제자리 업로드합니다. 캔버스 크기가 바뀌었으면 텍스처를 안전하게 재생성합니다.
     * [EN] Uploads the current canvas contents in-place (Zero-GC) to the GPU texture, safely recreating the texture if canvas dimensions changed.
     *
     * @returns
     * [KO] 실제 GPU 업로드가 수행되었으면 `true`, 생략되었으면 `false`
     * [EN] `true` if a GPU upload occurred, `false` if skipped
     */
    update(): boolean;
    /**
     * [KO] 캔버스 텍스처와 GPU 리소스를 안전하게 파기하고 VRAM 등록을 해제합니다.
     * [EN] Safely destroys the canvas texture and GPU resources, releasing VRAM tracking.
     */
    destroy(): void;
    protected registerResource(): void;
    protected unregisterResource(): void;
}
export default CanvasTexture;
