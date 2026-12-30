import RedGPUContext from "../../context/RedGPUContext";
import type ABaseMaterial from "../../material/core/ABaseMaterial";
import Geometry from "../../geometry/Geometry";
import GPU_CULL_MODE from "../../gpuConst/GPU_CULL_MODE";
import Primitive from "../../primitive/core/Primitive";
import IndexBuffer from "../../resources/buffer/indexBuffer/IndexBuffer";
import VertexBuffer from "../../resources/buffer/vertexBuffer/VertexBuffer";
import Object3DContainer from "../mesh/core/Object3DContainer";
import Mesh from "../mesh/Mesh";
import RenderViewStateData from "../view/core/RenderViewStateData";
import RibbonTrailMaterial from "./core/material/RibbonTrailMaterial";
import ParticleColorOverLifetimeModule from "./core/modules/ParticleColorOverLifetimeModule";
import RibbonTrailRingBuffer, {FLOATS_PER_POINT} from "./core/modules/RibbonTrailRingBuffer";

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
class RibbonTrail extends Mesh {
    #ringBuffer: RibbonTrailRingBuffer;
    #vertexBuffer: VertexBuffer;
    #indexBuffer: IndexBuffer;
    #colorOverLifetime: ParticleColorOverLifetimeModule;
    #defaultMaterial: RibbonTrailMaterial | null = null;
    #target: Object3DContainer | null = null;
    #lifetime: number = 0.5;
    #startWidth: number = 0.8;
    #endWidth: number = 0.0;
    #minVertexDistance: number = 0.08;
    #useCameraFacing: boolean = true;
    #upVector: [number, number, number] = [0, 1, 0];
    #emitting: boolean = true;
    #lastTimestampSec: number = 0;
    #destroyed: boolean = false;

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
    constructor(redGPUContext: RedGPUContext, maxPoints: number = 64) {
        super(redGPUContext);
        this.#ringBuffer = new RibbonTrailRingBuffer(maxPoints);

        const indexCount = (maxPoints - 1) * 6;
        const indexData = new Uint16Array(indexCount);
        for (let i = 0; i < maxPoints - 1; i++) {
            const v0 = i * 2;
            const v1 = v0 + 1;
            const v2 = v0 + 2;
            const v3 = v0 + 3;
            const idxBase = i * 6;
            indexData[idxBase] = v0;
            indexData[idxBase + 1] = v2;
            indexData[idxBase + 2] = v1;
            indexData[idxBase + 3] = v1;
            indexData[idxBase + 4] = v2;
            indexData[idxBase + 5] = v3;
        }

        this.#vertexBuffer = new VertexBuffer(
            redGPUContext,
            this.#ringBuffer.vertexData,
            Primitive.primitiveInterleaveStruct,
            GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
            `RIBBON_TRAIL_VB_${this.uuid}`
        );
        this.#indexBuffer = new IndexBuffer(
            redGPUContext,
            indexData,
            GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST,
            `RIBBON_TRAIL_IB_${this.uuid}`
        );
        super.geometry = new Geometry(redGPUContext, this.#vertexBuffer, this.#indexBuffer);

        this.#colorOverLifetime = new ParticleColorOverLifetimeModule(redGPUContext, () => {
            this.#syncColorLutToMaterial();
        });
        this.#colorOverLifetime.setGradient([
            {time: 0.0, color: [1.0, 1.0, 1.0, 1.0]},
            {time: 1.0, color: [1.0, 1.0, 1.0, 0.0]},
        ]);

        this.#defaultMaterial = new RibbonTrailMaterial(redGPUContext);
        this.material = this.#defaultMaterial;
        this.ignoreFrustumCulling = true;
        this.depthStencilState.depthWriteEnabled = false;
        this.primitiveState.cullMode = GPU_CULL_MODE.NONE;
    }

    /**
     * [KO] 링 버퍼 최대 포인트 수를 반환합니다.
     * [EN] Returns the maximum point capacity of the ring buffer.
     */
    get maxPoints(): number {
        return this.#ringBuffer.maxPoints;
    }

    /**
     * [KO] 현재 활성화된 트레일 포인트 수를 반환합니다.
     * [EN] Returns the current number of active trail points.
     */
    get activePointCount(): number {
        return this.#ringBuffer.count;
    }

    /**
     * [KO] 머리(`time: 0`)에서 꼬리(`time: 1`)까지의 색상·알파 그라디언트 LUT 모듈을 반환합니다.
     * [EN] Returns the color/alpha gradient LUT module from head (`time: 0`) to tail (`time: 1`).
     */
    get colorOverLifetime(): ParticleColorOverLifetimeModule {
        return this.#colorOverLifetime;
    }

    /**
     * [KO] 자동 추적 대상 오브젝트를 조회하거나 설정합니다. (1프레임 지연 방지를 위해 대상을 `RibbonTrail`보다 먼저 씬에 추가하는 것을 권장합니다.)
     * [EN] Gets or sets the target object to track automatically. (Add the target to the scene before `RibbonTrail` to avoid 1-frame lag.)
     */
    get target(): Object3DContainer | null {
        return this.#target;
    }

    set target(value: Object3DContainer | null) {
        this.#target = value;
    }

    /**
     * [KO] 각 포인트가 유지되는 수명(초, 기본값: `0.5`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the point lifetime in seconds (default: `0.5`).
     */
    get lifetime(): number {
        return this.#lifetime;
    }

    set lifetime(value: number) {
        if (!Number.isFinite(value)) return;
        this.#lifetime = Math.max(0.01, value);
    }

    /**
     * [KO] 트레일 머리(최신 포인트)의 폭(기본값: `0.8`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the ribbon width at the head (default: `0.8`).
     */
    get startWidth(): number {
        return this.#startWidth;
    }

    set startWidth(value: number) {
        if (!Number.isFinite(value)) return;
        this.#startWidth = Math.max(0, value);
    }

    /**
     * [KO] 트레일 꼬리(만료 직전 포인트)의 폭(기본값: `0.0`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the ribbon width at the tail (default: `0.0`).
     */
    get endWidth(): number {
        return this.#endWidth;
    }

    set endWidth(value: number) {
        if (!Number.isFinite(value)) return;
        this.#endWidth = Math.max(0, value);
    }

    /**
     * [KO] 새 포인트를 기록하기 위한 최소 이동 거리 임계값(기본값: `0.08`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the minimum travel distance required to record a new point (default: `0.08`).
     */
    get minVertexDistance(): number {
        return this.#minVertexDistance;
    }

    set minVertexDistance(value: number) {
        if (!Number.isFinite(value)) return;
        this.#minVertexDistance = Math.max(0, value);
    }

    /**
     * [KO] 카메라 시선에 맞춰 리본을 자동 정렬할지 여부(기본값: `true`)를 조회하거나 설정합니다.
     * [EN] Gets or sets whether the ribbon faces the camera automatically (default: `true`).
     */
    get useCameraFacing(): boolean {
        return this.#useCameraFacing;
    }

    set useCameraFacing(value: boolean) {
        this.#useCameraFacing = Boolean(value);
    }

    /**
     * [KO] `useCameraFacing === false`일 때 리본 폭 계산의 기준이 되는 고정 축 벡터(기본값: `[0, 1, 0]`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the fixed up axis vector used when `useCameraFacing === false` (default: `[0, 1, 0]`).
     */
    get upVector(): [number, number, number] {
        return this.#upVector;
    }

    set upVector(value: [number, number, number]) {
        if (!value || value.length < 3) return;
        const x = Number.isFinite(value[0]) ? value[0] : 0;
        const y = Number.isFinite(value[1]) ? value[1] : 1;
        const z = Number.isFinite(value[2]) ? value[2] : 0;
        const len = Math.hypot(x, y, z);
        if (len > 1e-6) {
            this.#upVector[0] = x / len;
            this.#upVector[1] = y / len;
            this.#upVector[2] = z / len;
        }
    }

    /**
     * [KO] 새 포인트 기록 활성화 여부(기본값: `true`)를 조회하거나 설정합니다. `false`로 바꾸면 기존 꼬리만 자연스럽게 소멸합니다.
     * [EN] Gets or sets whether new points are emitted (default: `true`). Setting to `false` lets existing points fade out naturally.
     */
    get emitting(): boolean {
        return this.#emitting;
    }

    set emitting(value: boolean) {
        this.#emitting = Boolean(value);
    }

    /**
     * [KO] 리본 트레일에 적용된 머티리얼을 조회하거나 설정합니다. 변경 시 `colorOverLifetime` LUT 텍스처가 자동 동기화됩니다.
     * [EN] Gets or sets the material applied to the ribbon trail. Automatically syncs the `colorOverLifetime` LUT texture on change.
     */
    get material(): ABaseMaterial | null {
        return super.material;
    }

    set material(value: ABaseMaterial | null) {
        super.material = value;
        this.#syncColorLutToMaterial();
    }

    /**
     * [KO] 수동으로 월드 좌표 포인트를 트레일 헤드에 추가합니다.
     * [EN] Manually pushes a world-space point to the trail head.
     *
     * @param x -
     * [KO] 월드 X 좌표
     * [EN] World X coordinate
     * @param y -
     * [KO] 월드 Y 좌표
     * [EN] World Y coordinate
     * @param z -
     * [KO] 월드 Z 좌표
     * [EN] World Z coordinate
     * @param timeSec -
     * [KO] 기록 시간(초, 생략 시 직전 렌더 타임스탬프 또는 `performance.now()` 사용)
     * [EN] Timestamp in seconds (optional; defaults to last render timestamp or `performance.now()`)
     * @returns
     * [KO] 포인트 추가 성공 여부
     * [EN] Whether the point was added
     */
    pushPoint(x: number, y: number, z: number, timeSec?: number): boolean {
        if (this.#destroyed) return false;
        const t = timeSec !== undefined
            ? timeSec
            : (this.#lastTimestampSec > 0 ? this.#lastTimestampSec : performance.now() * 0.001);
        return this.#ringBuffer.pushPoint(x, y, z, t, this.#minVertexDistance);
    }

    /**
     * [KO] 현재 기록된 모든 트레일 포인트를 즉시 초기화합니다.
     * [EN] Immediately clears all recorded trail points.
     */
    clear(): void {
        this.#ringBuffer.clear();
    }

    /**
     * [KO] 프레임 단위로 트레일 수명을 갱신하고 정점 버퍼를 업데이트하여 렌더링합니다.
     * [EN] Updates trail point lifetimes, rebuilds ribbon vertices, and renders the mesh per frame.
     *
     * @param renderViewStateData -
     * [KO] 렌더 뷰 상태 데이터 객체
     * [EN] Render view state data object
     */
    override render(renderViewStateData: RenderViewStateData): void {
        if (this.#destroyed || !this.visible || this.redGPUContext.destroyed) return;
        const nowSec = renderViewStateData.time;
        this.#lastTimestampSec = nowSec;

        this.#ringBuffer.expire(nowSec, this.#lifetime);

        if (this.#emitting && this.#target) {
            const m = this.#target.modelMatrix;
            this.#ringBuffer.pushPoint(m[12], m[13], m[14], nowSec, this.#minVertexDistance);
        }

        if (this.#ringBuffer.count < 2) {
            return;
        }

        const cam = renderViewStateData.view.rawCamera;
        const uploadCount = this.#ringBuffer.buildVertices(
            nowSec,
            this.#lifetime,
            this.#startWidth,
            this.#endWidth,
            this.#useCameraFacing,
            cam.x,
            cam.y,
            cam.z,
            this.#upVector[0],
            this.#upVector[1],
            this.#upVector[2]
        );

        if (uploadCount > 0 && this.#vertexBuffer.gpuBuffer) {
            this.redGPUContext.gpuDevice.queue.writeBuffer(
                this.#vertexBuffer.gpuBuffer,
                0,
                this.#ringBuffer.vertexData.buffer,
                0,
                uploadCount * FLOATS_PER_POINT * 4
            );
        }

        super.render(renderViewStateData);
    }

    /**
     * [KO] 리본 트레일이 소유한 GPU 버퍼와 LUT 텍스처를 안전하게 해제합니다.
     * [EN] Safely releases all GPU buffers and LUT textures owned by this ribbon trail.
     */
    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        this.#target = null;
        this.#colorOverLifetime?.destroy();
        this.#defaultMaterial?.destroy();
        this.#defaultMaterial = null;
        this.#vertexBuffer?.destroy();
        this.#indexBuffer?.destroy();
    }

    #syncColorLutToMaterial(): void {
        const mat = super.material;
        if (mat instanceof RibbonTrailMaterial) {
            mat.colorLutTexture = this.#colorOverLifetime.enabled
                ? this.#colorOverLifetime.dataTexture
                : null;
        }
    }
}

Object.freeze(RibbonTrail);
export {RibbonTrailRingBuffer};
export default RibbonTrail;
