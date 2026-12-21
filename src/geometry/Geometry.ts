import RedGPUContext from "../context/RedGPUContext";
import GeometryGPURenderInfo from "../primitive/core/GeometryGPURenderInfo";
import IndexBuffer from "../resources/buffer/indexBuffer/IndexBuffer";
import VertexBuffer from "../resources/buffer/vertexBuffer/VertexBuffer";
import ResourceBase from "../resources/core/ResourceBase";
import AABB from "../bound/AABB";
import calculateGeometryAABB from "../bound/math/calculateGeometryAABB";

/**
 * [KO] 정점 버퍼(`VertexBuffer`)와 인덱스 버퍼(`IndexBuffer`)를 결합하여 GPU 렌더링 레이아웃 및 AABB 경계 상자 정보를 관리하는 지오메트리 클래스입니다.
 * [EN] Geometry class that combines a vertex buffer (`VertexBuffer`) and an index buffer (`IndexBuffer`) to manage GPU rendering layout and AABB bounding box information.
 *
 * ### Example
 * ```typescript
 * const geometry = new RedGPU.Geometry(redGPUContext, vertexBuffer, indexBuffer);
 * const mesh = new RedGPU.Display.Mesh(redGPUContext, geometry, material);
 * ```
 *
 * @category Geometry
 */
class Geometry extends ResourceBase {
    #gpuRenderInfo: GeometryGPURenderInfo | null = null
    #vertexBuffer: VertexBuffer | null
    #indexBuffer: IndexBuffer | null = null
    #volume: AABB | null = null;

    /**
     * [KO] Geometry 인스턴스를 생성합니다.
     * [EN] Creates a Geometry instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param vertexBuffer -
     * [KO] 정점 버퍼
     * [EN] Vertex buffer
     * @param indexBuffer -
     * [KO] 인덱스 버퍼 (선택)
     * [EN] Index buffer (optional)
     */
    constructor(redGPUContext: RedGPUContext, vertexBuffer: VertexBuffer, indexBuffer?: IndexBuffer) {
        super(redGPUContext)
        this.#vertexBuffer = vertexBuffer
        if (vertexBuffer) vertexBuffer.__addDirtyPipelineListener(this.#updateVertexBufferState)
        this.#updateIndexBuffer(indexBuffer)
        const {interleavedStruct} = vertexBuffer
        this.gpuRenderInfo = new GeometryGPURenderInfo(
            [
                {
                    arrayStride: interleavedStruct.arrayStride,
                    attributes: interleavedStruct.attributes,
                }
            ]
        )
    }

    /**
     * [KO] GPU 파이프라인 구성에 필요한 정점 버퍼 레이아웃 정보
     * [EN] Vertex buffer layout information required for GPU pipeline configuration
     */
    get gpuRenderInfo(): GeometryGPURenderInfo {
        return this.#gpuRenderInfo as GeometryGPURenderInfo;
    }

    set gpuRenderInfo(value: GeometryGPURenderInfo | null) {
        this.#gpuRenderInfo = value;
    }

    /**
     * [KO] 정점 버퍼를 반환합니다.
     * [EN] Returns the vertex buffer.
     *
     * @returns
     * [KO] 정점 버퍼 인스턴스
     * [EN] VertexBuffer instance
     */
    get vertexBuffer(): VertexBuffer {
        if (!this.#vertexBuffer) {
            throw new Error('Geometry has been destroyed.');
        }
        return this.#vertexBuffer;
    }

    /**
     * [KO] 인덱스 버퍼를 반환합니다.
     * [EN] Returns the index buffer.
     *
     * @returns
     * [KO] 인덱스 버퍼 인스턴스
     * [EN] IndexBuffer instance
     */
    get indexBuffer(): IndexBuffer | null {
        return this.#indexBuffer;
    }

    /**
     * [KO] 정점 버퍼 기준 AABB(축 정렬 경계 상자) 정보를 반환합니다. 최초 접근 시 계산 후 캐싱됩니다.
     * [EN] Returns the AABB (Axis-Aligned Bounding Box) information based on the vertex buffer. Calculated and cached upon first access.
     *
     * @returns
     * [KO] 계산된 AABB 인스턴스
     * [EN] Calculated AABB instance
     */
    get volume(): AABB {
        if (!this.#volume) {
            this.#volume = calculateGeometryAABB(this.vertexBuffer);
        }
        return this.#volume;
    }

    /**
     * [KO] Geometry 인스턴스를 파기하고 할당된 정점 및 인덱스 GPU 버퍼를 해제합니다.
     * [EN] Destroys the Geometry instance and releases the allocated vertex and index GPU buffers.
     */
    destroy() {
        if (this.#vertexBuffer) {
            this.#vertexBuffer.destroy();
            this.#vertexBuffer = null;
        }
        if (this.#indexBuffer) {
            this.#indexBuffer.destroy();
            this.#indexBuffer = null;
        }
        this.#gpuRenderInfo = null;
        this.#volume = null;

    }

    #updateIndexBuffer(indexBuffer?: IndexBuffer | null) {
        const prevBuffer = this.#indexBuffer
        this.#indexBuffer = indexBuffer ?? null
        if (prevBuffer) prevBuffer.__removeDirtyPipelineListener(this.#updateIndexBufferState);
        if (indexBuffer) indexBuffer.__addDirtyPipelineListener(this.#updateIndexBufferState);
    }

    #updateVertexBufferState = () => {
        this.#volume = null;
        this.notifyUpdate();
    }

    #updateIndexBufferState = () => {
        this.notifyUpdate();
    }
}

Object.freeze(Geometry)
export default Geometry
