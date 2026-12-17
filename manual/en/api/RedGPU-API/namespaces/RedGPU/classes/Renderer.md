[**RedGPU API v4.7.1**](../../../../README.md)

***

[RedGPU API](../../../../README.md) / [RedGPU](../README.md) / Renderer

# Class: Renderer

Defined in: [src/renderer/Renderer.ts:36](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L36)

The core renderer class of RedGPU.

Manages the rendering loop, executes rendering passes for each View3D, and finally displays the result on the screen. It also handles debug rendering and animation updates.

### Example
```typescript
const renderer = new RedGPU.Renderer();
renderer.start(redGPUContext, (time) => {
    // User custom rendering logic
});
```

## Constructors

### Constructor

> **new Renderer**(): `Renderer`

Defined in: [src/renderer/Renderer.ts:45](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L45)

#### Returns

`Renderer`

## Methods

### destroy()

> **destroy**(`redGPUContext?`): `void`

Defined in: [src/renderer/Renderer.ts:89](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L89)

Cleans up renderer resources and stops the rendering loop.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `redGPUContext?` | [`RedGPUContext`](../namespaces/Context/classes/RedGPUContext.md) | RedGPUContext instance (optional) |

#### Returns

`void`

***

### renderFrame()

> **renderFrame**(`redGPUContext`, `time`): `void`

Defined in: [src/renderer/Renderer.ts:132](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L132)

Renders a single frame. (Called internally)

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../namespaces/Context/classes/RedGPUContext.md) | RedGPUContext instance |
| `time` | `number` | Current time (ms) |

#### Returns

`void`

***

### renderToTarget()

> **renderToTarget**(`view`, `renderTarget`): `void`

Defined in: [src/renderer/Renderer.ts:186](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L186)

Immediately renders the specified `View3D` into an offscreen `RenderTargetTexture` instead of the screen.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `view` | [`View3D`](../namespaces/Display/classes/View3D.md) | `View3D` instance to render offscreen |
| `renderTarget` | [`RenderTargetTexture`](../namespaces/Resource/classes/RenderTargetTexture.md) | Destination `RenderTargetTexture` instance |

#### Returns

`void`

***

### renderView()

> **renderView**(`view`): `object`

Defined in: [src/renderer/Renderer.ts:220](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L220)

Renders a specific View3D.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `view` | [`View3D`](../namespaces/Display/classes/View3D.md) | View3D instance to render |

#### Returns

`object`

Generated render pass descriptor

| Name | Type | Defined in |
| ------ | ------ | ------ |
| `renderPassDescriptor` | `GPURenderPassDescriptor` | [src/renderer/Renderer.ts:221](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L221) |

***

### start()

> **start**(`redGPUContext`, `render`): `void`

Defined in: [src/renderer/Renderer.ts:67](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L67)

Starts the rendering loop.

#### Example
```typescript
renderer.start(redGPUContext, (time) => {
    // Callback called every frame
});
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../namespaces/Context/classes/RedGPUContext.md) | RedGPUContext instance |
| `render` | `Function` | User-defined callback function to be executed every frame |

#### Returns

`void`

***

### stop()

> **stop**(`redGPUContext`): `void`

Defined in: [src/renderer/Renderer.ts:115](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/renderer/Renderer.ts#L115)

Stops the rendering loop.

#### Example
```typescript
renderer.stop(redGPUContext);
```

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `redGPUContext` | [`RedGPUContext`](../namespaces/Context/classes/RedGPUContext.md) | RedGPUContext instance |

#### Returns

`void`
