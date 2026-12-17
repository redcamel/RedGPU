[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / RenderTargetTextureOptions

# Interface: RenderTargetTextureOptions

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:14](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L14)

Options interface for the `RenderTargetTexture` constructor.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:29](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L29)

Color attachment GPU texture format (default: `navigator.gpu.getPreferredCanvasFormat()`)

***

### height?

> `optional` **height?**: `number`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:24](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L24)

Render target texture height in pixels (default: `512`)

***

### label?

> `optional` **label?**: `string`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:39](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L39)

Optional debug label

***

### useMipmap?

> `optional` **useMipmap?**: `boolean`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:34](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L34)

Whether to automatically generate mipmaps after rendering (default: `false`)

***

### width?

> `optional` **width?**: `number`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:19](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L19)

Render target texture width in pixels (default: `512`)
