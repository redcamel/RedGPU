/**
 * [KO] 파티클 렌더링 방식(빌보드 / 속도 신장 빌보드 / 3D 메시) 상수 정의입니다.
 * [EN] Constant definitions for particle rendering modes (billboard / stretched billboard / 3D mesh).
 * @category Particle
 */
declare const PARTICLE_RENDER_MODE: {
    readonly BILLBOARD: "billboard";
    readonly STRETCHED_BILLBOARD: "stretchedBillboard";
    readonly MESH: "mesh";
};
type PARTICLE_RENDER_MODE = typeof PARTICLE_RENDER_MODE[keyof typeof PARTICLE_RENDER_MODE];
export default PARTICLE_RENDER_MODE;
