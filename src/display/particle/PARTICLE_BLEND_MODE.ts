/**
 * [KO] 파티클 블렌딩 모드 상수 정의입니다.
 * [EN] Constant definitions for particle blending modes.
 * @category Particle
 */
const PARTICLE_BLEND_MODE = {
    ADDITIVE: 'additive',
    ALPHA: 'alpha',
    PREMULTIPLIED: 'premultiplied',
} as const;

type PARTICLE_BLEND_MODE = typeof PARTICLE_BLEND_MODE[keyof typeof PARTICLE_BLEND_MODE];
Object.freeze(PARTICLE_BLEND_MODE);
export default PARTICLE_BLEND_MODE;
