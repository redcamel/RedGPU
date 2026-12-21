import {vec3} from "gl-matrix";
import LinePoint from "./LinePoint";

const MAX_SUBDIVISION_DEPTH = 10;
const MIN_TOLERANCE = 1e-4;

const flatness = (points: LinePoint[], offset: number) => {
    let p1 = points[offset].position;
    let c1 = points[offset + 1].position;
    let c2 = points[offset + 2].position;
    let p4 = points[offset + 3].position;
    let ux = 3 * c1[0] - 2 * p1[0] - p4[0];
    let uy = 3 * c1[1] - 2 * p1[1] - p4[1];
    let vx = 3 * c2[0] - 2 * p4[0] - p1[0];
    let vy = 3 * c2[1] - 2 * p4[1] - p1[1];
    ux *= ux
    uy *= uy
    vx *= vx
    vy *= vy;
    if (ux < vx) ux = vx;
    if (uy < vy) uy = vy;
    return ux + uy;
};
const getPointsOnBezierCurveWithSplitting = (
    points: LinePoint[],
    offset: number,
    tolerance: number,
    newPoints: LinePoint[],
    depth: number = 0
): LinePoint[] => {
    let outPoints = newPoints || [];
    if (depth >= MAX_SUBDIVISION_DEPTH || flatness(points, offset) <= tolerance) {
        outPoints.push(points[offset], points[offset + 3]);
    } else {
        let t = .5;
        let p1 = points[offset];
        let c1 = points[offset + 1];
        let c2 = points[offset + 2];
        let p2 = points[offset + 3];
        let q1: any = vec3.lerp(vec3.create(), p1.position, c1.position, t);
        let q2 = vec3.lerp(vec3.create(), c1.position, c2.position, t);
        let q3: any = vec3.lerp(vec3.create(), c2.position, p2.position, t);
        let r1: any = vec3.lerp(vec3.create(), q1, q2, t);
        let r2: any = vec3.lerp(vec3.create(), q2, q3, t);
        let red: any = vec3.lerp(vec3.create(), r1, r2, t);
        red = new LinePoint(
            red[0], red[1], red[2],
            p1.colorRGBA
        )
        q1 = new LinePoint(
            q1[0], q1[1], q1[2],
            q1.colorRGBA
        )
        q3 = new LinePoint(
            q3[0], q3[1], q3[2],
            q3.colorRGBA
        )
        r1 = new LinePoint(
            r1[0], r1[1], r1[2],
            r1.colorRGBA
        )
        r2 = new LinePoint(
            r2[0], r2[1], r2[2],
            r2.colorRGBA
        )
        getPointsOnBezierCurveWithSplitting([p1, q1, r1, red], 0, tolerance, outPoints, depth + 1);
        getPointsOnBezierCurveWithSplitting([red, r2, q3, p2], 0, tolerance, outPoints, depth + 1);
    }
    return outPoints;
};

/**
 * [KO] 직렬화된 베지어 제어점 배열을 허용 오차(`tolerance`) 기준으로 재귀 분할하여 곡선 상의 샘플 정점 배열을 생성합니다.
 * [EN] Recursively subdivides a serialized Bezier control point array based on `tolerance` to generate sampled points along the curve.
 *
 * @param points -
 * [KO] 직렬화된 베지어 제어점(`LinePoint`) 배열
 * [EN] Array of serialized Bezier control points (`LinePoint`)
 * @param tolerance -
 * [KO] 곡선 평탄도 분할 허용 오차
 * [EN] Curve flatness subdivision tolerance
 * @returns
 * [KO] 샘플링된 `LinePoint` 배열
 * [EN] Sampled `LinePoint` array
 * @category Line
 */
const lineGetPointsOnBezierCurves = (points: LinePoint[], tolerance: number) => {
    let newPoints: LinePoint[] = [];
    const safeTolerance = Math.max(tolerance, MIN_TOLERANCE);
    let numSegments = (points.length - 1) / 3;
    numSegments = Math.floor(numSegments);
    let i = 0;
    let offset: number;
    for (i; i < numSegments; ++i) {
        offset = i * 3;
        getPointsOnBezierCurveWithSplitting(points, offset, safeTolerance, newPoints, 0);
    }
    return newPoints;
};
export default lineGetPointsOnBezierCurves
