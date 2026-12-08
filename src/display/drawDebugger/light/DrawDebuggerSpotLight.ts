import RedGPUContext from "../../../context/RedGPUContext";
import SpotLight from "../../../light/lights/SpotLight";
import RenderViewStateData from "../../view/core/RenderViewStateData";
import ADrawDebuggerLight from "./ADrawDebuggerLight";

const DEG_TO_RAD = Math.PI / 180;
const OUTER_SEGMENTS = 32;
const INNER_SEGMENTS = 24;
const SPOT_MAX_LINES = 68;

/**
 * [KO] 스포트라이트(`SpotLight`)의 원추형 조사 범위(`innerCutoff`, `outerCutoff`), 방향, 도달 거리(`radius`)를 3D 공간에 시각화하는 디버거 클래스입니다.
 * [EN] Debugger class that visualizes the conical light range (`innerCutoff`, `outerCutoff`), direction, and reach distance (`radius`) of a `SpotLight` in 3D space.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] SpotLight의 enableDebugger 프로퍼티를 통해 활성화합니다.
 * // [EN] Enable via the enableDebugger property of SpotLight.
 * spotLight.enableDebugger = true;
 * ```
 *
 * @see [SpotLight example](/RedGPU/examples/3d/light/spotLight/)
 * @see [DrawDebugger basic example](/RedGPU/examples/3d/drawDebugger/basic/)
 * @category Debugger
 */
class DrawDebuggerSpotLight extends ADrawDebuggerLight<SpotLight> {
    #initialized: boolean = false;
    #lastX: number = 0;
    #lastY: number = 0;
    #lastZ: number = 0;
    #lastDX: number = 0;
    #lastDY: number = 0;
    #lastDZ: number = 0;
    #lastRadius: number = 0;
    #lastInner: number = 0;
    #lastOuter: number = 0;

    /**
     * [KO] `DrawDebuggerSpotLight` 인스턴스를 생성합니다.
     * [EN] Creates a `DrawDebuggerSpotLight` instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param target -
     * [KO] 디버깅할 대상 스포트라이트 객체
     * [EN] Target spot light object to debug
     */
    constructor(redGPUContext: RedGPUContext, target: SpotLight) {
        super(redGPUContext, target, '🔦', [255, 255, 0], SPOT_MAX_LINES);
    }

    /**
     * [KO] 스포트라이트 디버그 가이드와 아이콘 레이블을 렌더링합니다.
     * [EN] Renders the spot light debug guide and icon label.
     *
     * @param renderViewStateData -
     * [KO] 현재 뷰의 렌더링 상태 데이터
     * [EN] Render state data of the current view
     */
    render(renderViewStateData: RenderViewStateData): void {
        const {lightDebugMesh, label, target} = this;
        if (!renderViewStateData.view.systemUniform_Vertex_UniformBindGroup) return;
        if (!target.enableDebugger) return;

        const pos = target.position;
        const wx = pos ? pos[0] : 0;
        const wy = pos ? pos[1] : 0;
        const wz = pos ? pos[2] : 0;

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

        const radius = Math.max(0.1, Number.isFinite(target.radius) ? target.radius : 1);
        const innerCutoff = Math.max(1, Math.min(84, Number.isFinite(target.innerCutoff) ? target.innerCutoff : 15));
        const outerCutoff = Math.max(
            innerCutoff,
            Math.min(85, Number.isFinite(target.outerCutoff) ? target.outerCutoff : 22.5)
        );

        if (
            !this.#initialized ||
            Math.abs(wx - this.#lastX) >= 1e-4 ||
            Math.abs(wy - this.#lastY) >= 1e-4 ||
            Math.abs(wz - this.#lastZ) >= 1e-4 ||
            Math.abs(dx - this.#lastDX) >= 1e-4 ||
            Math.abs(dy - this.#lastDY) >= 1e-4 ||
            Math.abs(dz - this.#lastDZ) >= 1e-4 ||
            Math.abs(radius - this.#lastRadius) >= 1e-4 ||
            Math.abs(innerCutoff - this.#lastInner) >= 1e-4 ||
            Math.abs(outerCutoff - this.#lastOuter) >= 1e-4
        ) {
            this.#initialized = true;
            this.#lastX = wx;
            this.#lastY = wy;
            this.#lastZ = wz;
            this.#lastDX = dx;
            this.#lastDY = dy;
            this.#lastDZ = dz;
            this.#lastRadius = radius;
            this.#lastInner = innerCutoff;
            this.#lastOuter = outerCutoff;
            this.#rebuildGeometry(wx, wy, wz, dx, dy, dz, radius, innerCutoff, outerCutoff);
            label.setPosition(wx, wy, wz);
        }

        lightDebugMesh.render(renderViewStateData);
    }

    #rebuildGeometry(
        wx: number, wy: number, wz: number,
        dx: number, dy: number, dz: number,
        radius: number,
        innerCutoffDeg: number,
        outerCutoffDeg: number
    ): void {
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

        // Outer cone (exact spherical-cap cutoff at distance = radius)
        const outerRad = outerCutoffDeg * DEG_TO_RAD;
        const outerDist = radius * Math.cos(outerRad);
        const outerRingR = radius * Math.sin(outerRad);
        const ocx = wx + dx * outerDist;
        const ocy = wy + dy * outerDist;
        const ocz = wz + dz * outerDist;

        this.pushRing(ocx, ocy, ocz, rx, ry, rz, ux, uy, uz, outerRingR, OUTER_SEGMENTS);
        for (let i = 0; i < 4; i++) {
            const a = (i * Math.PI) / 2;
            const cosA = Math.cos(a) * outerRingR;
            const sinA = Math.sin(a) * outerRingR;
            this.pushSegment(
                wx, wy, wz,
                ocx + rx * cosA + ux * sinA,
                ocy + ry * cosA + uy * sinA,
                ocz + rz * cosA + uz * sinA
            );
        }

        // Center beam axis
        this.pushSegment(wx, wy, wz, wx + dx * radius, wy + dy * radius, wz + dz * radius);

        // Inner cone (penumbra core) when distinctly narrower than outer cutoff
        if (outerCutoffDeg - innerCutoffDeg >= 1) {
            const innerRad = innerCutoffDeg * DEG_TO_RAD;
            const innerDist = radius * Math.cos(innerRad);
            const innerRingR = radius * Math.sin(innerRad);
            const icx = wx + dx * innerDist;
            const icy = wy + dy * innerDist;
            const icz = wz + dz * innerDist;

            this.pushRing(icx, icy, icz, rx, ry, rz, ux, uy, uz, innerRingR, INNER_SEGMENTS);
            for (let i = 0; i < 4; i++) {
                const a = (i * Math.PI) / 2 + Math.PI / 4;
                const cosA = Math.cos(a) * innerRingR;
                const sinA = Math.sin(a) * innerRingR;
                this.pushSegment(
                    wx, wy, wz,
                    icx + rx * cosA + ux * sinA,
                    icy + ry * cosA + uy * sinA,
                    icz + rz * cosA + uz * sinA
                );
            }
        }

        this.flushLines();
    }
}

Object.freeze(DrawDebuggerSpotLight);
export default DrawDebuggerSpotLight;
