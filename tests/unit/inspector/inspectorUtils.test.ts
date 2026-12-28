import {describe, expect, it} from 'vitest';
import {FPSMeter} from '../../../inspector/src/utils/FPSMeter';
import {appendHistory, DEFAULT_HISTORY_LIMIT} from '../../../inspector/src/utils/historyUtils';
import {
    aggregatePassTimings,
    formatGpuTimeMs,
    getGPUTimestampProfiler,
    makePassTimingKey
} from '../../../inspector/src/utils/gpuProfilerUtils';
import {
    FilterableHierarchyNode,
    filterHierarchyTree,
    getVramWarningLevel,
    resolveTextureKind,
    sortByMemoryDesc
} from '../../../inspector/src/utils/inspectorUtils';

describe('Inspector FPSMeter', () => {
    it('returns null for timestamp 0 and the very first frame', () => {
        const meter = new FPSMeter();
        expect(meter.update(0)).toBeNull();
        expect(meter.update(100)).toBeNull();
    });

    it('calculates steady 60fps and formatted frameTime', () => {
        const meter = new FPSMeter();
        const step = 1000 / 60;
        let t = 1000;
        meter.update(t);

        let stats = null;
        for (let i = 0; i < 15; i++) {
            t += step;
            stats = meter.update(t);
        }

        expect(stats).not.toBeNull();
        expect(stats!.fps).toBe(60);
        expect(stats!.frameTime).toBe('16.67ms');
        expect(stats!.avgFps).toBe(0);
    });

    it('computes avgFps, low1Fps, and low01Fps after warmup and 100+ raw samples', () => {
        const meter = new FPSMeter();
        const normalStep = 1000 / 60;
        let t = 1000;
        meter.update(t);

        let stats = null;
        // 60 warmup frames + 100 raw samples (including 2 spike frames at 100ms)
        for (let i = 0; i < 165; i++) {
            t += (i === 120 || i === 140) ? 100 : normalStep;
            stats = meter.update(t);
        }

        expect(stats).not.toBeNull();
        expect(stats!.avgFps).toBeGreaterThan(50);
        expect(stats!.avgFps).toBeLessThanOrEqual(60);
        expect(stats!.low1Fps).toBeLessThan(stats!.avgFps);
        expect(stats!.low01Fps).toBeLessThanOrEqual(stats!.low1Fps);
        expect(stats!.low01Fps).toBe(10);
    });

    it('clamps extreme frame deltas between 0.1ms and 1000ms and supports reset()', () => {
        const meter = new FPSMeter();
        meter.update(1000);

        const hugeDelta = meter.update(9000);
        expect(hugeDelta).not.toBeNull();
        expect(hugeDelta!.frameTime).toBe('1000.00ms');
        expect(hugeDelta!.fps).toBe(1);

        meter.reset();
        expect(meter.update(10000)).toBeNull();
        const tinyDelta = meter.update(10000.01);
        expect(tinyDelta).not.toBeNull();
        expect(tinyDelta!.frameTime).toBe('0.10ms');
    });

    it('supports decoupled recordFrame() / getStats() and ring-buffer wraparound beyond 1200 frames', () => {
        const meter = new FPSMeter();
        let t = 1000;
        expect(meter.recordFrame(t)).toBe(false);
        expect(meter.getStats()).toBeNull();

        const step = 1000 / 60;
        for (let i = 0; i < 1400; i++) {
            t += step;
            expect(meter.recordFrame(t)).toBe(true);
        }

        const stats = meter.getStats();
        expect(stats).not.toBeNull();
        expect(stats!.fps).toBe(60);
        expect(stats!.avgFps).toBe(60);
        expect(stats!.low1Fps).toBe(60);
        expect(stats!.low01Fps).toBe(60);
    });
});

