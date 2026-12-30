import RedGPUObject from "../../../base/RedGPUObject";
import RedGPUContext from "../../../context/RedGPUContext";
import Geometry from "../../../geometry/Geometry";
import GPU_PRIMITIVE_TOPOLOGY from "../../../gpuConst/GPU_PRIMITIVE_TOPOLOGY";
import DebuggerColorMaterial from "../core/debuggerColorMaterial/DebuggerColorMaterial";
import DebuggerTextFieldMaterial from "../core/debuggerTextFieldMaterial/DebuggerTextFieldMaterial";
import VertexBuffer from "../../../resources/buffer/vertexBuffer/VertexBuffer";
import VertexInterleavedStruct from "../../../resources/buffer/vertexBuffer/VertexInterleavedStruct";
import VertexInterleaveType from "../../../resources/buffer/vertexBuffer/VertexInterleaveType";
import Mesh from "../../mesh/Mesh";
import RenderViewStateData from "../../view/core/RenderViewStateData";
import convertRgbToHex from "../../../color/convertRgbToHex";
import ABaseLight from "../../../light/core/ABaseLight";
import TextField3D from "../../textFields/textField3D/TextField3D";

const VERTEX_STRIDE = 12;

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
abstract class ADrawDebuggerLight<T extends ABaseLight> extends RedGPUObject {
    #lightMaterial: DebuggerColorMaterial | null;
    #lightDebugMesh: Mesh | null;
    #target: T | null;
    #label: TextField3D | null;
    #vertexBuffer: VertexBuffer | null;
    #vertexData: Float32Array | null;
    #maxVertices: number;
    #lineCursor: number = 0;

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
    constructor(redGPUContext: RedGPUContext, target: T, labelIcon: string, color: [number, number, number], maxLines: number = 64) {
        super(redGPUContext);
        this.#target = target;
        this.#maxVertices = maxLines * 2;
        const {
            geometry: lightGeometry,
            vertexBuffer,
            vertexData
        } = this.#createLightDebugGeometry(redGPUContext, maxLines);
        this.#vertexBuffer = vertexBuffer;
        this.#vertexData = vertexData;
        this.#lightMaterial = new DebuggerColorMaterial(redGPUContext, convertRgbToHex(color[0], color[1], color[2]));
        this.#lightDebugMesh = new Mesh(redGPUContext, lightGeometry, this.#lightMaterial);
        const {primitiveState, depthStencilState} = this.#lightDebugMesh;
        primitiveState.cullMode = 'none';
        primitiveState.topology = GPU_PRIMITIVE_TOPOLOGY.LINE_LIST;
        depthStencilState.depthWriteEnabled = false;
        this.#lightDebugMesh.castShadow = false;
        this.#lightDebugMesh.receiveShadow = false;
        this.#lightDebugMesh.ignoreFrustumCulling = true;

        this.#label = new TextField3D(redGPUContext);
        const prevLabelMaterial = this.#label.material;
        const debuggerLabelMaterial = new DebuggerTextFieldMaterial(redGPUContext, prevLabelMaterial?.diffuseTexture ?? undefined);
        debuggerLabelMaterial.transparent = true;
        if (prevLabelMaterial) {
            debuggerLabelMaterial.diffuseTextureSampler = prevLabelMaterial.diffuseTextureSampler;
        }
        this.#label.material = debuggerLabelMaterial;
        prevLabelMaterial?.destroy();
        this.#label.usePixelSize = true
        this.#label.fontSize = 40
        this.#label.text = labelIcon
        this.#lightDebugMesh.addChild(this.#label)
    }

