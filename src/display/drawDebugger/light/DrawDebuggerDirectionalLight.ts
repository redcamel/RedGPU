import RedGPUContext from "../../../context/RedGPUContext";
import DirectionalLight from "../../../light/lights/DirectionalLight";
import RenderViewStateData from "../../view/core/RenderViewStateData";
import ADrawDebuggerLight from "./ADrawDebuggerLight";

const DIR_RING_SEGMENTS = 16;
const DIR_RING_RADIUS = 0.42;
const DIR_CENTER_RAY_LENGTH = 3.2;
const DIR_SIDE_RAY_LENGTH = 2.0;
const DIR_MAX_LINES = 40;

/**
 * [KO] 직사광(`DirectionalLight`)의 조사 방향 벡터를 3D 공간에 시각화하는 디버거 클래스입니다.
 * [EN] Debugger class that visualizes the light direction vector of a `DirectionalLight` in 3D space.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] DirectionalLight의 enableDebugger 프로퍼티를 통해 활성화합니다.
 * // [EN] Enable via the enableDebugger property of DirectionalLight.
 * directionalLight.enableDebugger = true;
 * ```
 *
 * @see [DirectionalLight example](/RedGPU/examples/3d/light/directionalLight/)
 * @see [DrawDebugger basic example](/RedGPU/examples/3d/drawDebugger/basic/)
 * @category Debugger
 */
class DrawDebuggerDirectionalLight extends ADrawDebuggerLight<DirectionalLight> {
    #visualPosition: [number, number, number] = [0, 10, 0];
    #initialized: boolean = false;
    #lastDX: number = 0;
    #lastDY: number = 0;
    #lastDZ: number = 0;

    /**
     * [KO] `DrawDebuggerDirectionalLight` 인스턴스를 생성합니다.
     * [EN] Creates a `DrawDebuggerDirectionalLight` instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param target -
     * [KO] 디버깅할 대상 직사광 객체
     * [EN] Target directional light object to debug
     */
    constructor(redGPUContext: RedGPUContext, target: DirectionalLight) {
        super(redGPUContext, target, '☀️', [255, 255, 0], DIR_MAX_LINES);
    }

    /**
     * [KO] 직사광 디버그 가이드와 아이콘 레이블을 렌더링합니다.
     * [EN] Renders the directional light debug guide and icon label.
     *
     * @param renderViewStateData -
     * [KO] 현재 뷰의 렌더링 상태 데이터
     * [EN] Render state data of the current view
     */
    render(renderViewStateData: RenderViewStateData): void {
        const {lightDebugMesh, label, target} = this;
        if (!renderViewStateData.view.systemUniform_Vertex_UniformBindGroup) return;
        if (!target.enableDebugger) return;

        const visualPosition = this.#visualPosition;
        const wx = visualPosition[0];
        const wy = visualPosition[1];
        const wz = visualPosition[2];
        const dir = target.direction;
        let dx = dir ? dir[0] : 0;
        let dy = dir ? dir[1] : -1;
        let dz = dir ? dir[2] : 0;

        const dirLen = Math.hypot(dx, dy, dz);
        if (dirLen > 1e-6) {
            dx /= dirLen;
            dy /= dirLen;
            dz /= dirLen;
        } else {
            dx = 0;
            dy = -1;
            dz = 0;
        }

        if (
            !this.#initialized ||
            Math.abs(dx - this.#lastDX) >= 1e-4 ||
            Math.abs(dy - this.#lastDY) >= 1e-4 ||
            Math.abs(dz - this.#lastDZ) >= 1e-4
        ) {
            this.#initialized = true;
            this.#lastDX = dx;
            this.#lastDY = dy;
            this.#lastDZ = dz;
            this.#rebuildGeometry(wx, wy, wz, dx, dy, dz);
            label.setPosition(wx, wy, wz);
        }

        lightDebugMesh.render(renderViewStateData);
    }

    #rebuildGeometry(wx: number, wy: number, wz: number, dx: number, dy: number, dz: number): void {
        let refX = 0;
        let refY = 1;
        let refZ = 0;
        if (Math.abs(dy) > 0.92) {
            refX = 1;
            refY = 0;
            refZ = 0;
        }
        let rx = refY * dz - refZ * dy;
        let ry = refZ * dx - refX * dz;
        let rz = refX * dy - refY * dx;
        const rLen = Math.hypot(rx, ry, rz) || 1;
        rx /= rLen;
        ry /= rLen;
        rz /= rLen;
        const ux = dy * rz - dz * ry;
        const uy = dz * rx - dx * rz;
        const uz = dx * ry - dy * rx;

        this.beginLines();
        this.pushRing(wx, wy, wz, rx, ry, rz, ux, uy, uz, DIR_RING_RADIUS, DIR_RING_SEGMENTS);

        // 중앙 긴 화살표
        const tipX = wx + dx * DIR_CENTER_RAY_LENGTH;
        const tipY = wy + dy * DIR_CENTER_RAY_LENGTH;
        const tipZ = wz + dz * DIR_CENTER_RAY_LENGTH;
        this.pushSegment(wx, wy, wz, tipX, tipY, tipZ);

        const headLen = 0.34;
        const headRad = 0.14;
        const baseX = tipX - dx * headLen;
        const baseY = tipY - dy * headLen;
        const baseZ = tipZ - dz * headLen;
        this.pushSegment(tipX, tipY, tipZ, baseX + rx * headRad, baseY + ry * headRad, baseZ + rz * headRad);
        this.pushSegment(tipX, tipY, tipZ, baseX - rx * headRad, baseY - ry * headRad, baseZ - rz * headRad);
        this.pushSegment(tipX, tipY, tipZ, baseX + ux * headRad, baseY + uy * headRad, baseZ + uz * headRad);
        this.pushSegment(tipX, tipY, tipZ, baseX - ux * headRad, baseY - uy * headRad, baseZ - uz * headRad);

        // 링 둘레 90° 간격 평행 태양광선 4개
        const sideHeadLen = 0.2;
        const sideHeadRad = 0.08;
        for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            const cosA = Math.cos(a);
            const sinA = Math.sin(a);
            const ox = (rx * cosA + ux * sinA) * DIR_RING_RADIUS;
            const oy = (ry * cosA + uy * sinA) * DIR_RING_RADIUS;
            const oz = (rz * cosA + uz * sinA) * DIR_RING_RADIUS;
            const sx = wx + ox;
            const sy = wy + oy;
            const sz = wz + oz;
            const ex = sx + dx * DIR_SIDE_RAY_LENGTH;
            const ey = sy + dy * DIR_SIDE_RAY_LENGTH;
            const ez = sz + dz * DIR_SIDE_RAY_LENGTH;
            this.pushSegment(sx, sy, sz, ex, ey, ez);

            const bx = ex - dx * sideHeadLen;
            const by = ey - dy * sideHeadLen;
            const bz = ez - dz * sideHeadLen;
            const hx = (rx * cosA + ux * sinA) * sideHeadRad;
            const hy = (ry * cosA + uy * sinA) * sideHeadRad;
            const hz = (rz * cosA + uz * sinA) * sideHeadRad;
            this.pushSegment(ex, ey, ez, bx + hx, by + hy, bz + hz);
            this.pushSegment(ex, ey, ez, bx - hx, by - hy, bz - hz);
        }

        this.flushLines();
    }
}

Object.freeze(DrawDebuggerDirectionalLight);
export default DrawDebuggerDirectionalLight;
