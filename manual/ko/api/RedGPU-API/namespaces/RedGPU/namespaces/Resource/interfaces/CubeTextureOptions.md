[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / CubeTextureOptions

# Interface: CubeTextureOptions

Defined in: [src/resources/texture/CubeTexture.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CubeTexture.ts#L23)

`CubeTexture` 생성자 옵션 인터페이스입니다.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/CubeTexture.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CubeTexture.ts#L43)

GPU 텍스처 픽셀 포맷 (기본값: 선호 캔버스 포맷의 `-srgb`)

***

### onError?

> `optional` **onError?**: (`error`) => `void`

Defined in: [src/resources/texture/CubeTexture.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CubeTexture.ts#L38)

로드 실패 콜백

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

로드 완료 콜백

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

밉맵 생성 여부 (기본값: `true`)
