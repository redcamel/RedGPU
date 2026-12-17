[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleFlipbookModule

# Class: ParticleFlipbookModule

Defined in: [src/display/particle/core/modules/ParticleFlipbookModule.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleFlipbookModule.ts#L23)

파티클 스프라이트 시트(Flipbook) 타일 격자(`columns × rows`), 재생 반복 횟수(`cycles`), 인접 2프레임 블렌딩(`useFrameBlend`)을 제어하는 모듈입니다.

::: warning
이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
:::

### Example
```typescript
// 올바른 접근 방법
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

스프라이트 시트 가로 타일 수 (`1 ~ 64`, 기본값: `1`)를 조회하거나 설정합니다.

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

파티클 수명 동안 전체 프레임을 재생할 반복 횟수(`> 0`, 기본값: `1.0`)를 조회하거나 설정합니다.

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

스프라이트 시트 세로 타일 수 (`1 ~ 64`, 기본값: `1`)를 조회하거나 설정합니다.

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

인접한 2프레임 사이를 선형 보간하여 부드럽게 전환할지 여부(기본값: `true`)를 조회하거나 설정합니다.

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

Flipbook 격자와 블렌딩 옵션을 한 번에 설정합니다.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `columns` | `number` | `undefined` | 가로 타일 수 (`1 ~ 64`) |
| `rows` | `number` | `undefined` | 세로 타일 수 (`1 ~ 64`) |
| `useFrameBlend?` | `boolean` | `true` | 인접 프레임 블렌딩 여부 (기본값: `true`) |
| `cycles?` | `number` | `1.0` | 수명당 반복 횟수 (기본값: `1.0`) |

#### Returns

`void`
