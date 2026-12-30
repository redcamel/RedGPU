import RedGPUContext from "../../context/RedGPUContext";
import type ABaseMaterial from "../../material/core/ABaseMaterial";
import Geometry from "../../geometry/Geometry";
import Plane from "../../primitive/Plane";
import Primitive from "../../primitive/core/Primitive";
import validateUintRange from "../../runtimeChecker/validateFunc/validateUintRange";
import Mesh from "../mesh/Mesh";
import RenderViewStateData from "../view/core/RenderViewStateData";
import PARTICLE_RENDER_MODE from "./PARTICLE_RENDER_MODE";
import PARTICLE_SIMULATION_SPACE from "./PARTICLE_SIMULATION_SPACE";
import ParticleMaterial from "./core/material/ParticleMaterial";
import ParticleCollisionModule from "./core/modules/ParticleCollisionModule";
import ParticleColorOverLifetimeModule from "./core/modules/ParticleColorOverLifetimeModule";
import ParticleEmissionModule from "./core/modules/ParticleEmissionModule";
import ParticleFlipbookModule from "./core/modules/ParticleFlipbookModule";
import ParticleForcesModule from "./core/modules/ParticleForcesModule";
import ParticleShapeModule from "./core/modules/ParticleShapeModule";
import PARTICLE_COLLISION_MODE from "./PARTICLE_COLLISION_MODE";
import computeModuleSource from "./shader/compute.wgsl";
import vertexModuleSource from "./shader/particleVertex.wgsl";

const VERTEX_SHADER_MODULE_NAME = 'VERTEX_MODULE_PARTICLE_EMITTER';
const COMPUTE_WORKGROUP_SIZE = 64;
const PARTICLE_BYTE_STRIDE = 64; // 16 floats (64 bytes, 16B aligned, 0B padding)
const MAX_PARTICLES_LIMIT = 500000;
const MAX_DELTA_TIME_SEC = 0.05;

interface CachedComputePipeline {
    bindGroupLayout: GPUBindGroupLayout;
    pipeline: GPUComputePipeline;
    dummyMeshSurfaceBuffer: GPUBuffer;
}

const computePipelineCache = new WeakMap<GPUDevice, CachedComputePipeline>();

const getOrCreateComputePipeline = (redGPUContext: RedGPUContext): CachedComputePipeline => {
    const {gpuDevice, resourceManager} = redGPUContext;
    const cached = computePipelineCache.get(gpuDevice);
    if (cached) {
        return cached;
    }

    const computeModule = resourceManager.createGPUShaderModule('PARTICLE_EMITTER_COMPUTE_MODULE', {
        code: computeModuleSource,
    });

    const bindGroupLayout = gpuDevice.createBindGroupLayout({
        label: 'PARTICLE_EMITTER_COMPUTE_BGL',
        entries: [
            {
                binding: 0,
                visibility: GPUShaderStage.COMPUTE,
                buffer: {type: 'uniform'},
            },
            {
                binding: 1,
                visibility: GPUShaderStage.COMPUTE,
                buffer: {type: 'storage'},
            },
            {
                binding: 2,
                visibility: GPUShaderStage.COMPUTE,
                buffer: {type: 'read-only-storage'},
            },
        ],
    });

    const pipelineLayout = gpuDevice.createPipelineLayout({
        label: 'PARTICLE_EMITTER_COMPUTE_PIPELINE_LAYOUT',
        bindGroupLayouts: [bindGroupLayout],
    });

    const pipeline = gpuDevice.createComputePipeline({
        label: 'PARTICLE_EMITTER_COMPUTE_PIPELINE',
        layout: pipelineLayout,
        compute: {
            module: computeModule,
            entryPoint: 'main',
        },
    });

    // MeshSurface 미사용 이미터용 공용 64B 더미 스토리지 버퍼 (디바이스당 1개)
    const dummyMeshSurfaceBuffer = resourceManager.createManagedBuffer({
        label: 'PARTICLE_EMITTER_DUMMY_MESH_SURFACE',
        size: 64,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    });

    const entry: CachedComputePipeline = {bindGroupLayout, pipeline, dummyMeshSurfaceBuffer};
    computePipelineCache.set(gpuDevice, entry);
    return entry;
};

const hashSeed = (input: number): number => {
    let state = (Math.imul(input, 747796405) + 2891336453) >>> 0;
    const shift = ((state >>> 28) + 4) >>> 0;
    const word = Math.imul((state >>> shift) ^ state, 277803737) >>> 0;
    return ((word >>> 22) ^ word) >>> 0;
};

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
class ParticleEmitter extends Mesh {
    #maxParticles: number = 2000;
    #simulationSpace: PARTICLE_SIMULATION_SPACE = PARTICLE_SIMULATION_SPACE.WORLD;
    #renderMode: PARTICLE_RENDER_MODE = PARTICLE_RENDER_MODE.BILLBOARD;
    #billboardGeometry: Plane;
    #meshGeometry: Geometry | Primitive | null = null;

