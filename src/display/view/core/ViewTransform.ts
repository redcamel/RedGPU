import {mat4} from "gl-matrix";
import Camera2D from "../../../camera/camera/Camera2D";
import OrthographicCamera from "../../../camera/camera/OrthographicCamera";
import PerspectiveCamera from "../../../camera/camera/PerspectiveCamera";
import AController from "../../../camera/core/AController";
import IsometricController from "../../../camera/controller/IsometricController";
import RedGPUContextSizeManager, {RedResizeEvent} from "../../../context/core/RedGPUContextSizeManager";
import RedGPUContext from "../../../context/RedGPUContext";
import consoleAndThrowError from "../../../utils/consoleAndThrowError";
import {computeFrustumPlanes, computeFrustumPlanesFlat} from "../../../math/computeFrustumPlanes";
import RedGPUObject from "../../../base/RedGPUObject";
import RenderTargetTexture from "../../../resources/renderTarget/RenderTargetTexture";

/**
 * [KO] 뷰의 위치, 크기 및 카메라 투영 행렬을 관리하는 기본 클래스입니다.
 * [EN] Base class that manages the position, size, and camera projection matrix of a view.
 *
 * ::: warning
 * [KO] 이 클래스는 추상 클래스이므로 직접 인스턴스를 생성할 수 없습니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is an abstract class, so you cannot create an instance directly.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Core
 */
