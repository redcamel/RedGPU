/**
 * [KO] 파티클 이미터의 방출 형상(Shape) 타입 상수 정의입니다.
 * [EN] Constant definitions for particle emitter shape types.
 * @category Particle
 */
declare const PARTICLE_SHAPE_TYPE: {
    readonly POINT: "point";
    readonly BOX: "box";
    readonly SPHERE: "sphere";
    readonly HEMISPHERE: "hemisphere";
    readonly CONE: "cone";
    readonly CIRCLE: "circle";
    readonly CYLINDER: "cylinder";
    readonly MESH: "mesh";
};
type PARTICLE_SHAPE_TYPE = typeof PARTICLE_SHAPE_TYPE[keyof typeof PARTICLE_SHAPE_TYPE];
export default PARTICLE_SHAPE_TYPE;
