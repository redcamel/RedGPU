[**RedGPU API v4.6.0**](../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../README.md) / [RedGPU](../../../../../README.md) / [Resource](../../../README.md) / [CoreNoiseTexture](../README.md) / mergerNoiseUniformDefault

# Function: mergerNoiseUniformDefault()

> **mergerNoiseUniformDefault**(`basicOption`, `addOption`): `any`

Defined in: [src/resources/texture/noiseTexture/core/noiseDefineMerges.ts:40](https://github.com/redcamel/RedGPU/blob/1ae6cd190dcc600670289e6e0f7edde12e775e61/src/resources/texture/noiseTexture/core/noiseDefineMerges.ts#L40)

Shallow-merges the base uniform default object with an additional default object and returns a new object.

If the same key exists, the value from `addOption` takes precedence.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `basicOption` | `any` | Base uniform default object |
| `addOption` | `any` | Additional uniform default object (optional) |

## Returns

`any`

Merged uniform default object
