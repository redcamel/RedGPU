import {COMMAND_ENCODER_TYPE, CommandEncoderType} from "./COMMAND_ENCODER_TYPE";
import type ResourceManager from "../resources/core/resourceManager/ResourceManager";
import {GPU_ALLOCATION_CATEGORY} from "../resources/core/resourceManager/GPU_ALLOCATION_CATEGORY";

/**
 * [KO] 단일 렌더/컴퓨트 패스의 GPU 실행 시간 계측 결과입니다.
 * [EN] GPU execution timing result for a single render or compute pass.
 *
 * @category CommandEncoderManager
 */
export interface GPUPassTiming {
    /**
     * [KO] 패스 레이블
     * [EN] Pass label
     */
    label: string;
    /**
     * [KO] 커맨드 인코더 실행 단계(Phase)
     * [EN] Command encoder execution phase
     */
    phase: CommandEncoderType;
    /**
     * [KO] 패스 종류 (`render` | `compute`)
     * [EN] Pass type (`render` | `compute`)
     */
    type: 'render' | 'compute';
    /**
     * [KO] GPU 실행 소요 시간 (ms)
     * [EN] GPU execution duration in milliseconds
     */
    durationMs: number;
}

interface PassMetaSlot {
    label: string;
    phase: CommandEncoderType;
    type: 'render' | 'compute';
}

interface ReadbackRingSlot {
    buffer: GPUBuffer | null;
    isPending: boolean;
    passCount: number;
    readonly passMeta: PassMetaSlot[];
}

const MAX_PASSES = 64;
const MAX_QUERIES = MAX_PASSES * 2;
const BYTES_PER_TIMESTAMP = 8;
const RESOLVE_BUFFER_SIZE = MAX_QUERIES * BYTES_PER_TIMESTAMP;
const READBACK_RING_SIZE = 3;
const EMA_ALPHA = 0.2;

/**
 * [KO] WebGPU `timestamp-query` 기반의 Zero-GC 비동기 GPU 패스 프로파일러입니다.
 * [KO] 기본값은 비활성(`enabled = false`)이며, 비활성 또는 미지원 환경에서는 GPU 리소스를 전혀 할당하지 않습니다(`0 ms` / `0 B`).
 * [EN] Zero-GC asynchronous GPU pass profiler built on WebGPU `timestamp-query`.
 * [EN] Disabled by default (`enabled = false`), allocating zero GPU resources when disabled or unsupported (`0 ms` / `0 B`).
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] 올바른 접근 방법
 * // [EN] Correct access method
 * const profiler = redGPUContext.commandEncoderManager.timestampProfiler;
 * profiler.enabled = true;
 * ```
 *
 * @category CommandEncoderManager
 */
class GPUTimestampProfiler {
    #gpuDevice: GPUDevice;
    #resourceManager: ResourceManager;
    #isSupported: boolean;
    #enabled: boolean = false;
    #destroyed: boolean = false;
    #frameActive: boolean = false;

    #querySet: GPUQuerySet | null = null;
    #resolveBuffer: GPUBuffer | null = null;
    #ringSlots: ReadbackRingSlot[];
    #ringCursor: number = 0;
    #pendingResolveSlot: ReadbackRingSlot | null = null;

    #currentPassCount: number = 0;
    #overflowed: boolean = false;
    #droppedReadbackCount: number = 0;

    #framePassMeta: PassMetaSlot[];
    #timestampWritesPool: GPURenderPassTimestampWrites[];
    #passTimingsPool: GPUPassTiming[];
    #passTimingsView: GPUPassTiming[] = [];

    #totalGPUTimeMs: number = 0;
    #emaTotalGPUTimeMs: number = 0;
    #hasEmaSample: boolean = false;

