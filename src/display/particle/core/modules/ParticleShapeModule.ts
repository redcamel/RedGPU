import RedGPUContext from "../../../../context/RedGPUContext";
import Geometry from "../../../../geometry/Geometry";
import Primitive from "../../../../primitive/core/Primitive";
import PARTICLE_SHAPE_TYPE from "../../PARTICLE_SHAPE_TYPE";

const DEG_TO_RAD = Math.PI / 180;
const MESH_TRIANGLE_STRIDE_FLOATS = 16; // 4 x vec4<f32> = 64 bytes
const DEGENERATE_AREA2_EPSILON = 1e-8;

const SHAPE_TYPE_TO_CODE: Record<PARTICLE_SHAPE_TYPE, number> = {
    [PARTICLE_SHAPE_TYPE.POINT]: 0,
    [PARTICLE_SHAPE_TYPE.BOX]: 1,
    [PARTICLE_SHAPE_TYPE.SPHERE]: 2,
    [PARTICLE_SHAPE_TYPE.HEMISPHERE]: 3,
    [PARTICLE_SHAPE_TYPE.CONE]: 4,
    [PARTICLE_SHAPE_TYPE.CIRCLE]: 5,
    [PARTICLE_SHAPE_TYPE.CYLINDER]: 6,
    [PARTICLE_SHAPE_TYPE.MESH]: 7,
};

/**
 * [KO] 파티클 이미터의 8종 방출 형상(`point`, `box`, `sphere`, `hemisphere`, `cone`, `circle`, `cylinder`, `mesh`) 및 `MeshSurface` 삼각형 면적 CDF 버퍼를 관리하는 모듈입니다.
 * [EN] Module managing the 8 particle emission shapes (`point`, `box`, `sphere`, `hemisphere`, `cone`, `circle`, `cylinder`, `mesh`) and the `MeshSurface` triangle-area CDF buffer.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] 올바른 접근 방법
 * // [EN] Correct access method
 * emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
 * ```
 *
 * @category Particle
 */
class ParticleShapeModule {
    #redGPUContext: RedGPUContext;
    #onMeshBufferChanged: () => void;

    #type: PARTICLE_SHAPE_TYPE = PARTICLE_SHAPE_TYPE.POINT;
    #boxWidth: number = 4.0;
    #boxHeight: number = 4.0;
    #boxDepth: number = 4.0;
    #boxSizeArray: [number, number, number] = [4.0, 4.0, 4.0];
    #radius: number = 2.0;
    #innerRadius: number = 0.0;
    #angle: number = 25.0; // degrees
    #height: number = 3.0;
    #emitFromShell: boolean = false;
    #randomizeDirection: number = 0.0;

    #meshSurfaceBuffer: GPUBuffer | null = null;
    #meshTriangleCount: number = 0;

    constructor(redGPUContext: RedGPUContext, onMeshBufferChanged: () => void) {
        this.#redGPUContext = redGPUContext;
        this.#onMeshBufferChanged = onMeshBufferChanged;
    }

    /**
     * [KO] 방출 형상 타입(`PARTICLE_SHAPE_TYPE`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the emission shape type (`PARTICLE_SHAPE_TYPE`).
     */
    get type(): PARTICLE_SHAPE_TYPE {
        return this.#type;
    }

    set type(value: PARTICLE_SHAPE_TYPE) {
        if (value in SHAPE_TYPE_TO_CODE) {
            this.#type = value;
        }
    }

    /**
     * [KO] `box` 형상의 크기 `[width, height, depth]`를 조회하거나 설정합니다.
     * [EN] Gets or sets the dimensions `[width, height, depth]` for the `box` shape.
     */
    get boxSize(): [number, number, number] {
        const out = this.#boxSizeArray;
        out[0] = this.#boxWidth;
        out[1] = this.#boxHeight;
        out[2] = this.#boxDepth;
        return out;
    }

