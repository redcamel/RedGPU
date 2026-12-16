/**
 * [KO] GPU Compute 기반 Stateful 파티클 시스템을 제공합니다.
 * [EN] Provides a Stateful GPU particle system powered by WebGPU Compute Shaders.
 * @packageDocumentation
 */
import * as CoreParticle from "./core";
import PARTICLE_BLEND_MODE from "./PARTICLE_BLEND_MODE";
import PARTICLE_COLLISION_MODE from "./PARTICLE_COLLISION_MODE";
import PARTICLE_RENDER_MODE from "./PARTICLE_RENDER_MODE";
import PARTICLE_SHAPE_TYPE from "./PARTICLE_SHAPE_TYPE";
import PARTICLE_SIMULATION_SPACE from "./PARTICLE_SIMULATION_SPACE";
import {ParticleColorStop} from "./core/modules/ParticleColorOverLifetimeModule";
import ParticleEmitter, {ParticleEmitterOptions} from "./ParticleEmitter";
import RibbonTrail from "./RibbonTrail";

export {
    CoreParticle,
    PARTICLE_BLEND_MODE,
    PARTICLE_COLLISION_MODE,
    PARTICLE_RENDER_MODE,
    PARTICLE_SHAPE_TYPE,
    PARTICLE_SIMULATION_SPACE,
    ParticleEmitter,
    RibbonTrail,
};
export type {ParticleEmitterOptions, ParticleColorStop};
