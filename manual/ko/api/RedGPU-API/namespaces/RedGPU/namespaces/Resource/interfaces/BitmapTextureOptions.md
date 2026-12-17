[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / BitmapTextureOptions

# Interface: BitmapTextureOptions

Defined in: [src/resources/texture/BitmapTexture.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L28)

`BitmapTexture` 생성자 옵션 인터페이스입니다.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/BitmapTexture.ts:48](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L48)

GPU 텍스처 픽셀 포맷 (기본값: 선호 캔버스 포맷의 `-srgb` 변형)

***

### onError?

> `optional` **onError?**: (`error`) => `void`

Defined in: [src/resources/texture/BitmapTexture.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L43)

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

Defined in: [src/resources/texture/BitmapTexture.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L38)

로드 완료 콜백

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

밉맵 생성 여부 (기본값: `true`)

***

### usePremultiplyAlpha?

> `optional` **usePremultiplyAlpha?**: `boolean`

Defined in: [src/resources/texture/BitmapTexture.ts:53](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/BitmapTexture.ts#L53)

프리멀티플 알파 사용 여부 (기본값: `false`)
