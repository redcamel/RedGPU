/**
 * [KO] 정점 버퍼와 인덱스 버퍼를 결합하여 렌더링 지오메트리 및 바운딩 볼륨을 관리하는 모듈입니다.
 * [EN] Module that manages rendering geometry and bounding volumes by combining vertex and index buffers.
 * @packageDocumentation
 */
import Geometry from "./Geometry";
import GeometryBVH, {
    BVH_SHAPECAST_RESULT,
    BVHClosestPointResult,
    BVHShapecastResult,
    GeometryBVHOptions
} from "./bvh/GeometryBVH";

export {
    Geometry,
    GeometryBVH,
    BVH_SHAPECAST_RESULT,
};
export type {
    GeometryBVHOptions,
    BVHShapecastResult,
    BVHClosestPointResult,
};
