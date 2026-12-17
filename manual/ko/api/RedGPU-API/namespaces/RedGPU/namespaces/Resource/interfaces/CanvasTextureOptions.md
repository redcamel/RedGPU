[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / CanvasTextureOptions

# Interface: CanvasTextureOptions

Defined in: [src/resources/texture/CanvasTexture.ts:22](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L22)

`CanvasTexture` 생성자 옵션 인터페이스입니다.

## Properties

### flipY?

> `optional` **flipY?**: `boolean`

Defined in: [src/resources/texture/CanvasTexture.ts:37](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L37)

텍스처 상하 반전 여부 (기본값: `false`)

***

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/CanvasTexture.ts:32](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L32)

GPU 텍스처 포맷 (기본값: `'rgba8unorm'`)

***

### label?

> `optional` **label?**: `string`

Defined in: [src/resources/texture/CanvasTexture.ts:42](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L42)

디버그용 레이블 (선택)

***

### useMipmap?

> `optional` **useMipmap?**: `boolean`

Defined in: [src/resources/texture/CanvasTexture.ts:27](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/CanvasTexture.ts#L27)

밉맵 자동 생성 여부 (기본값: `false`)
