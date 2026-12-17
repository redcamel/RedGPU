[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / RibbonTrailRingBuffer

# Class: RibbonTrailRingBuffer

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:12](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L12)

Pure state/math buffer class handling Zero-GC ring-buffer point management and ribbon vertex generation for `RibbonTrail`.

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

Builds camera-facing or fixed-axis ribbon vertices with Zero-GC and returns the point count to upload to GPU.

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

Immediately clears all points in the ring buffer while keeping `#gpuDirtyEndCount` to prevent ghost tails on reactivation.

#### Returns

`void`

***

### expire()

> **expire**(`nowSec`, `lifetime`): `void`

Defined in: [src/display/particle/core/modules/RibbonTrailRingBuffer.ts:58](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/RibbonTrailRingBuffer.ts#L58)

Expires aged tail points in O(1) per expired point.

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

Records a new world position at the ring buffer head if its distance from the previous head meets `minVertexDistance`.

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
