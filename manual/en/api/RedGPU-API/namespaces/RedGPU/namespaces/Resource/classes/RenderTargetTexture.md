[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / RenderTargetTexture

# Class: RenderTargetTexture

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:67](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L67)

General-purpose offscreen render target texture class that renders a scene into a `GPUTexture` directly reusable as a material texture.

Extends `ADirectTexture`, allowing direct binding to texture slots of `BitmapMaterial`, `PBRMaterial`, and `ShaderMaterial`.

***

### Example
```typescript
const renderTarget = new RedGPU.Resource.RenderTargetTexture(redGPUContext, {
    width: 512,
    height: 512,
    useMipmap: true,
});
offscreenView.renderTarget = renderTarget;
const screenMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, renderTarget);
```

<ExampleFrame src="https://redcamel.github.io/RedGPU/examples/3d/renderTarget/minimap/" />

## See

- [RenderTargetTexture Minimap example](https://redcamel.github.io/RedGPU/examples/3d/renderTarget/minimap/)
 - [RenderTargetTexture Security Monitor example](https://redcamel.github.io/RedGPU/examples/3d/renderTarget/securityMonitor/)
 - [RenderTargetTexture Planar Reflection example](https://redcamel.github.io/RedGPU/examples/3d/renderTarget/planarReflection/)

## Extends

- `ADirectTexture`

## Constructors



***

### Constructor

> **new RenderTargetTexture**(`redGPUContext`, `options?`): `RenderTargetTexture`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:88](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L88)

Creates a `RenderTargetTexture` instance.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../../Context/classes/RedGPUContext.md) | RedGPUContext instance |
| `options?` | [`RenderTargetTextureOptions`](../interfaces/RenderTargetTextureOptions.md) | Options for dimensions, format, mipmaps, and label |

#### Returns

`RenderTargetTexture`

#### Overrides

`ADirectTexture.constructor`

## Accessors



***

### destroyed

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **destroyed**(): `boolean`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:159](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L159)

Returns whether this render target texture has been destroyed.

##### Returns

`boolean`

***

***

### height

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **height**(): `number`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:119](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L119)

Returns the height of the render target texture in pixels.

##### Returns

`number`

***

***

### label

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **label**(): `string`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:135](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L135)

Returns the debug label of the render target texture.

##### Returns

`string`

***

***

### renderAttachmentView

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **renderAttachmentView**(): `GPUTextureView`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:143](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L143)

Returns the single-mip (`mipLevelCount: 1`) `GPUTextureView` dedicated to render pass color attachments.

##### Returns

`GPUTextureView`

***

***

### textureDescriptor

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **textureDescriptor**(): `GPUTextureDescriptor`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:151](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L151)

Returns the `GPUTextureDescriptor` used to create the current GPU texture.

##### Returns

`GPUTextureDescriptor`

***

***

### useMipmap

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **useMipmap**(): `boolean`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:127](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L127)

Returns whether automatic mipmap generation is enabled.

##### Returns

`boolean`

***

***

### viewDescriptor

#### Get Signature

> <span class="readonly-badge">readonly</span> **get** **viewDescriptor**(): `GPUTextureViewDescriptor`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:167](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L167)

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

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:111](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L111)

Returns the width of the render target texture in pixels.

##### Returns

`number`

## Methods



***

### destroy()

> **destroy**(): `void`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:208](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L208)

Safely destroys the render target texture and GPU resources, releasing VRAM tracking.

#### Returns

`void`

#### Overrides

`ADirectTexture.destroy`

***

***

### registerResource()

> `protected` **registerResource**(): `void`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:216](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L216)

#### Returns

`void`

#### Overrides

`ADirectTexture.registerResource`

***

***

### resize()

> **resize**(`width`, `height`): `void`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:190](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L190)

Resizes the render target texture, safely defer-destroying the previous GPU texture and recreating it.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `width` | `number` | New width in pixels |
| `height` | `number` | New height in pixels |

#### Returns

`void`

***

***

### unregisterResource()

> `protected` **unregisterResource**(): `void`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:220](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L220)

#### Returns

`void`

#### Overrides

`ADirectTexture.unregisterResource`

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
