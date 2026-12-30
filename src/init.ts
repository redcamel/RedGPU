import RedGPUContext from "./context/RedGPUContext";

const DEFAULT_REQUEST_ADAPTER_OPTIONS: GPURequestAdapterOptions = {
    powerPreference: "high-performance",
    forceFallbackAdapter: false,
};

/**
 * [KO] `RedGPU.init(canvas, options)` 호출 시 전달하는 선언적 초기화 옵션 인터페이스입니다.
 * [EN] Declarative initialization options interface passed to `RedGPU.init(canvas, options)`.
 *
 * @category Core
 */
export interface RedGPUInitOptions {
    /**
     * [KO] 초기화 성공 시 생성된 `RedGPUContext`를 전달받는 선택적 콜백 함수
     * [EN] Optional callback function receiving the created `RedGPUContext` upon successful initialization
     */
    onInitialized?: (redGPUContext: RedGPUContext) => void;
    /**
     * [KO] 초기화 실패 시 에러 메시지를 전달받는 선택적 콜백 함수
     * [EN] Optional callback function receiving an error message upon initialization failure
     */
    onFail?: (message?: string) => void;
    /**
     * [KO] GPU 디바이스 손실(`GPUDeviceLostInfo`) 발생 시 호출되는 선택적 콜백 함수
     * [EN] Optional callback function invoked when the GPU device is lost (`GPUDeviceLostInfo`)
     */
    onDestroy?: (info: GPUDeviceLostInfo) => void;
    /**
     * [KO] 캔버스 알파 합성 모드 (기본값: `'premultiplied'`)
     * [EN] Canvas alpha compositing mode (default: `'premultiplied'`)
     */
    alphaMode?: GPUCanvasAlphaMode;
    /**
     * [KO] WebGPU 어댑터 요청 옵션 (기본값: `{ powerPreference: 'high-performance', forceFallbackAdapter: false }`)
     * [EN] WebGPU adapter request options (default: `{ powerPreference: 'high-performance', forceFallbackAdapter: false }`)
     */
    requestAdapterOptions?: GPURequestAdapterOptions;
}

/**
 * [KO] WebGPU 어댑터와 디바이스를 비동기로 초기화하고 `RedGPUContext` 인스턴스를 생성합니다.
 * [EN] Asynchronously initializes the WebGPU adapter and device, and creates a `RedGPUContext` instance.
 *
 * ### Example
 * ```typescript
 * // [KO] 권장: 옵션 객체 + async/await 방식
 * // [EN] Recommended: options object + async/await style
 * const redGPUContext = await RedGPU.init(canvas, {
 *   alphaMode: 'premultiplied',
 *   onFail: (errorMessage) => console.error(errorMessage),
 * });
 *
 * // [KO] 기존 위치 인자 콜백 방식 (100% 호환)
 * // [EN] Legacy positional callback style (100% compatible)
 * await RedGPU.init(
 *   canvas,
 *   (ctx) => console.log(ctx),
 *   (errorMessage) => console.error(errorMessage)
 * );
 * ```
 *
 * @param canvas -
 * [KO] WebGPU 컨텍스트를 바인딩할 `HTMLCanvasElement`
 * [EN] `HTMLCanvasElement` to bind the WebGPU context
 * @param options -
 * [KO] 선언적 초기화 옵션 객체 (`RedGPUInitOptions`)
 * [EN] Declarative initialization options object (`RedGPUInitOptions`)
 * @returns
 * [KO] 초기화 성공 시 `RedGPUContext`, 실패 시 `null`을 반환하는 `Promise`
 * [EN] `Promise` resolving to `RedGPUContext` on success, or `null` on failure
 * @category Core
 */
function init(
    canvas: HTMLCanvasElement,
    options?: RedGPUInitOptions,
): Promise<RedGPUContext | null>;

