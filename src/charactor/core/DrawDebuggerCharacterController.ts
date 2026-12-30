import RedGPUObject from "../../base/RedGPUObject";
import RedGPUContext from "../../context/RedGPUContext";
import Geometry from "../../geometry/Geometry";
import GPU_PRIMITIVE_TOPOLOGY from "../../gpuConst/GPU_PRIMITIVE_TOPOLOGY";
import DebuggerColorMaterial from "../../display/drawDebugger/core/debuggerColorMaterial/DebuggerColorMaterial";
import VertexBuffer from "../../resources/buffer/vertexBuffer/VertexBuffer";
import VertexInterleavedStruct from "../../resources/buffer/vertexBuffer/VertexInterleavedStruct";
import VertexInterleaveType from "../../resources/buffer/vertexBuffer/VertexInterleaveType";
import Mesh from "../../display/mesh/Mesh";
import type Scene from "../../display/scene/Scene";

const VERTEX_STRIDE = 12; // position(3) + normal(3) + uv(2) + tangent(4)
const RING_SEGMENTS = 24;
const ARC_SEGMENTS = 12;
const TOTAL_LINES = RING_SEGMENTS * 2 + ARC_SEGMENTS * 4 + 4; // 100 lines
const TOTAL_VERTICES = TOTAL_LINES * 2; // 200 vertices

/**
 * [KO] `SimpleCharacterController`의 3D 캡슐 충돌체(`capsuleRadius`, `capsuleHeight`)를 와이어프레임으로 시각화하는 디버거 클래스입니다.
 * [EN] Debugger class that visualizes the 3D capsule collider (`capsuleRadius`, `capsuleHeight`) of `SimpleCharacterController` as a wireframe.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Debugger
 */
class DrawDebuggerCharacterController extends RedGPUObject {
    #material: DebuggerColorMaterial | null;
    #debugMesh: Mesh | null;
    #vertexBuffer: VertexBuffer | null;
    #vertexData: Float32Array | null;
    #attachedScene: Scene | null = null;
    #lastRadius: number = -1;
    #lastHeight: number = -1;
    #lastColorState: number = -1;
    #lineCursor: number = 0;

    constructor(redGPUContext: RedGPUContext) {
        super(redGPUContext);
        const vertexData = new Float32Array(TOTAL_VERTICES * VERTEX_STRIDE);
        const vertexBuffer = new VertexBuffer(
            redGPUContext,
            vertexData,
            new VertexInterleavedStruct(
                {
                    vertexPosition: VertexInterleaveType.float32x3,
                    vertexNormal: VertexInterleaveType.float32x3,
                    texcoord: VertexInterleaveType.float32x2,
                    vertexTangent: VertexInterleaveType.float32x4,
                },
                'CHARACTER_CAPSULE_DEBUGGER_VERTEX_STRUCT'
            )
        );
        const geometry = new Geometry(redGPUContext, vertexBuffer);
        const material = new DebuggerColorMaterial(redGPUContext, '#22c55e');
        const debugMesh = new Mesh(redGPUContext, geometry, material);
        debugMesh.primitiveState.cullMode = 'none';
        debugMesh.primitiveState.topology = GPU_PRIMITIVE_TOPOLOGY.LINE_LIST;
        debugMesh.depthStencilState.depthWriteEnabled = false;
        debugMesh.castShadow = false;
        debugMesh.receiveShadow = false;
        debugMesh.ignoreFrustumCulling = true;

        this.#vertexData = vertexData;
        this.#vertexBuffer = vertexBuffer;
        this.#material = material;
        this.#debugMesh = debugMesh;
    }

    /**
     * [KO] 내부 캡슐 와이어프레임 디버그 `Mesh`를 반환합니다.
     * [EN] Returns the internal capsule wireframe debug `Mesh`.
     *
     * @returns
     * [KO] 디버그 와이어프레임 `Mesh` 또는 `null`
     * [EN] Debug wireframe `Mesh` or `null`
     */
    get debugMesh(): Mesh | null {
        return this.#debugMesh;
    }

