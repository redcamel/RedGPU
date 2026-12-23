/**
 * [KO] Phase 3-1 `GPUTimestampProfiler`의 패스별 계측 결과 계약 인터페이스입니다.
 * [EN] Pass-level GPU timing entry contract matching Phase 3-1 `GPUTimestampProfiler`.
 */
export interface GPUPassTiming {
    label: string;
    phase: string;
    type: 'render' | 'compute';
    durationMs: number;
}

/**
 * [KO] `redGPUContext.commandEncoderManager.timestampProfiler` 공개 API 계약 인터페이스입니다.
 * [EN] Public API contract for `redGPUContext.commandEncoderManager.timestampProfiler`.
 */
export interface GPUTimestampProfilerLike {
    readonly isSupported: boolean;
    enabled: boolean;
    readonly passTimings: readonly GPUPassTiming[];
    readonly totalGPUTimeMs: number;
    readonly emaTotalGPUTimeMs: number;
}

export type GPUBottleneckLevel = 'normal' | 'warn' | 'critical';

export interface AggregatedPassTiming {
    label: string;
    phase: string;
    type: 'render' | 'compute';
    durationMs: number;
    count: number;
    sharePercent: number;
    level: GPUBottleneckLevel;
}

/**
 * [KO] `commandEncoderManager.timestampProfiler`에 안전하게 접근합니다.
 * [EN] Safely accesses `commandEncoderManager.timestampProfiler` from a RedGPUContext-like object.
 */
export const getGPUTimestampProfiler = (
    context: unknown
): GPUTimestampProfilerLike | null => {
    if (!context || typeof context !== 'object') return null;
    const manager = (context as { commandEncoderManager?: unknown }).commandEncoderManager;
    if (!manager || typeof manager !== 'object') return null;
    const candidate = (manager as { timestampProfiler?: unknown }).timestampProfiler;
    if (!candidate || typeof candidate !== 'object') return null;
    const profiler = candidate as Partial<GPUTimestampProfilerLike>;
    if (typeof profiler.isSupported !== 'boolean' || typeof profiler.enabled !== 'boolean') {
        return null;
    }
    return profiler as GPUTimestampProfilerLike;
};

/**
 * [KO] 패스별 매칭 키를 생성합니다.
 * [EN] Builds a lookup key for matching aggregated pass timings.
 */
export const makePassTimingKey = (
    phase: string,
    type: 'render' | 'compute',
    label: string
): string => `${phase}\0${type}\0${label}`;

/**
 * [KO] 동일 (phase, type, label) 패스들의 GPU 소요 시간을 합산하고 전체 대비 점유율(%)과 병목 등급을 계산합니다.
 * [EN] Aggregates duplicate pass timings by (phase, type, label) and computes share (%) and bottleneck level.
 */
export const aggregatePassTimings = (
    timings: readonly GPUPassTiming[],
    totalGPUTimeMs: number
): Map<string, AggregatedPassTiming> => {
    const map = new Map<string, AggregatedPassTiming>();
    if (!timings || timings.length === 0) return map;

    let computedTotal = 0;
    for (let i = 0; i < timings.length; i++) {
        const entry = timings[i];
        const safeDuration = Number.isFinite(entry.durationMs) && entry.durationMs > 0 ? entry.durationMs : 0;
        computedTotal += safeDuration;

        const key = makePassTimingKey(entry.phase, entry.type, entry.label);
        const existing = map.get(key);
        if (existing) {
            existing.durationMs += safeDuration;
            existing.count += 1;
        } else {
            map.set(key, {
                label: entry.label,
                phase: entry.phase,
                type: entry.type,
                durationMs: safeDuration,
                count: 1,
                sharePercent: 0,
                level: 'normal'
            });
        }
    }

    const denominator =
        Number.isFinite(totalGPUTimeMs) && totalGPUTimeMs > 0 ? totalGPUTimeMs : computedTotal;

    if (denominator > 0) {
        map.forEach((item) => {
            const rawPercent = (item.durationMs / denominator) * 100;
            const clamped = Math.min(100, Math.max(0, rawPercent));
            item.sharePercent = clamped;
            if (clamped >= 40) {
                item.level = 'critical';
            } else if (clamped >= 20) {
                item.level = 'warn';
            } else {
                item.level = 'normal';
            }
        });
    }

    return map;
};

/**
 * [KO] GPU 시간(ms)을 표시용 문자열로 포맷합니다.
 * [EN] Formats GPU duration in milliseconds for display.
 */
export const formatGpuTimeMs = (ms: number): string => {
    if (!Number.isFinite(ms) || ms < 0) return '0.00 ms';
    return `${ms.toFixed(2)} ms`;
};
