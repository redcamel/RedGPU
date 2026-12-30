import RedGPUContext from "../context/RedGPUContext";
import GeometryGPURenderInfo from "../primitive/core/GeometryGPURenderInfo";
import IndexBuffer from "../resources/buffer/indexBuffer/IndexBuffer";
import VertexBuffer from "../resources/buffer/vertexBuffer/VertexBuffer";
import ResourceBase from "../resources/core/ResourceBase";
import AABB from "../bound/AABB";
import calculateGeometryAABB from "../bound/math/calculateGeometryAABB";
import GeometryBVH, {GeometryBVHOptions} from "./bvh/GeometryBVH";

const DEFAULT_BVH_MIN_TRIANGLES = 64;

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
    #bvh: GeometryBVH | null = null;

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
     * [KO] GPU 파이프라인 구성에 필요한 정점 버퍼 레이아웃 정보를 반환하거나 설정합니다.
     * [EN] Gets or sets the vertex buffer layout information required for GPU pipeline configuration.
     *
     * @returns
     * [KO] `GeometryGPURenderInfo` 인스턴스 또는 `null`
     * [EN] `GeometryGPURenderInfo` instance or `null`
     */
    get gpuRenderInfo(): GeometryGPURenderInfo | null {
        return this.#gpuRenderInfo;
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
     * [KO] 현재 생성된 `GeometryBVH`를 반환합니다. 아직 생성되지 않았으면 `null`을 반환합니다.
     * [EN] Returns the currently built `GeometryBVH`, or `null` if not yet built.
     *
     * @returns
     * [KO] `GeometryBVH` 인스턴스 또는 `null`
     * [EN] `GeometryBVH` instance or `null`
     */
    get bvh(): GeometryBVH | null {
        return this.#bvh;
    }

    /**
     * [KO] 현재 정점·인덱스 버퍼를 기준으로 `GeometryBVH`를 명시적으로 생성(또는 재구축)합니다.
     * [EN] Explicitly builds (or rebuilds) a `GeometryBVH` from the current vertex and index buffers.
     *
     * @param options -
     * [KO] BVH 구축 옵션 (`GeometryBVHOptions`, 선택)
     * [EN] Optional BVH build options (`GeometryBVHOptions`)
     * @returns
     * [KO] 구축된 `GeometryBVH` 인스턴스, 또는 삼각형이 없거나 파괴된 경우 `null`
     * [EN] Built `GeometryBVH` instance, or `null` if no triangles exist or geometry is destroyed
     */
    computeBVH(options?: GeometryBVHOptions): GeometryBVH | null {
        if (!this.#vertexBuffer) return null;
        const vertexData = this.#vertexBuffer.data;
        const stride = this.#vertexBuffer.interleavedStruct.arrayStride / 4;
        const indexData = this.#indexBuffer ? this.#indexBuffer.data : null;
        const vertexCount = this.#vertexBuffer.vertexCount;
        const triCount = Math.floor((indexData ? indexData.length : vertexCount) / 3);
        if (triCount === 0) {
            this.#bvh = null;
            return null;
        }
        this.#bvh = new GeometryBVH(vertexData, stride, indexData, vertexCount, options);
        return this.#bvh;
    }

    /**
     * [KO] `Raycaster3D` 내부 가속용 지연 BVH 조회 메서드입니다. 삼각형 수가 64개 미만이면 `null`을 반환합니다.
     * [EN] Lazy BVH accessor used internally by `Raycaster3D`. Returns `null` for low-poly geometries (< 64 triangles).
     *
     * @returns
     * [KO] `GeometryBVH` 인스턴스 또는 `null`
     * [EN] `GeometryBVH` instance or `null`
     */
    getOrBuildBVH(): GeometryBVH | null {
        if (this.#bvh) return this.#bvh;
        if (!this.#vertexBuffer) return null;
        const rawCount = this.#indexBuffer ? this.#indexBuffer.data.length : this.#vertexBuffer.vertexCount;
        if (Math.floor(rawCount / 3) < DEFAULT_BVH_MIN_TRIANGLES) {
            return null;
        }
        return this.computeBVH();
    }

    /**
     * [KO] 캐싱된 `GeometryBVH`를 해제하여 CPU 메모리를 반환합니다.
     * [EN] Disposes the cached `GeometryBVH` to free CPU memory.
     */
    disposeBVH(): void {
        this.#bvh = null;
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
        this.#bvh = null;

    }

    #updateIndexBuffer(indexBuffer?: IndexBuffer | null) {
        const prevBuffer = this.#indexBuffer
        this.#indexBuffer = indexBuffer ?? null
        if (prevBuffer) prevBuffer.__removeDirtyPipelineListener(this.#updateIndexBufferState);
        if (indexBuffer) indexBuffer.__addDirtyPipelineListener(this.#updateIndexBufferState);
    }

    #updateVertexBufferState = () => {
        this.#volume = null;
        this.#bvh = null;
        this.notifyUpdate();
    }

    #updateIndexBufferState = () => {
        this.#bvh = null;
        this.notifyUpdate();
    }
}

Object.freeze(Geometry)
export default Geometry
