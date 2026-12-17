[**RedGPU API v4.7.1**](../../../../../../../../../../README.md)

***

[RedGPU API](../../../../../../../../../../README.md) / [RedGPU](../../../../../../../README.md) / [Landscape](../../../../../README.md) / [Core](../../../README.md) / [Spatial](../README.md) / LandscapeTileUrlResolver

# Type Alias: LandscapeTileUrlResolver

> **LandscapeTileUrlResolver** = (`row`, `col`, `comp?`) => `string`

Defined in: [src/landscape/core/spatial/LandscapeTileStreamer.ts:38](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/landscape/core/spatial/LandscapeTileStreamer.ts#L38)

Resolver function type that returns the URL of a terrain heightmap tile image based on row and column indices.

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `row` | `number` | Row (Z) index of the tile |
| `col` | `number` | Column (X) index of the tile |
| `comp?` | [`LandscapeComponent`](../classes/LandscapeComponent.md) | `LandscapeComponent` instance of the target tile (optional) |

## Returns

`string`

URL string of the tile heightmap resource to load
