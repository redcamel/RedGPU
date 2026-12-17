import RedGPUContext from "../../context/RedGPUContext";
import Object3DContainer from "../mesh/core/Object3DContainer";
import Mesh from "../mesh/Mesh";
import RenderViewStateData from "../view/core/RenderViewStateData";
import ParticleColorOverLifetimeModule from "./core/modules/ParticleColorOverLifetimeModule";
import RibbonTrailRingBuffer from "./core/modules/RibbonTrailRingBuffer";
/**
 * [KO] 이동하는 오브젝트의 궤적을 리본 메쉬로 렌더링하는 트레일 클래스입니다.
 * [EN] Trail class that renders the path of a moving object as a ribbon mesh.
 *
 * [KO] 궤적 좌표는 월드 공간으로 기록되므로 `scene.addChild(trail)`로 씬 루트에 배치합니다.
 * [EN] Trail points are recorded in world space, so add the trail to the scene root via `scene.addChild(trail)`.
 *
 * ### Example
 * ```typescript
 * const trail = new RedGPU.Display.RibbonTrail(redGPUContext, 128);
 * trail.target = swordTipMesh;
 * scene.addChild(trail);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/particle/ribbonTrailTexture/"></iframe>
 *
 * @see [Ribbon Trail Texture example](/RedGPU/examples/3d/particle/ribbonTrailTexture/)
 * @see [Ribbon Trail Showcase example](/RedGPU/examples/3d/particle/ribbonTrail/)
 * @category Particle
 */
declare class RibbonTrail extends Mesh {
    #private;
    /**
     * [KO] `RibbonTrail` 인스턴스를 생성합니다.
     * [EN] Creates a `RibbonTrail` instance.
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     * @param maxPoints -
     * [KO] 링 버퍼 최대 포인트 수 (`2..1024`, 기본값: `64`)
     * [EN] Maximum ring buffer point count (`2..1024`, default: `64`)
     */
    constructor(redGPUContext: RedGPUContext, maxPoints?: number);
    /**
     * [KO] 링 버퍼 최대 포인트 수를 반환합니다.
     * [EN] Returns the maximum point capacity of the ring buffer.
     */
    get maxPoints(): number;
    /**
     * [KO] 현재 활성화된 트레일 포인트 수를 반환합니다.
     * [EN] Returns the current number of active trail points.
     */
    get activePointCount(): number;
    /**
     * [KO] 머리(`time: 0`)에서 꼬리(`time: 1`)까지의 색상·알파 그라디언트 LUT 모듈을 반환합니다.
     * [EN] Returns the color/alpha gradient LUT module from head (`time: 0`) to tail (`time: 1`).
     */
    get colorOverLifetime(): ParticleColorOverLifetimeModule;
    /**
     * [KO] 자동 추적 대상 오브젝트를 조회하거나 설정합니다. (1프레임 지연 방지를 위해 대상을 `RibbonTrail`보다 먼저 씬에 추가하는 것을 권장합니다.)
     * [EN] Gets or sets the target object to track automatically. (Add the target to the scene before `RibbonTrail` to avoid 1-frame lag.)
     */
    get target(): Object3DContainer | null;
    set target(value: Object3DContainer | null);
    /**
     * [KO] 각 포인트가 유지되는 수명(초, 기본값: `0.5`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the point lifetime in seconds (default: `0.5`).
     */
    get lifetime(): number;
    set lifetime(value: number);
    /**
     * [KO] 트레일 머리(최신 포인트)의 폭(기본값: `0.8`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the ribbon width at the head (default: `0.8`).
     */
    get startWidth(): number;
    set startWidth(value: number);
    /**
     * [KO] 트레일 꼬리(만료 직전 포인트)의 폭(기본값: `0.0`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the ribbon width at the tail (default: `0.0`).
     */
    get endWidth(): number;
    set endWidth(value: number);
    /**
     * [KO] 새 포인트를 기록하기 위한 최소 이동 거리 임계값(기본값: `0.08`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the minimum travel distance required to record a new point (default: `0.08`).
     */
    get minVertexDistance(): number;
    set minVertexDistance(value: number);
    /**
     * [KO] 카메라 시선에 맞춰 리본을 자동 정렬할지 여부(기본값: `true`)를 조회하거나 설정합니다.
     * [EN] Gets or sets whether the ribbon faces the camera automatically (default: `true`).
     */
    get useCameraFacing(): boolean;
    set useCameraFacing(value: boolean);
    /**
     * [KO] `useCameraFacing === false`일 때 리본 폭 계산의 기준이 되는 고정 축 벡터(기본값: `[0, 1, 0]`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the fixed up axis vector used when `useCameraFacing === false` (default: `[0, 1, 0]`).
     */
    get upVector(): [number, number, number];
    set upVector(value: [number, number, number]);
    /**
     * [KO] 새 포인트 기록 활성화 여부(기본값: `true`)를 조회하거나 설정합니다. `false`로 바꾸면 기존 꼬리만 자연스럽게 소멸합니다.
     * [EN] Gets or sets whether new points are emitted (default: `true`). Setting to `false` lets existing points fade out naturally.
     */
    get emitting(): boolean;
    set emitting(value: boolean);
    get material(): any;
    set material(value: any);
    /**
     * [KO] 수동으로 월드 좌표 포인트를 트레일 헤드에 추가합니다.
     * [EN] Manually pushes a world-space point to the trail head.
     */
    pushPoint(x: number, y: number, z: number, timeSec?: number): boolean;
    /**
     * [KO] 현재 기록된 모든 트레일 포인트를 즉시 초기화합니다.
     * [EN] Immediately clears all recorded trail points.
     */
    clear(): void;
    render(renderViewStateData: RenderViewStateData): void;
    /**
     * [KO] 리본 트레일이 소유한 GPU 버퍼와 LUT 텍스처를 안전하게 해제합니다.
     * [EN] Safely releases all GPU buffers and LUT textures owned by this ribbon trail.
     */
    destroy(): void;
}
export { RibbonTrailRingBuffer };
export default RibbonTrail;
