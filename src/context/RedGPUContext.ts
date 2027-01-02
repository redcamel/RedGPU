import ColorRGBA from "../color/ColorRGBA";
import View3D from "../display/view/View3D";
import PICKING_EVENT_TYPE from "../picking/PICKING_EVENT_TYPE";
import type {PickingNativeEventPayload} from "../picking/core/PickingEvent";
import ResourceManager from "../resources/core/resourceManager/ResourceManager";
import consoleAndThrowError from "../utils/consoleAndThrowError";
import validateUintRange from "../runtimeChecker/validateFunc/validateUintRange";
import getPreferredSrgbFormat from "../utils/texture/getPreferredSrgbFormat";
import AntialiasingManager from "../antialiasing/AntialiasingManager";
import RedGPUContextDetector from "./core/RedGPUContextDetector";
import RedGPUContextSizeManager, {IRedGPURectObject, RedResizeEvent} from "./core/RedGPUContextSizeManager";
import RedGPUContextViewContainer from "./core/RedGPUContextViewContainer";
import CommandEncoderManager from "../commandEncoderManager/CommandEncoderManager";
import RedGPUContextObserver from "./core/RedGPUContextObserver";
import GlobalStorageBufferManager from "../resources/buffer/globalStorageBufferManager/GlobalStorageBufferManager";

import DrawBufferManager from "../renderer/core/DrawBufferManager";

import Renderer from "../renderer/Renderer";

const UNCAPTURED_ERROR_WINDOW_MS = 1000;

/**
 * [KO] WebGPU 초기화 후 생성되는 최상위 컨텍스트 클래스로, GPU 디바이스/어댑터, 캔버스, `View3D` 컨테이너, 리소스·커맨드·안티앨리어싱 매니저를 통합 관리합니다.
 * [EN] Top-level context class created after WebGPU initialization, managing the GPU device/adapter, canvas, `View3D` container, and resource, command, and anti-aliasing managers.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * RedGPU.init(canvas, (redGPUContext) => {
 *     redGPUContext.backgroundColor = new RedGPU.Color.ColorRGBA(0, 0, 0, 1);
 * });
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/helloWorld/"></iframe>
 * @see [Hello World example](/RedGPU/examples/3d/helloWorld/)
 * @category Context
 */
class RedGPUContext extends RedGPUContextViewContainer {
    /**
     * [KO] 현재 실행 중인 `requestAnimationFrame` 루프 ID
     * [EN] Currently active `requestAnimationFrame` loop ID
     */
    currentRequestAnimationFrame: number = 0
    /**
     * [KO] 캔버스 크기 변경 시 호출되는 리사이즈 이벤트 콜백 (`RedResizeEvent<RedGPUContext>`)
     * [EN] Resize event callback invoked when the canvas size changes (`RedResizeEvent<RedGPUContext>`)
     */
    onResize: ((event: RedResizeEvent<RedGPUContext>) => void) | null = null;
    /**
     * [KO] 캡처되지 않은 WebGPU 에러(`uncapturederror`) 발생 시 호출되는 선택적 콜백
     * [EN] Optional callback invoked when an uncaptured WebGPU error (`uncapturederror`) occurs
     */
    onUncapturedError: ((event: GPUUncapturedErrorEvent, errorCountInWindow: number, isCircuitBreakerTripped: boolean) => void) | null = null;
    /**
     * [KO] 현재 프레임의 타임스탬프 (ms)
     * [EN] Timestamp of the current frame (ms)
     */
    currentTime: number = 0
    /**
     * [KO] 현재 컨텍스트를 렌더링 중인 대상 `Renderer` 인스턴스
     * [EN] Target `Renderer` instance currently rendering this context
     */
    targetRenderer: Renderer | null = null
    #configurationDescription: GPUCanvasConfiguration | null = null
    #gpuAdapter: GPUAdapter | null
    #alphaMode: GPUCanvasAlphaMode
    #gpuContext: GPUCanvasContext | null
    #gpuDevice: GPUDevice | null
    #htmlCanvas: HTMLCanvasElement | null
    #sizeManager: RedGPUContextSizeManager | null
    #detector: RedGPUContextDetector | null
    #resourceManager: ResourceManager | null
    #commandEncoderManager: CommandEncoderManager | null
    #antialiasingManager: AntialiasingManager
    #backgroundColor: ColorRGBA = new ColorRGBA(0, 0, 0, 1)
    #keyboardKeyBuffer: { [key: string]: boolean } = {}
    #globalVertexSSBO: GlobalStorageBufferManager | null
    #globalFragmentSSBO_PBR: GlobalStorageBufferManager | null
    #globalFragmentSSBO_BuiltIn: GlobalStorageBufferManager | null
    #destroyed: boolean = false
    #deviceEventController = new AbortController()
    #pageHideEventController = new AbortController()
    #onDestroy: ((info: GPUDeviceLostInfo) => void) | null = null
    #drawBufferManager: DrawBufferManager | null
    #boundingClientRect: DOMRect
    #onKeyDown: ((e: KeyboardEvent) => void) | null = null
    #onKeyUp: ((e: KeyboardEvent) => void) | null = null
    #onBlur: (() => void) | null = null
    #canvasListeners: { eventName: string, listener: EventListener }[] = []
    #observer: RedGPUContextObserver | null = null
    #uncapturedErrorWindowStart: number = 0
    #uncapturedErrorCountInWindow: number = 0
    #maxUncapturedErrorsPerSecond: number = 10

