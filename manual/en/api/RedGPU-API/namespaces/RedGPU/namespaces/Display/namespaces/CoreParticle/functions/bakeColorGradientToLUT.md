[**RedGPU API v4.7.1**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Display](../../../README.md) / [CoreParticle](../README.md) / bakeColorGradientToLUT

# Function: bakeColorGradientToLUT()

> **bakeColorGradientToLUT**(`stops`, `target`, `width?`): `void`

Defined in: [src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts:40](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/particle/core/modules/ParticleColorOverLifetimeModule.ts#L40)

Bakes an array of color/alpha gradient stops into a 1D RGBA8 LUT (`Uint8Array`) using linear interpolation.

## Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `stops` | [`ParticleColorStop`](../../../interfaces/ParticleColorStop.md)[] | `undefined` | Array of gradient color stops |
| `target` | `Uint8Array` | `undefined` | Target `Uint8Array` (at least `width * 4` bytes) |
| `width?` | `number` | `COLOR_LUT_WIDTH` | Horizontal LUT resolution (default: `64`) |

## Returns

`void`