    /**
     * [KO] GPUTimestampProfiler 인스턴스를 생성합니다.
     * [EN] Creates a GPUTimestampProfiler instance.
     *
     * @param gpuDevice -
     * [KO] WebGPU 논리 디바이스 (`GPUDevice`)
     * [EN] WebGPU logical device (`GPUDevice`)
     * @param resourceManager -
     * [KO] GPU 버퍼 생성을 위한 `ResourceManager` 인스턴스
     * [EN] `ResourceManager` instance for GPU buffer allocation
     */
    constructor(gpuDevice: GPUDevice, resourceManager: ResourceManager) {
        this.#gpuDevice = gpuDevice;
        this.#resourceManager = resourceManager;
        this.#isSupported = Boolean(gpuDevice?.features?.has('timestamp-query'));

        this.#framePassMeta = new Array<PassMetaSlot>(MAX_PASSES);
        this.#timestampWritesPool = new Array<GPURenderPassTimestampWrites>(MAX_PASSES);
        this.#passTimingsPool = new Array<GPUPassTiming>(MAX_PASSES);

        for (let i = 0; i < MAX_PASSES; i++) {
            this.#framePassMeta[i] = {
                label: '',
                phase: COMMAND_ENCODER_TYPE.MAIN,
                type: 'render'
            };
            this.#passTimingsPool[i] = {
                label: '',
                phase: COMMAND_ENCODER_TYPE.MAIN,
                type: 'render',
                durationMs: 0
            };
        }

        this.#ringSlots = new Array<ReadbackRingSlot>(READBACK_RING_SIZE);
        for (let s = 0; s < READBACK_RING_SIZE; s++) {
            const passMeta = new Array<PassMetaSlot>(MAX_PASSES);
            for (let i = 0; i < MAX_PASSES; i++) {
                passMeta[i] = {
                    label: '',
                    phase: COMMAND_ENCODER_TYPE.MAIN,
                    type: 'render'
                };
            }
            this.#ringSlots[s] = {
                buffer: null,
                isPending: false,
                passCount: 0,
                passMeta
            };
        }
    }

    /**
     * [KO] 현재 GPU 디바이스의 `timestamp-query` 지원 여부를 반환합니다.
     * [EN] Returns whether the current GPU device supports `timestamp-query`.
     *
     * @returns
     * [KO] `timestamp-query` 지원 여부
     * [EN] Whether `timestamp-query` is supported
     */
    get isSupported(): boolean {
        return this.#isSupported;
    }

    /**
     * [KO] GPU 프로파일러 활성화 여부를 가져오거나 설정합니다. 미지원 환경에서는 `true`를 입력해도 안전하게 `false`를 유지합니다.
     * [EN] Gets or sets whether the GPU profiler is enabled. Remains `false` safely on unsupported devices.
     *
     * @returns
     * [KO] 프로파일러 활성화 여부
     * [EN] Whether the profiler is enabled
     */
    get enabled(): boolean {
        return this.#enabled;
    }

    set enabled(value: boolean) {
        const next = Boolean(value) && this.#isSupported && !this.#destroyed;
        if (this.#enabled === next) return;
        this.#enabled = next;
        if (!next) {
            this.#passTimingsView.length = 0;
            this.#totalGPUTimeMs = 0;
            this.#emaTotalGPUTimeMs = 0;
            this.#hasEmaSample = false;
        }
    }

    /**
     * [KO] 직전 완료 프레임의 패스별 GPU 실행 시간 목록을 반환합니다.
     * [EN] Returns the per-pass GPU timings from the latest completed frame.
     */
    get passTimings(): readonly GPUPassTiming[] {
        return this.#passTimingsView;
    }

    /**
     * [KO] 직전 완료 프레임의 총 GPU 실행 시간(ms)을 반환합니다.
     * [EN] Returns the total GPU execution time (ms) from the latest completed frame.
     */
    get totalGPUTimeMs(): number {
        return this.#totalGPUTimeMs;
    }

    /**
     * [KO] 브라우저 타임스탬프 양자화를 완화한 지수 이동 평균(EMA) GPU 실행 시간(ms)을 반환합니다.
     * [EN] Returns the exponentially smoothed (EMA) GPU execution time (ms).
     */
    get emaTotalGPUTimeMs(): number {
        return this.#emaTotalGPUTimeMs;
    }

    /**
     * [KO] 프레임당 최대 계측 가능 패스 수를 반환합니다.
     * [EN] Returns the maximum number of measurable passes per frame.
     */
    get maxPasses(): number {
        return MAX_PASSES;
    }

    /**
     * [KO] 직전 프레임에서 최대 계측 패스 수(`64`)를 초과했는지 여부를 반환합니다.
     * [EN] Returns whether the last frame exceeded the maximum measurable pass limit (`64`).
     */
    get overflowed(): boolean {
        return this.#overflowed;
    }

    /**
     * [KO] 링버퍼 슬롯 포화로 리드백이 스킵된 누적 프레임 수를 반환합니다.
     * [EN] Returns the cumulative count of frames whose readback was skipped due to ring buffer saturation.
     */
    get droppedReadbackCount(): number {
        return this.#droppedReadbackCount;
    }

    /**
     * [KO] 프레임 시작 시 활성 상태를 스냅샷으로 고정하고 카운터를 초기화합니다.
     * [EN] Snapshots active state and resets per-frame counters at frame start.
     */
    beginFrame(): void {
        this.#currentPassCount = 0;
        this.#overflowed = false;
        this.#pendingResolveSlot = null;
        this.#frameActive = this.#enabled && this.#isSupported && !this.#destroyed;

        if (this.#frameActive && !this.#querySet) {
            this.#ensureGPUResources();
        }
    }

    /**
     * [KO] 패스 1건에 대한 `GPURenderPassTimestampWrites` 슬롯을 배정합니다.
     * [EN] Allocates a `GPURenderPassTimestampWrites` slot for a single pass.
     *
     * @param label -
     * [KO] 프로파일링 결과에 기록할 패스 레이블
     * [EN] Pass label recorded in profiling results
     * @param phase -
     * [KO] 커맨드 인코더 실행 단계 (`CommandEncoderType`)
     * [EN] Command encoder execution phase (`CommandEncoderType`)
     * @param type -
     * [KO] 패스 종류 (`'render'` | `'compute'`)
     * [EN] Pass type (`'render'` | `'compute'`)
     * @returns
     * [KO] 할당된 `GPURenderPassTimestampWrites` 객체, 비활성 또는 상한(`64`) 초과 시 `undefined`
     * [EN] Allocated `GPURenderPassTimestampWrites` object, or `undefined` if inactive or limit (`64`) exceeded
     */
    allocateTimestampWrites(
        label: string,
        phase: CommandEncoderType,
        type: 'render' | 'compute'
    ): GPURenderPassTimestampWrites | undefined {
        if (!this.#frameActive || !this.#querySet) return undefined;

        const index = this.#currentPassCount;
        if (index >= MAX_PASSES) {
            this.#overflowed = true;
            return undefined;
        }

        const meta = this.#framePassMeta[index];
        meta.label = label || `${type}_pass_${index}`;
        meta.phase = phase;
        meta.type = type;

        this.#currentPassCount = index + 1;
        return this.#timestampWritesPool[index];
    }

    /**
     * [KO] 현재 프레임에 기록된 쿼리를 resolve할 수 있는지 여부를 반환합니다.
     * [EN] Returns whether recorded queries from the current frame can be resolved.
     *
     * @returns
     * [KO] resolve 가능 여부
     * [EN] Whether queries can be resolved
     */
    canResolve(): boolean {
        return (
            this.#frameActive &&
            !this.#destroyed &&
            this.#currentPassCount > 0 &&
            this.#querySet !== null &&
            this.#resolveBuffer !== null
        );
    }

    /**
     * [KO] 지정된 커맨드 인코더에 `resolveQuerySet` 및 비동기 리드백용 `copyBufferToBuffer`를 기록합니다.
     * [EN] Records `resolveQuerySet` and `copyBufferToBuffer` for asynchronous readback into the given command encoder.
     *
     * @param encoder -
     * [KO] resolve 명령을 기록할 `GPUCommandEncoder`
     * [EN] `GPUCommandEncoder` to record resolve commands into
     * @returns
     * [KO] resolve 기록 성공 여부
     * [EN] Whether resolve recording succeeded
     */
    resolve(encoder: GPUCommandEncoder): boolean {
        if (!this.canResolve() || !this.#querySet || !this.#resolveBuffer) return false;

        const slot = this.#acquireAvailableSlot();
        if (!slot || !slot.buffer) {
            this.#droppedReadbackCount++;
            return false;
        }

        const passCount = this.#currentPassCount;
        const queryCount = passCount * 2;
        const byteSize = queryCount * BYTES_PER_TIMESTAMP;

        encoder.resolveQuerySet(this.#querySet, 0, queryCount, this.#resolveBuffer, 0);
        encoder.copyBufferToBuffer(this.#resolveBuffer, 0, slot.buffer, 0, byteSize);

        slot.passCount = passCount;
        for (let i = 0; i < passCount; i++) {
            const src = this.#framePassMeta[i];
            const dst = slot.passMeta[i];
            dst.label = src.label;
            dst.phase = src.phase;
            dst.type = src.type;
        }

        this.#pendingResolveSlot = slot;
        return true;
    }

    /**
     * [KO] 직전 `resolve()`로 복사된 슬롯의 비동기 `mapAsync(READ)` 리드백을 시작합니다.
     * [EN] Triggers asynchronous `mapAsync(READ)` readback on the slot populated by `resolve()`.
     */
    readback(): void {
        const slot = this.#pendingResolveSlot;
        this.#pendingResolveSlot = null;

        if (!slot || !slot.buffer || this.#destroyed) return;
        if (slot.isPending || slot.buffer.mapState !== 'unmapped') return;

        const buffer = slot.buffer;
        const passCount = slot.passCount;
        const byteSize = passCount * 2 * BYTES_PER_TIMESTAMP;
        slot.isPending = true;

        buffer.mapAsync(GPUMapMode.READ, 0, byteSize).then(() => {
            if (this.#destroyed || buffer.mapState !== 'mapped') return;
            try {
                const rawRange = buffer.getMappedRange(0, byteSize);
                const timestamps = new BigUint64Array(rawRange);
                let totalMs = 0;

                this.#passTimingsView.length = passCount;
                for (let i = 0; i < passCount; i++) {
                    const startNs = timestamps[i * 2];
                    const endNs = timestamps[i * 2 + 1];
                    const deltaNs = endNs >= startNs ? endNs - startNs : 0n;
                    const durationMs = Number(deltaNs) / 1_000_000;
                    totalMs += durationMs;

                    const meta = slot.passMeta[i];
                    const out = this.#passTimingsPool[i];
                    out.label = meta.label;
                    out.phase = meta.phase;
                    out.type = meta.type;
                    out.durationMs = durationMs;
                    this.#passTimingsView[i] = out;
                }

                this.#totalGPUTimeMs = totalMs;
                if (!this.#hasEmaSample) {
                    this.#emaTotalGPUTimeMs = totalMs;
                    this.#hasEmaSample = true;
                } else {
                    this.#emaTotalGPUTimeMs =
                        this.#emaTotalGPUTimeMs * (1 - EMA_ALPHA) + totalMs * EMA_ALPHA;
                }
            } finally {
                if (buffer.mapState === 'mapped') {
                    try {
                        buffer.unmap();
                    } catch {
                        // Device lost or already destroyed
                    }
                }
                slot.isPending = false;
            }
        }).catch(() => {
            slot.isPending = false;
        });
    }

    /**
     * [KO] 프로파일러가 보유한 모든 GPU 리소스를 안전하게 해제합니다.
     * [EN] Safely releases all GPU resources owned by the profiler.
     */
    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        this.#enabled = false;
        this.#frameActive = false;
        this.#pendingResolveSlot = null;
        this.#passTimingsView.length = 0;
        this.#totalGPUTimeMs = 0;
        this.#emaTotalGPUTimeMs = 0;
        this.#hasEmaSample = false;

        if (this.#querySet) {
            try {
                this.#querySet.destroy();
            } catch {
                // Ignore if device already lost
            }
            this.#querySet = null;
        }

        if (this.#resolveBuffer) {
            try {
                this.#resolveBuffer.destroy();
            } catch {
                // Ignore if device already lost
            }
            this.#resolveBuffer = null;
        }

        for (let s = 0; s < READBACK_RING_SIZE; s++) {
            const slot = this.#ringSlots[s];
            slot.isPending = false;
            slot.passCount = 0;
            if (slot.buffer) {
                try {
                    slot.buffer.destroy();
                } catch {
                    // Ignore if device already lost
                }
                slot.buffer = null;
            }
        }
    }

    #ensureGPUResources(): void {
        if (this.#destroyed || !this.#isSupported) return;
        try {
            const querySet = this.#gpuDevice.createQuerySet({
                label: 'RedGPU_TimestampProfiler_QuerySet',
                type: 'timestamp',
                count: MAX_QUERIES
            });
            const resolveBuffer = this.#resourceManager.createManagedBuffer({
                label: 'RedGPU_TimestampProfiler_ResolveBuffer',
                size: RESOLVE_BUFFER_SIZE,
                usage: GPUBufferUsage.QUERY_RESOLVE | GPUBufferUsage.COPY_SRC
            }, GPU_ALLOCATION_CATEGORY.PROFILER);

            for (let s = 0; s < READBACK_RING_SIZE; s++) {
                this.#ringSlots[s].buffer = this.#resourceManager.createManagedBuffer({
                    label: `RedGPU_TimestampProfiler_ReadbackBuffer_${s}`,
                    size: RESOLVE_BUFFER_SIZE,
                    usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
                }, GPU_ALLOCATION_CATEGORY.PROFILER);
            }

            for (let i = 0; i < MAX_PASSES; i++) {
                this.#timestampWritesPool[i] = {
                    querySet,
                    beginningOfPassWriteIndex: i * 2,
                    endOfPassWriteIndex: i * 2 + 1
                };
            }

            this.#querySet = querySet;
            this.#resolveBuffer = resolveBuffer;
        } catch (e) {
            console.warn('RedGPU GPUTimestampProfiler resource allocation failed:', e);
            this.#enabled = false;
            this.#frameActive = false;
        }
    }

    #acquireAvailableSlot(): ReadbackRingSlot | null {
        for (let offset = 0; offset < READBACK_RING_SIZE; offset++) {
            const idx = (this.#ringCursor + offset) % READBACK_RING_SIZE;
            const slot = this.#ringSlots[idx];
            if (!slot.isPending && slot.buffer && slot.buffer.mapState === 'unmapped') {
                this.#ringCursor = (idx + 1) % READBACK_RING_SIZE;
                return slot;
            }
        }
        return null;
    }
}

Object.freeze(GPUTimestampProfiler);
export default GPUTimestampProfiler;