describe('Inspector appendHistory', () => {
    it('returns a new array without mutating the previous array', () => {
        const prev = [10, 20, 30];
        const next = appendHistory(prev, 40);

        expect(next).not.toBe(prev);
        expect(prev).toEqual([10, 20, 30]);
        expect(next).toEqual([10, 20, 30, 40]);
    });

    it('enforces the default 100-item rolling window cap', () => {
        let history: number[] = [];
        for (let i = 1; i <= DEFAULT_HISTORY_LIMIT + 5; i++) {
            history = appendHistory(history, i);
        }

        expect(history.length).toBe(DEFAULT_HISTORY_LIMIT);
        expect(history[0]).toBe(6);
        expect(history[history.length - 1]).toBe(DEFAULT_HISTORY_LIMIT + 5);
    });

    it('handles custom maxLength and non-positive limits safely', () => {
        expect(appendHistory([1, 2, 3], 4, 3)).toEqual([2, 3, 4]);
        expect(appendHistory([1, 2, 3], 4, 1)).toEqual([4]);
        expect(appendHistory([1, 2, 3], 4, 0)).toEqual([]);
        expect(appendHistory([1, 2, 3], 4, -5)).toEqual([]);
    });
});

describe('Inspector gpuProfilerUtils', () => {
    it('safely extracts commandEncoderManager.timestampProfiler or returns null when absent', () => {
        expect(getGPUTimestampProfiler(null)).toBeNull();
        expect(getGPUTimestampProfiler({})).toBeNull();
        expect(getGPUTimestampProfiler({commandEncoderManager: {timestampProfiler: {isSupported: 'bad'}}})).toBeNull();

        const mockProfiler = {
            isSupported: true,
            enabled: false,
            passTimings: [],
            totalGPUTimeMs: 0,
            emaTotalGPUTimeMs: 0
        };
        expect(getGPUTimestampProfiler({commandEncoderManager: {timestampProfiler: mockProfiler}})).toBe(mockProfiler);
    });

    it('aggregates duplicate pass labels and classifies bottleneck levels', () => {
        const timings = [
            {label: 'ShadowPass', phase: 'SHADOW', type: 'render' as const, durationMs: 1.5},
            {label: 'ShadowPass', phase: 'SHADOW', type: 'render' as const, durationMs: 0.5},
            {label: 'MainOpaque', phase: 'MAIN', type: 'render' as const, durationMs: 5.0},
            {label: 'BloomCompute', phase: 'POST_PROCESS', type: 'compute' as const, durationMs: 1.0},
        ];
        const map = aggregatePassTimings(timings, 8.0);

        const shadow = map.get(makePassTimingKey('SHADOW', 'render', 'ShadowPass'));
        const main = map.get(makePassTimingKey('MAIN', 'render', 'MainOpaque'));
        const bloom = map.get(makePassTimingKey('POST_PROCESS', 'compute', 'BloomCompute'));

        expect(shadow).toBeDefined();
        expect(shadow!.durationMs).toBeCloseTo(2.0);
        expect(shadow!.count).toBe(2);
        expect(shadow!.sharePercent).toBeCloseTo(25);
        expect(shadow!.level).toBe('warn');

        expect(main).toBeDefined();
        expect(main!.sharePercent).toBeCloseTo(62.5);
        expect(main!.level).toBe('critical');

        expect(bloom).toBeDefined();
        expect(bloom!.sharePercent).toBeCloseTo(12.5);
        expect(bloom!.level).toBe('normal');
    });

    it('handles negative/NaN durations and falls back to computed sum when total is 0', () => {
        const map = aggregatePassTimings([
            {label: 'BadPass', phase: 'MAIN', type: 'render', durationMs: -2},
            {label: 'GoodPass', phase: 'MAIN', type: 'render', durationMs: 4},
        ], 0);

        expect(map.get(makePassTimingKey('MAIN', 'render', 'BadPass'))!.durationMs).toBe(0);
        expect(map.get(makePassTimingKey('MAIN', 'render', 'GoodPass'))!.sharePercent).toBe(100);
        expect(map.get(makePassTimingKey('MAIN', 'render', 'GoodPass'))!.level).toBe('critical');
    });

    it('formats GPU time safely', () => {
        expect(formatGpuTimeMs(3.456)).toBe('3.46 ms');
        expect(formatGpuTimeMs(0)).toBe('0.00 ms');
        expect(formatGpuTimeMs(-1)).toBe('0.00 ms');
        expect(formatGpuTimeMs(Number.NaN)).toBe('0.00 ms');
    });
});

