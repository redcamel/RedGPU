import RedGPUObject from "../../../base/RedGPUObject";
import RedGPUContext from "../../../context/RedGPUContext";
import Mesh from "../../mesh/Mesh";
import RenderViewStateData from "../../view/core/RenderViewStateData";
import ABaseLight from "../../../light/core/ABaseLight";
import TextField3D from "../../textFields/textField3D/TextField3D";
/**
 * [KO] 광원(Light) 디버거들의 조명 시각 가이드와 레이블 아이콘을 렌더링하기 위한 추상 클래스입니다.
 * [EN] Abstract class for rendering light visual guides and label icons for light debuggers.
 *
 * ::: warning
 * [KO] 이 클래스는 추상 클래스이므로 직접 인스턴스를 생성할 수 없습니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is an abstract class, so you cannot create an instance directly.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @typeParam T -
 * [KO] 디버깅 대상 조명 클래스 타입 (`ABaseLight` 상속)
 * [EN] Target light class type for debugging (extends `ABaseLight`)
 * @category Debugger
 */
declare abstract class ADrawDebuggerLight<T extends ABaseLight> extends RedGPUObject {
    #private;
    /**
     * [KO] `ADrawDebuggerLight` 인스턴스를 생성합니다.
     * [EN] Creates an `ADrawDebuggerLight` instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param target -
     * [KO] 시각화할 대상 조명 객체
     * [EN] Target light object to visualize
     * @param labelIcon -
     * [KO] 조명 위치에 표시할 3D 텍스트 아이콘 문자열
     * [EN] 3D text icon string to display at the light position
     * @param color -
     * [KO] 디버그 라인의 RGB 색상 배열 (`[r, g, b]`, 0~255)
     * [EN] RGB color array for debug lines (`[r, g, b]`, 0–255)
     * @param maxLines -
     * [KO] 버텍스 버퍼에 할당할 최대 라인 수 (기본값: 64)
     * [EN] Maximum number of lines to allocate in the vertex buffer (default: 64)
     */
    constructor(redGPUContext: RedGPUContext, target: T, labelIcon: string, color: [number, number, number], maxLines?: number);
    /**
     * [KO] 디버깅 대상 조명 객체를 반환합니다.
     * [EN] Returns the target light object being debugged.
     *
     * @returns
     * [KO] 대상 조명 객체
     * [EN] Target light object
     */
    get target(): T;
    /**
     * [KO] 조명 위치를 표시하는 3D 텍스트 레이블 객체를 반환합니다.
     * [EN] Returns the 3D text label object indicating the light position.
     *
     * @returns
     * [KO] 3D 텍스트 레이블 객체
     * [EN] 3D text label object
     */
    get label(): TextField3D;
    /**
     * [KO] 조명 가이드를 그리는 디버그 메시 객체를 반환합니다.
     * [EN] Returns the debug mesh object that draws the light guide.
     *
     * @returns
     * [KO] 조명 디버그 메시 객체
     * [EN] Light debug mesh object
     */
    get lightDebugMesh(): Mesh;
    /**
     * [KO] 선분 정점 기록 커서를 초기화합니다. (Zero-GC)
     * [EN] Resets the line segment vertex recording cursor. (Zero-GC)
     */
    beginLines(): void;
    /**
     * [KO] 두 3D 좌표를 잇는 선분 1개를 정점 버퍼에 직접 기록합니다. (Zero-GC)
     * [EN] Writes a single line segment connecting two 3D coordinates directly into the vertex buffer. (Zero-GC)
     *
     * @param x0 - [KO] 시작점 X 좌표 / [EN] Start X coordinate
     * @param y0 - [KO] 시작점 Y 좌표 / [EN] Start Y coordinate
     * @param z0 - [KO] 시작점 Z 좌표 / [EN] Start Z coordinate
     * @param x1 - [KO] 끝점 X 좌표 / [EN] End X coordinate
     * @param y1 - [KO] 끝점 Y 좌표 / [EN] End Y coordinate
     * @param z1 - [KO] 끝점 Z 좌표 / [EN] End Z coordinate
     */
    pushSegment(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void;
    /**
     * [KO] 중심점과 두 직교 기저 벡터로 정의된 평면 위에 원형 와이어프레임 링을 기록합니다. (Zero-GC)
     * [EN] Writes a circular wireframe ring on the plane defined by a center point and two orthogonal basis vectors. (Zero-GC)
     *
     * @param cx - [KO] 중심 X / [EN] Center X
     * @param cy - [KO] 중심 Y / [EN] Center Y
     * @param cz - [KO] 중심 Z / [EN] Center Z
     * @param ax - [KO] 첫 번째 기저 벡터 X / [EN] First basis vector X
     * @param ay - [KO] 첫 번째 기저 벡터 Y / [EN] First basis vector Y
     * @param az - [KO] 첫 번째 기저 벡터 Z / [EN] First basis vector Z
     * @param bx - [KO] 두 번째 기저 벡터 X / [EN] Second basis vector X
     * @param by - [KO] 두 번째 기저 벡터 Y / [EN] Second basis vector Y
     * @param bz - [KO] 두 번째 기저 벡터 Z / [EN] Second basis vector Z
     * @param radius - [KO] 링 반지름 / [EN] Ring radius
     * @param segments - [KO] 원 분할 세그먼트 수 / [EN] Number of ring segments
     */
    pushRing(cx: number, cy: number, cz: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, radius: number, segments: number): void;
    /**
     * [KO] 기록된 선분 데이터를 GPU 정점 버퍼로 업로드하고 미사용 잔여 구간을 0으로 퇴화 패딩합니다.
     * [EN] Uploads the recorded line segments to the GPU vertex buffer and zero-pads unused tail vertices to degenerate segments.
     */
    flushLines(): void;
    /**
     * [KO] 조명 디버그 가이드를 렌더링합니다.
     * [EN] Renders the light debug guide.
     *
     * @param renderViewStateData -
     * [KO] 현재 뷰의 렌더링 상태 데이터
     * [EN] Render state data of the current view
     */
    abstract render(renderViewStateData: RenderViewStateData): void;
    /**
     * [KO] 조명 디버거의 메시, 레이블 및 GPU 리소스를 파괴합니다.
     * [EN] Destroys the light debugger's mesh, label, and GPU resources.
     */
    destroy(): void;
}
export default ADrawDebuggerLight;
