import RedGPUContext from "../../../context/RedGPUContext";
import ResourceStateVertexBuffer from "../../core/resourceManager/resourceState/ResourceStateVertexBuffer";
import ABaseBuffer, {GPU_BUFFER_CACHE_KEY, GPU_BUFFER_DATA_SYMBOL, GPU_BUFFER_SYMBOL} from "../core/ABaseBuffer";
import VertexInterleavedStructElement from "./core/VertexInterleavedStructElement";
import VertexInterleavedStruct from "./VertexInterleavedStruct";

const MANAGED_STATE_KEY = 'managedVertexBufferState'
const EMPTY_FLOAT32_ARRAY = new Float32Array(0);

/**
 * [KO] 정점 버퍼(`GPUBuffer`)를 관리하는 클래스입니다.
 * [EN] Class that manages vertex buffers (`GPUBuffer`).
 *
 * ### Example
 * ```typescript
 * const vertexBuffer = new RedGPU.Resource.VertexBuffer(redGPUContext, data, interleavedStruct);
 * ```
 * @category Buffer
 */
class VertexBuffer extends ABaseBuffer<ResourceStateVertexBuffer> {
    /**
     * [KO] 정점 데이터가 저장되는 내부 버퍼입니다.
     * [EN] Internal buffer where vertex data is stored.
     */
    [GPU_BUFFER_DATA_SYMBOL]: Float32Array = EMPTY_FLOAT32_ARRAY;
    #vertexCount: number = 0
    #stride: number = 0
    #interleavedStruct: VertexInterleavedStruct
    #triangleCount: number = 0

