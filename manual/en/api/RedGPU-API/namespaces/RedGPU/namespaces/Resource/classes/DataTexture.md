[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / DataTexture

# Class: DataTexture

Defined in: [src/resources/texture/DataTexture.ts:93](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L93)

Texture class that uploads and partially updates `ArrayBufferView` numeric data (`Uint8Array`, `Uint16Array`, `Float32Array`, etc.) directly to a GPU texture with Zero-Copy/Zero-GC.

Extends `ADirectTexture`, allowing direct binding to texture slots of `BitmapMaterial`, `PBRMaterial`, and `ShaderMaterial`.

***

### Example
```typescript
const width = 256, height = 256;
const data = new Uint8Array(width * height * 4);
const dataTexture = new RedGPU.Resource.DataTexture(redGPUContext, data, width, height, {
    format: 'rgba8unorm',
    useMipmap: false,
});
const material = new RedGPU.Material.BitmapMaterial(redGPUContext, dataTexture);
// Update only a 32x32 sub-region in-place
dataTexture.updateData(patchData, 64, 64, 32, 32);
```

<ExampleFrame src="https://redcamel.github.io/RedGPU/examples/3d/texture/dataTexture/basic/" />

## See

- [DataTexture Basic example](https://redcamel.github.io/RedGPU/examples/3d/texture/dataTexture/basic/)
 - [DataTexture Partial Update example](https://redcamel.github.io/RedGPU/examples/3d/texture/dataTexture/partialUpdate/)
 - [DataTexture Dynamic Heatmap example](https://redcamel.github.io/RedGPU/examples/3d/texture/dataTexture/heatmap/)

## Extends

- `ADirectTexture`

## Constructors



***

### Constructor

> **new DataTexture**(`redGPUContext`, `data`, `width`, `height`, `options?`): `DataTexture`

Defined in: [src/resources/texture/DataTexture.ts:138](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L138)

Creates a `DataTexture` instance.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../Context/classes/RedGPUContext.md) | `RedGPUContext` instance |
| `data` | `ArrayBufferView`\<`ArrayBufferLike`\> | Initial `ArrayBufferView` (`TypedArray` / `DataView`) to upload, or `null` to create a zero-initialized texture |
| `width` | `number` | Texture width in pixels (`>= 1`) |
| `height` | `number` | Texture height in pixels (`>= 1`) |
| `options?` | [`DataTextureOptions`](../interfaces/DataTextureOptions.md) | Optional format, mipmap, and label options |

#### Returns

`DataTexture`

#### Overrides

`ADirectTexture.constructor`

## Accessors



***

### bytesPerTexel

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **bytesPerTexel**(): `number`

Defined in: [src/resources/texture/DataTexture.ts:199](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L199)

Returns the byte size per texel for the current format.

##### Returns

`number`

***

***

### destroyed

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **destroyed**(): `boolean`

Defined in: [src/resources/texture/DataTexture.ts:223](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L223)

Returns whether this texture has been destroyed.

##### Returns

`boolean`

***

***

### format

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **format**(): `GPUTextureFormat`

Defined in: [src/resources/texture/DataTexture.ts:191](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L191)

Returns the current GPU texture format.

##### Returns

`GPUTextureFormat`

#### Overrides

`ADirectTexture.format`

***

***

### height

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **height**(): `number`

Defined in: [src/resources/texture/DataTexture.ts:183](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L183)

Returns the current texture height in pixels.

##### Returns

`number`

***

***

### updateCount

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **updateCount**(): `number`

Defined in: [src/resources/texture/DataTexture.ts:215](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L215)

Returns the total number of GPU uploads performed.

##### Returns

`number`

***

***

### useMipmap

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **useMipmap**(): `boolean`

Defined in: [src/resources/texture/DataTexture.ts:207](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L207)

Returns whether automatic mipmap generation is enabled.

##### Returns

`boolean`

***

***

### viewDescriptor

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **viewDescriptor**(): `GPUTextureViewDescriptor`

Defined in: [src/resources/texture/DataTexture.ts:231](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L231)

Returns the descriptor used to create the GPU texture view.

##### Returns

`GPUTextureViewDescriptor`

#### Overrides

`ADirectTexture.viewDescriptor`

***

***

### width

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **width**(): `number`

Defined in: [src/resources/texture/DataTexture.ts:175](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L175)

Returns the current texture width in pixels.

##### Returns

`number`

## Methods



***

### destroy()

> **destroy**(): `void`

Defined in: [src/resources/texture/DataTexture.ts:355](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L355)

Safely destroys the data texture and GPU resources, releasing VRAM tracking.

#### Returns

`void`

#### Overrides

`ADirectTexture.destroy`

***

***

### registerResource()

> `protected` **registerResource**(): `void`

Defined in: [src/resources/texture/DataTexture.ts:364](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L364)

#### Returns

`void`

#### Overrides

`ADirectTexture.registerResource`

***

***

### resize()

> **resize**(`width`, `height`, `data?`): `void`

Defined in: [src/resources/texture/DataTexture.ts:330](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L330)

Resizes the texture. When dimensions change, defers destruction of the previous `GPUTexture`, recreates it, and synchronizes `ResourceManager` VRAM tracking.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `width` | `number` | `undefined` | New width in pixels (`>= 1`) |
| `height` | `number` | `undefined` | New height in pixels (`>= 1`) |
| `data?` | `ArrayBufferView`\<`ArrayBufferLike`\> | `null` | Optional new `ArrayBufferView` data to upload immediately after resizing |

#### Returns

`void`

***

***

### unregisterResource()

> `protected` **unregisterResource**(): `void`

Defined in: [src/resources/texture/DataTexture.ts:368](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L368)

#### Returns

`void`

#### Overrides

`ADirectTexture.unregisterResource`

***

***

### updateData()

> **updateData**(`data`, `x?`, `y?`, `width?`, `height?`): `boolean`

Defined in: [src/resources/texture/DataTexture.ts:266](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L266)

Updates the entire texture or a specified rectangular sub-region (`x`, `y`, `width`, `height`) in-place with Zero-Copy/Zero-GC.

#### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `data` | `ArrayBufferView` | `undefined` | `ArrayBufferView` pixel/numeric data to upload (`data.byteLength >= width * height * bytesPerTexel`) |
| `x?` | `number` | `0` | X origin of the target region (default: `0`) |
| `y?` | `number` | `0` | Y origin of the target region (default: `0`) |
| `width?` | `number` | `...` | Width of the target region (default: full texture width) |
| `height?` | `number` | `...` | Height of the target region (default: full texture height) |

#### Returns

`boolean`

`true` if the GPU upload was executed, `false` if skipped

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