    /**
     * [KO] 디버거 가시성 및 캡슐 위치·크기·상태 색상을 동기화합니다.
     * [EN] Synchronizes debugger visibility, capsule position, dimensions, and state color.
     *
     * @param scene -
     * [KO] 디버그 메시를 배치할 `Scene` 인스턴스
     * [EN] `Scene` instance to attach the debug mesh to
     * @param visible -
     * [KO] 디버그 메시 표시 여부
     * [EN] Whether the debug mesh is visible
     * @param x -
     * [KO] 캡슐 중심 월드 X 좌표
     * [EN] Capsule center world X coordinate
     * @param bottomY -
     * [KO] 캡슐 최하단 월드 Y 좌표
     * [EN] Capsule bottommost world Y coordinate
     * @param z -
     * [KO] 캡슐 중심 월드 Z 좌표
     * [EN] Capsule center world Z coordinate
     * @param radius -
     * [KO] 캡슐 반지름
     * [EN] Capsule radius
     * @param height -
     * [KO] 캡슐 전체 높이
     * [EN] Total capsule height
     * @param isGrounded -
     * [KO] 지면 접촉 상태 여부 (에메랄드/앰버 색상 분기)
     * [EN] Whether grounded (switches between emerald and amber color)
     * @param hitWall -
     * [KO] 벽면 접촉 상태 여부 (적색 표시)
     * [EN] Whether contacting a wall (displays red color)
     */
    sync(
        scene: Scene,
        visible: boolean,
        x: number,
        bottomY: number,
        z: number,
        radius: number,
        height: number,
        isGrounded: boolean,
        hitWall: boolean
    ): void {
        const debugMesh = this.#debugMesh;
        if (!debugMesh) return;

        if (!visible) {
            debugMesh.visible = false;
            return;
        }

        if (this.#attachedScene !== scene) {
            if (this.#attachedScene) {
                this.#attachedScene.removeChild(debugMesh);
            }
            scene.addChild(debugMesh);
            this.#attachedScene = scene;
        }

        debugMesh.visible = true;
        debugMesh.setPosition(x, bottomY, z);

        if (
            Math.abs(radius - this.#lastRadius) > 1e-5 ||
            Math.abs(height - this.#lastHeight) > 1e-5
        ) {
            this.#lastRadius = radius;
            this.#lastHeight = height;
            this.#rebuildCapsuleGeometry(radius, height);
        }

        const colorState = hitWall ? 2 : (isGrounded ? 0 : 1);
        if (colorState !== this.#lastColorState && this.#material) {
            this.#lastColorState = colorState;
            if (colorState === 0) {
                this.#material.color.setColorByRGB(34, 197, 94); // Grounded: Emerald
            } else if (colorState === 1) {
                this.#material.color.setColorByRGB(245, 158, 11); // Airborne: Amber
            } else {
                this.#material.color.setColorByRGB(239, 68, 68); // Wall contact: Red
            }
        }
    }

    /**
     * [KO] 디버거를 씬에서 분리하고 GPU 리소스를 해제합니다.
     * [EN] Detaches the debugger from the scene and destroys its GPU resources.
     */
    destroy(): void {
        if (this.#attachedScene && this.#debugMesh) {
            this.#attachedScene.removeChild(this.#debugMesh);
        }
        this.#attachedScene = null;
        if (this.#debugMesh) {
            this.#debugMesh.destroy();
            this.#debugMesh = null;
        }
        this.#material = null;
        this.#vertexBuffer = null;
        this.#vertexData = null;
    }

    #pushLine(ax: number, ay: number, az: number, bx: number, by: number, bz: number): void {
        const data = this.#vertexData;
        if (!data || this.#lineCursor >= TOTAL_LINES) return;
        const base = this.#lineCursor * 2 * VERTEX_STRIDE;
        data[base] = ax;
        data[base + 1] = ay;
        data[base + 2] = az;
        data[base + 3] = 0;
        data[base + 4] = 1;
        data[base + 5] = 0;
        data[base + 6] = 0;
        data[base + 7] = 0;
        data[base + 8] = 1;
        data[base + 9] = 0;
        data[base + 10] = 0;
        data[base + 11] = 1;

        const base2 = base + VERTEX_STRIDE;
        data[base2] = bx;
        data[base2 + 1] = by;
        data[base2 + 2] = bz;
        data[base2 + 3] = 0;
        data[base2 + 4] = 1;
        data[base2 + 5] = 0;
        data[base2 + 6] = 1;
        data[base2 + 7] = 0;
        data[base2 + 8] = 1;
        data[base2 + 9] = 0;
        data[base2 + 10] = 0;
        data[base2 + 11] = 1;

        this.#lineCursor++;
    }

    #rebuildCapsuleGeometry(radius: number, height: number): void {
        const data = this.#vertexData;
        const vertexBuffer = this.#vertexBuffer;
        if (!data || !vertexBuffer) return;

        this.#lineCursor = 0;
        const segBottomY = radius;
        const segTopY = Math.max(radius, height - radius);
        const twoPi = Math.PI * 2;

        // 1. 하단 · 상단 수평 링 (24 세그먼트 × 2)
        for (let i = 0; i < RING_SEGMENTS; i++) {
            const a0 = (i / RING_SEGMENTS) * twoPi;
            const a1 = ((i + 1) / RING_SEGMENTS) * twoPi;
            const x0 = Math.cos(a0) * radius;
            const z0 = Math.sin(a0) * radius;
            const x1 = Math.cos(a1) * radius;
            const z1 = Math.sin(a1) * radius;

            this.#pushLine(x0, segBottomY, z0, x1, segBottomY, z1);
            this.#pushLine(x0, segTopY, z0, x1, segTopY, z1);
        }

        // 2. XY 평면 상단/하단 반원 아크 (12 세그먼트 × 2)
        for (let i = 0; i < ARC_SEGMENTS; i++) {
            const a0 = (i / ARC_SEGMENTS) * Math.PI;
            const a1 = ((i + 1) / ARC_SEGMENTS) * Math.PI;
            const c0 = Math.cos(a0) * radius;
            const s0 = Math.sin(a0) * radius;
            const c1 = Math.cos(a1) * radius;
            const s1 = Math.sin(a1) * radius;

            // 상단 반구 XY
            this.#pushLine(c0, segTopY + s0, 0, c1, segTopY + s1, 0);
            // 하단 반구 XY
            this.#pushLine(c0, segBottomY - s0, 0, c1, segBottomY - s1, 0);
            // 상단 반구 YZ
            this.#pushLine(0, segTopY + s0, c0, 0, segTopY + s1, c1);
            // 하단 반구 YZ
            this.#pushLine(0, segBottomY - s0, c0, 0, segBottomY - s1, c1);
        }

        // 3. 수직 기둥선 4개 (+X, -X, +Z, -Z)
        this.#pushLine(radius, segBottomY, 0, radius, segTopY, 0);
        this.#pushLine(-radius, segBottomY, 0, -radius, segTopY, 0);
        this.#pushLine(0, segBottomY, radius, 0, segTopY, radius);
        this.#pushLine(0, segBottomY, -radius, 0, segTopY, -radius);

        vertexBuffer.updateAllData(data);
    }
}

Object.freeze(DrawDebuggerCharacterController);
export default DrawDebuggerCharacterController;
