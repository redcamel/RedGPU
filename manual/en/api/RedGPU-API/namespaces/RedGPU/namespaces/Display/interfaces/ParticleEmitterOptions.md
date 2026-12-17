[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Display](../README.md) / ParticleEmitterOptions

# Interface: ParticleEmitterOptions

Defined in: [src/display/particle/ParticleEmitter.ts:105](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/ParticleEmitter.ts#L105)

Constructor options interface for `ParticleEmitter`.

## Properties

### maxParticles?

> `optional` **maxParticles?**: `number`

Defined in: [src/display/particle/ParticleEmitter.ts:110](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/ParticleEmitter.ts#L110)

Maximum number of simulated particles (`1 ~ 500,000`, default: `2000`)

***

### simulationSpace?

> `optional` **simulationSpace?**: [`PARTICLE_SIMULATION_SPACE`](../type-aliases/PARTICLE_SIMULATION_SPACE.md)

Defined in: [src/display/particle/ParticleEmitter.ts:115](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/ParticleEmitter.ts#L115)

Simulation coordinate space (`'world'` | `'local'`, default: `'world'`)