    /**
     * [KO] RedGPUContext 인스턴스를 생성합니다.
     * [EN] Creates a RedGPUContext instance.
     *
     * @param htmlCanvas -
     * [KO] 렌더링 대상 `HTMLCanvasElement`
     * [EN] Target `HTMLCanvasElement` for rendering
     * @param gpuAdapter -
     * [KO] 초기화된 WebGPU `GPUAdapter`
     * [EN] Initialized WebGPU `GPUAdapter`
     * @param gpuDevice -
     * [KO] 초기화된 WebGPU `GPUDevice`
     * [EN] Initialized WebGPU `GPUDevice`
     * @param gpuContext -
     * [KO] 캔버스 WebGPU 컨텍스트 (`GPUCanvasContext`)
     * [EN] Canvas WebGPU context (`GPUCanvasContext`)
     * @param alphaMode -
     * [KO] 캔버스 알파 합성 모드 (`GPUCanvasAlphaMode`)
     * [EN] Canvas alpha compositing mode (`GPUCanvasAlphaMode`)
     * @param onDestroy -
     * [KO] 디바이스 파괴 시 호출될 선택적 콜백 함수
     * [EN] Optional callback function invoked when the device is destroyed
     */
    constructor(
        htmlCanvas: HTMLCanvasElement,
        gpuAdapter: GPUAdapter,
        gpuDevice: GPUDevice,
        gpuContext: GPUCanvasContext,
        alphaMode: GPUCanvasAlphaMode,
        onDestroy?: (info: GPUDeviceLostInfo) => void
    ) {
        super()
        this.#gpuAdapter = gpuAdapter
        this.#gpuDevice = gpuDevice
        this.#gpuContext = gpuContext
        this.#alphaMode = alphaMode
        this.#htmlCanvas = htmlCanvas
        if (onDestroy) this.#onDestroy = onDestroy
        this.#sizeManager = new RedGPUContextSizeManager(this)
        this.#detector = new RedGPUContextDetector(this)
        this.#resourceManager = new ResourceManager(this)
        this.#resourceManager.initPresets()
        this.#commandEncoderManager = new CommandEncoderManager(this)
        this.#antialiasingManager = new AntialiasingManager()
        this.#drawBufferManager = new DrawBufferManager(this)
        this.#globalVertexSSBO = new GlobalStorageBufferManager(this, this.#resourceManager.GLOBAL_VERTEX_STRUCT.size, 2000, "GLOBAL_VERTEX_BUFFER")
        this.#globalFragmentSSBO_PBR = new GlobalStorageBufferManager(this, this.#resourceManager.GLOBAL_FRAGMENT_STRUCT_PBR.size, 1024, "GLOBAL_FRAGMENT_BUFFER")
        this.#globalFragmentSSBO_BuiltIn = new GlobalStorageBufferManager(this, this.#resourceManager.GLOBAL_FRAGMENT_STRUCT_BUILT_IN.size, 1024, "GLOBAL_FRAGMENT_BUILT_IN_BUFFER")
        this.#initializeLifecycleEvents()
        const {observer, configurationDescription, boundingClientRect} = this.#initialize()
        this.#observer = observer
        this.#configurationDescription = configurationDescription
        this.#boundingClientRect = boundingClientRect
    }

    /**
     * [KO] `RedGPUContext` 인스턴스 식별자입니다. 번들러 난독화 환경에서도 안전하게 타입을 판별합니다.
     * [EN] Type guard flag for `RedGPUContext` instances, safe under bundler class-name minification.
     *
     * @returns
     * [KO] 항상 `true`
     * [EN] Always `true`
     */
    get isRedGPUContext(): boolean {
        return true;
    }

