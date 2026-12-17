[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleCollisionModule

# Class: ParticleCollisionModule

Defined in: [src/display/particle/core/modules/ParticleCollisionModule.ts:21](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleCollisionModule.ts#L21)

GPU 파티클의 환경 충돌(`Plane` 바닥 반발·마찰·수명 감쇠)을 제어하는 컴포지션 모듈입니다.

::: warning
이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
:::

### Example
```typescript
// 올바른 접근 방법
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

충돌 시 반발 계수(`0..1`, 기본값: `0.5`)를 조회하거나 설정합니다.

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

충돌 시 접선 방향 마찰 감쇠 계수(`0..1`, 기본값: `0.2`)를 조회하거나 설정합니다.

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

1회 충돌 시 소모할 전체 수명 비율(`0..1`, 기본값: `0.0`)을 조회하거나 설정합니다.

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

충돌 모드(`'none'` | `'plane'`, 기본값: `'none'`)를 조회하거나 설정합니다.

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

`'plane'` 모드에서 충돌 바닥 평면의 Y 좌표(기본값: `0`)를 조회하거나 설정합니다.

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
