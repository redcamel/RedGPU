[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / DataTextureOptions

# Interface: DataTextureOptions

Defined in: [src/resources/texture/DataTexture.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L43)

`DataTexture` 생성자 옵션 인터페이스입니다.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/DataTexture.ts:50](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L50)

GPU 텍스처 포맷 (기본값: `'rgba8unorm'`).
선형 필터링이 필요한 실수 데이터에는 `'rgba16float'` / `'r16float'`을 권장하며, `'r32float'` / `'rgba32float'`은 `nearest` 샘플러 또는 `ShaderMaterial` `textureLoad` 용도로 사용합니다.

***

### label?

> `optional` **label?**: `string`

Defined in: [src/resources/texture/DataTexture.ts:62](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L62)

디버그용 레이블 (선택)

***

### useMipmap?

> `optional` **useMipmap?**: `boolean`

Defined in: [src/resources/texture/DataTexture.ts:57](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L57)

밉맵 자동 생성 여부 (기본값: `false`).
`*32float`, `*uint`, `*sint`, `*snorm` 등 비필터링/비렌더타겟 포맷에서는 사용할 수 없습니다.
