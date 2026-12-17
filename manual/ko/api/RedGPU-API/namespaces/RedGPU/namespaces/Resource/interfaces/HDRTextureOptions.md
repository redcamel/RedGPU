[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / HDRTextureOptions

# Interface: HDRTextureOptions

Defined in: [src/resources/texture/hdr/HDRTexture.ts:21](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/hdr/HDRTexture.ts#L21)

`HDRTexture` 생성자 옵션 인터페이스입니다.

## Properties

### onError?

> `optional` **onError?**: (`error`) => `void`

Defined in: [src/resources/texture/hdr/HDRTexture.ts:31](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/hdr/HDRTexture.ts#L31)

에러 콜백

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

로드 완료 콜백

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `textureInstance?` | [`HDRTexture`](../classes/HDRTexture.md) |

#### Returns

`void`
