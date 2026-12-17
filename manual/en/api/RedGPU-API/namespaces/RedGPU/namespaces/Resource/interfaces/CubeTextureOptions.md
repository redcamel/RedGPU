[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / CubeTextureOptions

# Interface: CubeTextureOptions

Defined in: [src/resources/texture/CubeTexture.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CubeTexture.ts#L23)

Options interface for the `CubeTexture` constructor.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/CubeTexture.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CubeTexture.ts#L43)

GPU texture pixel format (default: preferred canvas format with `-srgb`)

***

### onError?

> `optional` **onError?**: (`error`) => `void`

Defined in: [src/resources/texture/CubeTexture.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CubeTexture.ts#L38)

Load error callback

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `error` | `Error` |

#### Returns

`void`

***

### onLoad?

> `optional` **onLoad?**: (`cubeTextureInstance?`) => `void`

Defined in: [src/resources/texture/CubeTexture.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CubeTexture.ts#L33)

Load completion callback

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `cubeTextureInstance?` | [`CubeTexture`](../classes/CubeTexture.md) |

#### Returns

`void`

***

### useMipMap?

> `optional` **useMipMap?**: `boolean`

Defined in: [src/resources/texture/CubeTexture.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CubeTexture.ts#L28)

Whether to generate mipmaps (default: `true`)
