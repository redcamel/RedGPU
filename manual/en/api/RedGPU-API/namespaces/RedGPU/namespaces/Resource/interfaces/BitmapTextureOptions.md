[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / BitmapTextureOptions

# Interface: BitmapTextureOptions

Defined in: [src/resources/texture/BitmapTexture.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L28)

Options interface for the `BitmapTexture` constructor.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/BitmapTexture.ts:48](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L48)

GPU texture pixel format (default: `-srgb` variant of preferred canvas format)

***

### onError?

> `optional` **onError?**: (`error`) => `void`

Defined in: [src/resources/texture/BitmapTexture.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L43)

Load error callback

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `Error` |

#### Returns

`void`

***

### onLoad?

> `optional` **onLoad?**: (`textureInstance?`) => `void`

Defined in: [src/resources/texture/BitmapTexture.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L38)

Load completion callback

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `textureInstance?` | [`BitmapTexture`](../classes/BitmapTexture.md) |

#### Returns

`void`

***

### useMipMap?

> `optional` **useMipMap?**: `boolean`

Defined in: [src/resources/texture/BitmapTexture.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L33)

Whether to generate mipmaps (default: `true`)

***

### usePremultiplyAlpha?

> `optional` **usePremultiplyAlpha?**: `boolean`

Defined in: [src/resources/texture/BitmapTexture.ts:53](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L53)

Whether to use premultiplied alpha (default: `false`)
