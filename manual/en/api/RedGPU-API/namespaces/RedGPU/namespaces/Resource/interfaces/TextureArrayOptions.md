[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / TextureArrayOptions

# Interface: TextureArrayOptions

Defined in: [src/resources/texture/TextureArray.ts:18](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/TextureArray.ts#L18)

Options interface for the `TextureArray` constructor.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/TextureArray.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/TextureArray.ts#L38)

Texture format (default: `-srgb` variant of preferred canvas format)

***

### onError?

> `optional` **onError?**: (`error`) => `void`

Defined in: [src/resources/texture/TextureArray.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/TextureArray.ts#L33)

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

Defined in: [src/resources/texture/TextureArray.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/TextureArray.ts#L28)

Load completion callback

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `textureInstance?` | [`TextureArray`](../classes/TextureArray.md) |

#### Returns

`void`

***

### useMipMap?

> `optional` **useMipMap?**: `boolean`

Defined in: [src/resources/texture/TextureArray.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/TextureArray.ts#L23)

Whether to generate mipmaps (default: `true`)