class ViewTransform extends RedGPUObject {
    /**
     * [KO] 뷰 크기 변경 시 호출되는 콜백 함수
     * [EN] Callback function invoked when the view size changes
     */
    onResize: ((event: RedResizeEvent<ViewTransform>) => void) | null = null;
    #projectionMatrix = mat4.create()
    #noneJitterProjectionMatrix = mat4.create()
    #inverseProjectionMatrix = mat4.create()
    #frustumPlanesBuffer: number[][] = [
        new Array(4), new Array(4), new Array(4),
        new Array(4), new Array(4), new Array(4)
    ];
    #frustumPlanesFlatBuffer: Float32Array = new Float32Array(24);
    #camera: PerspectiveCamera | OrthographicCamera | AController | Camera2D | null = null
    #x: number | string = 0
    #y: number | string = 0
    #width: number | string = 0
    #height: number | string = 0
    #pixelRectArray: [number, number, number, number] = [0, 0, 0, 0]
    #jitterOffset: [number, number] = [0, 0];
    #renderTarget: RenderTargetTexture | null = null;

    /**
     * [KO] ViewTransform 인스턴스를 생성합니다.
     * [EN] Creates a ViewTransform instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    constructor(redGPUContext: RedGPUContext) {
        super(redGPUContext);
        this.setSize('100%', '100%')
    }

    /**
     * [KO] 현재 뷰에 연결된 카메라 또는 컨트롤러를 반환하거나 설정합니다.
     * [EN] Gets or sets the camera or controller connected to the current view.
     *
     * @returns
     * [KO] 연결된 카메라 또는 컨트롤러 인스턴스
     * [EN] Connected camera or controller instance
     */
    get camera(): PerspectiveCamera | OrthographicCamera | AController | Camera2D {
        if (!this.#camera) {
            throw new Error('View camera is not set or view has been destroyed.');
        }
        return this.#camera;
    }

    set camera(value: PerspectiveCamera | OrthographicCamera | AController | Camera2D | null) {
        if (!value) {
            this.#camera = value;
            return
        }
        if (!(value instanceof PerspectiveCamera) && !(value instanceof Camera2D) && !(value instanceof OrthographicCamera) && !(value instanceof AController)) consoleAndThrowError('allow PerspectiveCamera or OrthographicCamera or AController instance')
        this.#camera = value;
    }

    /**
     * [KO] 뷰의 X 좌표(픽셀 또는 백분율 문자열)를 반환하거나 설정합니다.
     * [EN] Gets or sets the X coordinate (pixels or percentage string) of the view.
     *
     * @returns
     * [KO] 뷰의 X 좌표
     * [EN] X coordinate of the view
     */
    get x(): number | string {
        return this.#x;
    }

    set x(value: number | string) {
        this.setPosition(value, this.y)
    }

    /**
     * [KO] 뷰의 Y 좌표(픽셀 또는 백분율 문자열)를 반환하거나 설정합니다.
     * [EN] Gets or sets the Y coordinate (pixels or percentage string) of the view.
     *
     * @returns
     * [KO] 뷰의 Y 좌표
     * [EN] Y coordinate of the view
     */
    get y(): number | string {
        return this.#y;
    }

    set y(value: number | string) {
        this.setPosition(this.x, value)
    }

    /**
     * [KO] 뷰의 너비(픽셀 또는 백분율 문자열)를 반환하거나 설정합니다.
     * [EN] Gets or sets the width (pixels or percentage string) of the view.
     *
     * @returns
     * [KO] 뷰의 너비
     * [EN] Width of the view
     */
    get width(): number | string {
        return this.#width;
    }

    set width(value: number | string) {
        this.setSize(value, this.#height)
    }

    /**
     * [KO] 뷰의 높이(픽셀 또는 백분율 문자열)를 반환하거나 설정합니다.
     * [EN] Gets or sets the height (pixels or percentage string) of the view.
     *
     * @returns
     * [KO] 뷰의 높이
     * [EN] Height of the view
     */
    get height(): number | string {
        return this.#height;
    }

    set height(value: number | string) {
        this.setSize(this.#width, value)
    }

    /**
     * [KO] 물리 픽셀 단위의 사각형 배열(`[x, y, width, height]`)을 반환합니다.
     * [EN] Returns the rectangle array in physical pixels (`[x, y, width, height]`).
     *
     * @returns
     * [KO] 물리 픽셀 사각형 배열
     * [EN] Physical pixel rectangle array
     */
    get pixelRectArray() {
        return this.#pixelRectArray;
    }

    /**
     * [KO] 물리 픽셀 단위의 사각형 정보 객체(`{ x, y, width, height }`)를 반환합니다.
     * [EN] Returns the rectangle information object in physical pixels (`{ x, y, width, height }`).
     *
     * @returns
     * [KO] 물리 픽셀 사각형 객체
     * [EN] Physical pixel rectangle object
     */
    get pixelRectObject() {
        return {
            x: this.#pixelRectArray[0],
            y: this.#pixelRectArray[1],
            width: this.#pixelRectArray[2],
            height: this.#pixelRectArray[3]
        }
    }

    /**
     * [KO] `devicePixelRatio`가 반영된 CSS 스크린 기준 사각형 정보 객체를 반환합니다.
     * [EN] Returns the CSS screen-relative rectangle information object scaled by `devicePixelRatio`.
     *
     * @returns
     * [KO] 스크린 기준 사각형 객체
     * [EN] Screen-relative rectangle object
     */
    get screenRectObject() {
        return {
            x: this.#pixelRectArray[0] / devicePixelRatio,
            y: this.#pixelRectArray[1] / devicePixelRatio,
            width: this.#pixelRectArray[2] / devicePixelRatio,
            height: this.#pixelRectArray[3] / devicePixelRatio
        };
    }

    /**
     * [KO] 뷰포트의 가로세로 비율(종횡비)을 반환합니다.
     * [EN] Returns the aspect ratio (width / height) of the viewport.
     *
     * @returns
     * [KO] 뷰포트 종횡비
     * [EN] Viewport aspect ratio
     */
    get aspect(): number {
        return this.#pixelRectArray[2] / this.#pixelRectArray[3]
    }

    /**
     * [KO] 현재 투영 행렬과 뷰 행렬을 기반으로 계산된 6개의 뷰 프러스텀 평면 배열을 반환합니다.
     * [EN] Returns the array of 6 view frustum planes calculated from the current projection and view matrices.
     *
     * @returns
     * [KO] 프러스텀 평면 배열
     * [EN] Frustum planes array
     */
    get frustumPlanes(): number[][] {
        const cam = this.camera;
        const viewMatrix = cam instanceof AController ? cam.camera.viewMatrix : cam.viewMatrix;
        return computeFrustumPlanes(this.projectionMatrix, viewMatrix, this.#frustumPlanesBuffer);
    }

    /**
     * [KO] 현재 투영 행렬과 뷰 행렬을 기반으로 계산된 1차원 평탄 프러스텀 평면 버퍼(`Float32Array(24)`)를 반환합니다.
     * [EN] Returns the 1D flattened frustum planes buffer (`Float32Array(24)`) calculated from the current projection and view matrices.
     *
     * @returns
     * [KO] 24개 float으로 구성된 1차원 프러스텀 평면 버퍼
     * [EN] 1D frustum planes buffer of 24 floats
     */
    get frustumPlanesFlat(): Float32Array {
        const cam = this.camera;
        const viewMatrix = cam instanceof AController ? cam.camera.viewMatrix : cam.viewMatrix;
        return computeFrustumPlanesFlat(this.projectionMatrix, viewMatrix, this.#frustumPlanesFlatBuffer);
    }

    /**
     * [KO] 실제 렌더링에 사용되는 내부 카메라 인스턴스를 반환합니다. (`AController`가 연결된 경우 제어 대상 카메라 반환)
     * [EN] Returns the raw camera instance used for actual rendering. (Returns the controlled camera if an `AController` is connected)
     *
     * @returns
     * [KO] 내부 카메라 인스턴스
     * [EN] Raw camera instance
     */
    get rawCamera(): PerspectiveCamera | Camera2D | OrthographicCamera {
        const cam = this.camera;
        return cam instanceof AController ? cam.camera : cam
    }

    /**
     * [KO] TAA 지터(Jitter)가 적용되지 않은 원본 투영 행렬을 반환합니다.
     * [EN] Returns the original projection matrix without TAA jitter applied.
     *
     * @returns
     * [KO] 지터가 배제된 투영 행렬
     * [EN] Projection matrix without jitter
     */
    get noneJitterProjectionMatrix(): mat4 {
        const {pixelRectObject, redGPUContext} = this
        if (this.rawCamera instanceof OrthographicCamera) {
            const {nearClipping, farClipping} = this.rawCamera
            mat4.orthoZO(this.#noneJitterProjectionMatrix, this.rawCamera.left, this.rawCamera.right, this.rawCamera.bottom, this.rawCamera.top, nearClipping, farClipping)
        } else if (this.rawCamera instanceof Camera2D) {
            mat4.ortho(
                this.#noneJitterProjectionMatrix,
                -0.5,
                0.5,
                -0.5,
                0.5,
                -100000,
                100000
            );
            mat4.translate(this.#noneJitterProjectionMatrix, this.#noneJitterProjectionMatrix, [-0.5, 0.5, 0]);
            mat4.scale(
                this.#noneJitterProjectionMatrix,
                this.#noneJitterProjectionMatrix,
                [
                    1 / pixelRectObject.width * window.devicePixelRatio * redGPUContext.renderScale,
                    -1 / pixelRectObject.height * window.devicePixelRatio * redGPUContext.renderScale,
                    1
                ]
            );
        } else {
            const {fieldOfView, nearClipping, farClipping} = this.rawCamera
            mat4.perspective(this.#noneJitterProjectionMatrix, (Math.PI / 180) * fieldOfView, this.aspect, nearClipping, farClipping);
        }
        return this.#noneJitterProjectionMatrix
    }

    /**
     * [KO] 3D 뷰(`View3D`) 인스턴스 여부를 반환합니다. (`View3D`에서 `true`, `View2D`에서 `false`로 오버라이드됩니다.)
     * [EN] Returns whether this instance is a 3D view (`View3D`). (Overridden to `true` in `View3D` and `false` in `View2D`.)
     *
     * @returns
     * [KO] 3D 뷰 여부
     * [EN] Whether this is a 3D view
     */
    get isView3D(): boolean {
        return false;
    }

    /**
     * [KO] TAA 활성화 여부에 따라 지터 오프셋이 반영된 최종 투영 행렬을 반환합니다.
     * [EN] Returns the final projection matrix reflecting the jitter offset depending on whether TAA is enabled.
     *
     * @returns
     * [KO] 최종 투영 행렬
     * [EN] Final projection matrix
     */
    get projectionMatrix(): mat4 {
        const {redGPUContext} = this
        const {antialiasingManager} = redGPUContext
        mat4.copy(this.#projectionMatrix, this.noneJitterProjectionMatrix)
        const needJitter = this.isView3D && !(this.camera instanceof IsometricController) && antialiasingManager.useTAA

        if (needJitter) {
            if (
                this.rawCamera instanceof PerspectiveCamera &&
                !(this.rawCamera instanceof OrthographicCamera) &&
                (this.#jitterOffset[0] !== 0 || this.#jitterOffset[1] !== 0)
            ) {
                const ndcJitterX = (this.#jitterOffset[0] / this.pixelRectObject.width) * 2.0;
                const ndcJitterY = (this.#jitterOffset[1] / this.pixelRectObject.height) * 2.0;

                this.#projectionMatrix[8] += ndcJitterX;
                this.#projectionMatrix[9] += ndcJitterY;
            }
        }
        return this.#projectionMatrix;
    }

    /**
     * [KO] 현재 투영 행렬의 역행렬을 계산하여 반환합니다.
     * [EN] Computes and returns the inverse of the current projection matrix.
     *
     * @returns
     * [KO] 역투영 행렬
     * [EN] Inverse projection matrix
     */
    get inverseProjectionMatrix(): mat4 {
        return mat4.invert(this.#inverseProjectionMatrix, this.#projectionMatrix) ?? this.#inverseProjectionMatrix;
    }

    /**
     * [KO] 현재 적용된 픽셀 지터 오프셋(`[offsetX, offsetY]`)을 반환합니다.
     * [EN] Returns the currently applied pixel jitter offset (`[offsetX, offsetY]`).
     *
     * @returns
     * [KO] 지터 오프셋 튜플
     * [EN] Jitter offset tuple
     */
    get jitterOffset(): [number, number] {
        return this.#jitterOffset;
    }

    /**
     * [KO] TAA 연산을 위한 서브픽셀 지터 오프셋을 설정합니다.
     * [EN] Sets the sub-pixel jitter offset for TAA calculations.
     *
     * @param offsetX -
     * [KO] X축 지터 오프셋
     * [EN] X-axis jitter offset
     * @param offsetY -
     * [KO] Y축 지터 오프셋
     * [EN] Y-axis jitter offset
     */
    setJitterOffset(offsetX: number, offsetY: number) {
        this.#jitterOffset[0] = offsetX;
        this.#jitterOffset[1] = offsetY;
    }

    /**
     * [KO] 지터 오프셋을 `[0, 0]`으로 초기화합니다.
     * [EN] Resets the jitter offset to `[0, 0]`.
     */
    clearJitterOffset() {
        this.#jitterOffset[0] = 0;
        this.#jitterOffset[1] = 0;
    }

    /**
     * [KO] 오프스크린 렌더링 대상 `RenderTargetTexture`을 반환하거나 설정합니다. (`null`이면 기본 캔버스 스왑체인에 출력)
     * [EN] Gets or sets the offscreen `RenderTargetTexture` for this view (`null` renders to the default canvas swapchain).
     *
     * @returns
     * [KO] 연결된 `RenderTargetTexture` 인스턴스 또는 `null`
     * [EN] Bound `RenderTargetTexture` instance or `null`
     * @throws
     * [KO] `RenderTargetTexture` 인스턴스 또는 `null`이 아닌 값을 설정할 경우 에러 발생
     * [EN] Throws an error if the assigned value is not a `RenderTargetTexture` instance or `null`
     */
    get renderTarget(): RenderTargetTexture | null {
        return this.#renderTarget;
    }

    set renderTarget(value: RenderTargetTexture | null) {
        if (value !== null && !(value instanceof RenderTargetTexture)) {
            consoleAndThrowError('allow only RenderTargetTexture instance or null');
        }
        this.#renderTarget = value;
        if (value) {
            this.syncRenderTargetSize(value);
        } else {
            this.setPosition(this.#x, this.#y);
            this.setSize(this.#width, this.#height);
        }
    }

    /**
     * [KO] 지정된 `RenderTargetTexture`의 해상도에 맞춰 물리 픽셀 영역을 동기화합니다.
     * [EN] Synchronizes the physical pixel rectangle to match the given `RenderTargetTexture` dimensions.
     *
     * @param target -
     * [KO] 기준이 되는 `RenderTargetTexture` 인스턴스 (기본값: 현재 설정된 `renderTarget`)
     * [EN] Reference `RenderTargetTexture` instance (default: currently bound `renderTarget`)
     */
    syncRenderTargetSize(target: RenderTargetTexture | null = this.#renderTarget): void {
        if (!target || target.destroyed) return;
        const nextW = target.width;
        const nextH = target.height;
        const changed =
            this.#pixelRectArray[0] !== 0 ||
            this.#pixelRectArray[1] !== 0 ||
            this.#pixelRectArray[2] !== nextW ||
            this.#pixelRectArray[3] !== nextH;
        if (!changed) return;
        this.#pixelRectArray[0] = 0;
        this.#pixelRectArray[1] = 0;
        this.#pixelRectArray[2] = nextW;
        this.#pixelRectArray[3] = nextH;
        if (this.onResize) {
            this.onResize({
                target: this,
                screenRectObject: this.screenRectObject,
                pixelRectObject: this.pixelRectObject,
            });
        }
    }

    /**
     * [KO] 뷰의 위치(X, Y)를 설정하고 물리 픽셀 영역 좌표를 갱신합니다.
     * [EN] Sets the position (X, Y) of the view and updates the physical pixel rectangle coordinates.
     *
     * ### Example
     * ```typescript
     * // [KO] 픽셀 또는 퍼센트 단위로 뷰 위치 지정
     * // [EN] Set view position in pixels or percentage
     * view.setPosition(100, '50%');
     * ```
     *
     * @param x -
     * [KO] X 좌표 (픽셀 수치 또는 백분율 문자열)
     * [EN] X coordinate (pixel number or percentage string)
     * @param y -
     * [KO] Y 좌표 (픽셀 수치 또는 백분율 문자열)
     * [EN] Y coordinate (pixel number or percentage string)
     */
    setPosition(x: string | number = this.#x, y: string | number = this.#y) {
        const {sizeManager} = this.redGPUContext
        RedGPUContextSizeManager.validatePositionValue(x)
        RedGPUContextSizeManager.validatePositionValue(y)
        this.#x = x;
        this.#y = y;
        if (this.#renderTarget) {
            this.#pixelRectArray[0] = 0;
            this.#pixelRectArray[1] = 0;
            return;
        }
        const pixelRectObject = sizeManager.pixelRectObject
        const tX = RedGPUContextSizeManager.getPixelDimension(pixelRectObject, 'width', x)
        const tY = RedGPUContextSizeManager.getPixelDimension(pixelRectObject, 'height', y)
        this.#pixelRectArray[0] = Math.round(tX * (this.#x.toString().includes('%') ? 1 : sizeManager.renderScale * window.devicePixelRatio));
        this.#pixelRectArray[1] = Math.round(tY * (this.#y.toString().includes('%') ? 1 : sizeManager.renderScale * window.devicePixelRatio));
    }

    /**
     * [KO] 뷰의 크기(너비, 높이)를 설정하고 물리 픽셀 영역을 갱신하며, `onResize` 콜백이 등록되어 있으면 호출합니다.
     * [EN] Sets the size (width, height) of the view, updates the physical pixel rectangle, and invokes the `onResize` callback if registered.
     *
     * ### Example
     * ```typescript
     * // [KO] 픽셀 또는 퍼센트 단위로 뷰 크기 지정
     * // [EN] Set view size in pixels or percentage
     * view.setSize('100%', '100%');
     * ```
     *
     * @param w -
     * [KO] 너비 (픽셀 수치 또는 백분율 문자열)
     * [EN] Width (pixel number or percentage string)
     * @param h -
     * [KO] 높이 (픽셀 수치 또는 백분율 문자열)
     * [EN] Height (pixel number or percentage string)
     */
    setSize(w: string | number = this.#width, h: string | number = this.#height) {
        const {sizeManager} = this.redGPUContext
        RedGPUContextSizeManager.validateSizeValue(w)
        RedGPUContextSizeManager.validateSizeValue(h)
        this.#width = w;
        this.#height = h;
        if (this.#renderTarget) {
            this.syncRenderTargetSize(this.#renderTarget);
            return;
        }
        const pixelRectObject = sizeManager.pixelRectObject
        const tW = RedGPUContextSizeManager.getPixelDimension(pixelRectObject, 'width', w)
        const tH = RedGPUContextSizeManager.getPixelDimension(pixelRectObject, 'height', h)
        this.#pixelRectArray[2] = Math.max(1, Math.round(tW * (this.#width.toString().includes('%') ? 1 : sizeManager.renderScale * window.devicePixelRatio)));
        this.#pixelRectArray[3] = Math.max(1, Math.round(tH * (this.#height.toString().includes('%') ? 1 : sizeManager.renderScale * window.devicePixelRatio)));
        if (this.onResize) this.onResize({
            target: this,
            screenRectObject: this.screenRectObject,
            pixelRectObject: this.pixelRectObject
        })
    }
}

Object.freeze(ViewTransform)
export default ViewTransform
