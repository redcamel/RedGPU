import RedGPUContext from "../../../../context/RedGPUContext";
import Geometry from "../../../../geometry/Geometry";
import Primitive from "../../../../primitive/core/Primitive";
import PARTICLE_SHAPE_TYPE from "../../PARTICLE_SHAPE_TYPE";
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
declare class ParticleShapeModule {
    #private;
    constructor(redGPUContext: RedGPUContext, onMeshBufferChanged: () => void);
    /**
     * [KO] 방출 형상 타입(`PARTICLE_SHAPE_TYPE`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the emission shape type (`PARTICLE_SHAPE_TYPE`).
     */
    get type(): PARTICLE_SHAPE_TYPE;
    set type(value: PARTICLE_SHAPE_TYPE);
    /**
     * [KO] `box` 형상의 크기 `[width, height, depth]`를 조회하거나 설정합니다.
     * [EN] Gets or sets the dimensions `[width, height, depth]` for the `box` shape.
     */
    get boxSize(): [number, number, number];
    set boxSize(value: [number, number, number]);
    /**
     * [KO] `sphere`, `hemisphere`, `cone`, `circle`, `cylinder` 형상의 반지름(`>= 0`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the radius (`>= 0`) for `sphere`, `hemisphere`, `cone`, `circle`, and `cylinder` shapes.
     */
    get radius(): number;
    set radius(value: number);
    /**
     * [KO] `circle` (링) 형상의 내경 반지름(`0 ~ radius`)을 조회하거나 설정합니다. `0`이면 원판, `> 0`이면 도넛 링으로 동작합니다.
     * [EN] Gets or sets the inner radius (`0 ~ radius`) for the `circle` (ring) shape. `0` emits from a full disk; `> 0` emits from a ring.
     */
    get innerRadius(): number;
    set innerRadius(value: number);
    /**
     * [KO] `cone` 형상의 벌어짐 각도(degree, `0 ~ 89`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the cone opening angle in degrees (`0 ~ 89`).
     */
    get angle(): number;
    set angle(value: number);
    /**
     * [KO] `cylinder` 및 `cone` 형상의 높이(`>= 0`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the height (`>= 0`) for `cylinder` and `cone` shapes.
     */
    get height(): number;
    set height(value: number);
    /**
     * [KO] `sphere`, `hemisphere`, `cylinder` 형상에서 내부 부피가 아닌 표면(껍질)에서만 방출할지 여부를 조회하거나 설정합니다.
     * [EN] Gets or sets whether particles emit only from the outer shell rather than the volume for `sphere`, `hemisphere`, and `cylinder` shapes.
     */
    get emitFromShell(): boolean;
    set emitFromShell(value: boolean);
    /**
     * [KO] 형상 기본 발사 방향과 구면 랜덤 방향의 혼합 비율(`0 ~ 1`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the blend factor (`0 ~ 1`) between the shape's default emission direction and a random spherical direction.
     */
    get randomizeDirection(): number;
    set randomizeDirection(value: number);
    /**
     * [KO] `MeshSurface` 방출용 GPU 스토리지 버퍼를 반환합니다.
     * [EN] Returns the GPU storage buffer used for `MeshSurface` emission.
     */
    get meshSurfaceBuffer(): GPUBuffer | null;
    /**
     * [KO] 현재 `MeshSurface`에 등록된 유효 삼각형 개수를 반환합니다.
     * [EN] Returns the number of valid triangles currently uploaded for `MeshSurface` emission.
     */
    get meshTriangleCount(): number;
    /**
     * [KO] `mesh` (`MeshSurface`) 방출에 사용할 소스 지오메트리(또는 프리미티브)를 설정하고, 삼각형 면적 누적분포(CDF) GPU 버퍼를 구축합니다.
     * [EN] Sets the source geometry (or primitive) for `mesh` (`MeshSurface`) emission and builds the triangle-area CDF GPU buffer.
     *
     * @param geometry -
     * [KO] 표면 방출에 사용할 `Geometry` 또는 `Primitive` (`null` 전달 시 해제)
     * [EN] `Geometry` or `Primitive` to emit from (`null` to clear)
     */
    setSourceGeometry(geometry: Geometry | Primitive | null): void;
    /**
     * [KO] `SimParams` Float32Array의 `shapeParams0` / `shapeParams1` 슬롯(`index 36..43`)에 현재 형상 파라미터를 Zero-GC로 기록합니다.
     * [EN] Writes current shape parameters into `SimParams` `shapeParams0` / `shapeParams1` slots (`index 36..43`) with Zero-GC.
     */
    writeSimParams(data: Float32Array): void;
    /**
     * [KO] `MeshSurface` GPU 버퍼를 안전하게 해제합니다.
     * [EN] Safely releases the `MeshSurface` GPU buffer.
     */
    destroy(): void;
}
export default ParticleShapeModule;
