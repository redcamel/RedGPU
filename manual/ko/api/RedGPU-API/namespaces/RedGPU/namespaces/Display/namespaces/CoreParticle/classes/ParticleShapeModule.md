[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleShapeModule

# Class: ParticleShapeModule

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:39](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L39)

파티클 이미터의 8종 방출 형상(`point`, `box`, `sphere`, `hemisphere`, `cone`, `circle`, `cylinder`, `mesh`) 및 `MeshSurface` 삼각형 면적 CDF 버퍼를 관리하는 모듈입니다.

::: warning
이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
:::

### Example
```typescript
// 올바른 접근 방법
emitter.shape.type = RedGPU.Display.PARTICLE_SHAPE_TYPE.SPHERE;
```

## Constructors

### Constructor

> **new ParticleShapeModule**(`redGPUContext`, `onMeshBufferChanged`): `ParticleShapeModule`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:57](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L57)

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../../../Context/classes/RedGPUContext.md) |
| `onMeshBufferChanged` | () => `void` |

#### Returns

`ParticleShapeModule`

## Accessors

### angle

#### Get Signature

> **get** **angle**(): `number`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:118](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L118)

`cone` 형상의 벌어짐 각도(degree, `0 ~ 89`)를 조회하거나 설정합니다.

##### Returns

`number`

#### Set Signature

> **set** **angle**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:122](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L122)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### boxSize

#### Get Signature

> **get** **boxSize**(): \[`number`, `number`, `number`\]

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:80](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L80)

`box` 형상의 크기 `[width, height, depth]`를 조회하거나 설정합니다.

##### Returns

\[`number`, `number`, `number`\]

#### Set Signature

> **set** **boxSize**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:84](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L84)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | \[`number`, `number`, `number`\] |

##### Returns

`void`

***

### emitFromShell

#### Get Signature

> **get** **emitFromShell**(): `boolean`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:142](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L142)

`sphere`, `hemisphere`, `cylinder` 형상에서 내부 부피가 아닌 표면(껍질)에서만 방출할지 여부를 조회하거나 설정합니다.

##### Returns

`boolean`

#### Set Signature

> **set** **emitFromShell**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:146](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L146)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `boolean` |

##### Returns

`void`

***

### height

#### Get Signature

> **get** **height**(): `number`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:130](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L130)

`cylinder` 및 `cone` 형상의 높이(`>= 0`)를 조회하거나 설정합니다.

##### Returns

`number`

#### Set Signature

> **set** **height**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:134](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L134)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### innerRadius

#### Get Signature

> **get** **innerRadius**(): `number`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:106](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L106)

`circle` (링) 형상의 내경 반지름(`0 ~ radius`)을 조회하거나 설정합니다. `0`이면 원판, `> 0`이면 도넛 링으로 동작합니다.

##### Returns

`number`

#### Set Signature

> **set** **innerRadius**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:110](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L110)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### meshSurfaceBuffer

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **meshSurfaceBuffer**(): `GPUBuffer`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:166](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L166)

`MeshSurface` 방출용 GPU 스토리지 버퍼를 반환합니다.

##### Returns

`GPUBuffer`

***

### meshTriangleCount

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **meshTriangleCount**(): `number`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:174](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L174)

현재 `MeshSurface`에 등록된 유효 삼각형 개수를 반환합니다.

##### Returns

`number`

***

### radius

#### Get Signature

> **get** **radius**(): `number`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:94](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L94)

`sphere`, `hemisphere`, `cone`, `circle`, `cylinder` 형상의 반지름(`>= 0`)을 조회하거나 설정합니다.

##### Returns

`number`

#### Set Signature

> **set** **radius**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:98](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L98)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### randomizeDirection

#### Get Signature

> **get** **randomizeDirection**(): `number`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:154](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L154)

형상 기본 발사 방향과 구면 랜덤 방향의 혼합 비율(`0 ~ 1`)을 조회하거나 설정합니다.

##### Returns

`number`

#### Set Signature

> **set** **randomizeDirection**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:158](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L158)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `number` |

##### Returns

`void`

***

### type

#### Get Signature

> **get** **type**(): [`PARTICLE_SHAPE_TYPE`](../../../type-aliases/PARTICLE_SHAPE_TYPE.md)

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:66](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L66)

방출 형상 타입(`PARTICLE_SHAPE_TYPE`)을 조회하거나 설정합니다.

##### Returns

[`PARTICLE_SHAPE_TYPE`](../../../type-aliases/PARTICLE_SHAPE_TYPE.md)

#### Set Signature

> **set** **type**(`value`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:70](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L70)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | [`PARTICLE_SHAPE_TYPE`](../../../type-aliases/PARTICLE_SHAPE_TYPE.md) |

##### Returns

`void`

## Methods

### destroy()

> **destroy**(): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:367](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L367)

`MeshSurface` GPU 버퍼를 안전하게 해제합니다.

#### Returns

`void`

***

### setSourceGeometry()

> **setSourceGeometry**(`geometry`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:186](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L186)

`mesh` (`MeshSurface`) 방출에 사용할 소스 지오메트리(또는 프리미티브)를 설정하고, 삼각형 면적 누적분포(CDF) GPU 버퍼를 구축합니다.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `geometry` | [`Geometry`](../../../../../classes/Geometry.md) \| [`Primitive`](../../../../Primitive/namespaces/Core/classes/Primitive.md) | 표면 방출에 사용할 `Geometry` 또는 `Primitive` (`null` 전달 시 해제) |

#### Returns

`void`

***

### writeSimParams()

> **writeSimParams**(`data`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:343](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L343)

`SimParams` Float32Array의 `shapeParams0` / `shapeParams1` 슬롯(`index 36..43`)에 현재 형상 파라미터를 Zero-GC로 기록합니다.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `data` | `Float32Array` |

#### Returns

`void`
