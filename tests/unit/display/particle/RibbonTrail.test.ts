import {describe, expect, it} from "vitest";
import RibbonTrailRingBuffer from "../../../../src/display/particle/core/modules/RibbonTrailRingBuffer";

describe('RibbonTrailRingBuffer', () => {
    it('validates maxPoints range (2..1024)', () => {
        expect(() => new RibbonTrailRingBuffer(1)).toThrow();
        expect(() => new RibbonTrailRingBuffer(1025)).toThrow();
        const buf = new RibbonTrailRingBuffer(8);
        expect(buf.maxPoints).toBe(8);
        expect(buf.count).toBe(0);
    });

    it('filters points closer than minVertexDistance and handles ring wrap-around', () => {
        const buf = new RibbonTrailRingBuffer(4);
        expect(buf.pushPoint(0, 0, 0, 0.0, 0.5)).toBe(true);
        expect(buf.pushPoint(0.2, 0, 0, 0.1, 0.5)).toBe(false); // dist 0.2 < 0.5
        expect(buf.pushPoint(1.0, 0, 0, 0.2, 0.5)).toBe(true);
        expect(buf.pushPoint(2.0, 0, 0, 0.3, 0.5)).toBe(true);
        expect(buf.pushPoint(3.0, 0, 0, 0.4, 0.5)).toBe(true);
        expect(buf.count).toBe(4);

        // Wrap-around: count stays capped at maxPoints
        expect(buf.pushPoint(4.0, 0, 0, 0.5, 0.5)).toBe(true);
        expect(buf.count).toBe(4);
    });

    it('expires aged tail points in chronological order', () => {
        const buf = new RibbonTrailRingBuffer(8);
        buf.pushPoint(0, 0, 0, 1.0, 0.1);
        buf.pushPoint(1, 0, 0, 1.2, 0.1);
        buf.pushPoint(2, 0, 0, 1.5, 0.1);
        expect(buf.count).toBe(3);

        buf.expire(1.6, 0.5); // 1.0 expired (age 0.6 > 0.5), 1.2 & 1.5 remain
        expect(buf.count).toBe(2);

        buf.expire(2.1, 0.5); // all expired
        expect(buf.count).toBe(0);
    });

    it('builds tapered vertices with accurate UV lifeRatio and pads degenerate triangles to prevent ghost tails', () => {
        const buf = new RibbonTrailRingBuffer(8);
        buf.pushPoint(0, 0, 0, 0.0, 0.1);
        buf.pushPoint(1, 0, 0, 0.25, 0.1);
        buf.pushPoint(2, 0, 0, 0.5, 0.1);
        buf.pushPoint(3, 0, 0, 0.75, 0.1);
        buf.pushPoint(4, 0, 0, 1.0, 0.1);

        // Fixed upVector [0, 1, 0], moving along +X => side along ±Z
        const upload1 = buf.buildVertices(1.0, 1.0, 2.0, 0.0, false, 0, 10, 10, 0, 1, 0);
        expect(upload1).toBe(5);
        expect(buf.gpuDirtyEndCount).toBe(5);

        const data = buf.vertexData;
        // Head (i = 0, pos = [4,0,0], lifeRatio = 0, halfWidth = 1.0): left/right z difference = 2.0
        const headLeftZ = data[2];
        const headRightZ = data[14];
        expect(Math.abs(headRightZ - headLeftZ)).toBeCloseTo(2.0, 4);
        expect(data[6]).toBeCloseTo(0.0, 4); // head uv.x = 0

        // Tail (i = 4, pos = [0,0,0], lifeRatio = 1, halfWidth = 0.0): collapsed to 0 width
        const tailBase = 4 * 24;
        expect(Math.abs(data[tailBase + 14] - data[tailBase + 2])).toBeCloseTo(0.0, 4);
        expect(data[tailBase + 6]).toBeCloseTo(1.0, 4); // tail uv.x = 1

        // Clear and re-emit only 2 points: uploadCount must cover previous dirty end (5) with degenerate padding
        buf.clear();
        expect(buf.count).toBe(0);
        expect(buf.gpuDirtyEndCount).toBe(5);

        buf.pushPoint(10, 0, 0, 2.0, 0.1);
        buf.pushPoint(11, 0, 0, 2.1, 0.1);
        const upload2 = buf.buildVertices(2.1, 1.0, 1.0, 0.0, false, 0, 10, 10, 0, 1, 0);
        expect(upload2).toBe(5);
        expect(buf.gpuDirtyEndCount).toBe(2);

        // Degenerate tail slots (i = 2..4) must collapse to last active point [10, 0, 0]
        for (let i = 2; i < 5; i++) {
            const base = i * 24;
            expect(data[base]).toBeCloseTo(10, 4);
            expect(data[base + 12]).toBeCloseTo(10, 4);
        }
    });
});
