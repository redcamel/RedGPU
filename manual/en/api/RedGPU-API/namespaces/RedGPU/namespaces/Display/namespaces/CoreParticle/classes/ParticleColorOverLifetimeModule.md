[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleColorOverLifetimeModule

# Class: ParticleColorOverLifetimeModule

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:123](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L123)

Module that manages multi-stop particle color and alpha transitions over lifetime using a 64×1 `DataTexture` 1D LUT.

::: warning
This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
:::

### Example
```typescript
// Correct access method
emitter.colorOverLifetime.setGradient([
    { time: 0.0, color: [1, 1, 1, 1] },
    { time: 1.0, color: [1, 0.2, 0, 0] },
]);
```

## Constructors

### Constructor

> **new ParticleColorOverLifetimeModule**(`redGPUContext`, `onTextureChanged`): `ParticleColorOverLifetimeModule`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:135](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L135)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../../../Context/classes/RedGPUContext.md) |
| `onTextureChanged` | () => `void` |

#### Returns

`ParticleColorOverLifetimeModule`

## Accessors

### dataTexture

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **dataTexture**(): [`DataTexture`](../../../../Resource/classes/DataTexture.md)

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:171](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L171)

Returns the 64×1 `DataTexture` bound to the Fragment Shader when enabled, or `null` when disabled.

##### Returns

[`DataTexture`](../../../../Resource/classes/DataTexture.md)

***

### enabled

#### Get Signature

> **get** **enabled**(): `boolean`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:145](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L145)

Gets or sets whether the Color over Lifetime LUT is enabled.

##### Returns

`boolean`

#### Set Signature

> **set** **enabled**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:149](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L149)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

***

### stops

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **stops**(): [`ParticleColorStop`](../../../interfaces/ParticleColorStop.md)[]

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:163](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L163)

Returns a shallow copy of the current gradient stops.

##### Returns

[`ParticleColorStop`](../../../interfaces/ParticleColorStop.md)[]

## Methods

### destroy()

> **destroy**(): `void`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:209](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L209)

Releases the allocated 1D LUT `DataTexture` resource.

#### Returns

`void`

***

### setGradient()

> **setGradient**(`stops`): `void`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:183](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L183)

Sets the lifetime color/alpha gradient stops and updates the 64×1 `DataTexture` LUT with Zero-GC. Automatically enables the module.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `stops` | [`ParticleColorStop`](../../../interfaces/ParticleColorStop.md)[] | Array of `{ time: 0..1, color: [r, g, b, a] }` stops |

#### Returns

`void`
