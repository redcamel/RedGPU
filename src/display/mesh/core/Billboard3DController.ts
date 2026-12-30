import type Mesh from "../Mesh";

/**
 * [KO] 3D 빌보드 객체(`Sprite3D`, `SpriteSheet3D`, `TextField3D`)의 빌보드 회전, 크기 모드(`worldSize` / `pixelSize`), 종횡비 기반 렌더링 비율(`renderRatioX`, `renderRatioY`) 및 GPU 유니폼 업로드를 전담하는 내부 컴포지션 컨트롤러입니다.
 * [EN] Internal composition controller dedicated to billboard orientation, size modes (`worldSize` / `pixelSize`), aspect-ratio rendering ratios (`renderRatioX`, `renderRatioY`), and GPU uniform uploads for 3D billboard objects (`Sprite3D`, `SpriteSheet3D`, `TextField3D`).
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Core
 */
class Billboard3DController {
    #target: Mesh;
    #nativeWidth: number = 1;
    #nativeHeight: number = 1;
    #worldSize: number = 1;
    #useBillboard: boolean = true;
    #usePixelSize: boolean = false;
    #renderRatioX: number = 1;
    #renderRatioY: number = 1;

    /**
     * [KO] Billboard3DController 인스턴스를 생성합니다.
     * [EN] Creates a Billboard3DController instance.
     *
     * @param target -
     * [KO] 제어 대상 3D 빌보드 메시 인스턴스
     * [EN] Target 3D billboard mesh instance to control
     */
    constructor(target: Mesh) {
        this.#target = target;
    }

    /**
     * [KO] 빌보드 모드 활성화 여부를 반환하거나 설정합니다. (기본값: `true`)
     * [EN] Returns or sets whether billboard mode is enabled. (Default: `true`)
     *
     * @returns
     * [KO] 빌보드 모드 활성화 여부
     * [EN] Whether billboard mode is enabled
     */
    get useBillboard(): boolean {
        return this.#useBillboard;
    }

    set useBillboard(value: boolean) {
        const {gpuRenderInfo} = this.#target;
        if (gpuRenderInfo?.vertexUniformBuffer && gpuRenderInfo.vertexUniformInfo) {
            const {vertexUniformBuffer, vertexUniformInfo} = gpuRenderInfo;
            vertexUniformBuffer.writeOnlyBuffer(vertexUniformInfo.members.useBillboard, value ? 1 : 0);
        }
        this.#useBillboard = value;
    }

    /**
     * [KO] 월드 단위 크기 모드(`usePixelSize: false`)의 기준 세로 크기(Unit 단위)를 반환하거나 설정합니다. (기본값: `1`)
     * [EN] Returns or sets the vertical size in world units when in world size mode (`usePixelSize: false`). (Default: `1`)
     *
     * @returns
     * [KO] 월드 단위 기준 세로 크기
     * [EN] Vertical size in world units
     */
    get worldSize(): number {
        return this.#worldSize;
    }