    /**
     * [KO] 드로우 버퍼 매니저(`DrawBufferManager`)를 반환합니다.
     * [EN] Returns the draw buffer manager (`DrawBufferManager`).
     *
     * @returns
     * [KO] `DrawBufferManager` 인스턴스
     * [EN] `DrawBufferManager` instance
     */
    get drawBufferManager(): DrawBufferManager {
        return this.#require(this.#drawBufferManager, 'drawBufferManager');
    }

    /**
     * [KO] 컨텍스트가 파기(`destroy`)되었는지 여부를 반환합니다.
     * [EN] Returns whether the context has been destroyed.
     *
     * @returns
     * [KO] 컨텍스트 파기 여부
     * [EN] Whether the context is destroyed
     */
    get destroyed(): boolean {
        return this.#destroyed;
    }

    /**
     * [KO] 커맨드 인코더 매니저(`CommandEncoderManager`)를 반환합니다.
     * [EN] Returns the command encoder manager (`CommandEncoderManager`).
     *
     * @returns
     * [KO] `CommandEncoderManager` 인스턴스
     * [EN] `CommandEncoderManager` instance
     */
    get commandEncoderManager(): CommandEncoderManager {
        return this.#require(this.#commandEncoderManager, 'commandEncoderManager');
    }

    /**
     * [KO] 글로벌 버텍스 스토리지 버퍼 매니저(`GlobalStorageBufferManager`)를 반환합니다.
     * [EN] Returns the global vertex storage buffer manager (`GlobalStorageBufferManager`).
     *
     * @returns
     * [KO] 글로벌 버텍스 `GlobalStorageBufferManager` 인스턴스
     * [EN] Global vertex `GlobalStorageBufferManager` instance
     */
    get globalVertexSSBO(): GlobalStorageBufferManager {
        return this.#require(this.#globalVertexSSBO, 'globalVertexSSBO');
    }

    /**
     * [KO] HTML 캔버스의 `DOMRect` 영역 정보를 반환합니다.
     * [EN] Returns the `DOMRect` bounding area of the HTML canvas.
     *
     * @returns
     * [KO] 캔버스 `DOMRect` 객체
     * [EN] Canvas `DOMRect` object
     */
    get boundingClientRect(): DOMRect {
        return this.#boundingClientRect
    }

    /**
     * [KO] 안티앨리어싱 매니저(`AntialiasingManager`)를 반환합니다.
     * [EN] Returns the anti-aliasing manager (`AntialiasingManager`).
     *
     * @returns
     * [KO] `AntialiasingManager` 인스턴스
     * [EN] `AntialiasingManager` instance
     */
    get antialiasingManager(): AntialiasingManager {
        return this.#antialiasingManager;
    }

    /**
     * [KO] PBR 머티리얼용 글로벌 프래그먼트 스토리지 버퍼 매니저(`GlobalStorageBufferManager`)를 반환합니다.
     * [EN] Returns the global fragment storage buffer manager (`GlobalStorageBufferManager`) for PBR materials.
     *
     * @returns
     * [KO] PBR용 글로벌 프래그먼트 `GlobalStorageBufferManager` 인스턴스
     * [EN] Global fragment `GlobalStorageBufferManager` instance for PBR
     */
    get globalFragmentSSBO_PBR(): GlobalStorageBufferManager {
        return this.#require(this.#globalFragmentSSBO_PBR, 'globalFragmentSSBO_PBR');
    }

    /**
     * [KO] 빌트인 머티리얼용 글로벌 프래그먼트 스토리지 버퍼 매니저(`GlobalStorageBufferManager`)를 반환합니다.
     * [EN] Returns the global fragment storage buffer manager (`GlobalStorageBufferManager`) for built-in materials.
     *
     * @returns
     * [KO] 빌트인용 글로벌 프래그먼트 `GlobalStorageBufferManager` 인스턴스
     * [EN] Global fragment `GlobalStorageBufferManager` instance for built-in materials
     */
    get globalFragmentSSBO_BuiltIn(): GlobalStorageBufferManager {
        return this.#require(this.#globalFragmentSSBO_BuiltIn, 'globalFragmentSSBO_BuiltIn');
    }

    /**
     * [KO] 하드웨어 및 브라우저 환경 감지 매니저(`RedGPUContextDetector`)를 반환합니다.
     * [EN] Returns the hardware and browser environment detector (`RedGPUContextDetector`).
     *
     * @returns
     * [KO] `RedGPUContextDetector` 인스턴스
     * [EN] `RedGPUContextDetector` instance
     */
    get detector(): RedGPUContextDetector {
        return this.#require(this.#detector, 'detector');
    }

