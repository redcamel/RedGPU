[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / TextureArrayOptions

# Interface: TextureArrayOptions

Defined in: [src/resources/texture/TextureArray.ts:18](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/TextureArray.ts#L18)

`TextureArray` 생성자 옵션 인터페이스입니다.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/TextureArray.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/TextureArray.ts#L38)

텍스처 포맷 (기본값: 선호 캔버스 포맷의 `-srgb` 변형)

***

### onError?

> `optional` **onError?**: (`error`) => `void`

Defined in: [src/resources/texture/TextureArray.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/TextureArray.ts#L33)

로드 실패 콜백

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

로드 완료 콜백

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

밉맵 생성 여부 (기본값: `true`)
