import {vec3} from "gl-matrix";
import LinePoint from "./LinePoint";

const MAX_SUBDIVISION_DEPTH = 10;
const MIN_TOLERANCE = 1e-4;

const tmpQ1 = vec3.create();
const tmpQ2 = vec3.create();
const tmpQ3 = vec3.create();
const tmpR1 = vec3.create();
const tmpR2 = vec3.create();
const tmpRed = vec3.create();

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
        const t = 0.5;
        const p1 = points[offset];
        const c1 = points[offset + 1];
        const c2 = points[offset + 2];
        const p2 = points[offset + 3];
        vec3.lerp(tmpQ1, p1.position, c1.position, t);
        vec3.lerp(tmpQ2, c1.position, c2.position, t);
        vec3.lerp(tmpQ3, c2.position, p2.position, t);
        vec3.lerp(tmpR1, tmpQ1, tmpQ2, t);
        vec3.lerp(tmpR2, tmpQ2, tmpQ3, t);
        vec3.lerp(tmpRed, tmpR1, tmpR2, t);
        const redPoint = new LinePoint(tmpRed[0], tmpRed[1], tmpRed[2], p1.colorRGBA);
        const q1Point = new LinePoint(tmpQ1[0], tmpQ1[1], tmpQ1[2], p1.colorRGBA);
        const q3Point = new LinePoint(tmpQ3[0], tmpQ3[1], tmpQ3[2], p2.colorRGBA);
        const r1Point = new LinePoint(tmpR1[0], tmpR1[1], tmpR1[2], p1.colorRGBA);
        const r2Point = new LinePoint(tmpR2[0], tmpR2[1], tmpR2[2], p2.colorRGBA);
        getPointsOnBezierCurveWithSplitting([p1, q1Point, r1Point, redPoint], 0, tolerance, outPoints, depth + 1);
        getPointsOnBezierCurveWithSplitting([redPoint, r2Point, q3Point, p2], 0, tolerance, outPoints, depth + 1);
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