    /**
     * [KO] 컨텍스트의 기본 배경색(`ColorRGBA`)을 반환하거나 설정합니다.
     * [EN] Gets or sets the default background color (`ColorRGBA`) of the context.
     *
     * @returns
     * [KO] 배경색 `ColorRGBA` 인스턴스
     * [EN] Background `ColorRGBA` instance
     * @throws
     * [KO] 설정 시 `ColorRGBA` 인스턴스가 아닐 경우 에러 발생
     * [EN] Throws an error when setting a value that is not a `ColorRGBA` instance
     */
    get backgroundColor(): ColorRGBA {
        return this.#backgroundColor;
    }

    set backgroundColor(value: ColorRGBA) {
        if (!(value instanceof ColorRGBA)) consoleAndThrowError('allow only ColorRGBA instance')
        this.#backgroundColor = value;
    }

    /**
     * [KO] WebGPU 캔버스 구성 정보(`GPUCanvasConfiguration`)를 반환합니다.
     * [EN] Returns the WebGPU canvas configuration (`GPUCanvasConfiguration`).
     *
     * @returns
     * [KO] `GPUCanvasConfiguration` 객체
     * [EN] `GPUCanvasConfiguration` object
     */
    get configurationDescription(): GPUCanvasConfiguration {
        return this.#require(this.#configurationDescription, 'configurationDescription');
    }

    /**
     * [KO] WebGPU 어댑터(`GPUAdapter`)를 반환합니다.
     * [EN] Returns the WebGPU adapter (`GPUAdapter`).
     *
     * @returns
     * [KO] `GPUAdapter` 인스턴스
     * [EN] `GPUAdapter` instance
     */
    get gpuAdapter(): GPUAdapter {
        return this.#require(this.#gpuAdapter, 'gpuAdapter');
    }

    /**
     * [KO] WebGPU 캔버스 컨텍스트(`GPUCanvasContext`)를 반환합니다.
     * [EN] Returns the WebGPU canvas context (`GPUCanvasContext`).
     *
     * @returns
     * [KO] `GPUCanvasContext` 인스턴스
     * [EN] `GPUCanvasContext` instance
     */
    get gpuContext(): GPUCanvasContext {
        return this.#require(this.#gpuContext, 'gpuContext');
    }

    /**
     * [KO] 캔버스의 알파 합성 모드(`GPUCanvasAlphaMode`)를 반환하거나 설정합니다.
     * [EN] Gets or sets the alpha compositing mode (`GPUCanvasAlphaMode`) of the canvas.
     *
     * @returns
     * [KO] 현재 설정된 `GPUCanvasAlphaMode`
     * [EN] Currently configured `GPUCanvasAlphaMode`
     */
    get alphaMode(): GPUCanvasAlphaMode {
        return this.#alphaMode;
    }

    set alphaMode(value: GPUCanvasAlphaMode) {
        this.#alphaMode = value;
        this.#configure()
    }

    /**
     * [KO] WebGPU 논리 디바이스(`GPUDevice`)를 반환합니다.
     * [EN] Returns the WebGPU logical device (`GPUDevice`).
     *
     * @returns
     * [KO] `GPUDevice` 인스턴스
     * [EN] `GPUDevice` instance
     */
    get gpuDevice(): GPUDevice {
        return this.#require(this.#gpuDevice, 'gpuDevice');
    }

    /**
     * [KO] 렌더링 대상 `HTMLCanvasElement`를 반환합니다.
     * [EN] Returns the target `HTMLCanvasElement` for rendering.
     *
     * @returns
     * [KO] `HTMLCanvasElement` 인스턴스
     * [EN] `HTMLCanvasElement` instance
     */
    get htmlCanvas(): HTMLCanvasElement {
        return this.#require(this.#htmlCanvas, 'htmlCanvas');
    }

    /**
     * [KO] GPU 리소스 매니저(`ResourceManager`)를 반환합니다.
     * [EN] Returns the GPU resource manager (`ResourceManager`).
     *
     * @returns
     * [KO] `ResourceManager` 인스턴스
     * [EN] `ResourceManager` instance
     */
    get resourceManager(): ResourceManager {
        return this.#require(this.#resourceManager, 'resourceManager');
    }

    /**
     * [KO] 키보드 키 입력 상태 버퍼를 반환하거나 설정합니다.
     * [EN] Gets or sets the keyboard key input state buffer.
     *
     * @returns
     * [KO] 키별 눌림 상태 맵 (`{ [key: string]: boolean }`)
     * [EN] Key press state map (`{ [key: string]: boolean }`)
     */
    get keyboardKeyBuffer(): { [p: string]: boolean } {
        return this.#keyboardKeyBuffer;
    }

