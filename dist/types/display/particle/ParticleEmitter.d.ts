import RedGPUContext from "../../context/RedGPUContext";
import Geometry from "../../geometry/Geometry";
import Primitive from "../../primitive/core/Primitive";
import Mesh from "../mesh/Mesh";
import RenderViewStateData from "../view/core/RenderViewStateData";
import PARTICLE_RENDER_MODE from "./PARTICLE_RENDER_MODE";
import PARTICLE_SIMULATION_SPACE from "./PARTICLE_SIMULATION_SPACE";
import ParticleCollisionModule from "./core/modules/ParticleCollisionModule";
import ParticleColorOverLifetimeModule from "./core/modules/ParticleColorOverLifetimeModule";
import ParticleEmissionModule from "./core/modules/ParticleEmissionModule";
import ParticleFlipbookModule from "./core/modules/ParticleFlipbookModule";
import ParticleForcesModule from "./core/modules/ParticleForcesModule";
import ParticleShapeModule from "./core/modules/ParticleShapeModule";
/**
 * [KO] `ParticleEmitter` 생성자 옵션 인터페이스입니다.
 * [EN] Constructor options interface for `ParticleEmitter`.
 * @category Particle
 */
export interface ParticleEmitterOptions {
    /**
     * [KO] 시뮬레이션할 최대 파티클 개수 (`1 ~ 500,000`, 기본값: `2000`)
     * [EN] Maximum number of simulated particles (`1 ~ 500,000`, default: `2000`)
     */
    maxParticles?: number;
    /**
     * [KO] 시뮬레이션 좌표 공간 (`'world'` | `'local'`, 기본값: `'world'`)
     * [EN] Simulation coordinate space (`'world'` | `'local'`, default: `'world'`)
     */
    simulationSpace?: PARTICLE_SIMULATION_SPACE;
}
interface ParticleEmitter {
    /**
     * [KO] `ParticleEmitter` 인스턴스 판별 식별자
     * [EN] Identifier for determining whether an object is a `ParticleEmitter` instance
     */
    isParticleEmitter: boolean;
}
/**
 * [KO] GPU Compute Shader로 대량의 3D 파티클을 시뮬레이션하고 렌더링하는 이미터 클래스입니다.
 * [EN] Emitter class that simulates and renders large-scale 3D particles using GPU Compute Shaders.
 *
 * ### Example
 * ```typescript
 * const emitter = new RedGPU.Display.ParticleEmitter(redGPUContext, { maxParticles: 5000 });
 * emitter.emission.rate = 300;
 * scene.addChild(emitter);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/particle/basic/"></iframe>
 *
 * @see [Particle Basic example](/RedGPU/examples/3d/particle/basic/)
 * @see [Particle Shapes example](/RedGPU/examples/3d/particle/shape/)
 * @see [Particle Stretched Billboard example](/RedGPU/examples/3d/particle/stretchedBillboard/)
 * @see [Particle Material & Color LUT example](/RedGPU/examples/3d/particle/particleMaterial/)
 * @see [Particle Flipbook example](/RedGPU/examples/3d/particle/flipbook/)
 * @see [Soft Particle example](/RedGPU/examples/3d/particle/softParticle/)
 * @see [Forces & Collision example](/RedGPU/examples/3d/particle/forcesAndCollision/)
 * @see [Particle Performance example](/RedGPU/examples/3d/particle/performance/)
 * @category Particle
 */
