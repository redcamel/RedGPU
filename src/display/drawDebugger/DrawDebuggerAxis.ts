import RedGPUContext from "../../context/RedGPUContext";
import DebuggerColorMaterial from "./core/debuggerColorMaterial/DebuggerColorMaterial";
import Cylinder from "../../primitive/Cylinder";
import Sphere from "../../primitive/Sphere";
import Mesh from "../mesh/Mesh";

const AXIS_SHAFT_RADIUS = 0.032;
const AXIS_SHAFT_LENGTH = 4.55;
const AXIS_TIP_RADIUS = 0.12;
const AXIS_TIP_LENGTH = 0.45;
const AXIS_ORIGIN_RADIUS = 0.12;

/**
 * [KO] 3D 공간의 X(빨강), Y(초록), Z(파랑) 3축 방향과 원점 위치를 시각화하는 디버거 클래스입니다.
 * [EN] Debugger class that visualizes the X (Red), Y (Green), and Z (Blue) axis directions and origin position in 3D space.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] View3D의 axis 프로퍼티를 통해 활성화합니다.
 * // [EN] Enable via the axis property of View3D.
 * view.axis = true;
 * ```
 *
 * @see [DrawDebugger basic example](/RedGPU/examples/3d/drawDebugger/basic/)
 * @category Debugger
 */
class DrawDebuggerAxis extends Mesh {
    /**
     * [KO] `DrawDebuggerAxis` 인스턴스를 생성합니다.
     * [EN] Creates a `DrawDebuggerAxis` instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    constructor(redGPUContext: RedGPUContext) {
        super(redGPUContext, null, null);
        const centerMesh = new Mesh(
            redGPUContext,
            new Sphere(redGPUContext, AXIS_ORIGIN_RADIUS, 16, 12),
            new DebuggerColorMaterial(redGPUContext, '#e2e8f0')
        );
        this.addChild(centerMesh);

        const shaftGeo = new Cylinder(redGPUContext, AXIS_SHAFT_RADIUS, AXIS_SHAFT_RADIUS, AXIS_SHAFT_LENGTH, 16, 1);
        const tipGeo = new Cylinder(redGPUContext, 0.001, AXIS_TIP_RADIUS, AXIS_TIP_LENGTH, 20, 1);
        const shaftMid = AXIS_SHAFT_LENGTH * 0.5;
        const tipMid = AXIS_SHAFT_LENGTH + AXIS_TIP_LENGTH * 0.5;

        this.#addAxis(shaftGeo, tipGeo, '#ef4444', [shaftMid, 0, 0], [tipMid, 0, 0], [0, 0, -90]);
        this.#addAxis(shaftGeo, tipGeo, '#22c55e', [0, shaftMid, 0], [0, tipMid, 0], [0, 0, 0]);
        this.#addAxis(shaftGeo, tipGeo, '#3b82f6', [0, 0, shaftMid], [0, 0, tipMid], [90, 0, 0]);
    }

    #addAxis(
        shaftGeo: Cylinder,
        tipGeo: Cylinder,
        color: string,
        shaftPos: [number, number, number],
        tipPos: [number, number, number],
        rotation: [number, number, number]
    ): void {
        const {redGPUContext} = this;
        const material = new DebuggerColorMaterial(redGPUContext, color);

        const shaft = new Mesh(redGPUContext, shaftGeo, material);
        shaft.setPosition(...shaftPos);
        shaft.setRotation(...rotation);
        this.addChild(shaft);

        const tip = new Mesh(redGPUContext, tipGeo, material);
        tip.setPosition(...tipPos);
        tip.setRotation(...rotation);
        this.addChild(tip);
    }
}

Object.freeze(DrawDebuggerAxis);
export default DrawDebuggerAxis;
