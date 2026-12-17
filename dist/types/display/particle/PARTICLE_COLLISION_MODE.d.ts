/**
 * [KO] 파티클 환경 충돌 모드 상수 정의입니다.
 * [EN] Constant definitions for particle environmental collision modes.
 * @category Particle
 */
declare const PARTICLE_COLLISION_MODE: {
    readonly NONE: "none";
    readonly PLANE: "plane";
};
type PARTICLE_COLLISION_MODE = typeof PARTICLE_COLLISION_MODE[keyof typeof PARTICLE_COLLISION_MODE];
export default PARTICLE_COLLISION_MODE;
