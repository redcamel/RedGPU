[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [DrawDebugger](../README.md) / ADrawDebuggerLight

# Abstract Class: ADrawDebuggerLight\<T\>

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:32](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L32)

Abstract class for rendering light visual guides and label icons for light debuggers.

::: warning
This class is an abstract class, so you cannot create an instance directly.<br/>Do not create an instance directly using the 'new' keyword.
:::

## Extends

- [`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md)

## Extended by

- [`DrawDebuggerDirectionalLight`](DrawDebuggerDirectionalLight.md)
- [`DrawDebuggerPointLight`](DrawDebuggerPointLight.md)
- [`DrawDebuggerSpotLight`](DrawDebuggerSpotLight.md)

## Type Parameters

| Type Parameter | Description |
| ------ | ------ |
| <a id="type-parameter-t"></a> `T` *extends* [`ABaseLight`](../../../../Light/namespaces/Core/classes/ABaseLight.md) | Target light class type for debugging (extends `ABaseLight`) |

## Constructors



***

### Constructor

> **new ADrawDebuggerLight**\<`T`\>(`redGPUContext`, `target`, `labelIcon`, `color`, `maxLines?`): `ADrawDebuggerLight`\<`T`\>

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:62](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L62)

Creates an `ADrawDebuggerLight` instance.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../../../Context/classes/RedGPUContext.md) | `undefined` | RedGPUContext instance |
| `target` | `T` | `undefined` | Target light object to visualize |
| `labelIcon` | `string` | `undefined` | 3D text icon string to display at the light position |
| `color` | \[`number`, `number`, `number`\] | `undefined` | RGB color array for debug lines (`[r, g, b]`, 0–255) |
| `maxLines?` | `number` | `64` | Maximum number of lines to allocate in the vertex buffer (default: 64) |

#### Returns

`ADrawDebuggerLight`\<`T`\>

#### Overrides

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`constructor`](../../../../BaseObject/classes/RedGPUObject.md#constructor)

## Accessors



***

### label

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **label**(): [`TextField3D`](../../../classes/TextField3D.md)

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:110](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L110)

Returns the 3D text label object indicating the light position.

##### Returns

[`TextField3D`](../../../classes/TextField3D.md)

3D text label object

***

***

### lightDebugMesh

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **lightDebugMesh**(): [`Mesh`](../../../classes/Mesh.md)

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:122](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L122)

Returns the debug mesh object that draws the light guide.

##### Returns

[`Mesh`](../../../classes/Mesh.md)

Light debug mesh object

***

***

### target

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **target**(): `T`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:98](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L98)

Returns the target light object being debugged.

##### Returns

`T`

Target light object

***

## Methods



***

### beginLines()

> **beginLines**(): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:130](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L130)

Resets the line segment vertex recording cursor. (Zero-GC)

#### Returns

`void`

***

***

### destroy()

> **destroy**(): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:247](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L247)

Destroys the light debugger's mesh, label, and GPU resources.

#### Returns

`void`

***

***

### flushLines()

> **flushLines**(): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:225](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L225)

Uploads the recorded line segments to the GPU vertex buffer and zero-pads unused tail vertices to degenerate segments.

#### Returns

`void`

***

***

### pushRing()

> **pushRing**(`cx`, `cy`, `cz`, `ax`, `ay`, `az`, `bx`, `by`, `bz`, `radius`, `segments`): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:195](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L195)

Writes a circular wireframe ring on the plane defined by a center point and two orthogonal basis vectors. (Zero-GC)

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `cx` | `number` | Center X |
| `cy` | `number` | Center Y |
| `cz` | `number` | Center Z |
| `ax` | `number` | First basis vector X |
| `ay` | `number` | First basis vector Y |
| `az` | `number` | First basis vector Z |
| `bx` | `number` | Second basis vector X |
| `by` | `number` | Second basis vector Y |
| `bz` | `number` | Second basis vector Z |
| `radius` | `number` | Ring radius |
| `segments` | `number` | Number of ring segments |

#### Returns

`void`

***

***

### pushSegment()

> **pushSegment**(`x0`, `y0`, `z0`, `x1`, `y1`, `z1`): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:145](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L145)

Writes a single line segment connecting two 3D coordinates directly into the vertex buffer. (Zero-GC)

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `x0` | `number` | Start X coordinate |
| `y0` | `number` | Start Y coordinate |
| `z0` | `number` | Start Z coordinate |
| `x1` | `number` | End X coordinate |
| `y1` | `number` | End Y coordinate |
| `z1` | `number` | End Z coordinate |

#### Returns

`void`

***

***

### render()

> `abstract` **render**(`renderViewStateData`): `void`

Defined in: [src/display/drawDebugger/light/ADrawDebuggerLight.ts:241](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/drawDebugger/light/ADrawDebuggerLight.ts#L241)

Renders the light debug guide.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `renderViewStateData` | [`RenderViewStateData`](../../CoreView/classes/RenderViewStateData.md) | Render state data of the current view |

#### Returns

`void`

***

## Inherited Properties

<details>
<summary>View inherited properties (Click to expand)</summary>

### antialiasingManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **antialiasingManager**(): [`AntialiasingManager`](../../../../Antialiasing/classes/AntialiasingManager.md)

Defined in: [src/base/RedGPUObject.ts:80](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L80)

Returns the `AntialiasingManager` instance managing anti-aliasing settings.

##### Returns

[`AntialiasingManager`](../../../../Antialiasing/classes/AntialiasingManager.md)

`AntialiasingManager` instance

#### Inherited from

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`antialiasingManager`](../../../../BaseObject/classes/RedGPUObject.md#antialiasingmanager)

***

***

### commandEncoderManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **commandEncoderManager**(): [`CommandEncoderManager`](../../../../CommandEncoderManager/classes/CommandEncoderManager.md)

Defined in: [src/base/RedGPUObject.ts:92](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L92)

Returns the `CommandEncoderManager` instance managing WebGPU command encoding.

##### Returns

[`CommandEncoderManager`](../../../../CommandEncoderManager/classes/CommandEncoderManager.md)

`CommandEncoderManager` instance

#### Inherited from

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`commandEncoderManager`](../../../../BaseObject/classes/RedGPUObject.md#commandencodermanager)

***

***

### gpuDevice

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **gpuDevice**(): `GPUDevice`

Defined in: [src/base/RedGPUObject.ts:56](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L56)

Returns the logical WebGPU device (`GPUDevice`) assigned to the context.

##### Returns

`GPUDevice`

`GPUDevice` instance

#### Inherited from

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`gpuDevice`](../../../../BaseObject/classes/RedGPUObject.md#gpudevice)

***

***

### instanceId

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **instanceId**(): `number`

Defined in: [src/base/BaseObject.ts:36](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/BaseObject.ts#L36)

Returns the unique sequential instance ID assigned per class.

##### Returns

`number`

Per-class unique instance ID

#### Inherited from

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`instanceId`](../../../../BaseObject/classes/RedGPUObject.md#instanceid)

***

***

### name

#### Get Signature

> **get** **name**(): `string`

Defined in: [src/base/BaseObject.ts:63](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/BaseObject.ts#L63)

Gets or sets the object name. Returns a default name (`ClassName Instance N`) if not explicitly set.

##### Returns

`string`

Object name string

#### Set Signature

> **set** **name**(`value`): `void`

Defined in: [src/base/BaseObject.ts:70](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/BaseObject.ts#L70)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` |

##### Returns

`void`

#### Inherited from

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`name`](../../../../BaseObject/classes/RedGPUObject.md#name)

***

***

### redGPUContext

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **redGPUContext**(): [`RedGPUContext`](../../../../Context/classes/RedGPUContext.md)

Defined in: [src/base/RedGPUObject.ts:44](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L44)

Returns the bound `RedGPUContext` instance.

##### Returns

[`RedGPUContext`](../../../../Context/classes/RedGPUContext.md)

`RedGPUContext` instance

#### Inherited from

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`redGPUContext`](../../../../BaseObject/classes/RedGPUObject.md#redgpucontext)

***

***

### resourceManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **resourceManager**(): [`ResourceManager`](../../../../Resource/namespaces/Core/classes/ResourceManager.md)

Defined in: [src/base/RedGPUObject.ts:68](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L68)

Returns the `ResourceManager` instance managing global GPU resources.

##### Returns

[`ResourceManager`](../../../../Resource/namespaces/Core/classes/ResourceManager.md)

`ResourceManager` instance

#### Inherited from

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`resourceManager`](../../../../BaseObject/classes/RedGPUObject.md#resourcemanager)

***

***

### uuid

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **uuid**(): `string`

Defined in: [src/base/BaseObject.ts:48](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/BaseObject.ts#L48)

Returns the universally unique identifier (UUID) of the object.

##### Returns

`string`

UUID string of the object

#### Inherited from

[`RedGPUObject`](../../../../BaseObject/classes/RedGPUObject.md).[`uuid`](../../../../BaseObject/classes/RedGPUObject.md#uuid)

</details>
