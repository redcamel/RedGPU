import RedGPUContext from "../../../context/RedGPUContext";
import type {ResourceState} from "../../core/resourceManager/ResourceManager";
import type {WGSLStructMemberInfo} from "../../wgslParser/core/WGSLParserTypes";
import type {TypedArrayConstructor} from "../../wgslParser/core/WGSLUniformTypes";
import ABaseBuffer, {
    GPU_BUFFER_DATA_SYMBOL,
    GPU_BUFFER_DATA_SYMBOL_F32,
    GPU_BUFFER_DATA_SYMBOL_U32,
    GPU_BUFFER_SYMBOL
} from "./ABaseBuffer";

/**
 * [KO] `AUniformBaseBuffer.writeOnlyBuffer`의 대상 유니폼 레이아웃 정보 타입입니다.
 * [EN] Target uniform layout info type for `AUniformBaseBuffer.writeOnlyBuffer`.
 * @category Buffer
 */
export type UniformWriteTarget = Pick<WGSLStructMemberInfo, 'uniformOffset' | 'View'>;

/**
 * [KO] `AUniformBaseBuffer.writeOnlyBuffer`에 기록 가능한 값 타입입니다.
 * [EN] Value types writable via `AUniformBaseBuffer.writeOnlyBuffer`.
 * @category Buffer
 */
export type UniformWriteValue = number | boolean | ArrayLike<number>;

/**
 * [KO] 임의 값이 `UniformWriteValue`인지 판별하는 타입 가드입니다.
 * [EN] Type guard checking whether an unknown value is a valid `UniformWriteValue`.
 * @category Buffer
 */
export const isUniformWriteValue = (value: unknown): value is UniformWriteValue =>
    typeof value === 'number' ||
    typeof value === 'boolean' ||
    Array.isArray(value) ||
    (ArrayBuffer.isView(value) && !(value instanceof DataView));

type ScratchTypedArray = Float32Array | Uint32Array | Int32Array;

const createScratchViews = (
    Ctor: Float32ArrayConstructor | Uint32ArrayConstructor | Int32ArrayConstructor
): Record<number, ScratchTypedArray> => {
    const base = new Ctor(16);
    return {
        1: base.subarray(0, 1),
        2: base.subarray(0, 2),
        3: base.subarray(0, 3),
        4: base.subarray(0, 4),
        6: base.subarray(0, 6),
        8: base.subarray(0, 8),
        9: base.subarray(0, 9),
        12: base.subarray(0, 12),
        16: base,
    };
};

const SCRATCH_F32_VIEWS = createScratchViews(Float32Array);
const SCRATCH_U32_VIEWS = createScratchViews(Uint32Array);
const SCRATCH_I32_VIEWS = createScratchViews(Int32Array);

const getScratchViews = (ViewCtor: TypedArrayConstructor) => {
    if (ViewCtor === Float32Array) return SCRATCH_F32_VIEWS;
    if (ViewCtor === Uint32Array) return SCRATCH_U32_VIEWS;
    if (ViewCtor === Int32Array) return SCRATCH_I32_VIEWS;
    return null;
};

/**
 * [KO] 유니폼 버퍼 리소스의 기본 추상 클래스입니다.
 * [EN] Abstract base class for uniform buffer resources.
 *
 * [KO] CPU 측 `ArrayBuffer`와 `Float32Array`/`Uint32Array` 뷰를 함께 보관합니다.
 * [EN] Keeps the CPU-side `ArrayBuffer` along with `Float32Array`/`Uint32Array` views.
 *
 * ::: warning
 * [KO] 이 클래스는 추상 클래스이므로 직접 인스턴스를 생성할 수 없습니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is an abstract class, so you cannot create an instance directly.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Buffer
 */
abstract class AUniformBaseBuffer<T extends ResourceState = ResourceState> extends ABaseBuffer<T> {
    [GPU_BUFFER_DATA_SYMBOL]: ArrayBuffer | null = null;
    [GPU_BUFFER_DATA_SYMBOL_F32]: Float32Array | null = null;
    [GPU_BUFFER_DATA_SYMBOL_U32]: Uint32Array | null = null;
    #uniformBufferDescriptor: GPUBufferDescriptor
    #size: number = 0
    #destroyed: boolean = false

    /**
     * [KO] GPU 유니폼 버퍼를 생성하고 초기 데이터를 기록합니다.
     * [EN] Creates the GPU uniform buffer and writes the initial data.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param MANAGED_STATE_KEY -
     * [KO] 리소스 매니저의 관리 상태 키
     * [EN] Managed state key of the resource manager
     * @param usage -
     * [KO] GPU 버퍼 사용 플래그
     * [EN] GPU buffer usage flags
     * @param data -
     * [KO] 초기 버퍼 데이터 (`ArrayBuffer`)
     * [EN] Initial buffer data (`ArrayBuffer`)
     * @param label -
     * [KO] 디버그용 레이블 (기본값: 빈 문자열)
     * [EN] Debug label (default: empty string)
     * @param cacheKey -
     * [KO] 리소스 캐시 키 (기본값: 빈 문자열)
     * [EN] Resource cache key (default: empty string)
     */
    constructor(
        redGPUContext: RedGPUContext,
        MANAGED_STATE_KEY: string,
        usage: GPUBufferUsageFlags,
        data: ArrayBuffer,
        label: string = '',
        cacheKey: string = ''
    ) {
        super(redGPUContext, MANAGED_STATE_KEY, usage)
        this.#size = data.byteLength
        this.#uniformBufferDescriptor = {
            size: this.#size,
            usage: this.usage,
            label
        };
        if (cacheKey && this.targetResourceManagedState?.table.has(cacheKey)) {
            return;
        }
        try {
            this[GPU_BUFFER_SYMBOL] = redGPUContext.resourceManager.createManagedBuffer(this.#uniformBufferDescriptor);
        } catch (error) {
            console.error('GPU 버퍼 생성에 실패했습니다:', error);
        }
        if (this[GPU_BUFFER_SYMBOL]) {
            redGPUContext.gpuDevice.queue.writeBuffer(this[GPU_BUFFER_SYMBOL], 0, data);
        }
        this[GPU_BUFFER_DATA_SYMBOL] = data;
        this[GPU_BUFFER_DATA_SYMBOL_F32] = new Float32Array(data);
        this[GPU_BUFFER_DATA_SYMBOL_U32] = new Uint32Array(data);
    }

