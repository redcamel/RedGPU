import RedGPUContext from "../../context/RedGPUContext";
import ADirectTexture from "./core/ADirectTexture";
/**
 * [KO] `DataTexture` 생성자 옵션 인터페이스입니다.
 * [EN] Options interface for the `DataTexture` constructor.
 * @category Texture
 */
export interface DataTextureOptions {
    /**
     * [KO] GPU 텍스처 포맷 (기본값: `'rgba8unorm'`).
     * 선형 필터링이 필요한 실수 데이터에는 `'rgba16float'` / `'r16float'`을 권장하며, `'r32float'` / `'rgba32float'`은 `nearest` 샘플러 또는 `ShaderMaterial` `textureLoad` 용도로 사용합니다.
     * [EN] GPU texture format (default: `'rgba8unorm'`).
     * Use `'rgba16float'` / `'r16float'` when linear filtering is needed; `'r32float'` / `'rgba32float'` are unfilterable in core WebGPU (`nearest` sampler or `textureLoad`).
     */
    format?: GPUTextureFormat;
    /**
     * [KO] 밉맵 자동 생성 여부 (기본값: `false`).
     * `*32float`, `*uint`, `*sint`, `*snorm` 등 비필터링/비렌더타겟 포맷에서는 사용할 수 없습니다.
     * [EN] Whether to automatically generate mipmaps after uploads (default: `false`).
     * Not supported for `*32float`, `*uint`, `*sint`, `*snorm`, or other non-filterable/non-renderable formats.
     */
    useMipmap?: boolean;
    /**
     * [KO] 디버그용 레이블 (선택)
     * [EN] Optional debug label
     */
    label?: string;
}
/**
 * [KO] `Uint8Array`, `Uint16Array`, `Float32Array` 등 `ArrayBufferView` 수치 데이터를 이미지 파일이나 `<canvas>` 경유 없이 Zero-Copy/Zero-GC로 GPU 텍스처에 직접 업로드·부분 갱신하는 클래스입니다.
 * [EN] Texture class that uploads and partially updates `ArrayBufferView` numeric data (`Uint8Array`, `Uint16Array`, `Float32Array`, etc.) directly to a GPU texture with Zero-Copy/Zero-GC.
 *
 * [KO] `ADirectTexture`를 상속하므로 `BitmapMaterial`, `PBRMaterial`, `ShaderMaterial`의 텍스처 슬롯에 직접 바인딩할 수 있습니다.
 * [EN] Extends `ADirectTexture`, allowing direct binding to texture slots of `BitmapMaterial`, `PBRMaterial`, and `ShaderMaterial`.
 *
 * ### Example
 * ```typescript
 * const width = 256, height = 256;
 * const data = new Uint8Array(width * height * 4);
 * const dataTexture = new RedGPU.Resource.DataTexture(redGPUContext, data, width, height, {
 *     format: 'rgba8unorm',
 *     useMipmap: false,
 * });
 * const material = new RedGPU.Material.BitmapMaterial(redGPUContext, dataTexture);
 * // [KO] 부분 영역(32x32)만 Zero-GC 갱신
 * // [EN] Update only a 32x32 sub-region in-place
 * dataTexture.updateData(patchData, 64, 64, 32, 32);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/texture/dataTexture/basic/"></iframe>
 *
 * @see [DataTexture Basic example](/RedGPU/examples/3d/texture/dataTexture/basic/)
 * @see [DataTexture Partial Update example](/RedGPU/examples/3d/texture/dataTexture/partialUpdate/)
 * @see [DataTexture Dynamic Heatmap example](/RedGPU/examples/3d/texture/dataTexture/heatmap/)
 * @category Texture
 */