/**
 * [KO] WebGPU 어댑터와 디바이스를 비동기로 초기화하고 콜백으로 `RedGPUContext`를 전달합니다.
 * [EN] Asynchronously initializes the WebGPU adapter and device, delivering `RedGPUContext` via callback.
 *
 * @param canvas -
 * [KO] WebGPU 컨텍스트를 바인딩할 `HTMLCanvasElement`
 * [EN] `HTMLCanvasElement` to bind the WebGPU context
 * @param onWebGPUInitialized -
 * [KO] 초기화 성공 시 생성된 `RedGPUContext`를 전달받는 콜백 함수
 * [EN] Callback function receiving the created `RedGPUContext` upon successful initialization
 * @param onFailInitialized -
 * [KO] 초기화 실패 시 에러 메시지를 전달받는 선택적 콜백 함수
 * [EN] Optional callback function receiving an error message upon initialization failure
 * @param onDestroy -
 * [KO] GPU 디바이스 손실(`GPUDeviceLostInfo`) 발생 시 호출되는 선택적 콜백 함수
 * [EN] Optional callback function invoked when the GPU device is lost (`GPUDeviceLostInfo`)
 * @param alphaMode -
 * [KO] 캔버스 알파 합성 모드 (기본값: `'premultiplied'`)
 * [EN] Canvas alpha compositing mode (default: `'premultiplied'`)
 * @param requestAdapterOptions -
 * [KO] WebGPU 어댑터 요청 옵션 (기본값: `{ powerPreference: 'high-performance', forceFallbackAdapter: false }`)
 * [EN] WebGPU adapter request options (default: `{ powerPreference: 'high-performance', forceFallbackAdapter: false }`)
 * @returns
 * [KO] 초기화 완료를 나타내는 `Promise<void>`
 * [EN] `Promise<void>` representing the completion of initialization
 * @category Core
 */
function init(
    canvas: HTMLCanvasElement,
    onWebGPUInitialized: (redGPUContext: RedGPUContext) => void,
    onFailInitialized?: (message?: string) => void,
    onDestroy?: (info: GPUDeviceLostInfo) => void,
    alphaMode?: GPUCanvasAlphaMode,
    requestAdapterOptions?: GPURequestAdapterOptions,
): Promise<void>;