    /**
     * [KO] VertexBuffer 인스턴스를 생성합니다.
     * [EN] Creates a VertexBuffer instance.
     *
     * ### Example
     * ```typescript
     * const vertexBuffer = new RedGPU.Resource.VertexBuffer(redGPUContext, data, interleavedStruct, GPUBufferUsage.VERTEX);
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param data -
     * [KO] 정점 데이터 (`Array<number>` 또는 `Float32Array`)
     * [EN] Vertex data (`Array<number>` or `Float32Array`)
     * @param interleavedStruct -
     * [KO] 정점 데이터 구조 정의
     * [EN] Vertex data structure definition
     * @param usage -
     * [KO] GPUBufferUsageFlags (기본값: `GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST | GPUBufferUsage.STORAGE`)
     * [EN] GPUBufferUsageFlags (default: `GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST | GPUBufferUsage.STORAGE`)
     * @param cacheKey -
     * [KO] 버퍼 캐시 키 (선택)
     * [EN] Buffer cache key (optional)
     */
    constructor(
        redGPUContext: RedGPUContext,
        data: Array<number> | Float32Array,
        interleavedStruct: VertexInterleavedStruct,
        usage: GPUBufferUsageFlags = GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST | GPUBufferUsage.STORAGE,
        cacheKey: string = ''
    ) {
        super(redGPUContext, MANAGED_STATE_KEY, usage)
        this.#interleavedStruct = interleavedStruct
        const {table} = this.targetResourceManagedState
        const cacheBuffer = table.get(cacheKey)
        if (cacheBuffer) {
            return cacheBuffer.buffer
        } else {
            if (cacheKey) {
                this.name = cacheKey
                this[GPU_BUFFER_CACHE_KEY] = cacheKey
            }
            this.changeData(data, this.#interleavedStruct)
            this.redGPUContext.resourceManager.registerManagementResource(
                this,
                new ResourceStateVertexBuffer(this)
            )
        }
    }

    /**
     * [KO] 정점 데이터를 반환합니다.
     * [EN] Returns the vertex data.
     *
     * @returns
     * [KO] `Float32Array` 형식의 정점 데이터
     * [EN] Vertex data as `Float32Array`
     */
    get data(): Float32Array {
        return this[GPU_BUFFER_DATA_SYMBOL];
    }

    /**
     * [KO] 정점당 요소 개수(stride)를 반환합니다.
     * [EN] Returns the element count per vertex (stride).
     *
     * @returns
     * [KO] 정점당 요소 개수
     * [EN] Element count per vertex
     */
    get stride(): number {
        return this.#stride;
    }

    /**
     * [KO] 정점 인터리브 구조 객체를 반환합니다.
     * [EN] Returns the vertex interleaved structure object.
     *
     * @returns
     * [KO] 정점 인터리브 구조 객체
     * [EN] Vertex interleaved structure object
     */
    get interleavedStruct(): VertexInterleavedStruct {
        return this.#interleavedStruct
    }

    /**
     * [KO] 정점 개수를 반환합니다.
     * [EN] Returns the number of vertices.
     *
     * @returns
     * [KO] 정점 개수
     * [EN] Number of vertices
     */
    get vertexCount(): number {
        return this.#vertexCount;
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
     * [KO] 정점 버퍼의 데이터를 변경합니다.
     * [EN] Changes the data of the vertex buffer.
     *
     * ### Example
     * ```typescript
     * vertexBuffer.changeData(newData);
     * ```
     *
     * @param data -
     * [KO] 새로운 정점 데이터 (`Array<number>` 또는 `Float32Array`)
     * [EN] New vertex data (`Array<number>` or `Float32Array`)
     * @param interleavedStruct -
     * [KO] 정점 데이터 구조 정의 (선택)
     * [EN] Vertex data structure definition (optional)
     */
    changeData(data: Array<number> | Float32Array, interleavedStruct?: VertexInterleavedStruct) {
        const {gpuDevice} = this;
        if (Array.isArray(data)) {
            data = new Float32Array(data);
        }
        const prevByteLength = this[GPU_BUFFER_DATA_SYMBOL].byteLength;
        const newByteLength = data.byteLength;
        const isRegistered = this.targetResourceManagedState.table.has(this.cacheKey);

        this[GPU_BUFFER_DATA_SYMBOL] = data;
        if (interleavedStruct) {
            this.#updateInterleavedStruct(interleavedStruct);
        } else if (this.#stride > 0) {
            this.#vertexCount = data.length / this.#stride;
        }
        this.#triangleCount = this.#stride > 0 ? this.#vertexCount / 3 : 0;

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
        };
        this[GPU_BUFFER_SYMBOL] = this.redGPUContext.resourceManager.createManagedBuffer(bufferDescriptor);
        if (isRegistered) {
            this.targetResourceManagedState.videoMemory += newByteLength || 0;
        }
        gpuDevice.queue.writeBuffer(this[GPU_BUFFER_SYMBOL], 0, data as BufferSource);
        if (hadPrevBuffer) {
            this.notifyUpdate();
        }
    }

    /**
     * [KO] 정점 버퍼의 일부 데이터를 지정한 오프셋부터 업데이트합니다.
     * [EN] Updates part of the vertex buffer data starting from the specified offset.
     *
     * ### Example
     * ```typescript
     * vertexBuffer.updateData(partialData, 1024);
     * ```
     *
     * @param data -
     * [KO] 업데이트할 정점 데이터 (`Array<number>` 또는 `Float32Array`)
     * [EN] Vertex data to update (`Array<number>` or `Float32Array`)
     * @param offset -
     * [KO] 바이트 단위 시작 오프셋 (기본값: 0)
     * [EN] Start offset in bytes (default: 0)
     */
    updateData(data: Array<number> | Float32Array, offset: number = 0) {
        if (data instanceof Array) data = new Float32Array(data);
        const gpuBuffer = this[GPU_BUFFER_SYMBOL];
        if (!gpuBuffer) return;
        const {gpuDevice} = this;
        gpuDevice.queue.writeBuffer(gpuBuffer, offset, data as BufferSource);
    }

    /**
     * [KO] 정점 버퍼의 전체 데이터를 GPU에 다시 업로드합니다.
     * [EN] Re-uploads the entire data of the vertex buffer to the GPU.
     *
     * ### Example
     * ```typescript
     * vertexBuffer.updateAllData(fullData);
     * ```
     *
     * @param data -
     * [KO] 새로운 정점 데이터 (`Array<number>` 또는 `Float32Array`, 선택)
     * [EN] New vertex data (`Array<number>` or `Float32Array`, optional)
     */
    updateAllData(data?: Array<number> | Float32Array) {
        const {gpuDevice} = this;
        const target = this[GPU_BUFFER_DATA_SYMBOL];
        if (data && data !== target) {
            if (data.length === target.length) {
                target.set(data);
            } else {
                this.changeData(data);
                return;
            }
        }
        const gpuBuffer = this[GPU_BUFFER_SYMBOL];
        if (gpuBuffer) {
            gpuDevice.queue.writeBuffer(gpuBuffer, 0, this[GPU_BUFFER_DATA_SYMBOL] as BufferSource);
        }
    }

    #updateInterleavedStruct(interleavedStruct: VertexInterleavedStruct) {
        this.#interleavedStruct = interleavedStruct;
        this.#vertexCount = 0;
        this.#stride = 0;
        for (const k in this.#interleavedStruct.define) {
            const value: VertexInterleavedStructElement = this.#interleavedStruct.define[k];
            const elementCount = value.attributeStride / Float32Array.BYTES_PER_ELEMENT;
            this.#vertexCount += elementCount;
            this.#stride += elementCount;
        }
        this.#vertexCount = this.#vertexCount > 0 ? this[GPU_BUFFER_DATA_SYMBOL].length / this.#vertexCount : 0;
    }
}

Object.freeze(VertexBuffer)
export default VertexBuffer
