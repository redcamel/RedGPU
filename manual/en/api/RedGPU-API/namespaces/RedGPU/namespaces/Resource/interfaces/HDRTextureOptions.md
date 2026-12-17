[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / HDRTextureOptions

# Interface: HDRTextureOptions

Defined in: [src/resources/texture/hdr/HDRTexture.ts:21](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/hdr/HDRTexture.ts#L21)

Options interface for the `HDRTexture` constructor.

## Properties

### onError?

> `optional` **onError?**: (`error`) => `void`

Defined in: [src/resources/texture/hdr/HDRTexture.ts:31](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/hdr/HDRTexture.ts#L31)

Error callback

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `Error` |

#### Returns

`void`

***

### onLoad?

> `optional` **onLoad?**: (`textureInstance?`) => `void`

Defined in: [src/resources/texture/hdr/HDRTexture.ts:26](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/hdr/HDRTexture.ts#L26)

Load completion callback

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `textureInstance?` | [`HDRTexture`](../classes/HDRTexture.md) |

#### Returns

`void`
