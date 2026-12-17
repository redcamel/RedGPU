[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / VideoTextureOptions

# Interface: VideoTextureOptions

Defined in: [src/resources/texture/VideoTexture.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L23)

`VideoTexture` 생성자 옵션 인터페이스입니다.

## Properties

### autoUpdate?

> `optional` **autoUpdate?**: `boolean`

Defined in: [src/resources/texture/VideoTexture.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L38)

새 비디오 프레임 도착 시 자동 GPU 업로드 여부 (`requestVideoFrameCallback` 사용, 기본값: `true`)

***

### flipY?

> `optional` **flipY?**: `boolean`

Defined in: [src/resources/texture/VideoTexture.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L43)

텍스처 상하 반전 여부 (기본값: `false`)

***

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/VideoTexture.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L33)

GPU 텍스처 포맷 (기본값: `'rgba8unorm'`)

***

### label?

> `optional` **label?**: `string`

Defined in: [src/resources/texture/VideoTexture.ts:48](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L48)

디버그용 레이블 (선택)

***

### useMipmap?

> `optional` **useMipmap?**: `boolean`

Defined in: [src/resources/texture/VideoTexture.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/VideoTexture.ts#L28)

밉맵 자동 생성 여부 (기본값: `false`)
