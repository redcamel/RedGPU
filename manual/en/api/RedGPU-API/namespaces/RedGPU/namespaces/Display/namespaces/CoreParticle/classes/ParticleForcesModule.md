[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleForcesModule

# Class: ParticleForcesModule

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:19](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L19)

Composition module controlling 3D Curl Noise turbulence and scene-wide `WindManager` forces for GPU particles.

::: warning
This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
:::

### Example
```typescript
// Correct access method
emitter.forces.curlNoiseStrength = 4.0;
```

## Constructors

### Constructor

> **new ParticleForcesModule**(): `ParticleForcesModule`

#### Returns

`ParticleForcesModule`

## Accessors

### curlNoiseFrequency

#### Get Signature

> **get** **curlNoiseFrequency**(): `number`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L43)

Gets or sets the 3D Curl Noise spatial frequency (higher = tighter eddies, default: `0.35`).

##### Returns

`number`

#### Set Signature

> **set** **curlNoiseFrequency**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:47](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L47)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### curlNoiseScrollSpeed

#### Get Signature

> **get** **curlNoiseScrollSpeed**(): `number`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:56](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L56)

Gets or sets the 3D Curl Noise temporal scroll speed (default: `0.4`).

##### Returns

`number`

#### Set Signature

> **set** **curlNoiseScrollSpeed**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:60](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L60)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### curlNoiseStrength

#### Get Signature

> **get** **curlNoiseStrength**(): `number`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:30](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L30)

Gets or sets the 3D Curl Noise turbulence strength (`0` disables it, default: `0`).

##### Returns

`number`

#### Set Signature

> **set** **curlNoiseStrength**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:34](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L34)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### useWind

#### Get Signature

> **get** **useWind**(): `boolean`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:69](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L69)

Gets or sets whether particles respond to the scene's `WindManager` (default: `false`).

##### Returns

`boolean`

#### Set Signature

> **set** **useWind**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:73](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L73)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

***

### windMultiplier

#### Get Signature

> **get** **windMultiplier**(): `number`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:81](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L81)

Gets or sets the multiplier applied to `WindManager` strength (default: `1.0`).

##### Returns

`number`

#### Set Signature

> **set** **windMultiplier**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:85](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L85)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`