    set boxSize(value: [number, number, number]) {
        this.#boxWidth = Math.max(value[0], 0);
        this.#boxHeight = Math.max(value[1], 0);
        this.#boxDepth = Math.max(value[2], 0);
    }

    /**
     * [KO] `sphere`, `hemisphere`, `cone`, `circle`, `cylinder` 형상의 반지름(`>= 0`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the radius (`>= 0`) for `sphere`, `hemisphere`, `cone`, `circle`, and `cylinder` shapes.
     */
    get radius(): number {
        return this.#radius;
    }

    set radius(value: number) {
        this.#radius = Math.max(value, 0);
    }

    /**
     * [KO] `circle` (링) 형상의 내경 반지름(`0 ~ radius`)을 조회하거나 설정합니다. `0`이면 원판, `> 0`이면 도넛 링으로 동작합니다.
     * [EN] Gets or sets the inner radius (`0 ~ radius`) for the `circle` (ring) shape. `0` emits from a full disk; `> 0` emits from a ring.
     */
    get innerRadius(): number {
        return this.#innerRadius;
    }

    set innerRadius(value: number) {
        this.#innerRadius = Math.max(value, 0);
    }

    /**
     * [KO] `cone` 형상의 벌어짐 각도(degree, `0 ~ 89`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the cone opening angle in degrees (`0 ~ 89`).
     */
    get angle(): number {
        return this.#angle;
    }

    set angle(value: number) {
        this.#angle = Math.min(Math.max(value, 0), 89);
    }

    /**
     * [KO] `cylinder` 및 `cone` 형상의 높이(`>= 0`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the height (`>= 0`) for `cylinder` and `cone` shapes.
     */
    get height(): number {
        return this.#height;
    }

    set height(value: number) {
        this.#height = Math.max(value, 0);
    }

    /**
     * [KO] `sphere`, `hemisphere`, `cylinder` 형상에서 내부 부피가 아닌 표면(껍질)에서만 방출할지 여부를 조회하거나 설정합니다.
     * [EN] Gets or sets whether particles emit only from the outer shell rather than the volume for `sphere`, `hemisphere`, and `cylinder` shapes.
     */
    get emitFromShell(): boolean {
        return this.#emitFromShell;
    }

    set emitFromShell(value: boolean) {
        this.#emitFromShell = Boolean(value);
    }

    /**
     * [KO] 형상 기본 발사 방향과 구면 랜덤 방향의 혼합 비율(`0 ~ 1`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the blend factor (`0 ~ 1`) between the shape's default emission direction and a random spherical direction.
     */
    get randomizeDirection(): number {
        return this.#randomizeDirection;
    }

    set randomizeDirection(value: number) {
        this.#randomizeDirection = Math.min(Math.max(value, 0), 1);
    }

    /**
     * [KO] `MeshSurface` 방출용 GPU 스토리지 버퍼를 반환합니다.
     * [EN] Returns the GPU storage buffer used for `MeshSurface` emission.
     */
    get meshSurfaceBuffer(): GPUBuffer | null {
        return this.#meshSurfaceBuffer;
    }

    /**
     * [KO] 현재 `MeshSurface`에 등록된 유효 삼각형 개수를 반환합니다.
     * [EN] Returns the number of valid triangles currently uploaded for `MeshSurface` emission.
     */
    get meshTriangleCount(): number {
        return this.#meshTriangleCount;
    }

