[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleEmissionModule

# Class: ParticleEmissionModule

Defined in: [src/display/particle/core/modules/ParticleEmissionModule.ts:19](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleEmissionModule.ts#L19)

Module controlling particle emitter emission rate, duration, and looping behavior.

::: warning
This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
:::

### Example
```typescript
// Correct access method
emitter.emission.rate = 300;
```

## Constructors

### Constructor

> **new ParticleEmissionModule**(): `ParticleEmissionModule`

#### Returns

`ParticleEmissionModule`

## Accessors

### duration

#### Get Signature

> **get** **duration**(): `number`

Defined in: [src/display/particle/core/modules/ParticleEmissionModule.ts:40](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleEmissionModule.ts#L40)

Gets or sets the emission cycle duration in seconds (`> 0`, default: `5.0`). When `loop` is `false`, continuous emission stops after this duration.

##### Returns

`number`

#### Set Signature

> **set** **duration**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleEmissionModule.ts:44](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleEmissionModule.ts#L44)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### loop

#### Get Signature

> **get** **loop**(): `boolean`

Defined in: [src/display/particle/core/modules/ParticleEmissionModule.ts:52](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleEmissionModule.ts#L52)

Gets or sets whether emission loops indefinitely after `duration` (default: `true`).

##### Returns

`boolean`

#### Set Signature

> **set** **loop**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleEmissionModule.ts:56](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleEmissionModule.ts#L56)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

***

### rate

#### Get Signature

> **get** **rate**(): `number`

Defined in: [src/display/particle/core/modules/ParticleEmissionModule.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleEmissionModule.ts#L28)

Gets or sets the continuous emission rate in particles per second (`>= 0`, default: `120`).

##### Returns

`number`

#### Set Signature

> **set** **rate**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleEmissionModule.ts:32](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleEmissionModule.ts#L32)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`
