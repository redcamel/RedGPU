/**
 * [KO] 파티클 환경 충돌 모드 상수 정의입니다.
 * [EN] Constant definitions for particle environmental collision modes.
 * @category Particle
 */
const PARTICLE_COLLISION_MODE = {
    NONE: 'none',
    PLANE: 'plane',
    LANDSCAPE: 'landscape',
    DEPTH: 'depth',
} as const;

type PARTICLE_COLLISION_MODE = typeof PARTICLE_COLLISION_MODE[keyof typeof PARTICLE_COLLISION_MODE];
Object.freeze(PARTICLE_COLLISION_MODE);
export default PARTICLE_COLLISION_MODE;