    /**
     * [KO] 디버깅 대상 조명 객체를 반환합니다.
     * [EN] Returns the target light object being debugged.
     *
     * @returns
     * [KO] 대상 조명 객체
     * [EN] Target light object
     */
    get target(): T {
        if (!this.#target) throw new Error('ADrawDebuggerLight has been destroyed.');
        return this.#target;
    }

    /**
     * [KO] 조명 위치를 표시하는 3D 텍스트 레이블 객체를 반환합니다.
     * [EN] Returns the 3D text label object indicating the light position.
     *
     * @returns
     * [KO] 3D 텍스트 레이블 객체
     * [EN] 3D text label object
     */
    get label(): TextField3D {
        if (!this.#label) throw new Error('ADrawDebuggerLight has been destroyed.');
        return this.#label;
    }

    /**
     * [KO] 조명 가이드를 그리는 디버그 메시 객체를 반환합니다.
     * [EN] Returns the debug mesh object that draws the light guide.
     *
     * @returns
     * [KO] 조명 디버그 메시 객체
     * [EN] Light debug mesh object
     */
    get lightDebugMesh(): Mesh {
        if (!this.#lightDebugMesh) throw new Error('ADrawDebuggerLight has been destroyed.');
        return this.#lightDebugMesh;
    }

    /**
     * [KO] 선분 정점 기록 커서를 초기화합니다. (Zero-GC)
     * [EN] Resets the line segment vertex recording cursor. (Zero-GC)
     */
    beginLines(): void {
        this.#lineCursor = 0;
    }

    /**
     * [KO] 두 3D 좌표를 잇는 선분 1개를 정점 버퍼에 직접 기록합니다.
     * [EN] Writes a single line segment connecting two 3D coordinates directly into the vertex buffer.
     *
     * @param x0 -
     * [KO] 시작점 X 좌표
     * [EN] Start X coordinate
     * @param y0 -
     * [KO] 시작점 Y 좌표
     * [EN] Start Y coordinate
     * @param z0 -
     * [KO] 시작점 Z 좌표
     * [EN] Start Z coordinate
     * @param x1 -
     * [KO] 끝점 X 좌표
     * [EN] End X coordinate
     * @param y1 -
     * [KO] 끝점 Y 좌표
     * [EN] End Y coordinate
     * @param z1 -
     * [KO] 끝점 Z 좌표
     * [EN] End Z coordinate
     */
    pushSegment(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
        const data = this.#vertexData;
        if (!data || this.#lineCursor + 2 > this.#maxVertices) return;
        const o0 = this.#lineCursor * VERTEX_STRIDE;
        data[o0] = x0;
        data[o0 + 1] = y0;
        data[o0 + 2] = z0;
        data[o0 + 3] = 0;
        data[o0 + 4] = 1;
        data[o0 + 5] = 0;
        data[o0 + 6] = 0;
        data[o0 + 7] = 0;
        data[o0 + 8] = 1;
        data[o0 + 9] = 0;
        data[o0 + 10] = 0;
        data[o0 + 11] = 1;

        const o1 = (this.#lineCursor + 1) * VERTEX_STRIDE;
        data[o1] = x1;
        data[o1 + 1] = y1;
        data[o1 + 2] = z1;
        data[o1 + 3] = 0;
        data[o1 + 4] = 1;
        data[o1 + 5] = 0;
        data[o1 + 6] = 0;
        data[o1 + 7] = 0;
        data[o1 + 8] = 1;
        data[o1 + 9] = 0;
        data[o1 + 10] = 0;
        data[o1 + 11] = 1;

        this.#lineCursor += 2;
    }

    /**
     * [KO] 중심점과 두 직교 기저 벡터로 정의된 평면 위에 원형 와이어프레임 링을 기록합니다.
     * [EN] Writes a circular wireframe ring on the plane defined by a center point and two orthogonal basis vectors.
     *
     * @param cx -
     * [KO] 중심 X 좌표
     * [EN] Center X coordinate
     * @param cy -
     * [KO] 중심 Y 좌표
     * [EN] Center Y coordinate
     * @param cz -
     * [KO] 중심 Z 좌표
     * [EN] Center Z coordinate
     * @param ax -
     * [KO] 첫 번째 기저 벡터 X 성분
     * [EN] First basis vector X component
     * @param ay -
     * [KO] 첫 번째 기저 벡터 Y 성분
     * [EN] First basis vector Y component
     * @param az -
     * [KO] 첫 번째 기저 벡터 Z 성분
     * [EN] First basis vector Z component
     * @param bx -
     * [KO] 두 번째 기저 벡터 X 성분
     * [EN] Second basis vector X component
     * @param by -
     * [KO] 두 번째 기저 벡터 Y 성분
     * [EN] Second basis vector Y component
     * @param bz -
     * [KO] 두 번째 기저 벡터 Z 성분
     * [EN] Second basis vector Z component
     * @param radius -
     * [KO] 링 반지름
     * [EN] Ring radius
     * @param segments -
     * [KO] 원 분할 세그먼트 수
     * [EN] Number of ring segments
     */
    pushRing(
        cx: number, cy: number, cz: number,
        ax: number, ay: number, az: number,
        bx: number, by: number, bz: number,
        radius: number,
        segments: number
    ): void {
        const step = (Math.PI * 2) / segments;
        for (let i = 0; i < segments; i++) {
            const a0 = i * step;
            const a1 = (i + 1) * step;
            const c0 = Math.cos(a0) * radius;
            const s0 = Math.sin(a0) * radius;
            const c1 = Math.cos(a1) * radius;
            const s1 = Math.sin(a1) * radius;
            this.pushSegment(
                cx + ax * c0 + bx * s0,
                cy + ay * c0 + by * s0,
                cz + az * c0 + bz * s0,
                cx + ax * c1 + bx * s1,
                cy + ay * c1 + by * s1,
                cz + az * c1 + bz * s1
            );
        }
    }

    /**
     * [KO] 기록된 선분 데이터를 GPU 정점 버퍼로 업로드하고 미사용 잔여 구간을 0으로 퇴화 패딩합니다.
     * [EN] Uploads the recorded line segments to the GPU vertex buffer and zero-pads unused tail vertices to degenerate segments.
     */
    flushLines(): void {
        if (!this.#vertexData || !this.#vertexBuffer) return;
        const usedFloats = this.#lineCursor * VERTEX_STRIDE;
        if (usedFloats < this.#vertexData.length) {
            this.#vertexData.fill(0, usedFloats);
        }
        this.#vertexBuffer.updateAllData(this.#vertexData);
    }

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
    destroy(): void {
        if (this.#label) {
            this.#label.destroy();
            this.#label = null;
        }
        if (this.#lightDebugMesh) {
            this.#lightDebugMesh.destroy();
            this.#lightDebugMesh = null;
        }
        this.#lightMaterial = null;
        this.#vertexBuffer = null;
        this.#vertexData = null;
        this.#target = null;
    }

    #createLightDebugGeometry(redGPUContext: RedGPUContext, maxLines: number): {
        geometry: Geometry;
        vertexBuffer: VertexBuffer;
        vertexData: Float32Array
    } {
        const vertices = new Float32Array(maxLines * 2 * VERTEX_STRIDE);
        const interleavedStruct = new VertexInterleavedStruct(
            {
                vertexPosition: VertexInterleaveType.float32x3,
                vertexNormal: VertexInterleaveType.float32x3,
                texcoord: VertexInterleaveType.float32x2,
                vertexTangent: VertexInterleaveType.float32x4,
            },
            `lightDebugStruct_${Math.random()}`
        );
        const vertexBuffer = new VertexBuffer(
            redGPUContext,
            vertices,
            interleavedStruct
        );
        return {
            geometry: new Geometry(redGPUContext, vertexBuffer),
            vertexBuffer,
            vertexData: vertices,
        };
    }
}

Object.freeze(ADrawDebuggerLight);
export default ADrawDebuggerLight;
