[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleForcesModule

# Class: ParticleForcesModule

Defined in: [src/display/particle/core/modules/ParticleForcesModule.ts:19](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleForcesModule.ts#L19)

GPU 파티클의 3D Curl Noise 난류 및 씬 전역 바람(`WindManager`) 외력을 제어하는 컴포지션 모듈입니다.

::: warning
이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
:::

### Example
```typescript
// 올바른 접근 방법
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

3D Curl Noise 공간 주파수(클수록 촘촘한 소용돌이, 기본값: `0.35`)를 조회하거나 설정합니다.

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

3D Curl Noise 시간 흐름 스크롤 속도(기본값: `0.4`)를 조회하거나 설정합니다.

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

3D Curl Noise 난류 가속도 강도(`0`이면 비활성화, 기본값: `0`)를 조회하거나 설정합니다.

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

씬의 `WindManager` 바람장 영향 수신 여부(기본값: `false`)를 조회하거나 설정합니다.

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

`WindManager` 바람 강도에 곱할 배율(기본값: `1.0`)을 조회하거나 설정합니다.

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