declare class ParticleEmitter extends Mesh {
    #private;
    /**
     * [KO] `ParticleEmitter` 인스턴스를 생성합니다.
     * [EN] Creates a `ParticleEmitter` instance.
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     * @param options -
     * [KO] 초기 파티클 개수 및 시뮬레이션 공간 옵션
     * [EN] Initial maximum particle count and simulation space options
     */
    constructor(redGPUContext: RedGPUContext, options?: ParticleEmitterOptions);
    /**
     * [KO] 수명별 다중 색상/알파 그라디언트(1D LUT)를 제어하는 모듈을 반환합니다.
     * [EN] Returns the Color over Lifetime (1D LUT) module.
     */
    get colorOverLifetime(): ParticleColorOverLifetimeModule;
    /**
     * [KO] 스프라이트 시트(Flipbook) 타일 애니메이션 및 2프레임 블렌딩을 제어하는 모듈을 반환합니다.
     * [EN] Returns the Flipbook sprite sheet animation module.
     */
    get flipbook(): ParticleFlipbookModule;
    /**
     * [KO] 3D Curl Noise 난류 및 씬 전역 `WindManager` 바람장 외력을 제어하는 모듈을 반환합니다.
     * [EN] Returns the forces module controlling 3D Curl Noise turbulence and scene `WindManager` wind.
     */
    get forces(): ParticleForcesModule;
    /**
     * [KO] 바닥 평면(`Plane`) 충돌 반발·마찰·수명 감쇠를 제어하는 모듈을 반환합니다.
     * [EN] Returns the collision module controlling floor plane bounce, friction, and life loss.
     */
    get collision(): ParticleCollisionModule;
    /**
     * [KO] 지형·메쉬 교차 경계를 부드럽게 페이드할 Soft Particle 거리(월드 단위, `0`이면 비활성화)를 조회하거나 설정합니다.
     * [EN] Gets or sets the Soft Particle depth fade distance (in world units, `0` disables soft particles).
     */
    get softParticleDistance(): number;
    set softParticleDistance(value: number);
    /**
     * [KO] 방출 속도(`rate`), 지속 시간(`duration`), 반복(`loop`)을 제어하는 방출 모듈을 반환합니다.
     * [EN] Returns the emission module controlling `rate`, `duration`, and `loop`.
     */
    get emission(): ParticleEmissionModule;
    /**
     * [KO] 8종 방출 형상 및 `MeshSurface`를 제어하는 형상 모듈을 반환합니다.
     * [EN] Returns the shape module controlling the 8 emission shapes and `MeshSurface`.
     */
    get shape(): ParticleShapeModule;
    /**
     * [KO] 현재 렌더링에 적용 중인 지오메트리를 반환하거나 3D `mesh` 모드용 지오메트리를 설정합니다.
     * `billboard` / `stretchedBillboard` 모드에서는 지정된 지오메트리를 보관만 하고 내부 전용 `Plane` 쿼드로 렌더링합니다.
     * [EN] Gets the active render geometry or sets the geometry used in 3D `mesh` mode.
     * In `billboard` / `stretchedBillboard` modes, the assigned geometry is preserved while rendering always uses the internal `Plane` quad.
     */
    get geometry(): Geometry | Primitive;
    set geometry(value: Geometry | Primitive);
    get material(): any;
    set material(value: any);
    /**
     * [KO] 인스턴스 기반 GPU 버텍스 버퍼 레이아웃을 반환합니다. 앞 48바이트(`@location(4..6)`)만 페치하여 대역폭을 절감합니다.
     * [EN] Returns the instance-based GPU vertex buffer layout, fetching only the first 48 bytes (`@location(4..6)`).
     */
    get vertexStateBuffers(): GPUVertexBufferLayout[];
    /**
     * [KO] GPU 렌더링 시 인스턴스 슬롯 1에 바인딩되는 단일 64B 파티클 SSBO 버퍼를 반환합니다.
     * [EN] Returns the single 64B particle SSBO bound to vertex buffer slot 1 during rendering.
     */
    get particleInstanceBuffer(): GPUBuffer | null;
    /**
     * [KO] 최대 파티클 개수 (`1 ~ 500,000`)를 조회하거나 설정합니다. 변경 시 GPU 버퍼가 재구축됩니다.
     * [EN] Gets or sets the maximum number of particles (`1 ~ 500,000`). Rebuilds the GPU buffer on change.
     */
    get maxParticles(): number;
    set maxParticles(value: number);
    /**
     * [KO] 시뮬레이션 좌표 공간(`'world'` | `'local'`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the simulation coordinate space (`'world'` | `'local'`).
     */
    get simulationSpace(): PARTICLE_SIMULATION_SPACE;
    set simulationSpace(value: PARTICLE_SIMULATION_SPACE);
    /**
     * [KO] 파티클 렌더링 모드(`'billboard'` | `'stretchedBillboard'` | `'mesh'`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the particle rendering mode (`'billboard'` | `'stretchedBillboard'` | `'mesh'`).
     */
    get renderMode(): PARTICLE_RENDER_MODE;
    set renderMode(value: PARTICLE_RENDER_MODE);
    /**
     * [KO] 현재 파티클 방출 재생 상태를 반환합니다.
     * [EN] Returns whether particle emission is currently playing.
     */
    get isPlaying(): boolean;
    /**
     * [KO] 파티클 수명 범위 `[min, max]` (초)를 조회하거나 설정합니다.
     * [EN] Gets or sets the particle lifetime range `[min, max]` in seconds.
     */
    get lifetimeRange(): [number, number];
    set lifetimeRange(value: [number, number]);
    /**
     * [KO] 초기 발사 속력 범위 `[min, max]` (m/s)를 조회하거나 설정합니다.
     * [EN] Gets or sets the initial launch speed range `[min, max]` in m/s.
     */
    get speedRange(): [number, number];
    set speedRange(value: [number, number]);
    /**
     * [KO] 시작 크기 범위 `[min, max]`를 조회하거나 설정합니다.
     * [EN] Gets or sets the starting size range `[min, max]`.
     */
    get startSizeRange(): [number, number];
    set startSizeRange(value: [number, number]);
    /**
     * [KO] 종료 크기 범위 `[min, max]`를 조회하거나 설정합니다.
     * [EN] Gets or sets the ending size range `[min, max]`.
     */
    get endSizeRange(): [number, number];
    set endSizeRange(value: [number, number]);
    /**
     * [KO] 초기 회전각 범위 `[min, max]` (라디안)를 조회하거나 설정합니다.
     * [EN] Gets or sets the initial rotation range `[min, max]` in radians.
     */
    get startRotationRange(): [number, number];
    set startRotationRange(value: [number, number]);
    /**
     * [KO] 초당 회전 각속도 범위 `[min, max]` (rad/s)를 조회하거나 설정합니다.
     * [EN] Gets or sets the angular velocity range `[min, max]` in rad/s.
     */
    get angularVelocityRange(): [number, number];
    set angularVelocityRange(value: [number, number]);
    /**
     * [KO] 파티클 시작 불투명도(`0 ~ 1`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the starting alpha (`0 ~ 1`).
     */
    get startAlpha(): number;
    set startAlpha(value: number);
    /**
     * [KO] 파티클 종료 불투명도(`0 ~ 1`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the ending alpha (`0 ~ 1`).
     */
    get endAlpha(): number;
    set endAlpha(value: number);
    /**
     * [KO] `stretchedBillboard` 모드에서 속도 방향 기본 길이 배율(`>= 0`, 기본값: `1.0`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the base length multiplier along velocity in `stretchedBillboard` mode (`>= 0`, default: `1.0`).
     */
    get stretchLengthScale(): number;
    set stretchLengthScale(value: number);
    /**
     * [KO] `stretchedBillboard` 모드에서 속력에 비례해 길이를 신장하는 계수(`>= 0`, 기본값: `0.3`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the speed-proportional stretch multiplier in `stretchedBillboard` mode (`>= 0`, default: `0.3`).
     */
    get stretchSpeedScale(): number;
    set stretchSpeedScale(value: number);
    /**
     * [KO] 중력 가속도 벡터 `[x, y, z]` (m/s²)를 조회하거나 설정합니다.
     * [EN] Gets or sets the gravity acceleration vector `[x, y, z]` in m/s².
     */
    get gravity(): [number, number, number];
    set gravity(value: [number, number, number]);
    /**
     * [KO] 공기 저항 계수(`>= 0`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the air drag coefficient (`>= 0`).
     */
    get drag(): number;
    set drag(value: number);
    /**
     * [KO] 파티클 방출을 시작하거나 재개합니다.
     * [EN] Starts or resumes particle emission.
     */
    play(): void;
    /**
     * [KO] 파티클 방출을 일시 정지합니다. 이미 살아있는 파티클은 계속 시뮬레이션됩니다.
     * [EN] Pauses particle emission while existing particles continue simulating.
     */
    pause(): void;
    /**
     * [KO] 파티클 방출을 중지합니다. `clear`가 `true`이면 살아있는 모든 파티클을 즉시 제거합니다.
     * [EN] Stops particle emission. If `clear` is `true`, immediately clears all active particles.
     *
     * @param clear -
     * [KO] 활성 파티클 즉시 제거 여부 (기본값: `false`)
     * [EN] Whether to immediately clear all active particles (default: `false`)
     */
    stop(clear?: boolean): void;
    /**
     * [KO] 모든 파티클 상태를 초기화하고 처음부터 다시 재생합니다.
     * [EN] Clears all particles and restarts emission from the beginning.
     */
    reset(): void;
    /**
     * [KO] 다음 시뮬레이션 프레임에 지정된 개수만큼 파티클을 즉시 일괄 방출(폭발)합니다.
     * [EN] Immediately emits the specified number of particles in a burst on the next simulation frame.
     *
     * @param count -
     * [KO] 일괄 방출할 파티클 개수
     * [EN] Number of particles to emit in a burst
     */
    burst(count: number): void;
    /**
     * [KO] 파티클 전용 커스텀 버텍스 셰이더 모듈을 컴파일하여 반환합니다.
     * [EN] Compiles and returns the custom vertex shader module for particles.
     */
    createCustomMeshVertexShaderModule: () => GPUShaderModule;
    /**
     * [KO] 프레임 단위로 GPU Compute 시뮬레이션을 예약하고 인스턴스 렌더 번들을 수집합니다.
     * [EN] Schedules the GPU Compute simulation and collects the instanced render bundle per frame.
     *
     * @param renderViewStateData -
     * [KO] 렌더 뷰 상태 데이터 객체
     * [EN] Render view state data object
     */
    render(renderViewStateData: RenderViewStateData): void;
    /**
     * [KO] 파티클 이미터가 점유한 GPU 버퍼와 리소스를 안전하게 해제합니다.
     * [EN] Safely releases all GPU buffers and resources owned by the particle emitter.
     */
    destroy(): void;
}
export default ParticleEmitter;