declare class DataTexture extends ADirectTexture {
    #private;
    /**
     * [KO] `DataTexture` 인스턴스를 생성합니다.
     * [EN] Creates a `DataTexture` instance.
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     * @param data -
     * [KO] 초기 업로드할 `ArrayBufferView` (`TypedArray` / `DataView`), 또는 빈 텍스처 생성 시 `null`
     * [EN] Initial `ArrayBufferView` (`TypedArray` / `DataView`) to upload, or `null` to create a zero-initialized texture
     * @param width -
     * [KO] 텍스처 너비 (픽셀, `1` 이상)
     * [EN] Texture width in pixels (`>= 1`)
     * @param height -
     * [KO] 텍스처 높이 (픽셀, `1` 이상)
     * [EN] Texture height in pixels (`>= 1`)
     * @param options -
     * [KO] 포맷·밉맵·레이블 옵션 (선택)
     * [EN] Optional format, mipmap, and label options
     */
    constructor(redGPUContext: RedGPUContext, data: ArrayBufferView | null, width: number, height: number, options?: DataTextureOptions);
    /**
     * [KO] 현재 텍스처 너비(픽셀)를 반환합니다.
     * [EN] Returns the current texture width in pixels.
     */
    get width(): number;
    /**
     * [KO] 현재 텍스처 높이(픽셀)를 반환합니다.
     * [EN] Returns the current texture height in pixels.
     */
    get height(): number;
    /**
     * [KO] 현재 GPU 텍스처 포맷을 반환합니다.
     * [EN] Returns the current GPU texture format.
     */
    get format(): GPUTextureFormat;
    /**
     * [KO] 픽셀(Texel)당 바이트 크기를 반환합니다.
     * [EN] Returns the byte size per texel for the current format.
     */
    get bytesPerTexel(): number;
    /**
     * [KO] 밉맵 자동 생성 활성화 여부를 반환합니다.
     * [EN] Returns whether automatic mipmap generation is enabled.
     */
    get useMipmap(): boolean;
    /**
     * [KO] 누적 GPU 업로드 횟수를 반환합니다.
     * [EN] Returns the total number of GPU uploads performed.
     */
    get updateCount(): number;
    /**
     * [KO] 텍스처가 파기되었는지 여부를 반환합니다.
     * [EN] Returns whether this texture has been destroyed.
     */
    get destroyed(): boolean;
    /**
     * [KO] GPU 텍스처 뷰 생성에 사용되는 디스크립터를 반환합니다.
     * [EN] Returns the descriptor used to create the GPU texture view.
     */
    get viewDescriptor(): GPUTextureViewDescriptor;
    /**
     * [KO] 동일 해상도의 전체 또는 지정 사각형 영역(`x`, `y`, `width`, `height`)을 Zero-Copy/Zero-GC로 제자리(In-place) 갱신합니다.
     * [EN] Updates the entire texture or a specified rectangular sub-region (`x`, `y`, `width`, `height`) in-place with Zero-Copy/Zero-GC.
     *
     * @param data -
     * [KO] 업로드할 `ArrayBufferView` 데이터 (`data.byteLength >= width * height * bytesPerTexel`)
     * [EN] `ArrayBufferView` pixel/numeric data to upload (`data.byteLength >= width * height * bytesPerTexel`)
     * @param x -
     * [KO] 갱신 시작 X 좌표 (기본값: `0`)
     * [EN] X origin of the target region (default: `0`)
     * @param y -
     * [KO] 갱신 시작 Y 좌표 (기본값: `0`)
     * [EN] Y origin of the target region (default: `0`)
     * @param width -
     * [KO] 갱신 영역 너비 (기본값: 전체 너비)
     * [EN] Width of the target region (default: full texture width)
     * @param height -
     * [KO] 갱신 영역 높이 (기본값: 전체 높이)
     * [EN] Height of the target region (default: full texture height)
     * @returns
     * [KO] 실제 GPU 업로드가 수행되었으면 `true`, 파기 상태 등으로 생략되었으면 `false`
     * [EN] `true` if the GPU upload was executed, `false` if skipped
     */
    updateData(data: ArrayBufferView, x?: number, y?: number, width?: number, height?: number): boolean;
    /**
     * [KO] 텍스처 해상도를 변경합니다. 크기가 달라진 경우 기존 `GPUTexture`를 안전하게 지연 해제하고 재생성하며 `ResourceManager` VRAM을 동기화합니다.
     * [EN] Resizes the texture. When dimensions change, defers destruction of the previous `GPUTexture`, recreates it, and synchronizes `ResourceManager` VRAM tracking.
     *
     * @param width -
     * [KO] 새 너비 (픽셀, `1` 이상)
     * [EN] New width in pixels (`>= 1`)
     * @param height -
     * [KO] 새 높이 (픽셀, `1` 이상)
     * [EN] New height in pixels (`>= 1`)
     * @param data -
     * [KO] 리사이즈 직후 업로드할 새 `ArrayBufferView` 데이터 (선택)
     * [EN] Optional new `ArrayBufferView` data to upload immediately after resizing
     */
    resize(width: number, height: number, data?: ArrayBufferView | null): void;
    /**
     * [KO] 데이터 텍스처와 GPU 리소스를 안전하게 파기하고 VRAM 등록을 해제합니다.
     * [EN] Safely destroys the data texture and GPU resources, releasing VRAM tracking.
     */
    destroy(): void;
    protected registerResource(): void;
    protected unregisterResource(): void;
}
export default DataTexture;