describe('Inspector Wave 2 Utils', () => {
    const sampleTree: FilterableHierarchyNode = {
        id: 'scene',
        name: 'MainScene',
        type: 'Scene',
        pathIndices: [],
        visible: true,
        children: [
            {
                id: 'group-1',
                name: 'HeroGroup',
                type: 'Group',
                pathIndices: [0],
                visible: true,
                children: [
                    {
                        id: 'mesh-1',
                        name: 'PlayerMesh',
                        type: 'Mesh',
                        pathIndices: [0, 0],
                        visible: true,
                        children: []
                    },
                    {
                        id: 'text-1',
                        name: 'PlayerLabel',
                        type: 'TextField',
                        pathIndices: [0, 1],
                        visible: false,
                        children: []
                    }
                ]
            },
            {
                id: 'mesh-2',
                name: 'FloorBox',
                type: 'Mesh',
                pathIndices: [1],
                visible: true,
                children: []
            }
        ]
    };

    it('filters hierarchy tree by query while preserving matching ancestor paths', () => {
        const result = filterHierarchyTree(sampleTree, 'player', 'ALL');
        expect(result).not.toBeNull();
        expect(result!.children.length).toBe(1);
        expect(result!.children[0].id).toBe('group-1');
        expect(result!.children[0].children.map((c) => c.id)).toEqual(['mesh-1', 'text-1']);
    });

    it('filters hierarchy tree by node type and returns null when nothing matches', () => {
        const textOnly = filterHierarchyTree(sampleTree, '', 'TextField');
        expect(textOnly).not.toBeNull();
        expect(textOnly!.children[0].children.map((c) => c.id)).toEqual(['text-1']);

        expect(filterHierarchyTree(sampleTree, 'nonexistent', 'ALL')).toBeNull();
    });

    it('sorts resources by memory descending without mutating original array', () => {
        const items = [{name: 'A', bytes: 1024}, {name: 'B', bytes: 8192}, {name: 'C', bytes: 2048}];
        const sorted = sortByMemoryDesc(items, (x) => x.bytes);

        expect(sorted).not.toBe(items);
        expect(items.map((x) => x.name)).toEqual(['A', 'B', 'C']);
        expect(sorted.map((x) => x.name)).toEqual(['B', 'C', 'A']);
    });

    it('classifies VRAM warning thresholds at 4MB and 16MB', () => {
        expect(getVramWarningLevel(1024)).toBe('normal');
        expect(getVramWarningLevel(4 * 1024 * 1024)).toBe('warn');
        expect(getVramWarningLevel(16 * 1024 * 1024)).toBe('critical');
    });

    it('resolves all 12+ texture kinds safely without relying on constructor.name', () => {
        expect(resolveTextureKind({isBitmapTexture: true}, 'bitmapTexture')).toBe('Bitmap');
        expect(resolveTextureKind({video: {}}, 'bitmapTexture')).toBe('Video');
        expect(resolveTextureKind({renderAttachmentView: {}}, 'bitmapTexture')).toBe('RT');
        expect(resolveTextureKind({bytesPerTexel: 4}, 'bitmapTexture')).toBe('Data');
        expect(resolveTextureKind({source: {}, flipY: true}, 'bitmapTexture')).toBe('Canvas');
        expect(resolveTextureKind({animationSpeed: 1}, 'bitmapTexture')).toBe('Noise');
        expect(resolveTextureKind({}, 'bitmapTexture')).toBe('Direct');
        expect(resolveTextureKind({}, 'textureArray')).toBe('Array');
        expect(resolveTextureKind({isCubeTexture: true}, 'cubeTexture')).toBe('Cube');
        expect(resolveTextureKind({}, 'cubeTexture')).toBe('DirectCube');
        expect(resolveTextureKind({}, 'hdrTexture')).toBe('HDR');
        expect(resolveTextureKind({}, 'packedTexture')).toBe('Packed');
    });
});
