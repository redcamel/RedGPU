import RedGPUContext from "../../../context/RedGPUContext";
import GPU_INDEX_FORMAT from "../../../gpuConst/GPU_INDEX_FORMAT";
import ResourceStateIndexBuffer from "../../core/resourceManager/resourceState/ResourceStateIndexBuffer";
import ABaseBuffer, {GPU_BUFFER_CACHE_KEY, GPU_BUFFER_DATA_SYMBOL, GPU_BUFFER_SYMBOL} from "../core/ABaseBuffer";

const MANAGED_STATE_KEY = 'managedIndexBufferState'
const EMPTY_UINT32_ARRAY = new Uint32Array(0);
/**
 * [KO] 인덱스 버퍼 데이터에 사용할 수 있는 배열 타입입니다.
 * [EN] Array type available for index buffer data.
 * @category Buffer
 */
export type NumberArray = Array<number> | Uint32Array | Uint16Array;

/**
 * [KO] 인덱스 버퍼(`GPUBuffer`)를 관리하는 클래스입니다.
 * [EN] Class that manages index buffers (`GPUBuffer`).
 *
 * ### Example
 * ```typescript
 * const indexBuffer = new RedGPU.Resource.IndexBuffer(redGPUContext, [0, 1, 2]);
 * ```
 * @category Buffer
 */
class IndexBuffer extends ABaseBuffer<ResourceStateIndexBuffer> {
    /**
     * [KO] 인덱스 데이터가 저장되는 내부 버퍼입니다.
     * [EN] Internal buffer where index data is stored.
     */
    [GPU_BUFFER_DATA_SYMBOL]: Uint32Array | Uint16Array = EMPTY_UINT32_ARRAY;
    #indexCount: number = 0
    #triangleCount: number = 0

    /**
     * [KO] IndexBuffer 인스턴스를 생성합니다.
     * [EN] Creates an IndexBuffer instance.
     *
     * ### Example
     * ```typescript
     * const indexBuffer = new RedGPU.Resource.IndexBuffer(redGPUContext, [0, 1, 2], GPUBufferUsage.INDEX, 'MyIndexBuffer');
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param data -
     * [KO] 인덱스 데이터 (`Array<number>`, `Uint32Array` 또는 `Uint16Array`)
     * [EN] Index data (`Array<number>`, `Uint32Array` or `Uint16Array`)
     * @param usage -
     * [KO] GPUBufferUsageFlags (기본값: `GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST`)
     * [EN] GPUBufferUsageFlags (default: `GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST`)
     * @param cacheKey -
     * [KO] 버퍼 캐시 키 (선택)
     * [EN] Buffer cache key (optional)
     */
    constructor(
        redGPUContext: RedGPUContext,
        data: NumberArray,
        usage: GPUBufferUsageFlags = GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
        cacheKey: string = ''
    ) {
        super(redGPUContext, MANAGED_STATE_KEY, usage)
        const {table} = this.targetResourceManagedState
        const cacheBuffer = table.get(cacheKey)
        if (cacheBuffer) {
            return cacheBuffer.buffer
        } else {
            if (cacheKey) {
                this.name = cacheKey
                this[GPU_BUFFER_CACHE_KEY] = cacheKey
            }
            this.changeData(data)
            this.redGPUContext.resourceManager.registerManagementResource(this, new ResourceStateIndexBuffer(this));
        }
    }

    /**
     * [KO] GPU 인덱스 포맷을 반환합니다.
     * [EN] Returns the GPU index format.
     *
     * @returns
     * [KO] GPUIndexFormat (`'uint16'` 또는 `'uint32'`)
     * [EN] GPUIndexFormat (`'uint16'` or `'uint32'`)
     */
    get format(): GPUIndexFormat {
        if (this[GPU_BUFFER_DATA_SYMBOL] instanceof Uint16Array) {
            return GPU_INDEX_FORMAT.UINT16;
        }
        return GPU_INDEX_FORMAT.UINT32;
    }

    /**
     * [KO] 삼각형 개수를 반환합니다.
     * [EN] Returns the number of triangles.
     *
     * @returns
     * [KO] 삼각형 개수
     * [EN] Number of triangles
     */
    get triangleCount(): number {
        return this.#triangleCount;
    }

    /**
     * [KO] 인덱스 개수를 반환합니다.
     * [EN] Returns the number of indices.
     *
     * @returns
     * [KO] 인덱스 개수
     * [EN] Number of indices
     */
    get indexCount(): number {
        return this.#indexCount;
    }

    /**
     * [KO] 인덱스 데이터를 반환합니다.
     * [EN] Returns the index data.
     *
     * @returns
     * [KO] 인덱스 데이터
     * [EN] Index data
     */
    get data(): NumberArray {
        return this[GPU_BUFFER_DATA_SYMBOL];
    }

    /**
     * [KO] 인덱스 버퍼의 데이터를 갱신합니다.
     * [EN] Updates the data of the index buffer.
     *
     * ### Example
     * ```typescript
     * indexBuffer.changeData([3, 4, 5]);
     * ```
     *
     * @param data -
     * [KO] 새로운 인덱스 데이터 (`Array<number>`, `Uint32Array` 또는 `Uint16Array`)
     * [EN] New index data (`Array<number>`, `Uint32Array` or `Uint16Array`)
     */
    changeData(data: NumberArray) {
        const {gpuDevice} = this;
        if (Array.isArray(data)) {
            data = new Uint32Array(data);
        }
        const prevByteLength = this[GPU_BUFFER_DATA_SYMBOL].byteLength;
        const newByteLength = data.byteLength;
        const isRegistered = this.targetResourceManagedState.table.has(this.cacheKey);

        this[GPU_BUFFER_DATA_SYMBOL] = data;
        this.#indexCount = data.length;
        this.#triangleCount = this.#indexCount / 3;

        if (this[GPU_BUFFER_SYMBOL] && newByteLength === prevByteLength && newByteLength > 0) {
            gpuDevice.queue.writeBuffer(this[GPU_BUFFER_SYMBOL], 0, data as BufferSource);
            this.notifyUpdate();
            return;
        }

        const hadPrevBuffer = Boolean(this[GPU_BUFFER_SYMBOL]);
        if (this[GPU_BUFFER_SYMBOL]) {
            if (isRegistered) {
                this.targetResourceManagedState.videoMemory -= prevByteLength;
            }
            this.redGPUContext.commandEncoderManager.addDeferredDestroy(this[GPU_BUFFER_SYMBOL]);
            this[GPU_BUFFER_SYMBOL] = null;
        }
        const bufferDescriptor: GPUBufferDescriptor = {
            size: newByteLength,
            usage: this.usage,
            label: this.name
        }
        this[GPU_BUFFER_SYMBOL] = this.redGPUContext.resourceManager.createManagedBuffer(bufferDescriptor);
        if (isRegistered) {
            this.targetResourceManagedState.videoMemory += newByteLength || 0;
        }
        gpuDevice.queue.writeBuffer(this[GPU_BUFFER_SYMBOL], 0, data as BufferSource);
        if (hadPrevBuffer) {
            this.notifyUpdate();
        }
    }
}

Object.freeze(IndexBuffer)
export default IndexBuffer
