/**
 * [KO] GPU Compute 기반 Stateful 파티클 시스템을 제공합니다.
 * [EN] Provides a Stateful GPU particle system powered by WebGPU Compute Shaders.
 * @packageDocumentation
 */
import PARTICLE_BLEND_MODE from "./PARTICLE_BLEND_MODE";
import PARTICLE_COLLISION_MODE from "./PARTICLE_COLLISION_MODE";
import PARTICLE_RENDER_MODE from "./PARTICLE_RENDER_MODE";
import PARTICLE_SHAPE_TYPE from "./PARTICLE_SHAPE_TYPE";
import PARTICLE_SIMULATION_SPACE from "./PARTICLE_SIMULATION_SPACE";
import ParticleMaterial from "./material/ParticleMaterial";
import RibbonTrailMaterial from "./material/RibbonTrailMaterial";
import ParticleCollisionModule from "./modules/ParticleCollisionModule";
import ParticleColorOverLifetimeModule, {
    bakeColorGradientToLUT,
    ParticleColorStop
} from "./modules/ParticleColorOverLifetimeModule";
import ParticleEmissionModule from "./modules/ParticleEmissionModule";
import ParticleFlipbookModule from "./modules/ParticleFlipbookModule";
import ParticleForcesModule from "./modules/ParticleForcesModule";
import ParticleShapeModule from "./modules/ParticleShapeModule";
import ParticleEmitter, {ParticleEmitterOptions} from "./ParticleEmitter";
import RibbonTrail, {RibbonTrailRingBuffer} from "./RibbonTrail";

export {
    PARTICLE_BLEND_MODE,
    PARTICLE_COLLISION_MODE,
    PARTICLE_RENDER_MODE,
    PARTICLE_SHAPE_TYPE,
    PARTICLE_SIMULATION_SPACE,
    ParticleMaterial,
    RibbonTrailMaterial,
    ParticleCollisionModule,
    ParticleColorOverLifetimeModule,
    bakeColorGradientToLUT,
    ParticleEmissionModule,
    ParticleFlipbookModule,
    ParticleForcesModule,
    ParticleShapeModule,
    ParticleEmitter,
    RibbonTrail,
    RibbonTrailRingBuffer,
};
export type {ParticleEmitterOptions, ParticleColorStop};
