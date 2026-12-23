import {describe, expect, it} from 'vitest';
import {FPSMeter} from '../../../inspector/src/utils/FPSMeter';
import {appendHistory, DEFAULT_HISTORY_LIMIT} from '../../../inspector/src/utils/historyUtils';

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
