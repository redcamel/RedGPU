[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / CanvasTextureOptions

# Interface: CanvasTextureOptions

Defined in: [src/resources/texture/CanvasTexture.ts:22](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L22)

Options interface for the `CanvasTexture` constructor.

## Properties

### flipY?

> `optional` **flipY?**: `boolean`

Defined in: [src/resources/texture/CanvasTexture.ts:37](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L37)

Whether to flip the texture vertically (default: `false`)

***

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/CanvasTexture.ts:32](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L32)

GPU texture format (default: `'rgba8unorm'`)

***

### label?

> `optional` **label?**: `string`

Defined in: [src/resources/texture/CanvasTexture.ts:42](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L42)

Optional debug label

***

### useMipmap?

> `optional` **useMipmap?**: `boolean`

Defined in: [src/resources/texture/CanvasTexture.ts:27](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L27)

Whether to automatically generate mipmaps after each `update()` (default: `false`)
