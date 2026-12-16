/**
 * [KO] 파티클 시스템 내부에서 자동 생성·관리되는 모듈, 링 버퍼, 전용 머티리얼 등 코어 클래스를 제공합니다.
 * [EN] Provides core particle system classes such as internally managed modules, ring buffers, and dedicated materials.
 * @packageDocumentation
 */
import ParticleMaterial from "./material/ParticleMaterial";
import RibbonTrailMaterial from "./material/RibbonTrailMaterial";
import ParticleCollisionModule from "./modules/ParticleCollisionModule";
import ParticleColorOverLifetimeModule, {bakeColorGradientToLUT} from "./modules/ParticleColorOverLifetimeModule";
import ParticleEmissionModule from "./modules/ParticleEmissionModule";
import ParticleFlipbookModule from "./modules/ParticleFlipbookModule";
import ParticleForcesModule from "./modules/ParticleForcesModule";
import ParticleShapeModule from "./modules/ParticleShapeModule";
import RibbonTrailRingBuffer from "./modules/RibbonTrailRingBuffer";

export {
    ParticleMaterial,
    RibbonTrailMaterial,
    ParticleCollisionModule,
    ParticleColorOverLifetimeModule,
    bakeColorGradientToLUT,
    ParticleEmissionModule,
    ParticleFlipbookModule,
    ParticleForcesModule,
    ParticleShapeModule,
    RibbonTrailRingBuffer,
};