    #emission: ParticleEmissionModule = new ParticleEmissionModule();
    #shape: ParticleShapeModule;
    #colorOverLifetime: ParticleColorOverLifetimeModule;
    #flipbook: ParticleFlipbookModule;
    #forces: ParticleForcesModule = new ParticleForcesModule();
    #collision: ParticleCollisionModule = new ParticleCollisionModule();
    #isPlaying: boolean = true;
    #elapsedTime: number = 0;
    #pendingBurstCount: number = 0;
    #clearRequested: boolean = false;
    #dirtyComputeBindGroup: boolean = false;

    #lifeMin: number = 1.5;
    #lifeMax: number = 3.0;
    #speedMin: number = 2.0;
    #speedMax: number = 5.0;

    #startSizeMin: number = 0.4;
    #startSizeMax: number = 0.9;
    #endSizeMin: number = 0.0;
    #endSizeMax: number = 0.1;

    #startRotationMin: number = -Math.PI;
    #startRotationMax: number = Math.PI;
    #angularVelocityMin: number = -2.0;
    #angularVelocityMax: number = 2.0;

    #startAlpha: number = 1.0;
    #endAlpha: number = 0.0;
    #stretchLengthScale: number = 1.0;
    #stretchSpeedScale: number = 0.3;

    #gravityX: number = 0.0;
    #gravityY: number = -4.0;
    #gravityZ: number = 0.0;
    #drag: number = 0.2;

    #spawnCursor: number = 0;
    #spawnAccumulator: number = 0;
    #lastTimestamp: number = 0;
    #totalTime: number = 0;
    #frameCounter: number = 1;

    // Zero-GC 사전 할당 버퍼
    #lifetimeRange: [number, number] = [1.5, 3.0];
    #speedRange: [number, number] = [2.0, 5.0];
    #startSizeRange: [number, number] = [0.4, 0.9];
    #endSizeRange: [number, number] = [0.0, 0.1];
    #startRotationRange: [number, number] = [-Math.PI, Math.PI];
    #angularVelocityRange: [number, number] = [-2.0, 2.0];
    #gravityArray: [number, number, number] = [0.0, -4.0, 0.0];
    #simParamData: Float32Array = new Float32Array(64); // 256 bytes (16 x vec4)
    #vertexUniformBufferData: ArrayBuffer = new ArrayBuffer(64); // 64 bytes (4 x vec4)
    #vertexUniformU32: Uint32Array = new Uint32Array(this.#vertexUniformBufferData, 0, 4);
    #vertexUniformF32: Float32Array = new Float32Array(this.#vertexUniformBufferData, 16, 4);
    #vertexUniformFlipbookF32: Float32Array = new Float32Array(this.#vertexUniformBufferData, 32, 4);
    #vertexUniformConfig2F32: Float32Array = new Float32Array(this.#vertexUniformBufferData, 48, 4);
    #dirtyVertexUniform: boolean = true;
    #lastSyncedVertexUniformBuffer: GPUBuffer | null = null;
    #lastSoftParticleDistance: number = 0;

