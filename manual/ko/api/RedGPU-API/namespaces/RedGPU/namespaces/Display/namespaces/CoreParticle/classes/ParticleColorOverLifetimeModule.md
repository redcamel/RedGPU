[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleColorOverLifetimeModule

# Class: ParticleColorOverLifetimeModule

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:123](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L123)

파티클 수명 진행률(`0 ~ 1`)에 따른 다중 색상/알파 변화를 64×1 `DataTexture` 1D LUT로 관리하는 모듈입니다.

::: warning
이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
:::

### Example
```typescript
// 올바른 접근 방법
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

활성화 상태일 때 GPU Fragment Shader에 바인딩되는 64×1 `DataTexture`를 반환합니다. 비활성화 시 `null`을 반환합니다.

##### Returns

[`DataTexture`](../../../../Resource/classes/DataTexture.md)

***

### enabled

#### Get Signature

> **get** **enabled**(): `boolean`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:145](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L145)

Color over Lifetime LUT 활성화 여부를 조회하거나 설정합니다.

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

현재 설정된 그라디언트 정지점 목록의 사본을 반환합니다.

##### Returns

[`ParticleColorStop`](../../../interfaces/ParticleColorStop.md)[]

## Methods

### destroy()

> **destroy**(): `void`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:209](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L209)

할당된 1D LUT `DataTexture` 리소스를 해제합니다.

#### Returns

`void`

***

### setGradient()

> **setGradient**(`stops`): `void`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:183](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L183)

수명별 색상/알파 그라디언트 정지점을 설정하고 64×1 `DataTexture` LUT를 Zero-GC로 갱신합니다. 호출 시 자동으로 활성화됩니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `stops` | [`ParticleColorStop`](../../../interfaces/ParticleColorStop.md)[] | `{ time: 0..1, color: [r, g, b, a] }` 배열 |

#### Returns

`void`
