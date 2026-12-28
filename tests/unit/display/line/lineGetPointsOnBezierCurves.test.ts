import {describe, expect, it} from 'vitest';
import lineGetPointsOnBezierCurves from '../../../../src/display/line/core/lineGetPointsOnBezierCurves';
import LinePoint from '../../../../src/display/line/core/LinePoint';

describe('Display.Line.lineGetPointsOnBezierCurves', () => {
    const createCurvePoints = () => [
        new LinePoint(0, 0, 0, [1, 1, 1, 1]),
        new LinePoint(2, 5, 1, [1, 1, 1, 1]),
        new LinePoint(6, -5, -1, [1, 1, 1, 1]),
        new LinePoint(10, 0, 0, [1, 1, 1, 1]),
    ];

    // tolerance가 0 또는 극소값일 때 무한 재귀(RangeError) 없이 안전하게 분할 종료되는지 검증
    it('terminates safely without stack overflow when tolerance is 0 or extremely small', () => {
        const points = createCurvePoints();

        const zeroRes = lineGetPointsOnBezierCurves(points, 0);
        expect(zeroRes.length).toBeGreaterThan(2);
        expect(zeroRes.length).toBeLessThanOrEqual(2048);

        const tinyRes = lineGetPointsOnBezierCurves(points, 1e-12);
        expect(tinyRes.length).toBeGreaterThan(2);
        expect(tinyRes.length).toBeLessThanOrEqual(2048);
    });

    // 일반 tolerance 값에서 허용 오차가 커질수록 샘플 정점 수가 감소하는지 검증
    it('produces fewer sampled points as tolerance increases', () => {
        const points = createCurvePoints();

        const fine = lineGetPointsOnBezierCurves(points, 0.01);
        const coarse = lineGetPointsOnBezierCurves(points, 1.0);
        expect(fine.length).toBeGreaterThan(coarse.length);
        expect(coarse.length).toBeGreaterThanOrEqual(2);
        for (const pt of fine) {
            expect(pt.colorRGBA).toHaveLength(4);
            expect(pt.position).toHaveLength(3);
        }
    });
});