    /**
     * [KO] `mesh` (`MeshSurface`) 방출에 사용할 소스 지오메트리(또는 프리미티브)를 설정하고, 삼각형 면적 누적분포(CDF) GPU 버퍼를 구축합니다.
     * [EN] Sets the source geometry (or primitive) for `mesh` (`MeshSurface`) emission and builds the triangle-area CDF GPU buffer.
     *
     * @param geometry -
     * [KO] 표면 방출에 사용할 `Geometry` 또는 `Primitive` (`null` 전달 시 해제)
     * [EN] `Geometry` or `Primitive` to emit from (`null` to clear)
     */
    setSourceGeometry(geometry: Geometry | Primitive | null): void {
        const {gpuDevice, commandEncoderManager} = this.#redGPUContext;
        const prevBuffer = this.#meshSurfaceBuffer;

        if (!geometry || !geometry.vertexBuffer) {
            this.#meshSurfaceBuffer = null;
            this.#meshTriangleCount = 0;
            if (prevBuffer) {
                commandEncoderManager.addDeferredDestroy(prevBuffer);
            }
            this.#onMeshBufferChanged();
            return;
        }

        const {vertexBuffer, indexBuffer} = geometry;
        const vData = vertexBuffer.data;
        const stride = vertexBuffer.stride;
        if (!vData || stride < 3) {
            this.#meshSurfaceBuffer = null;
            this.#meshTriangleCount = 0;
            if (prevBuffer) {
                commandEncoderManager.addDeferredDestroy(prevBuffer);
            }
            this.#onMeshBufferChanged();
            return;
        }

        const iData = indexBuffer ? indexBuffer.data : null;
        const rawTriCount = iData ? Math.floor(iData.length / 3) : Math.floor(vertexBuffer.vertexCount / 3);
        if (rawTriCount <= 0) {
            this.#meshSurfaceBuffer = null;
            this.#meshTriangleCount = 0;
            if (prevBuffer) {
                commandEncoderManager.addDeferredDestroy(prevBuffer);
            }
            this.#onMeshBufferChanged();
            return;
        }

        // 1패스: 유효 삼각형 면적(2 * area) 및 총합 계산 (퇴화 삼각형 스킵)
        const tempAreas = new Float32Array(rawTriCount);
        const validIndices = new Uint32Array(rawTriCount);
        let validCount = 0;
        let totalArea2 = 0;

        for (let t = 0; t < rawTriCount; t++) {
            const idx0 = iData ? iData[t * 3] : t * 3;
            const idx1 = iData ? iData[t * 3 + 1] : t * 3 + 1;
            const idx2 = iData ? iData[t * 3 + 2] : t * 3 + 2;

            const o0 = idx0 * stride;
            const o1 = idx1 * stride;
            const o2 = idx2 * stride;

            const e1x = vData[o1] - vData[o0];
            const e1y = vData[o1 + 1] - vData[o0 + 1];
            const e1z = vData[o1 + 2] - vData[o0 + 2];

            const e2x = vData[o2] - vData[o0];
            const e2y = vData[o2 + 1] - vData[o0 + 1];
            const e2z = vData[o2 + 2] - vData[o0 + 2];

            const cx = e1y * e2z - e1z * e2y;
            const cy = e1z * e2x - e1x * e2z;
            const cz = e1x * e2y - e1y * e2x;
            const area2 = Math.sqrt(cx * cx + cy * cy + cz * cz);

            if (area2 >= DEGENERATE_AREA2_EPSILON) {
                validIndices[validCount] = t;
                tempAreas[validCount] = area2;
                totalArea2 += area2;
                validCount++;
            }
        }

        if (validCount === 0 || totalArea2 <= 0) {
            this.#meshSurfaceBuffer = null;
            this.#meshTriangleCount = 0;
            if (prevBuffer) {
                commandEncoderManager.addDeferredDestroy(prevBuffer);
            }
            this.#onMeshBufferChanged();
            return;
        }

        // 2패스: 삼각형당 64B (v0+cdf, v1, v2, normal) 패킹
        const packed = new Float32Array(validCount * MESH_TRIANGLE_STRIDE_FLOATS);
        let accumArea = 0;
        const invTotalArea = 1.0 / totalArea2;

        for (let k = 0; k < validCount; k++) {
            const t = validIndices[k];
            const area2 = tempAreas[k];
            accumArea += area2;
            const cdf = k === validCount - 1 ? 1.0 : accumArea * invTotalArea;

            const idx0 = iData ? iData[t * 3] : t * 3;
            const idx1 = iData ? iData[t * 3 + 1] : t * 3 + 1;
            const idx2 = iData ? iData[t * 3 + 2] : t * 3 + 2;

            const o0 = idx0 * stride;
            const o1 = idx1 * stride;
            const o2 = idx2 * stride;

            const x0 = vData[o0], y0 = vData[o0 + 1], z0 = vData[o0 + 2];
            const x1 = vData[o1], y1 = vData[o1 + 1], z1 = vData[o1 + 2];
            const x2 = vData[o2], y2 = vData[o2 + 1], z2 = vData[o2 + 2];

            const e1x = x1 - x0, e1y = y1 - y0, e1z = z1 - z0;
            const e2x = x2 - x0, e2y = y2 - y0, e2z = z2 - z0;
            const invArea = 1.0 / area2;
            const nx = (e1y * e2z - e1z * e2y) * invArea;
            const ny = (e1z * e2x - e1x * e2z) * invArea;
            const nz = (e1x * e2y - e1y * e2x) * invArea;

            const base = k * MESH_TRIANGLE_STRIDE_FLOATS;
            packed[base] = x0;
            packed[base + 1] = y0;
            packed[base + 2] = z0;
            packed[base + 3] = cdf;

            packed[base + 4] = x1;
            packed[base + 5] = y1;
            packed[base + 6] = z1;
            packed[base + 7] = 0;

            packed[base + 8] = x2;
            packed[base + 9] = y2;
            packed[base + 10] = z2;
            packed[base + 11] = 0;

            packed[base + 12] = nx;
            packed[base + 13] = ny;
            packed[base + 14] = nz;
            packed[base + 15] = 0;
        }

        const nextBuffer = this.#redGPUContext.resourceManager.createManagedBuffer({
            label: 'PARTICLE_MESH_SURFACE_CDF_BUFFER',
            size: packed.byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        });
        gpuDevice.queue.writeBuffer(nextBuffer, 0, packed);

        this.#meshSurfaceBuffer = nextBuffer;
        this.#meshTriangleCount = validCount;

        if (prevBuffer) {
            commandEncoderManager.addDeferredDestroy(prevBuffer);
        }
        this.#onMeshBufferChanged();
    }

    /**
     * [KO] `SimParams` Float32Array의 `shapeParams0` / `shapeParams1` 슬롯(`index 36..43`)에 현재 형상 파라미터를 Zero-GC로 기록합니다.
     * [EN] Writes current shape parameters into `SimParams` `shapeParams0` / `shapeParams1` slots (`index 36..43`) with Zero-GC.
     *
     * @param data -
     * [KO] 시뮬레이션 파라미터가 기록되는 `Float32Array` 버퍼
     * [EN] `Float32Array` buffer where simulation parameters are written
     */
    writeSimParams(data: Float32Array): void {
        const shapeCode = SHAPE_TYPE_TO_CODE[this.#type];
        data[36] = shapeCode;

        if (this.#type === PARTICLE_SHAPE_TYPE.BOX) {
            data[37] = this.#boxWidth;
            data[38] = this.#boxHeight;
            data[39] = this.#boxDepth;
        } else {
            data[37] = this.#radius;
            data[38] = this.#height;
            data[39] = this.#angle * DEG_TO_RAD;
        }

        data[40] = Math.min(this.#innerRadius, this.#radius);
        data[41] = this.#meshTriangleCount;
        data[42] = this.#emitFromShell ? 1.0 : 0.0;
        data[43] = this.#randomizeDirection;
    }

    /**
     * [KO] `MeshSurface` GPU 버퍼를 안전하게 해제합니다.
     * [EN] Safely releases the `MeshSurface` GPU buffer.
     */
    destroy(): void {
        if (this.#meshSurfaceBuffer) {
            this.#redGPUContext.commandEncoderManager.addDeferredDestroy(this.#meshSurfaceBuffer);
            this.#meshSurfaceBuffer = null;
            this.#meshTriangleCount = 0;
        }
    }
}

Object.freeze(ParticleShapeModule);
export default ParticleShapeModule;
