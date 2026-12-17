[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleCollisionModule

# Class: ParticleCollisionModule

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:21](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L21)

Composition module controlling GPU particle environmental collision (`Plane` floor bounce, friction, and life loss).

::: warning
This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
:::

### Example
```typescript
// Correct access method
emitter.collision.mode = RedGPU.Display.PARTICLE_COLLISION_MODE.PLANE;
```

## Constructors

### Constructor

> **new ParticleCollisionModule**(): `ParticleCollisionModule`

#### Returns

`ParticleCollisionModule`

## Accessors

### bounce

#### Get Signature

> **get** **bounce**(): `number`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:57](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L57)

Gets or sets the restitution/bounce factor on collision (`0..1`, default: `0.5`).

##### Returns

`number`

#### Set Signature

> **set** **bounce**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:61](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L61)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### friction

#### Get Signature

> **get** **friction**(): `number`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:70](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L70)

Gets or sets the tangential friction damping factor on collision (`0..1`, default: `0.2`).

##### Returns

`number`

#### Set Signature

> **set** **friction**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:74](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L74)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### lifeLoss

#### Get Signature

> **get** **lifeLoss**(): `number`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:83](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L83)

Gets or sets the fraction of total lifetime lost per collision (`0..1`, default: `0.0`).

##### Returns

`number`

#### Set Signature

> **set** **lifeLoss**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:87](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L87)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### mode

#### Get Signature

> **get** **mode**(): [`PARTICLE_COLLISION_MODE`](../../../type-aliases/PARTICLE_COLLISION_MODE.md)

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:32](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L32)

Gets or sets the collision mode (`'none'` | `'plane'`, default: `'none'`).

##### Returns

[`PARTICLE_COLLISION_MODE`](../../../type-aliases/PARTICLE_COLLISION_MODE.md)

#### Set Signature

> **set** **mode**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:36](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L36)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`PARTICLE_COLLISION_MODE`](../../../type-aliases/PARTICLE_COLLISION_MODE.md) |

##### Returns

`void`

***

### planeY

#### Get Signature

> **get** **planeY**(): `number`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:44](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L44)

Gets or sets the floor plane Y coordinate in `'plane'` mode (default: `0`).

##### Returns

`number`

#### Set Signature

> **set** **planeY**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:48](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L48)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`
