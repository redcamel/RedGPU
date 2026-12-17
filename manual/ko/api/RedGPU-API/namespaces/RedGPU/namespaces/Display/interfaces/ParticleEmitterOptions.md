[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Display](../README.md) / ParticleEmitterOptions

# Interface: ParticleEmitterOptions

Defined in: [src/display/particle/ParticleEmitter.ts:105](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/ParticleEmitter.ts#L105)

`ParticleEmitter` 생성자 옵션 인터페이스입니다.

## Properties

### maxParticles?

> `optional` **maxParticles?**: `number`

Defined in: [src/display/particle/ParticleEmitter.ts:110](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/ParticleEmitter.ts#L110)

시뮬레이션할 최대 파티클 개수 (`1 ~ 500,000`, 기본값: `2000`)

***

### simulationSpace?

> `optional` **simulationSpace?**: [`PARTICLE_SIMULATION_SPACE`](../type-aliases/PARTICLE_SIMULATION_SPACE.md)

Defined in: [src/display/particle/ParticleEmitter.ts:115](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/ParticleEmitter.ts#L115)

시뮬레이션 좌표 공간 (`'world'` | `'local'`, 기본값: `'world'`)
