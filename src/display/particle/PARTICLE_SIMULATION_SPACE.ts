/**
 * [KO] 파티클 시뮬레이션 좌표 공간(World / Local) 상수 정의입니다.
 * [EN] Constant definitions for particle simulation coordinate spaces (World / Local).
 * @category Particle
 */
const PARTICLE_SIMULATION_SPACE = {
    WORLD: 'world',
    LOCAL: 'local',
} as const;

type PARTICLE_SIMULATION_SPACE = typeof PARTICLE_SIMULATION_SPACE[keyof typeof PARTICLE_SIMULATION_SPACE];
Object.freeze(PARTICLE_SIMULATION_SPACE);
export default PARTICLE_SIMULATION_SPACE;
