[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / RenderTargetTextureOptions

# Interface: RenderTargetTextureOptions

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:14](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L14)

`RenderTargetTexture` 생성자 옵션 인터페이스입니다.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:29](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L29)

컬러 어태치먼트 GPU 텍스처 포맷 (기본값: `navigator.gpu.getPreferredCanvasFormat()`)

***

### height?

> `optional` **height?**: `number`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:24](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L24)

렌더 타겟 텍스처 세로 해상도 (픽셀, 기본값: `512`)

***

### label?

> `optional` **label?**: `string`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:39](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L39)

디버그용 레이블 (선택)

***

### useMipmap?

> `optional` **useMipmap?**: `boolean`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:34](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L34)

밉맵 자동 생성 여부 (기본값: `false`)

***

### width?

> `optional` **width?**: `number`

Defined in: [src/resources/renderTarget/RenderTargetTexture.ts:19](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/renderTarget/RenderTargetTexture.ts#L19)

렌더 타겟 텍스처 가로 해상도 (픽셀, 기본값: `512`)
