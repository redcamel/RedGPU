[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / VideoTextureOptions

# Interface: VideoTextureOptions

Defined in: [src/resources/texture/VideoTexture.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L23)

Options interface for the `VideoTexture` constructor.

## Properties

### autoUpdate?

> `optional` **autoUpdate?**: `boolean`

Defined in: [src/resources/texture/VideoTexture.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L38)

Whether to automatically upload GPU texture when a new video frame arrives via `requestVideoFrameCallback` (default: `true`)

***

### flipY?

> `optional` **flipY?**: `boolean`

Defined in: [src/resources/texture/VideoTexture.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L43)

Whether to flip the texture vertically (default: `false`)

***

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/VideoTexture.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L33)

GPU texture format (default: `'rgba8unorm'`)

***

### label?

> `optional` **label?**: `string`

Defined in: [src/resources/texture/VideoTexture.ts:48](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L48)

Optional debug label

***

### useMipmap?

> `optional` **useMipmap?**: `boolean`

Defined in: [src/resources/texture/VideoTexture.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L28)

Whether to automatically generate mipmaps after each frame upload (default: `false`)