    set keyboardKeyBuffer(value: { [p: string]: boolean }) {
        this.#keyboardKeyBuffer = value;
    }

    /**
     * [KO] 캔버스 크기 및 해상도 관리 매니저(`RedGPUContextSizeManager`)를 반환합니다.
     * [EN] Returns the canvas size and resolution manager (`RedGPUContextSizeManager`).
     *
     * @returns
     * [KO] `RedGPUContextSizeManager` 인스턴스
     * [EN] `RedGPUContextSizeManager` instance
     */
    get sizeManager(): RedGPUContextSizeManager {
        return this.#require(this.#sizeManager, 'sizeManager');
    }

    /**
     * [KO] 캔버스의 가로 크기(숫자 또는 `px`/`%` 문자열)를 반환하거나 설정합니다.
     * [EN] Gets or sets the canvas width (number or `px`/`%` string).
     *
     * @returns
     * [KO] 설정된 가로 크기 값
     * [EN] Configured width value
     */
    get width(): number | string {
        return this.sizeManager.width;
    }

    set width(value: number | string) {
        this.sizeManager.width = value;
    }

    /**
     * [KO] 캔버스의 세로 크기(숫자 또는 `px`/`%` 문자열)를 반환하거나 설정합니다.
     * [EN] Gets or sets the canvas height (number or `px`/`%` string).
     *
     * @returns
     * [KO] 설정된 세로 크기 값
     * [EN] Configured height value
     */
    get height(): number | string {
        return this.sizeManager.height;
    }

    set height(value: number | string) {
        this.sizeManager.height = value;
    }

    /**
     * [KO] CSS 논리 픽셀 단위의 화면 영역 정보를 반환합니다.
     * [EN] Returns the screen area information in CSS logical pixels.
     *
     * @returns
     * [KO] CSS 픽셀 영역 객체 (`IRedGPURectObject`)
     * [EN] CSS pixel rect object (`IRedGPURectObject`)
     */
    get screenRectObject(): IRedGPURectObject {
        return this.sizeManager.screenRectObject
    }

    /**
     * [KO] 물리 픽셀 단위의 렌더링 영역 정보를 반환합니다.
     * [EN] Returns the rendering area information in physical pixels.
     *
     * @returns
     * [KO] 물리 픽셀 영역 객체 (`IRedGPURectObject`)
     * [EN] Physical pixel rect object (`IRedGPURectObject`)
     */
    get pixelRectObject(): IRedGPURectObject {
        return this.sizeManager.pixelRectObject
    }

    /**
     * [KO] 렌더링 해상도 배율을 반환하거나 설정합니다.
     * [EN] Gets or sets the rendering resolution scale factor.
     *
     * @returns
     * [KO] 현재 렌더링 스케일 배율
     * [EN] Current rendering scale factor
     */
    get renderScale(): number {
        return this.sizeManager.renderScale;
    }

    set renderScale(value: number) {
        this.sizeManager.renderScale = value;
        this.viewList.forEach((view: View3D) => {
            view.setPosition()
            view.setSize()
        })
    }

