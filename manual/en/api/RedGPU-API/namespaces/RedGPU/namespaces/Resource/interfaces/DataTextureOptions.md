[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Resource](../README.md) / DataTextureOptions

# Interface: DataTextureOptions

Defined in: [src/resources/texture/DataTexture.ts:43](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L43)

Options interface for the `DataTexture` constructor.

## Properties

### format?

> `optional` **format?**: `GPUTextureFormat`

Defined in: [src/resources/texture/DataTexture.ts:50](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L50)

GPU texture format (default: `'rgba8unorm'`).
Use `'rgba16float'` / `'r16float'` when linear filtering is needed; `'r32float'` / `'rgba32float'` are unfilterable in core WebGPU (`nearest` sampler or `textureLoad`).

***

### label?

> `optional` **label?**: `string`

Defined in: [src/resources/texture/DataTexture.ts:62](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L62)

Optional debug label

***

### useMipmap?

> `optional` **useMipmap?**: `boolean`

Defined in: [src/resources/texture/DataTexture.ts:57](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/resources/texture/DataTexture.ts#L57)

`*32float`, `*uint`, `*sint`, `*snorm` 등 비필터링/비렌더타겟 포맷에서는 사용할 수 없습니다.
Whether to automatically generate mipmaps after uploads (default: `false`).
Not supported for `*32float`, `*uint`, `*sint`, `*snorm`, or other non-filterable/non-renderable formats.