async function init(
    canvas: HTMLCanvasElement,
    secondArg?: ((redGPUContext: RedGPUContext) => void) | RedGPUInitOptions,
    onFailInitialized?: (message?: string) => void,
    onDestroy?: (info: GPUDeviceLostInfo) => void,
    alphaMode?: GPUCanvasAlphaMode,
    requestAdapterOptions?: GPURequestAdapterOptions,
): Promise<RedGPUContext | null | void> {
    const hasPositionalTailArgs =
        onFailInitialized !== undefined ||
        onDestroy !== undefined ||
        alphaMode !== undefined ||
        requestAdapterOptions !== undefined;

    const isOptionsMode =
        !hasPositionalTailArgs &&
        (secondArg === undefined || (typeof secondArg === 'object' && secondArg !== null && !Array.isArray(secondArg)));

    const options: RedGPUInitOptions | null = isOptionsMode && secondArg !== undefined
        ? secondArg
        : null;

    const resolvedOnInitialized = isOptionsMode ? options?.onInitialized : secondArg;
    const resolvedOnFail = isOptionsMode ? options?.onFail : onFailInitialized;
    const resolvedOnDestroy = isOptionsMode ? options?.onDestroy : onDestroy;
    const resolvedAlphaMode: GPUCanvasAlphaMode = isOptionsMode
        ? (options?.alphaMode ?? 'premultiplied')
        : (alphaMode ?? 'premultiplied');
    const resolvedRequestAdapterOptions: GPURequestAdapterOptions = isOptionsMode
        ? (options?.requestAdapterOptions ?? DEFAULT_REQUEST_ADAPTER_OPTIONS)
        : (requestAdapterOptions ?? DEFAULT_REQUEST_ADAPTER_OPTIONS);

    const failReturn = isOptionsMode ? null : undefined;

    const gpu = typeof navigator !== 'undefined' ? navigator.gpu : undefined;
    if (!gpu) {
        const msg = 'WebGPU is not supported in this browser. Please use a modern browser with WebGPU enabled.';
        resolvedOnFail?.(msg);
        return failReturn;
    }

    const errorHandler = (e: unknown, defaultMsg: string) => {
        const errorInstance = e instanceof Error ? e : new Error(defaultMsg);
        const msg = generateErrorMessage(errorInstance, defaultMsg);
        console.error('\n============\n', msg, '\n============\n');
        resolvedOnFail?.(msg);
    };

    if (isOptionsMode) {
        if (resolvedOnInitialized !== undefined && !(resolvedOnInitialized instanceof Function)) {
            errorHandler(null, `Expected onInitialized to be a function, but received: ${resolvedOnInitialized}`);
            return null;
        }
    } else if (!(resolvedOnInitialized instanceof Function)) {
        errorHandler(null, `Expected onWebGPUInitialized to be a function, but received: ${resolvedOnInitialized}`);
        return;
    }

    if (!(canvas instanceof HTMLCanvasElement)) {
        errorHandler(null, `Expected canvas to be an HTMLCanvasElement, but received: ${canvas}`);
        return failReturn;
    }

    try {
        const adapter = await gpu.requestAdapter(resolvedRequestAdapterOptions);
        if (!adapter) {
            throw new Error("Failed to request WebGPU adapter. Check options or browser support.");
        }

        const gpuDeviceDescriptor: GPUDeviceDescriptor = {
            requiredFeatures: getRequiredFeature(adapter),
            requiredLimits: getRequiredLimits(adapter)
        };
        const device = await adapter.requestDevice(gpuDeviceDescriptor);
        if (!device) {
            throw new Error("Failed to request WebGPU device.");
        }

        const context = canvas.getContext('webgpu');
        if (!context) {
            throw new Error(`Failed to get WebGPU context from canvas: ${canvas.id || 'anonymous canvas'}`);
        }

        const redGPUContext = new RedGPUContext(canvas, adapter, device, context, resolvedAlphaMode, resolvedOnDestroy);
        resolvedOnInitialized?.(redGPUContext);
        if (isOptionsMode) {
            return redGPUContext;
        }

    } catch (e) {
        errorHandler(e, `Unexpected error occurred during WebGPU initialization: ${e instanceof Error ? e.message : String(e)}`);
        return failReturn;
    }
}
export default init
const getRequiredFeature = (adapter: GPUAdapter): GPUFeatureName[] => {
    const requiredFeatures: GPUFeatureName[] = [];
    const featuresToRequest: GPUFeatureName[] = [
        "texture-compression-astc",
        "texture-compression-bc",
        "texture-compression-etc2",
        "texture-formats-tier1",
        "indirect-first-instance",
        "float32-filterable",
        "timestamp-query"
    ];

    featuresToRequest.forEach(feature => {
        if (adapter?.features.has(feature)) {
            requiredFeatures.push(feature);
        }
    });
    return requiredFeatures
}
const getRequiredLimits = (adapter: GPUAdapter): Record<string, number> => {
    const requiredLimits: Record<string, number> = {};
    const limitKeys: (keyof GPUSupportedLimits)[] = [
        'maxBufferSize',
        'maxStorageBufferBindingSize',
        'maxSampledTexturesPerShaderStage',
        'maxSamplersPerShaderStage',
        'maxStorageBuffersPerShaderStage',
        'maxStorageTexturesPerShaderStage',
        'maxUniformBuffersPerShaderStage',
        'maxUniformBufferBindingSize',
        'maxBindGroups',
        'maxVertexAttributes',
        'maxVertexBuffers',
        'maxInterStageShaderVariables',
        'maxComputeWorkgroupStorageSize',
        'maxComputeInvocationsPerWorkgroup',
        'maxComputeWorkgroupSizeX',
        'maxComputeWorkgroupSizeY',
        'maxComputeWorkgroupSizeZ',
        'maxComputeWorkgroupsPerDimension',
        'maxTextureArrayLayers'
    ];
    limitKeys.forEach(key => {
        if (key !== '__brand') {
            if (adapter.limits[key]) requiredLimits[key] = adapter.limits[key];
        }
    });
    return requiredLimits;
}

const generateErrorMessage = (e: unknown, defaultMsg: string): string => {
    let msg = defaultMsg;
    if (e instanceof Error) {
        msg = e.message ?? defaultMsg;
        if (typeof e.stack === 'string') {
            msg += `\n\nStack Trace: ${e.stack}`;
        }
    } else {
        console.warn('generateErrorMessage function expected an Error instance, but got: ', e);
    }
    return msg;
}
