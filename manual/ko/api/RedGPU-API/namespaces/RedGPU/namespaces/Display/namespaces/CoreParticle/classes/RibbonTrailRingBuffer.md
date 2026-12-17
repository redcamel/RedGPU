[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / RibbonTrailRingBuffer

# Class: RibbonTrailRingBuffer

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:12](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L12)

`RibbonTrail`의 Zero-GC 링 버퍼 포인트 관리 및 리본 정점 생성을 담당하는 순수 상태/연산 버퍼 클래스입니다.

## Constructors

### Constructor

> **new RibbonTrailRingBuffer**(`maxPoints`): `RibbonTrailRingBuffer`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:21](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L21)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `maxPoints` | `number` |

#### Returns

`RibbonTrailRingBuffer`

## Accessors

### count

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **count**(): `number`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L33)

##### Returns

`number`

***

### gpuDirtyEndCount

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **gpuDirtyEndCount**(): `number`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:41](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L41)

##### Returns

`number`

***

### maxPoints

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **maxPoints**(): `number`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:29](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L29)

##### Returns

`number`

***

### vertexData

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **vertexData**(): `Float32Array`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:37](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L37)

##### Returns

`Float32Array`

## Methods

### buildVertices()

> **buildVertices**(`nowSec`, `lifetime`, `startWidth`, `endWidth`, `useCameraFacing`, `camX`, `camY`, `camZ`, `upX`, `upY`, `upZ`): `number`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:106](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L106)

활성 포인트들로부터 카메라 지향 또는 고정 축 리본 정점을 Zero-GC로 구축하고, GPU 업로드할 포인트 수를 반환합니다.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `nowSec` | `number` |
| `lifetime` | `number` |
| `startWidth` | `number` |
| `endWidth` | `number` |
| `useCameraFacing` | `boolean` |
| `camX` | `number` |
| `camY` | `number` |
| `camZ` | `number` |
| `upX` | `number` |
| `upY` | `number` |
| `upZ` | `number` |

#### Returns

`number`

***

### clear()

> **clear**(): `void`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:49](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L49)

링 버퍼의 모든 포인트를 즉시 비웁니다. (`#gpuDirtyEndCount`는 유지해 재활성화 시 유령 꼬리를 방지합니다.)

#### Returns

`void`

***

### expire()

> **expire**(`nowSec`, `lifetime`): `void`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:58](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L58)

수명이 만료된 꼬리 포인트를 O(1) 순환으로 제거합니다.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `nowSec` | `number` |
| `lifetime` | `number` |

#### Returns

`void`

***

### pushPoint()

> **pushPoint**(`x`, `y`, `z`, `nowSec`, `minVertexDistance`): `boolean`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:74](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L74)

이전 헤드와의 거리가 `minVertexDistance` 이상이면 새 월드 좌표를 링 버퍼 헤드에 기록합니다.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `x` | `number` |
| `y` | `number` |
| `z` | `number` |
| `nowSec` | `number` |
| `minVertexDistance` | `number` |

#### Returns

`boolean`
