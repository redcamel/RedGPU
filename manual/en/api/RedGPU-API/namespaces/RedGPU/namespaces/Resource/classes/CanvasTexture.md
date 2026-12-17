[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / CanvasTexture

# Class: CanvasTexture

Defined in: [src/resources/texture/CanvasTexture.ts:69](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L69)

Dynamic canvas texture class that uploads `HTMLCanvasElement` or `OffscreenCanvas` 2D drawings in-place (Zero-GC) to a GPU texture.

Extends `ADirectTexture`, allowing direct binding to texture slots of `BitmapMaterial`, `PBRMaterial`, and `ShaderMaterial`.

***

### Example
```typescript
const canvasTexture = new RedGPU.Resource.CanvasTexture(redGPUContext, canvas2d, {
    useMipmap: false,
});
const material = new RedGPU.Material.BitmapMaterial(redGPUContext, canvasTexture);
// Upload updated 2D canvas content in-place
canvasTexture.update();
```

<ExampleFrame src="https://redcamel.github.io/RedGPU/examples/3d/texture/canvasTexture/basic/" />

## See

- [CanvasTexture Basic example](https://redcamel.github.io/RedGPU/examples/3d/texture/canvasTexture/basic/)
 - [CanvasTexture Media Wall example](https://redcamel.github.io/RedGPU/examples/3d/texture/canvasTexture/mediaWall/)

## Extends

- `ADirectTexture`

## Constructors



***

### Constructor

> **new CanvasTexture**(`redGPUContext`, `source`, `options?`): `CanvasTexture`

Defined in: [src/resources/texture/CanvasTexture.ts:105](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L105)

Creates a `CanvasTexture` instance.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../Context/classes/RedGPUContext.md) | RedGPUContext instance |
| `source` | [`CanvasTextureSource`](../type-aliases/CanvasTextureSource.md) | `HTMLCanvasElement` or `OffscreenCanvas` instance |
| `options?` | [`CanvasTextureOptions`](../interfaces/CanvasTextureOptions.md) | Options for mipmaps, format, flipY, and label |

#### Returns

`CanvasTexture`

#### Overrides

`ADirectTexture.constructor`

## Accessors



***

### destroyed

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **destroyed**(): `boolean`

Defined in: [src/resources/texture/CanvasTexture.ts:195](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L195)

Returns whether this canvas texture has been destroyed.

##### Returns

`boolean`

***

***

### flipY

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **flipY**(): `boolean`

Defined in: [src/resources/texture/CanvasTexture.ts:171](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L171)

Returns whether the texture is vertically flipped.

##### Returns

`boolean`

***

***

### height

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **height**(): `number`

Defined in: [src/resources/texture/CanvasTexture.ts:155](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L155)

Returns the current GPU texture height in pixels.

##### Returns

`number`

***

***

### label

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **label**(): `string`

Defined in: [src/resources/texture/CanvasTexture.ts:179](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L179)

Returns the debug label of the texture.

##### Returns

`string`

***

***

### source

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **source**(): [`CanvasTextureSource`](../type-aliases/CanvasTextureSource.md)

Defined in: [src/resources/texture/CanvasTexture.ts:139](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L139)

Returns the underlying canvas (`HTMLCanvasElement` or `OffscreenCanvas`).

##### Returns

[`CanvasTextureSource`](../type-aliases/CanvasTextureSource.md)

***

***

### updateCount

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **updateCount**(): `number`

Defined in: [src/resources/texture/CanvasTexture.ts:187](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L187)

Returns the total number of GPU uploads performed so far.

##### Returns

`number`

***

***

### useMipmap

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **useMipmap**(): `boolean`

Defined in: [src/resources/texture/CanvasTexture.ts:163](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L163)

Returns whether automatic mipmap generation is enabled.

##### Returns

`boolean`

***

***

### viewDescriptor

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **viewDescriptor**(): `GPUTextureViewDescriptor`

Defined in: [src/resources/texture/CanvasTexture.ts:203](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L203)

Returns the `GPUTextureViewDescriptor` for 2D texture sampling.

##### Returns

`GPUTextureViewDescriptor`

#### Overrides

`ADirectTexture.viewDescriptor`

***

***

### width

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **width**(): `number`

Defined in: [src/resources/texture/CanvasTexture.ts:147](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L147)

Returns the current GPU texture width in pixels.

##### Returns

`number`

## Methods



***

### destroy()

> **destroy**(): `void`

Defined in: [src/resources/texture/CanvasTexture.ts:273](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L273)

Safely destroys the canvas texture and GPU resources, releasing VRAM tracking.

#### Returns

`void`

#### Overrides

`ADirectTexture.destroy`

***

***

### registerResource()

> `protected` **registerResource**(): `void`

Defined in: [src/resources/texture/CanvasTexture.ts:284](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L284)

#### Returns

`void`

#### Overrides

`ADirectTexture.registerResource`

***

***

### unregisterResource()

> `protected` **unregisterResource**(): `void`

Defined in: [src/resources/texture/CanvasTexture.ts:288](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L288)

#### Returns

`void`

#### Overrides

`ADirectTexture.unregisterResource`

***

***

### update()

> **update**(): `boolean`

Defined in: [src/resources/texture/CanvasTexture.ts:223](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L223)

Uploads the current canvas contents in-place (Zero-GC) to the GPU texture, safely recreating the texture if canvas dimensions changed.

#### Returns

`boolean`

`true` if a GPU upload occurred, `false` if skipped

***

## Inherited Properties

<details>
<summary>View inherited properties (Click to expand)</summary>

### antialiasingManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **antialiasingManager**(): [`AntialiasingManager`](../../Antialiasing/classes/AntialiasingManager.md)

Defined in: [src/base/RedGPUObject.ts:80](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L80)

Returns the `AntialiasingManager` instance managing anti-aliasing settings.

##### Returns

[`AntialiasingManager`](../../Antialiasing/classes/AntialiasingManager.md)

`AntialiasingManager` instance

#### Inherited from

`ADirectTexture.antialiasingManager`

***

***

### cacheKey

#### Get Signature

> **get** **cacheKey**(): `string`

Defined in: [src/resources/core/ResourceBase.ts:61](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ResourceBase.ts#L61)

Gets or sets the cache key.

##### Returns

`string`

Cache key string

#### Set Signature

> **set** **cacheKey**(`value`): `void`

Defined in: [src/resources/core/ResourceBase.ts:65](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ResourceBase.ts#L65)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `string` |

##### Returns

`void`

#### Inherited from

`ADirectTexture.cacheKey`

***

***

### commandEncoderManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **commandEncoderManager**(): [`CommandEncoderManager`](../../CommandEncoderManager/classes/CommandEncoderManager.md)

Defined in: [src/base/RedGPUObject.ts:92](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L92)

Returns the `CommandEncoderManager` instance managing WebGPU command encoding.

##### Returns

[`CommandEncoderManager`](../../CommandEncoderManager/classes/CommandEncoderManager.md)

`CommandEncoderManager` instance

#### Inherited from

`ADirectTexture.commandEncoderManager`

***

***

### format

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **format**(): `GPUTextureFormat`

Defined in: [src/resources/texture/core/ADirectTexture.ts:80](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/core/ADirectTexture.ts#L80)

Returns the GPU texture format.

##### Returns

`GPUTextureFormat`

#### Inherited from

`ADirectTexture.format`

***

***

### gpuDevice

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **gpuDevice**(): `GPUDevice`

Defined in: [src/resources/core/ResourceBase.ts:89](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ResourceBase.ts#L89)

Returns the associated GPUDevice.

##### Returns

`GPUDevice`

GPUDevice instance

#### Inherited from

`ADirectTexture.gpuDevice`

***

***

### gpuTexture

#### Get Signature

> **get** **gpuTexture**(): `GPUTexture`

Defined in: [src/resources/texture/core/ADirectTexture.ts:52](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/core/ADirectTexture.ts#L52)

Gets or sets the internal WebGPU texture instance.

##### Returns

`GPUTexture`

#### Set Signature

> **set** **gpuTexture**(`value`): `void`

Defined in: [src/resources/texture/core/ADirectTexture.ts:56](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/core/ADirectTexture.ts#L56)

##### Parameters

| Parameter | Type |
| ------ | ------ |
| `value` | `GPUTexture` |

##### Returns

`void`

#### Inherited from

`ADirectTexture.gpuTexture`

***

***

### gpuTextureView

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **gpuTextureView**(): `GPUTextureView`

Defined in: [src/resources/texture/core/ADirectTexture.ts:64](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/core/ADirectTexture.ts#L64)

Returns the internal WebGPU texture view.

##### Returns

`GPUTextureView`

#### Inherited from

`ADirectTexture.gpuTextureView`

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

`ADirectTexture.instanceId`

***

***

### mipLevelCount

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **mipLevelCount**(): `number`

Defined in: [src/resources/texture/core/ADirectTexture.ts:88](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/core/ADirectTexture.ts#L88)

Returns the number of mip levels of the texture.

##### Returns

`number`

#### Inherited from

`ADirectTexture.mipLevelCount`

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

`ADirectTexture.name`

***

***

### redGPUContext

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **redGPUContext**(): [`RedGPUContext`](../../Context/classes/RedGPUContext.md)

Defined in: [src/base/RedGPUObject.ts:44](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L44)

Returns the bound `RedGPUContext` instance.

##### Returns

[`RedGPUContext`](../../Context/classes/RedGPUContext.md)

`RedGPUContext` instance

#### Inherited from

`ADirectTexture.redGPUContext`

***

***

### resourceManager

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **resourceManager**(): [`ResourceManager`](../namespaces/Core/classes/ResourceManager.md)

Defined in: [src/base/RedGPUObject.ts:68](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/base/RedGPUObject.ts#L68)

Returns the `ResourceManager` instance managing global GPU resources.

##### Returns

[`ResourceManager`](../namespaces/Core/classes/ResourceManager.md)

`ResourceManager` instance

#### Inherited from

`ADirectTexture.resourceManager`

***

***

### resourceManagerKey

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **resourceManagerKey**(): `string`

Defined in: [src/resources/core/ResourceBase.ts:77](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ResourceBase.ts#L77)

Returns the resource manager key.

##### Returns

`string`

Resource manager key string

#### Inherited from

`ADirectTexture.resourceManagerKey`

***

***

### revision

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **revision**(): `number`

Defined in: [src/resources/core/ResourceBase.ts:49](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ResourceBase.ts#L49)

Returns the revision (update count) of the resource.

##### Returns

`number`

Resource revision number

#### Inherited from

`ADirectTexture.revision`

***

***

### targetResourceManagedState

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **targetResourceManagedState**(): [`ResourceStatusInfo`](../namespaces/Core/classes/ResourceStatusInfo.md)

Defined in: [src/resources/core/ManagementResourceBase.ts:50](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ManagementResourceBase.ts#L50)

Returns the managed state information of the resource.

##### Returns

[`ResourceStatusInfo`](../namespaces/Core/classes/ResourceStatusInfo.md)

Resource managed status info object

#### Inherited from

`ADirectTexture.targetResourceManagedState`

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

`ADirectTexture.uuid`

***

***

### videoMemorySize

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **videoMemorySize**(): `number`

Defined in: [src/resources/texture/core/ADirectTexture.ts:72](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/core/ADirectTexture.ts#L72)

Returns the video memory size of the texture in bytes.

##### Returns

`number`

#### Inherited from

`ADirectTexture.videoMemorySize`

***

</details>


***

## Inherited Methods

<details>
<summary>View inherited methods (Click to expand)</summary>

### \_\_addDirtyPipelineListener()

> **\_\_addDirtyPipelineListener**(`listener`): `void`

Defined in: [src/resources/core/ResourceBase.ts:102](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ResourceBase.ts#L102)

Adds a pipeline dirty listener to be called when the resource changes.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `listener` | () => `void` | Listener function to register |

#### Returns

`void`

#### Inherited from

`ADirectTexture.__addDirtyPipelineListener`

***

***

### \_\_removeDirtyPipelineListener()

> **\_\_removeDirtyPipelineListener**(`listener`): `void`

Defined in: [src/resources/core/ResourceBase.ts:115](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ResourceBase.ts#L115)

Removes a registered pipeline dirty listener.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `listener` | () => `void` | Listener function to remove |

#### Returns

`void`

#### Inherited from

`ADirectTexture.__removeDirtyPipelineListener`

***

***

### notifyUpdate()

> **notifyUpdate**(`resetList?`): `void`

Defined in: [src/resources/core/ResourceBase.ts:131](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/core/ResourceBase.ts#L131)

Notifies registered listeners that the resource has been updated.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `resetList?` | `boolean` | `false` | Whether to reset the listener list after notification (default: false) |

#### Returns

`void`

#### Inherited from

`ADirectTexture.notifyUpdate`

***

***

### setGpuTexture()

> `protected` **setGpuTexture**(`value`): `void`

Defined in: [src/resources/texture/core/ADirectTexture.ts:115](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/core/ADirectTexture.ts#L115)

Sets the GPUTexture object and synchronizes internal state and video memory.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `value` | `GPUTexture` | GPUTexture object to set |

#### Returns

`void`

#### Inherited from

`ADirectTexture.setGpuTexture`

***

</details>
