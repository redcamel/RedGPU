[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / bakeColorGradientToLUT

# Function: bakeColorGradientToLUT()

> **bakeColorGradientToLUT**(`stops`, `target`, `width?`): `void`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:40](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L40)

색상/알파 정지점 배열을 1D RGBA8 LUT(`Uint8Array`)로 선형 보간 베이킹합니다.

## Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `stops` | [`ParticleColorStop`](../../../interfaces/ParticleColorStop.md)[] | `undefined` | 색상 정지점 배열 |
| `target` | `Uint8Array` | `undefined` | 출력 대상 `Uint8Array` (`width * 4` 바이트 이상) |
| `width?` | `number` | `COLOR_LUT_WIDTH` | LUT 가로 해상도 (기본값: `64`) |

## Returns

`void`