    /**
     * [KO] 버퍼 디버그 레이블을 반환합니다.
     * [EN] Returns the buffer debug label.
     *
     * @returns
     * [KO] 레이블 문자열
     * [EN] Label string
     */
    get label() {
        return this.#uniformBufferDescriptor.label
    }

    /**
     * [KO] CPU 측 버퍼 데이터를 반환합니다.
     * [EN] Returns the CPU-side buffer data.
     *
     * @returns
     * [KO] 버퍼 데이터 (`ArrayBuffer`)
     * [EN] Buffer data (`ArrayBuffer`)
     */
    get data(): ArrayBuffer {
        const data = this[GPU_BUFFER_DATA_SYMBOL];
        if (this.#destroyed || !data) throw new Error(`${this.constructor.name} has been destroyed.`);
        return data;
    }

    /**
     * [KO] 버퍼 데이터의 `Float32Array` 뷰를 반환합니다.
     * [EN] Returns the `Float32Array` view of the buffer data.
     *
     * @returns
     * [KO] `Float32Array` 뷰
     * [EN] `Float32Array` view
     */
    get dataViewF32(): Float32Array {
        const view = this[GPU_BUFFER_DATA_SYMBOL_F32];
        if (this.#destroyed || !view) throw new Error(`${this.constructor.name} has been destroyed.`);
        return view;
    }

    /**
     * [KO] 버퍼 데이터의 `Uint32Array` 뷰를 반환합니다.
     * [EN] Returns the `Uint32Array` view of the buffer data.
     *
     * @returns
     * [KO] `Uint32Array` 뷰
     * [EN] `Uint32Array` view
     */
    get dataViewU32(): Uint32Array {
        const view = this[GPU_BUFFER_DATA_SYMBOL_U32];
        if (this.#destroyed || !view) throw new Error(`${this.constructor.name} has been destroyed.`);
        return view;
    }

    /**
     * [KO] 버퍼 크기(byte)를 반환합니다.
     * [EN] Returns the buffer size in bytes.
     *
     * @returns
     * [KO] 바이트 크기
     * [EN] Size in bytes
     */
    get size(): number {
        return this.#size;
    }

    /**
     * [KO] 버퍼 생성에 사용된 디스크립터를 반환합니다.
     * [EN] Returns the descriptor used to create the buffer.
     *
     * @returns
     * [KO] `GPUBufferDescriptor` 객체
     * [EN] `GPUBufferDescriptor` object
     */
    get uniformBufferDescriptor(): GPUBufferDescriptor {
        return this.#uniformBufferDescriptor;
    }

    /**
     * [KO] GPU 버퍼와 데이터 뷰를 해제합니다. 중복 호출 시 무시됩니다.
     * [EN] Releases the GPU buffer and data views. Repeated calls are ignored.
     */
    destroy() {
        if (this.#destroyed) return;
        this.#destroyed = true
        super.destroy();
        this[GPU_BUFFER_DATA_SYMBOL_F32] = null
        this[GPU_BUFFER_DATA_SYMBOL_U32] = null

    }

    /**
     * [KO] 지정한 유니폼 위치에 값을 GPU 버퍼로 직접 기록합니다.
     * [EN] Writes a value directly to the GPU buffer at the given uniform location.
     *
     * [KO] boolean 값은 1 또는 0으로 변환됩니다.
     * [EN] Boolean values are converted to 1 or 0.
     *
     * @param target -
     * [KO] 대상 유니폼 정보 (`View` 생성자와 `uniformOffset` 포함)
     * [EN] Target uniform info (contains `View` constructor and `uniformOffset`)
     * @param value -
     * [KO] 기록할 값 (number, boolean 또는 배열)
     * [EN] Value to write (number, boolean, or array)
     */
    writeOnlyBuffer(target: UniformWriteTarget, value: UniformWriteValue) {
        if (this.#destroyed || !this.gpuBuffer || this.redGPUContext?.destroyed) return;
        const ViewCtor = target.View;
        if (!ViewCtor) return;
        const normalizedValue = typeof value === "boolean" ? (value ? 1 : 0) : value;
        let view: ArrayBufferView;
        if (normalizedValue instanceof ViewCtor) {
            view = normalizedValue;
        } else {
            const scratchTable = getScratchViews(ViewCtor);
            if (typeof normalizedValue === "number") {
                if (scratchTable) {
                    const scratch = scratchTable[1];
                    scratch[0] = normalizedValue;
                    view = scratch;
                } else {
                    view = new ViewCtor([normalizedValue]);
                }
            } else if (scratchTable && scratchTable[normalizedValue.length]) {
                const scratch = scratchTable[normalizedValue.length];
                scratch.set(normalizedValue);
                view = scratch;
            } else {
                view = new ViewCtor(normalizedValue);
            }
        }
        this.redGPUContext.gpuDevice.queue.writeBuffer(
            this.gpuBuffer,
            target.uniformOffset,
            view as BufferSource,
        );
    }
}

export default AUniformBaseBuffer