    #require<T>(value: T | null, name: string): T {
        if (value === null) {
            throw new Error(`RedGPUContext.${name} is not available (context has been destroyed).`);
        }
        return value;
    }

    /**
     * [KO] RedGPUContext 인스턴스를 파기하고 등록된 모든 뷰, 매니저, 이벤트 리스너 및 WebGPU 디바이스 리소스를 해제합니다.
     * [EN] Destroys the RedGPUContext instance and releases all registered views, managers, event listeners, and WebGPU device resources.
     *
     * @param removeCanvas -
     * [KO] 파기 시 호스트 `<canvas>` DOM 노드를 함께 제거할지 여부 (기본값: `false`, 호스트 DOM 보존)
     * [EN] Whether to also remove the host `<canvas>` DOM node on destroy (default: `false`, preserves host DOM)
     */
    destroy(removeCanvas: boolean = false): void {
        this.#destroyInternal(removeCanvas);
    }

    #destroyInternal(removeCanvas: boolean = false): void {
        if (this.#destroyed) return;
        this.#destroyed = true;

        window?.cancelAnimationFrame(this.currentRequestAnimationFrame);
        this.#deviceEventController.abort();

        this.targetRenderer?.destroy(this);
        if (this.#gpuContext) {
            try {
                this.#gpuContext.unconfigure();
            } catch (e) {
                console.warn('⚠️ Canvas Context unconfigure 실패:', e);
            }
        }
        this.#observer?.destroy();
        this.#observer = null;
        this.#sizeManager?.destroy();
        this.#sizeManager = null;

        this.#clearEvent();

        if (this.#htmlCanvas) {
            this.#htmlCanvas.width = 0;
            this.#htmlCanvas.height = 0;
            if (removeCanvas) {
                this.#htmlCanvas.remove();
            }
        }

        for (const view of this.viewList) {
            view.destroy();
        }
        this.removeAllViews();

        if (this.#drawBufferManager) {
            this.#drawBufferManager.destroy();
            this.#drawBufferManager = null;
        }

        // [KO] 1단계: 뷰·드로우버퍼 파기 중 예약된 지연 소멸 리소스를 ResourceManager가 살아있는 상태에서 우선 정리
        // [EN] Phase 1: Flush deferred destroys queued during view/buffer teardown while ResourceManager is still active
        this.#commandEncoderManager?.resetAll?.();

        // [KO] 2단계: ResourceManager 관리 리소스 일괄 파기 (내부에서 CommandEncoderManager에 추가 지연 소멸을 예약할 수 있음)
        // [EN] Phase 2: Destroy all managed resources (may queue raw GPU resources into CommandEncoderManager)
        if (this.#resourceManager) {
            this.#resourceManager.destroy();
            this.#resourceManager = null;
        }

        // [KO] 3단계: 2단계에서 예약된 원시 GPUBuffer/GPUTexture 지연 소멸까지 완전 플러시 후 CommandEncoderManager 최종 파기
        // [EN] Phase 3: Flush remaining raw GPU resources queued during Phase 2 and destroy CommandEncoderManager
        if (this.#commandEncoderManager) {
            this.#commandEncoderManager.destroy();
            this.#commandEncoderManager = null;
        }

        if (this.#globalVertexSSBO) {
            this.#globalVertexSSBO.destroy();
            this.#globalVertexSSBO = null;
        }
        if (this.#globalFragmentSSBO_PBR) {
            this.#globalFragmentSSBO_PBR.destroy();
            this.#globalFragmentSSBO_PBR = null;
        }
        if (this.#globalFragmentSSBO_BuiltIn) {
            this.#globalFragmentSSBO_BuiltIn.destroy();
            this.#globalFragmentSSBO_BuiltIn = null;
        }

        this.#pageHideEventController.abort();

        this.#detector?.destroy();
        this.#detector = null;
        if (this.#gpuDevice) {
            this.#gpuDevice.destroy();
        } else {
            this.#onDestroy = null;
        }
        this.#gpuAdapter = null;
        this.#gpuDevice = null;
        this.#gpuContext = null;
        this.#configurationDescription = null;
        this.#htmlCanvas = null;
    }

    /**
     * [KO] 컨텍스트(캔버스)의 가로 및 세로 크기를 설정합니다.
     * [EN] Sets the width and height of the context (canvas).
     *
     * @param w -
     * [KO] 가로 크기 (기본값: 현재 설정된 `width`)
     * [EN] Width (default: currently configured `width`)
     * @param h -
     * [KO] 세로 크기 (기본값: 현재 설정된 `height`)
     * [EN] Height (default: currently configured `height`)
     */
    setSize(w: string | number = this.width, h: string | number = this.height) {
        this.sizeManager.setSize(w, h)
    }

    /**
     * [KO] 1초(`1000ms`) 윈도우 내 `uncapturederror` 발생 시 렌더 루프 서킷브레이커가 발동되는 임계 횟수를 반환하거나 설정합니다. (기본값: `10`, 최소 `1`)
     * [EN] Gets or sets the `uncapturederror` threshold within a 1-second (`1000ms`) window at which the render-loop circuit breaker trips. (default: `10`, minimum: `1`)
     *
     * @returns
     * [KO] 초당 최대 미포착 에러 허용 횟수
     * [EN] Maximum uncaptured errors allowed per second
     */
    get maxUncapturedErrorsPerSecond(): number {
        return this.#maxUncapturedErrorsPerSecond;
    }

    set maxUncapturedErrorsPerSecond(value: number) {
        validateUintRange(value, 1);
        this.#maxUncapturedErrorsPerSecond = value;
    }

    #clearEvent() {
        if (this.#onKeyUp) window?.removeEventListener('keyup', this.#onKeyUp)
        if (this.#onKeyDown) window?.removeEventListener('keydown', this.#onKeyDown)
        if (this.#onBlur) window?.removeEventListener('blur', this.#onBlur)
        this.#onKeyUp = null
        this.#onKeyDown = null
        this.#onBlur = null

        const htmlCanvas = this.#htmlCanvas;
        if (htmlCanvas) {
            this.#canvasListeners.forEach(({eventName, listener}) => {
                htmlCanvas.removeEventListener(eventName, listener);
            });
        }
        this.#canvasListeners = [];

        this.onResize = null;
        this.onUncapturedError = null;
        this.#keyboardKeyBuffer = {};
    }

    #initializeLifecycleEvents() {
        const device = this.gpuDevice;
        const uncapturedErrorHandler = (event: GPUUncapturedErrorEvent) => {
            if (this.#destroyed) return;
            const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
            if (this.#uncapturedErrorCountInWindow === 0 || now - this.#uncapturedErrorWindowStart > UNCAPTURED_ERROR_WINDOW_MS) {
                this.#uncapturedErrorWindowStart = now;
                this.#uncapturedErrorCountInWindow = 0;
            }
            const errorCount = ++this.#uncapturedErrorCountInWindow;
            const tripped = errorCount >= this.#maxUncapturedErrorsPerSecond;

            console.warn(
                `[RedGPU] Uncaptured WebGPU error (${errorCount}/${this.#maxUncapturedErrorsPerSecond} in 1s):`,
                event.error?.message ?? event
            );

            if (tripped) {
                console.error('[RedGPU] Circuit breaker tripped due to uncaptured WebGPU error burst. Stopping render loop.');
                this.#uncapturedErrorWindowStart = 0;
                this.#uncapturedErrorCountInWindow = 0;
                if (this.targetRenderer) {
                    this.targetRenderer.stop(this);
                } else {
                    window?.cancelAnimationFrame(this.currentRequestAnimationFrame);
                    this.currentRequestAnimationFrame = 0;
                }
            }

            this.onUncapturedError?.(event, errorCount, tripped);
        };
        device.addEventListener('uncapturederror', uncapturedErrorHandler, {signal: this.#deviceEventController.signal});

        device.lost.then((info: GPUDeviceLostInfo) => {
            if (info.reason !== 'destroyed') {
                console.warn(info);
                console.warn(`Device lost occurred (${info.reason}): ${info.message}`);
            }
            this.#deviceEventController.abort();
            if (!this.#destroyed) {
                this.#destroyInternal();
            }
            const onDestroy = this.#onDestroy;
            this.#onDestroy = null;
            onDestroy?.(info);
        });

        const pageHideHandler = (event: PageTransitionEvent) => {
            if (event.persisted) return;
            this.#pageHideEventController.abort();
            this.#destroyInternal();
        };
        window?.addEventListener('pagehide', pageHideHandler, {signal: this.#pageHideEventController.signal});
    }

    #updateBoundingClientRect() {
        if (this.#destroyed || !this.#htmlCanvas) return;
        this.#boundingClientRect = this.#htmlCanvas.getBoundingClientRect();
    }

    #initialize() {
        const htmlCanvas = this.htmlCanvas;
        const configurationDescription = this.#configure()
        const boundingClientRect = htmlCanvas.getBoundingClientRect();
        this.#boundingClientRect = boundingClientRect;
        this.sizeManager.setSize('100%', '100%')
        const observer = new RedGPUContextObserver(this, () => this.#updateBoundingClientRect())
        const eventList = this.detector.isMobile ?
            [
                'click',
                'touchmove',
                'touchstart',
                'touchend'
            ]
            :
            [
                'click',
                'mousemove',
                'mousedown',
                'mouseup'
            ]
        eventList.forEach((eventName) => {
            const eventMap: Record<string, string> = (
                this.detector.isMobile
                    ?
                    {
                        click: PICKING_EVENT_TYPE.CLICK,
                        touchmove: PICKING_EVENT_TYPE.MOVE,
                        touchstart: PICKING_EVENT_TYPE.DOWN,
                        touchend: PICKING_EVENT_TYPE.UP,
                    } :
                    {
                        click: PICKING_EVENT_TYPE.CLICK,
                        mousemove: PICKING_EVENT_TYPE.MOVE,
                        mousedown: PICKING_EVENT_TYPE.DOWN,
                        mouseup: PICKING_EVENT_TYPE.UP,
                    }
            )
            const listener = (e: Event) => {
                const eventTypeForDevice = eventMap[e.type];
                const scale = (window.devicePixelRatio || 1) * (this.renderScale || 1);
                const {viewList} = this;
                const isMouseEvent = e instanceof MouseEvent;
                const touchEvent = typeof TouchEvent !== 'undefined' && e instanceof TouchEvent ? e : null;
                const firstTouch = touchEvent?.touches[0];
                const isTouchEvent = this.detector.isMobile && Boolean(firstTouch);
                const modifierEvent = isMouseEvent ? e : touchEvent;
                let touchCanvasX = 0;
                let touchCanvasY = 0;
                if (isTouchEvent && firstTouch && this.#htmlCanvas) {
                    const rect = this.#htmlCanvas.getBoundingClientRect();
                    touchCanvasX = firstTouch.clientX - rect.left;
                    touchCanvasY = firstTouch.clientY - rect.top;
                }
                for (let i = 0, len = viewList.length; i < len; i++) {
                    const view = viewList[i];
                    const {pixelRectArray} = view;
                    if (isTouchEvent) {
                        view.pickingManager.mouseX = touchCanvasX - pixelRectArray[0] / scale;
                        view.pickingManager.mouseY = touchCanvasY - pixelRectArray[1] / scale;
                    } else if (isMouseEvent) {
                        view.pickingManager.mouseX = e.offsetX - pixelRectArray[0] / scale;
                        view.pickingManager.mouseY = e.offsetY - pixelRectArray[1] / scale;
                    }
                    const eventPayload: PickingNativeEventPayload = {
                        type: eventTypeForDevice,
                        nativeEvent: e,
                        clientX: isMouseEvent ? e.clientX : (firstTouch?.clientX ?? 0),
                        clientY: isMouseEvent ? e.clientY : (firstTouch?.clientY ?? 0),
                        offsetX: isMouseEvent ? e.offsetX : 0,
                        offsetY: isMouseEvent ? e.offsetY : 0,
                        screenX: isMouseEvent ? e.screenX : (firstTouch?.screenX ?? 0),
                        screenY: isMouseEvent ? e.screenY : (firstTouch?.screenY ?? 0),
                        pageX: isMouseEvent ? e.pageX : (firstTouch?.pageX ?? 0),
                        pageY: isMouseEvent ? e.pageY : (firstTouch?.pageY ?? 0),
                        button: isMouseEvent ? e.button : 0,
                        buttons: isMouseEvent ? e.buttons : 0,
                        ctrlKey: modifierEvent?.ctrlKey ?? false,
                        shiftKey: modifierEvent?.shiftKey ?? false,
                        altKey: modifierEvent?.altKey ?? false,
                        metaKey: modifierEvent?.metaKey ?? false,
                    };
                    if (eventTypeForDevice === PICKING_EVENT_TYPE.CLICK) {
                        view.pickingManager.lastMouseClickEvent = eventPayload
                    } else {
                        view.pickingManager.lastMouseEvent = eventPayload
                    }
                }
            }
            htmlCanvas.addEventListener(eventName, listener)
            this.#canvasListeners.push({eventName, listener})
        })
        {
            this.#onKeyDown = (e: KeyboardEvent) => {
                this.#keyboardKeyBuffer[e.key] = true
            };
            this.#onKeyUp = (e: KeyboardEvent) => {
                this.#keyboardKeyBuffer[e.key] = false;
                const lower = e.key.toLowerCase();
                const upper = e.key.toUpperCase();
                if (lower !== upper) {
                    this.#keyboardKeyBuffer[lower] = false;
                    this.#keyboardKeyBuffer[upper] = false;
                }
            };
            this.#onBlur = () => {
                for (const key in this.#keyboardKeyBuffer) {
                    this.#keyboardKeyBuffer[key] = false;
                }
            };
            window?.addEventListener('keyup', this.#onKeyUp);
            window?.addEventListener('keydown', this.#onKeyDown);
            window?.addEventListener('blur', this.#onBlur);
        }
        return {observer, configurationDescription, boundingClientRect};
    }

    #configure() {
        const gpuDevice = this.gpuDevice;
        const gpuContext = this.gpuContext;
        const presentationFormat: GPUTextureFormat = navigator.gpu.getPreferredCanvasFormat();
        const srgbFormat: GPUTextureFormat = getPreferredSrgbFormat(presentationFormat);
        const viewFormats: GPUTextureFormat[] = srgbFormat !== presentationFormat ? [srgbFormat] : [];
        this.#configurationDescription = {
            device: gpuDevice,
            format: presentationFormat,
            viewFormats,
            alphaMode: this.#alphaMode,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        };
        gpuContext.configure(this.#configurationDescription);
        return this.#configurationDescription;
    }

}


Object.freeze(RedGPUContext)
export default RedGPUContext
