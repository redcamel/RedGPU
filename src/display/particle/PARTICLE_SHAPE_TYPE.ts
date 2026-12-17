/**
 * [KO] 파티클 이미터의 방출 형상(Shape) 타입 상수 정의입니다.
 * [EN] Constant definitions for particle emitter shape types.
 * @category Particle
 */
const PARTICLE_SHAPE_TYPE = {
    POINT: 'point',
    BOX: 'box',
    SPHERE: 'sphere',
    HEMISPHERE: 'hemisphere',
    CONE: 'cone',
    CIRCLE: 'circle',
    CYLINDER: 'cylinder',
    MESH: 'mesh',
} as const;

type PARTICLE_SHAPE_TYPE = typeof PARTICLE_SHAPE_TYPE[keyof typeof PARTICLE_SHAPE_TYPE];
Object.freeze(PARTICLE_SHAPE_TYPE);
export default PARTICLE_SHAPE_TYPE;