    set worldSize(value: number) {
        if (this.#worldSize === value) return;
        this.#worldSize = value;
        this.updateRatios();
    }

    /**
     * [KO] 화면 고정 픽셀 크기 모드 사용 여부를 반환하거나 설정합니다. (기본값: `false`)
     * [EN] Returns or sets whether screen-fixed pixel size mode is enabled. (Default: `false`)
     *
     * @returns
     * [KO] 화면 고정 픽셀 크기 모드 활성화 여부
     * [EN] Whether screen-fixed pixel size mode is enabled
     */
    get usePixelSize(): boolean {
        return this.#usePixelSize;
    }

    set usePixelSize(value: boolean) {
        const {gpuRenderInfo} = this.#target;
        if (gpuRenderInfo?.vertexUniformBuffer && gpuRenderInfo.vertexUniformInfo) {
            const {vertexUniformBuffer, vertexUniformInfo} = gpuRenderInfo;
            vertexUniformBuffer.writeOnlyBuffer(vertexUniformInfo.members.usePixelSize, value ? 1 : 0);
        }
        if (this.#usePixelSize === value) return;
        this.#usePixelSize = value;
        this.updateRatios();
    }

    /**
     * [KO] 산출된 가로 렌더링 스케일 비율을 반환합니다.
     * [EN] Returns the calculated horizontal rendering scale ratio.
     *
     * @returns
     * [KO] 가로 렌더링 스케일 비율
     * [EN] Horizontal rendering scale ratio
     */
    get renderRatioX(): number {
        return this.#renderRatioX;
    }

    /**
     * [KO] 산출된 세로 렌더링 스케일 비율을 반환합니다.
     * [EN] Returns the calculated vertical rendering scale ratio.
     *
     * @returns
     * [KO] 세로 렌더링 스케일 비율
     * [EN] Vertical rendering scale ratio
     */
    get renderRatioY(): number {
        return this.#renderRatioY;
    }

    /**
     * [KO] 현재 캐시된 원본 텍스처/콘텐츠의 세로 크기(px 단위)를 반환합니다.
     * [EN] Returns the currently cached native height (in px) of the texture or content.
     *
     * @returns
     * [KO] 원본 세로 크기 (px)
     * [EN] Native height (px)
     */
    get nativeHeight(): number {
        return this.#nativeHeight;
    }

    /**
     * [KO] 원본 해상도 변경을 반영하고 렌더링 비율(`renderRatioX`, `renderRatioY`)을 갱신합니다.
     * [EN] Updates cached native dimensions and recalculates rendering ratios (`renderRatioX`, `renderRatioY`).
     *
     * @param width -
     * [KO] 원본 가로 크기 (px)
     * [EN] Native width (px)
     * @param height -
     * [KO] 원본 세로 크기 (px)
     * [EN] Native height (px)
     * @returns
     * [KO] 해상도가 실제로 변경되었는지 여부
     * [EN] Whether the dimensions actually changed
     */
    updateNativeSize(width: number, height: number): boolean {
        if (width === this.#nativeWidth && height === this.#nativeHeight) return false;
        this.#nativeWidth = width;
        this.#nativeHeight = height;
        this.updateRatios();
        return true;
    }

    /**
     * [KO] 현재 원본 해상도와 크기 모드(`usePixelSize`, `worldSize`)를 기준으로 `renderRatioX`·`renderRatioY`를 재계산하고 GPU 유니폼에 반영합니다.
     * [EN] Recalculates `renderRatioX` and `renderRatioY` from the current native dimensions and size mode (`usePixelSize`, `worldSize`), uploading them to the GPU uniform buffer.
     */
    updateRatios(): void {
        if (this.#nativeHeight) {
            const prevX = this.#renderRatioX;
            const prevY = this.#renderRatioY;

            if (this.#usePixelSize) {
                this.#renderRatioY = 1;
                this.#renderRatioX = this.#nativeWidth / this.#nativeHeight;
            } else {
                this.#renderRatioY = this.#worldSize;
                this.#renderRatioX = (this.#nativeWidth / this.#nativeHeight) * this.#worldSize;
            }

            const {gpuRenderInfo} = this.#target;
            if (gpuRenderInfo?.vertexUniformBuffer && gpuRenderInfo.vertexUniformInfo) {
                const {vertexUniformBuffer, vertexUniformInfo} = gpuRenderInfo;
                vertexUniformBuffer.writeOnlyBuffer(vertexUniformInfo.members.renderRatioX, this.#renderRatioX);
                vertexUniformBuffer.writeOnlyBuffer(vertexUniformInfo.members.renderRatioY, this.#renderRatioY);
            }

            if (prevX !== this.#renderRatioX || prevY !== this.#renderRatioY) {
                this.#target.dirtyTransform = true;
            }
        }
    }

    /**
     * [KO] DPR(`window.devicePixelRatio`)을 반영한 `pixelSize` 값을 버텍스 유니폼 버퍼에 기록합니다.
     * [EN] Writes the DPR-scaled `pixelSize` value (`window.devicePixelRatio`) to the vertex uniform buffer.
     *
     * @param pixelSize -
     * [KO] 논리 픽셀 단위의 세로 크기 (px)
     * [EN] Vertical size in logical pixels (px)
     */
    writePixelSize(pixelSize: number): void {
        const {gpuRenderInfo} = this.#target;
        if (gpuRenderInfo?.vertexUniformBuffer && gpuRenderInfo.vertexUniformInfo) {
            const {vertexUniformBuffer, vertexUniformInfo} = gpuRenderInfo;
            vertexUniformBuffer.writeOnlyBuffer(vertexUniformInfo.members.pixelSize, pixelSize * window.devicePixelRatio);
        }
    }
}

Object.freeze(Billboard3DController);
export default Billboard3DController;
