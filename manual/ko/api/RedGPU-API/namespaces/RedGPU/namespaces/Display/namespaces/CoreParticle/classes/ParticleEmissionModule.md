[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleEmissionModule

# Class: ParticleEmissionModule

Defined in: [src/display/particle/core/modules/ParticleEmissionModule.ts:19](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleEmissionModule.ts#L19)

파티클 이미터의 방출 속도(`rate`), 재생 길이(`duration`), 반복 여부(`loop`)를 제어하는 모듈입니다.

::: warning
이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
:::

### Example
```typescript
// 올바른 접근 방법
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

방출 사이클의 지속 시간(초, `> 0`, 기본값: `5.0`)을 조회하거나 설정합니다. `loop`가 `false`일 때 이 시간 이후 연속 방출이 자동 중단됩니다.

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

`duration` 종료 후 방출을 무한 반복할지 여부(기본값: `true`)를 조회하거나 설정합니다.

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

초당 연속 방출할 파티클 개수(`>= 0`, 기본값: `120`)를 조회하거나 설정합니다.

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
