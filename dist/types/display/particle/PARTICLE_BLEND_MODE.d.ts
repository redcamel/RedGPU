/**
 * [KO] 파티클 블렌딩 모드 상수 정의입니다.
 * [EN] Constant definitions for particle blending modes.
 * @category Particle
 */
declare const PARTICLE_BLEND_MODE: {
    readonly ADDITIVE: "additive";
    readonly ALPHA: "alpha";
    readonly PREMULTIPLIED: "premultiplied";
};
type PARTICLE_BLEND_MODE = typeof PARTICLE_BLEND_MODE[keyof typeof PARTICLE_BLEND_MODE];
export default PARTICLE_BLEND_MODE;
