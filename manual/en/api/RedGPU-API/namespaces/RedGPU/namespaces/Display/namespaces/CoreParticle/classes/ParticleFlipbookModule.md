[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleFlipbookModule

# Class: ParticleFlipbookModule

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L23)

Module controlling particle sprite sheet (Flipbook) grid (`columns × rows`), playback `cycles`, and 2-frame blending (`useFrameBlend`).

::: warning
This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
:::

### Example
```typescript
// Correct access method
emitter.flipbook.set(4, 4, true);
```

## Constructors

### Constructor

> **new ParticleFlipbookModule**(`onChanged`): `ParticleFlipbookModule`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:30](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L30)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `onChanged` | () => `void` |

#### Returns

`ParticleFlipbookModule`

## Accessors

### columns

#### Get Signature

> **get** **columns**(): `number`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L38)

Gets or sets the number of horizontal tiles (`1 ~ 64`, default: `1`).

##### Returns

`number`

#### Set Signature

> **set** **columns**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:42](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L42)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### cycles

#### Get Signature

> **get** **cycles**(): `number`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:68](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L68)

Gets or sets the number of full animation cycles over a particle's lifetime (`> 0`, default: `1.0`).

##### Returns

`number`

#### Set Signature

> **set** **cycles**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:72](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L72)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### rows

#### Get Signature

> **get** **rows**(): `number`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:53](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L53)

Gets or sets the number of vertical tiles (`1 ~ 64`, default: `1`).

##### Returns

`number`

#### Set Signature

> **set** **rows**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:57](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L57)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### useFrameBlend

#### Get Signature

> **get** **useFrameBlend**(): `boolean`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:83](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L83)

Gets or sets whether to smoothly blend between adjacent frames (default: `true`).

##### Returns

`boolean`

#### Set Signature

> **set** **useFrameBlend**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:87](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L87)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

## Methods

### set()

> **set**(`columns`, `rows`, `useFrameBlend?`, `cycles?`): `void`

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:111](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L111)

Configures Flipbook grid dimensions and blending options in a single call.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `columns` | `number` | `undefined` | Horizontal tile count (`1 ~ 64`) |
| `rows` | `number` | `undefined` | Vertical tile count (`1 ~ 64`) |
| `useFrameBlend?` | `boolean` | `true` | Whether to blend adjacent frames (default: `true`) |
| `cycles?` | `number` | `1.0` | Animation cycles per lifetime (default: `1.0`) |

#### Returns

`void`
