[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / ParticleShapeModule

# Class: ParticleShapeModule

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:39](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L39)

Module managing the 8 particle emission shapes (`point`, `box`, `sphere`, `hemisphere`, `cone`, `circle`, `cylinder`, `mesh`) and the `MeshSurface` triangle-area CDF buffer.

::: warning
This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
:::

### Example
```typescript
// Correct access method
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

Gets or sets the cone opening angle in degrees (`0 ~ 89`).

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

Gets or sets the dimensions `[width, height, depth]` for the `box` shape.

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

Gets or sets whether particles emit only from the outer shell rather than the volume for `sphere`, `hemisphere`, and `cylinder` shapes.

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

Gets or sets the height (`>= 0`) for `cylinder` and `cone` shapes.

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

Gets or sets the inner radius (`0 ~ radius`) for the `circle` (ring) shape. `0` emits from a full disk; `> 0` emits from a ring.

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

Returns the GPU storage buffer used for `MeshSurface` emission.

##### Returns

`GPUBuffer`

***

### meshTriangleCount

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **meshTriangleCount**(): `number`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:174](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L174)

Returns the number of valid triangles currently uploaded for `MeshSurface` emission.

##### Returns

`number`

***

### radius

#### Get Signature

> **get** **radius**(): `number`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:94](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L94)

Gets or sets the radius (`>= 0`) for `sphere`, `hemisphere`, `cone`, `circle`, and `cylinder` shapes.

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

Gets or sets the blend factor (`0 ~ 1`) between the shape's default emission direction and a random spherical direction.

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

Gets or sets the emission shape type (`PARTICLE_SHAPE_TYPE`).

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

Safely releases the `MeshSurface` GPU buffer.

#### Returns

`void`

***

### setSourceGeometry()

> **setSourceGeometry**(`geometry`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:186](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L186)

Sets the source geometry (or primitive) for `mesh` (`MeshSurface`) emission and builds the triangle-area CDF GPU buffer.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `geometry` | [`Geometry`](../../../../../classes/Geometry.md) \| [`Primitive`](../../../../Primitive/namespaces/Core/classes/Primitive.md) | `Geometry` or `Primitive` to emit from (`null` to clear) |

#### Returns

`void`

***

### writeSimParams()

> **writeSimParams**(`data`): `void`

Defined in: [src/display/particle/core/modules/ParticleShapeModule.ts:343](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleShapeModule.ts#L343)

Writes current shape parameters into `SimParams` `shapeParams0` / `shapeParams1` slots (`index 36..43`) with Zero-GC.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `data` | `Float32Array` |

#### Returns

`void`