    #simParamBuffer: GPUBuffer | null = null;
    #particleBuffer: GPUBuffer | null = null;
    #computePipeline: GPUComputePipeline | null = null;
    #computeBindGroup: GPUBindGroup | null = null;
    #destroyed: boolean = false;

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
    constructor(redGPUContext: RedGPUContext, options?: ParticleEmitterOptions) {
        super(redGPUContext);
        if (options?.maxParticles !== undefined) {
            validateUintRange(options.maxParticles, 1, MAX_PARTICLES_LIMIT);
            this.#maxParticles = options.maxParticles;
        }
        if (options?.simulationSpace !== undefined) {
            this.#simulationSpace = options.simulationSpace;
        }
        this.#shape = new ParticleShapeModule(redGPUContext, () => {
            this.#dirtyComputeBindGroup = true;
        });
        this.#colorOverLifetime = new ParticleColorOverLifetimeModule(redGPUContext, () => {
            this.#syncColorLutToMaterial();
            this.#dirtyVertexUniform = true;
        });
        this.#flipbook = new ParticleFlipbookModule(() => {
            this.#dirtyVertexUniform = true;
        });
        this.#billboardGeometry = new Plane(redGPUContext);
        super.geometry = this.#billboardGeometry;
        this.material = new ParticleMaterial(redGPUContext);
        this.depthStencilState.depthWriteEnabled = false;
        this.ignoreFrustumCulling = true;
    }

    /**
     * [KO] 수명별 다중 색상/알파 그라디언트(1D LUT)를 제어하는 모듈을 반환합니다.
     * [EN] Returns the Color over Lifetime (1D LUT) module.
     */
    get colorOverLifetime(): ParticleColorOverLifetimeModule {
        return this.#colorOverLifetime;
    }

    /**
     * [KO] 스프라이트 시트(Flipbook) 타일 애니메이션 및 2프레임 블렌딩을 제어하는 모듈을 반환합니다.
     * [EN] Returns the Flipbook sprite sheet animation module.
     */
    get flipbook(): ParticleFlipbookModule {
        return this.#flipbook;
    }

    /**
     * [KO] 3D Curl Noise 난류 및 씬 전역 `WindManager` 바람장 외력을 제어하는 모듈을 반환합니다.
     * [EN] Returns the forces module controlling 3D Curl Noise turbulence and scene `WindManager` wind.
     */
    get forces(): ParticleForcesModule {
        return this.#forces;
    }

    /**
     * [KO] 바닥 평면(`Plane`) 충돌 반발·마찰·수명 감쇠를 제어하는 모듈을 반환합니다.
     * [EN] Returns the collision module controlling floor plane bounce, friction, and life loss.
     */
    get collision(): ParticleCollisionModule {
        return this.#collision;
    }

    /**
     * [KO] 지형·메쉬 교차 경계를 부드럽게 페이드할 Soft Particle 거리(월드 단위, `0`이면 비활성화)를 조회하거나 설정합니다.
     * [EN] Gets or sets the Soft Particle depth fade distance (in world units, `0` disables soft particles).
     */
    get softParticleDistance(): number {
        return this.material instanceof ParticleMaterial ? this.material.softParticleDistance : 0;
    }

    set softParticleDistance(value: number) {
        if (this.material instanceof ParticleMaterial) {
            this.material.softParticleDistance = value;
            this.#dirtyVertexUniform = true;
        }
    }

    /**
     * [KO] 방출 속도(`rate`), 지속 시간(`duration`), 반복(`loop`)을 제어하는 방출 모듈을 반환합니다.
     * [EN] Returns the emission module controlling `rate`, `duration`, and `loop`.
     */
    get emission(): ParticleEmissionModule {
        return this.#emission;
    }

    /**
     * [KO] 8종 방출 형상 및 `MeshSurface`를 제어하는 형상 모듈을 반환합니다.
     * [EN] Returns the shape module controlling the 8 emission shapes and `MeshSurface`.
     */
    get shape(): ParticleShapeModule {
        return this.#shape;
    }

    /**
     * [KO] 현재 렌더링에 적용 중인 지오메트리를 반환하거나 3D `mesh` 모드용 지오메트리를 설정합니다.
     * [KO] `billboard` / `stretchedBillboard` 모드에서는 지정된 지오메트리를 보관만 하고 내부 전용 `Plane` 쿼드로 렌더링합니다.
     * [EN] Gets the active render geometry or sets the geometry used in 3D `mesh` mode.
     * [EN] In `billboard` / `stretchedBillboard` modes, the assigned geometry is preserved while rendering always uses the internal `Plane` quad.
     */
    get geometry(): Geometry | Primitive | null {
        return super.geometry;
    }

    set geometry(value: Geometry | Primitive | null) {
        this.#meshGeometry = value;
        if (this.#renderMode === PARTICLE_RENDER_MODE.MESH) {
            super.geometry = value || this.#billboardGeometry;
        }
    }

    /**
     * [KO] 파티클에 적용된 머티리얼을 조회하거나 설정합니다. 변경 시 `colorOverLifetime` LUT 텍스처가 자동 동기화됩니다.
     * [EN] Gets or sets the material applied to particles. Automatically syncs the `colorOverLifetime` LUT texture on change.
     */
    get material(): ABaseMaterial | null {
        return super.material;
    }

    set material(value: ABaseMaterial | null) {
        super.material = value;
        if (this.#colorOverLifetime) {
            this.#syncColorLutToMaterial();
        }
    }

    /**
     * [KO] 인스턴스 기반 GPU 버텍스 버퍼 레이아웃을 반환합니다. 앞 48바이트(`@location(4..6)`)만 페치하여 대역폭을 절감합니다.
     * [EN] Returns the instance-based GPU vertex buffer layout, fetching only the first 48 bytes (`@location(4..6)`).
     */
    get vertexStateBuffers(): GPUVertexBufferLayout[] {
        const primitiveBuffer = this.geometry?.gpuRenderInfo?.buffers[0];
        if (!primitiveBuffer) return [];
        return [
            primitiveBuffer,
            {
                arrayStride: PARTICLE_BYTE_STRIDE,
                stepMode: 'instance',
                attributes: [
                    {shaderLocation: 4, offset: 0, format: 'float32x4'},
                    {shaderLocation: 5, offset: 16, format: 'float32x4'},
                    {shaderLocation: 6, offset: 32, format: 'float32x4'},
                ],
            },
        ];
    }

    /**
     * [KO] GPU 렌더링 시 인스턴스 슬롯 1에 바인딩되는 단일 64B 파티클 SSBO 버퍼를 반환합니다.
     * [EN] Returns the single 64B particle SSBO bound to vertex buffer slot 1 during rendering.
     */
    get particleInstanceBuffer(): GPUBuffer | null {
        return this.#particleBuffer;
    }

    /**
     * [KO] 최대 파티클 개수 (`1 ~ 500,000`)를 조회하거나 설정합니다. 변경 시 GPU 버퍼가 재구축됩니다.
     * [EN] Gets or sets the maximum number of particles (`1 ~ 500,000`). Rebuilds the GPU buffer on change.
     */
    get maxParticles(): number {
        return this.#maxParticles;
    }

    set maxParticles(value: number) {
        validateUintRange(value, 1, MAX_PARTICLES_LIMIT);
        if (this.#maxParticles === value) return;
        this.#maxParticles = value;
        this.#spawnCursor = 0;
        this.#spawnAccumulator = 0;
        if (this.#simParamBuffer) {
            this.#rebuildParticleBuffer();
        }
    }

    /**
     * [KO] 시뮬레이션 좌표 공간(`'world'` | `'local'`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the simulation coordinate space (`'world'` | `'local'`).
     */
    get simulationSpace(): PARTICLE_SIMULATION_SPACE {
        return this.#simulationSpace;
    }

    set simulationSpace(value: PARTICLE_SIMULATION_SPACE) {
        if (this.#simulationSpace === value) return;
        this.#simulationSpace = value;
        this.#dirtyVertexUniform = true;
    }

    /**
     * [KO] 파티클 렌더링 모드(`'billboard'` | `'stretchedBillboard'` | `'mesh'`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the particle rendering mode (`'billboard'` | `'stretchedBillboard'` | `'mesh'`).
     */
    get renderMode(): PARTICLE_RENDER_MODE {
        return this.#renderMode;
    }

    set renderMode(value: PARTICLE_RENDER_MODE) {
        if (this.#renderMode === value) return;
        this.#renderMode = value;
        super.geometry = value === PARTICLE_RENDER_MODE.MESH
            ? (this.#meshGeometry || this.#billboardGeometry)
            : this.#billboardGeometry;
        this.#dirtyVertexUniform = true;
    }

    /**
     * [KO] 현재 파티클 방출 재생 상태를 반환합니다.
     * [EN] Returns whether particle emission is currently playing.
     */
    get isPlaying(): boolean {
        return this.#isPlaying;
    }

    /**
     * [KO] 파티클 수명 범위 `[min, max]` (초)를 조회하거나 설정합니다.
     * [EN] Gets or sets the particle lifetime range `[min, max]` in seconds.
     */
    get lifetimeRange(): [number, number] {
        const out = this.#lifetimeRange;
        out[0] = this.#lifeMin;
        out[1] = this.#lifeMax;
        return out;
    }

    set lifetimeRange(value: [number, number]) {
        this.#lifeMin = Math.max(value[0], 0.001);
        this.#lifeMax = Math.max(value[1], this.#lifeMin);
    }

    /**
     * [KO] 초기 발사 속력 범위 `[min, max]` (m/s)를 조회하거나 설정합니다.
     * [EN] Gets or sets the initial launch speed range `[min, max]` in m/s.
     */
    get speedRange(): [number, number] {
        const out = this.#speedRange;
        out[0] = this.#speedMin;
        out[1] = this.#speedMax;
        return out;
    }

    set speedRange(value: [number, number]) {
        this.#speedMin = value[0];
        this.#speedMax = Math.max(value[1], value[0]);
    }

    /**
     * [KO] 시작 크기 범위 `[min, max]`를 조회하거나 설정합니다.
     * [EN] Gets or sets the starting size range `[min, max]`.
     */
    get startSizeRange(): [number, number] {
        const out = this.#startSizeRange;
        out[0] = this.#startSizeMin;
        out[1] = this.#startSizeMax;
        return out;
    }

    set startSizeRange(value: [number, number]) {
        this.#startSizeMin = Math.max(value[0], 0);
        this.#startSizeMax = Math.max(value[1], this.#startSizeMin);
    }

    /**
     * [KO] 종료 크기 범위 `[min, max]`를 조회하거나 설정합니다.
     * [EN] Gets or sets the ending size range `[min, max]`.
     */
    get endSizeRange(): [number, number] {
        const out = this.#endSizeRange;
        out[0] = this.#endSizeMin;
        out[1] = this.#endSizeMax;
        return out;
    }

    set endSizeRange(value: [number, number]) {
        this.#endSizeMin = Math.max(value[0], 0);
        this.#endSizeMax = Math.max(value[1], this.#endSizeMin);
    }

    /**
     * [KO] 초기 회전각 범위 `[min, max]` (라디안)를 조회하거나 설정합니다.
     * [EN] Gets or sets the initial rotation range `[min, max]` in radians.
     */
    get startRotationRange(): [number, number] {
        const out = this.#startRotationRange;
        out[0] = this.#startRotationMin;
        out[1] = this.#startRotationMax;
        return out;
    }

    set startRotationRange(value: [number, number]) {
        this.#startRotationMin = value[0];
        this.#startRotationMax = Math.max(value[1], value[0]);
    }

    /**
     * [KO] 초당 회전 각속도 범위 `[min, max]` (rad/s)를 조회하거나 설정합니다.
     * [EN] Gets or sets the angular velocity range `[min, max]` in rad/s.
     */
    get angularVelocityRange(): [number, number] {
        const out = this.#angularVelocityRange;
        out[0] = this.#angularVelocityMin;
        out[1] = this.#angularVelocityMax;
        return out;
    }

    set angularVelocityRange(value: [number, number]) {
        this.#angularVelocityMin = value[0];
        this.#angularVelocityMax = Math.max(value[1], value[0]);
    }

    /**
     * [KO] 파티클 시작 불투명도(`0 ~ 1`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the starting alpha (`0 ~ 1`).
     */
    get startAlpha(): number {
        return this.#startAlpha;
    }

    set startAlpha(value: number) {
        const clamped = Math.min(Math.max(value, 0), 1);
        if (this.#startAlpha === clamped) return;
        this.#startAlpha = clamped;
        this.#dirtyVertexUniform = true;
    }

    /**
     * [KO] 파티클 종료 불투명도(`0 ~ 1`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the ending alpha (`0 ~ 1`).
     */
    get endAlpha(): number {
        return this.#endAlpha;
    }

    set endAlpha(value: number) {
        const clamped = Math.min(Math.max(value, 0), 1);
        if (this.#endAlpha === clamped) return;
        this.#endAlpha = clamped;
        this.#dirtyVertexUniform = true;
    }

    /**
     * [KO] `stretchedBillboard` 모드에서 속도 방향 기본 길이 배율(`>= 0`, 기본값: `1.0`)을 조회하거나 설정합니다.
     * [EN] Gets or sets the base length multiplier along velocity in `stretchedBillboard` mode (`>= 0`, default: `1.0`).
     */
    get stretchLengthScale(): number {
        return this.#stretchLengthScale;
    }

    set stretchLengthScale(value: number) {
        const clamped = Math.max(value, 0);
        if (this.#stretchLengthScale === clamped) return;
        this.#stretchLengthScale = clamped;
        this.#dirtyVertexUniform = true;
    }

    /**
     * [KO] `stretchedBillboard` 모드에서 속력에 비례해 길이를 신장하는 계수(`>= 0`, 기본값: `0.3`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the speed-proportional stretch multiplier in `stretchedBillboard` mode (`>= 0`, default: `0.3`).
     */
    get stretchSpeedScale(): number {
        return this.#stretchSpeedScale;
    }

    set stretchSpeedScale(value: number) {
        const clamped = Math.max(value, 0);
        if (this.#stretchSpeedScale === clamped) return;
        this.#stretchSpeedScale = clamped;
        this.#dirtyVertexUniform = true;
    }

    /**
     * [KO] 중력 가속도 벡터 `[x, y, z]` (m/s²)를 조회하거나 설정합니다.
     * [EN] Gets or sets the gravity acceleration vector `[x, y, z]` in m/s².
     */
    get gravity(): [number, number, number] {
        const out = this.#gravityArray;
        out[0] = this.#gravityX;
        out[1] = this.#gravityY;
        out[2] = this.#gravityZ;
        return out;
    }

    set gravity(value: [number, number, number]) {
        this.#gravityX = value[0];
        this.#gravityY = value[1];
        this.#gravityZ = value[2];
    }

    /**
     * [KO] 공기 저항 계수(`>= 0`)를 조회하거나 설정합니다.
     * [EN] Gets or sets the air drag coefficient (`>= 0`).
     */
    get drag(): number {
        return this.#drag;
    }

    set drag(value: number) {
        this.#drag = Math.max(value, 0);
    }

    /**
     * [KO] 파티클 방출을 시작하거나 재개합니다.
     * [EN] Starts or resumes particle emission.
     */
    play(): void {
        this.#isPlaying = true;
    }

    /**
     * [KO] 파티클 방출을 일시 정지합니다. 이미 살아있는 파티클은 계속 시뮬레이션됩니다.
     * [EN] Pauses particle emission while existing particles continue simulating.
     */
    pause(): void {
        this.#isPlaying = false;
    }

    /**
     * [KO] 파티클 방출을 중지합니다. `clear`가 `true`이면 살아있는 모든 파티클을 즉시 제거합니다.
     * [EN] Stops particle emission. If `clear` is `true`, immediately clears all active particles.
     *
     * @param clear -
     * [KO] 활성 파티클 즉시 제거 여부 (기본값: `false`)
     * [EN] Whether to immediately clear all active particles (default: `false`)
     */
    stop(clear: boolean = false): void {
        this.#isPlaying = false;
        this.#elapsedTime = 0;
        this.#spawnAccumulator = 0;
        this.#pendingBurstCount = 0;
        if (clear) {
            this.#clearRequested = true;
            this.#spawnCursor = 0;
        }
    }

    /**
     * [KO] 모든 파티클 상태를 초기화하고 처음부터 다시 재생합니다.
     * [EN] Clears all particles and restarts emission from the beginning.
     */
    reset(): void {
        this.#clearRequested = true;
        this.#spawnCursor = 0;
        this.#spawnAccumulator = 0;
        this.#pendingBurstCount = 0;
        this.#elapsedTime = 0;
        this.#totalTime = 0;
        this.#isPlaying = true;
    }

    /**
     * [KO] 다음 시뮬레이션 프레임에 지정된 개수만큼 파티클을 즉시 일괄 방출(폭발)합니다.
     * [EN] Immediately emits the specified number of particles in a burst on the next simulation frame.
     *
     * @param count -
     * [KO] 일괄 방출할 파티클 개수
     * [EN] Number of particles to emit in a burst
     */
    burst(count: number): void {
        validateUintRange(count, 1, MAX_PARTICLES_LIMIT);
        this.#pendingBurstCount += count;
    }

    /**
     * [KO] 파티클 전용 커스텀 버텍스 셰이더 모듈을 컴파일하여 반환합니다.
     * [EN] Compiles and returns the custom vertex shader module for particles.
     *
     * @returns
     * [KO] 컴파일된 `GPUShaderModule`
     * [EN] Compiled `GPUShaderModule`
     */
    createCustomMeshVertexShaderModule = (): GPUShaderModule => {
        const SHADER_INFO = this.redGPUContext.resourceManager.wgslParser.parse('PARTICLE_EMITTER_VERTEX', vertexModuleSource);
        const UNIFORM_STRUCT = SHADER_INFO.uniforms.vertexUniforms;
        this.#dirtyVertexUniform = true;
        return this.createMeshVertexShaderModuleBASIC(VERTEX_SHADER_MODULE_NAME, SHADER_INFO, UNIFORM_STRUCT, vertexModuleSource);
    };

    /**
     * [KO] 프레임 단위로 GPU Compute 시뮬레이션을 예약하고 인스턴스 렌더 번들을 수집합니다.
     * [EN] Schedules the GPU Compute simulation and collects the instanced render bundle per frame.
     *
     * @param renderViewStateData -
     * [KO] 렌더 뷰 상태 데이터 객체
     * [EN] Render view state data object
     */
    render(renderViewStateData: RenderViewStateData): void {
        if (this.#destroyed) return;
        if (!this.#simParamBuffer) {
            this.#initGPUResources();
        }
        super.render(renderViewStateData);
        this.#syncVertexUniforms();
        this.#renderComputePass(renderViewStateData);
    }

    /**
     * [KO] 파티클 이미터가 점유한 GPU 버퍼와 리소스를 안전하게 해제합니다.
     * [EN] Safely releases all GPU buffers and resources owned by the particle emitter.
     */
    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        const {commandEncoderManager} = this.redGPUContext;
        this.#shape.destroy();
        this.#colorOverLifetime.destroy();
        if (this.#simParamBuffer) {
            commandEncoderManager.addDeferredDestroy(this.#simParamBuffer);
            this.#simParamBuffer = null;
        }
        if (this.#particleBuffer) {
            commandEncoderManager.addDeferredDestroy(this.#particleBuffer);
            this.#particleBuffer = null;
        }
        this.#computeBindGroup = null;
        this.#computePipeline = null;
        this.#lastSyncedVertexUniformBuffer = null;
        super.destroy();
    }

    // Zero-GC 고정 Compute Pass 실행 콜백
    #computePassExecutor = (computePass: GPUComputePassEncoder): void => {
        if (!this.#computePipeline || !this.#computeBindGroup) return;
        computePass.setPipeline(this.#computePipeline);
        computePass.setBindGroup(0, this.#computeBindGroup);
        computePass.dispatchWorkgroups(Math.ceil(this.#maxParticles / COMPUTE_WORKGROUP_SIZE));
    };

    #syncColorLutToMaterial(): void {
        if (this.material instanceof ParticleMaterial) {
            this.material.colorLutTexture = this.#colorOverLifetime.dataTexture;
        }
    }

    #initGPUResources(): void {
        const {gpuDevice, resourceManager} = this.redGPUContext;
        this.#simParamBuffer = resourceManager.createManagedBuffer({
            label: 'PARTICLE_EMITTER_SIM_PARAMS',
            size: this.#simParamData.byteLength,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });
        gpuDevice.queue.writeBuffer(this.#simParamBuffer, 0, this.#simParamData as BufferSource);
        this.#rebuildParticleBuffer();
    }

    #rebuildParticleBuffer(): void {
        const {gpuDevice, commandEncoderManager, resourceManager} = this.redGPUContext;
        const prevBuffer = this.#particleBuffer;

        const byteLength = this.#maxParticles * PARTICLE_BYTE_STRIDE;
        const initialBuffer = new ArrayBuffer(byteLength);
        const u32View = new Uint32Array(initialBuffer);
        // 모든 파티클은 life = 0.0 (Dead) 상태로 시작하고, offset 60 (u32 인덱스 15)에 고유 PCG 시드 주입
        for (let i = 0; i < this.#maxParticles; i++) {
            u32View[i * 16 + 15] = hashSeed(i + 1);
        }

        const nextBuffer = resourceManager.createManagedBuffer({
            label: 'PARTICLE_EMITTER_SSBO',
            size: byteLength,
            usage: GPUBufferUsage.STORAGE | GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        gpuDevice.queue.writeBuffer(nextBuffer, 0, initialBuffer);
        this.#particleBuffer = nextBuffer;

        if (prevBuffer) {
            commandEncoderManager.addDeferredDestroy(prevBuffer);
        }

        this.#rebuildComputeBindGroup();
        this.dirtyPipeline = true;
    }

    #rebuildComputeBindGroup(): void {
        if (!this.#simParamBuffer || !this.#particleBuffer) return;
        const {gpuDevice} = this.redGPUContext;
        const {bindGroupLayout, pipeline, dummyMeshSurfaceBuffer} = getOrCreateComputePipeline(this.redGPUContext);
        const meshBuffer = this.#shape.meshSurfaceBuffer || dummyMeshSurfaceBuffer;

        this.#computePipeline = pipeline;
        this.#computeBindGroup = gpuDevice.createBindGroup({
            label: 'PARTICLE_EMITTER_COMPUTE_BG',
            layout: bindGroupLayout,
            entries: [
                {
                    binding: 0,
                    resource: {
                        buffer: this.#simParamBuffer,
                        offset: 0,
                        size: this.#simParamData.byteLength,
                    },
                },
                {
                    binding: 1,
                    resource: {
                        buffer: this.#particleBuffer,
                        offset: 0,
                        size: this.#maxParticles * PARTICLE_BYTE_STRIDE,
                    },
                },
                {
                    binding: 2,
                    resource: {
                        buffer: meshBuffer,
                        offset: 0,
                        size: meshBuffer.size,
                    },
                },
            ],
        });
        this.#dirtyComputeBindGroup = false;
    }

    #syncVertexUniforms(): void {
        const vertexUniformBuffer = this.gpuRenderInfo?.vertexUniformBuffer?.gpuBuffer;
        if (!vertexUniformBuffer) return;

        const softDist = this.material instanceof ParticleMaterial ? this.material.softParticleDistance : 0;
        if (softDist !== this.#lastSoftParticleDistance) {
            this.#lastSoftParticleDistance = softDist;
            this.#dirtyVertexUniform = true;
        }

        if (!this.#dirtyVertexUniform && this.#lastSyncedVertexUniformBuffer === vertexUniformBuffer) {
            return;
        }

        let renderModeCode = 0;
        if (this.#renderMode === PARTICLE_RENDER_MODE.STRETCHED_BILLBOARD) {
            renderModeCode = 1;
        } else if (this.#renderMode === PARTICLE_RENDER_MODE.MESH) {
            renderModeCode = 2;
        }

        this.#vertexUniformU32[0] = renderModeCode;
        this.#vertexUniformU32[1] = this.#simulationSpace === PARTICLE_SIMULATION_SPACE.LOCAL ? 1 : 0;
        this.#vertexUniformU32[2] = this.globalVertexSlotIndex;
        this.#vertexUniformU32[3] = this.#colorOverLifetime.enabled ? 1 : 0;

        this.#vertexUniformF32[0] = this.#startAlpha;
        this.#vertexUniformF32[1] = this.#endAlpha;
        this.#vertexUniformF32[2] = this.#stretchLengthScale;
        this.#vertexUniformF32[3] = this.#stretchSpeedScale;

        this.#vertexUniformFlipbookF32[0] = this.#flipbook.columns;
        this.#vertexUniformFlipbookF32[1] = this.#flipbook.rows;
        this.#vertexUniformFlipbookF32[2] = this.#flipbook.cycles;
        this.#vertexUniformFlipbookF32[3] = this.#flipbook.useFrameBlend ? 1.0 : 0.0;

        this.#vertexUniformConfig2F32[0] = softDist;
        this.#vertexUniformConfig2F32[1] = 0;
        this.#vertexUniformConfig2F32[2] = 0;
        this.#vertexUniformConfig2F32[3] = 0;

        this.redGPUContext.gpuDevice.queue.writeBuffer(
            vertexUniformBuffer,
            0,
            this.#vertexUniformBufferData
        );

        this.#dirtyVertexUniform = false;
        this.#lastSyncedVertexUniformBuffer = vertexUniformBuffer;
    }

    #renderComputePass(renderViewStateData: RenderViewStateData): void {
        if (this.#dirtyComputeBindGroup) {
            this.#rebuildComputeBindGroup();
        }
        if (!this.#simParamBuffer || !this.#computePipeline || !this.#computeBindGroup) return;

        const timestamp = renderViewStateData.timestamp;

        const rawDt = this.#lastTimestamp > 0 ? (timestamp - this.#lastTimestamp) * 0.001 : 0.016;
        this.#lastTimestamp = timestamp;
        const dt = rawDt > MAX_DELTA_TIME_SEC ? MAX_DELTA_TIME_SEC : (rawDt < 0 ? 0 : rawDt);
        this.#totalTime += dt;
        this.#frameCounter = (this.#frameCounter + 1) >>> 0;

        let spawnCount = 0;
        if (!this.#clearRequested) {
            if (this.#isPlaying) {
                this.#elapsedTime += dt;
                const inDuration = this.#emission.loop || this.#elapsedTime <= this.#emission.duration;
                if (inDuration && this.#emission.rate > 0) {
                    this.#spawnAccumulator += this.#emission.rate * dt;
                    const rateCount = Math.floor(this.#spawnAccumulator);
                    if (rateCount > 0) {
                        this.#spawnAccumulator -= rateCount;
                        spawnCount += rateCount;
                    }
                }
            }
            if (this.#pendingBurstCount > 0) {
                spawnCount += this.#pendingBurstCount;
                this.#pendingBurstCount = 0;
            }
            if (spawnCount > this.#maxParticles) {
                spawnCount = this.#maxParticles;
            }
        }

        const spawnStartIndex = this.#spawnCursor;
        if (spawnCount > 0) {
            this.#spawnCursor = (this.#spawnCursor + spawnCount) % this.#maxParticles;
        }

        let flags = 0;
        if (this.#clearRequested) {
            flags |= 1;
            this.#clearRequested = false;
        }
        if (this.#renderMode === PARTICLE_RENDER_MODE.MESH) {
            flags |= 2;
        }

        const data = this.#simParamData;
        // vec4[0]: timeAndCounts
        data[0] = dt;
        data[1] = this.#totalTime;
        data[2] = this.#maxParticles;
        data[3] = this.#simulationSpace === PARTICLE_SIMULATION_SPACE.LOCAL ? 1 : 0;

        // vec4[1]: spawnParams
        data[4] = spawnStartIndex;
        data[5] = spawnCount;
        data[6] = this.#frameCounter;
        data[7] = flags;

        // vec4[2..5]: emitterWorldMatrix (16 floats, Zero-GC 직접 복사)
        const m = this.modelMatrix;
        data[8] = m[0];
        data[9] = m[1];
        data[10] = m[2];
        data[11] = m[3];
        data[12] = m[4];
        data[13] = m[5];
        data[14] = m[6];
        data[15] = m[7];
        data[16] = m[8];
        data[17] = m[9];
        data[18] = m[10];
        data[19] = m[11];
        data[20] = m[12];
        data[21] = m[13];
        data[22] = m[14];
        data[23] = m[15];

        // vec4[6]: lifeAndSpeed
        data[24] = this.#lifeMin;
        data[25] = this.#lifeMax;
        data[26] = this.#speedMin;
        data[27] = this.#speedMax;

        // vec4[7]: sizeRange
        data[28] = this.#startSizeMin;
        data[29] = this.#startSizeMax;
        data[30] = this.#endSizeMin;
        data[31] = this.#endSizeMax;

        // vec4[8]: rotationRange
        data[32] = this.#startRotationMin;
        data[33] = this.#startRotationMax;
        data[34] = this.#angularVelocityMin;
        data[35] = this.#angularVelocityMax;

        // vec4[9..10]: shapeParams0, shapeParams1 (index 36..43)
        this.#shape.writeSimParams(data);

        // vec4[11]: gravityAndDrag (index 44..47)
        data[44] = this.#gravityX;
        data[45] = this.#gravityY;
        data[46] = this.#gravityZ;
        data[47] = this.#drag;

        // vec4[12]: curlParams (index 48..51)
        data[48] = this.#forces.curlNoiseStrength;
        data[49] = this.#forces.curlNoiseFrequency;
        data[50] = this.#forces.curlNoiseScrollSpeed;
        data[51] = 0;

        // vec4[13]: windParams (index 52..55)
        const windManager = this.#forces.useWind ? renderViewStateData.view?.scene?.windManager : null;
        if (windManager && windManager.enabled) {
            const wScale = windManager.strength * this.#forces.windMultiplier;
            data[52] = windManager.directionX * wScale;
            data[53] = 0;
            data[54] = windManager.directionZ * wScale;
            data[55] = windManager.speed;
        } else {
            data[52] = 0;
            data[53] = 0;
            data[54] = 0;
            data[55] = 0;
        }

        // vec4[14..15]: collisionParams0, collisionParams1 (index 56..63)
        data[56] = this.#collision.mode === PARTICLE_COLLISION_MODE.PLANE ? 1 : 0;
        data[57] = this.#collision.planeY;
        data[58] = this.#collision.bounce;
        data[59] = this.#collision.friction;
        data[60] = this.#collision.lifeLoss;
        data[61] = 0;
        data[62] = 0;
        data[63] = 0;

        const {gpuDevice, commandEncoderManager} = this.redGPUContext;
        gpuDevice.queue.writeBuffer(this.#simParamBuffer, 0, data as BufferSource);
        commandEncoderManager.addPreProcessComputePass('PARTICLE_EMITTER_COMPUTE_PASS', this.#computePassExecutor);
    }
}

Object.defineProperty(ParticleEmitter.prototype, 'isParticleEmitter', {
    value: true,
    writable: false,
});
Object.freeze(ParticleEmitter);
export default ParticleEmitter;
