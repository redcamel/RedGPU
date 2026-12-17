[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Display](../README.md) / SpriteSheetInfoOptions

# Interface: SpriteSheetInfoOptions

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:13](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L13)

Options interface specifying playback clip range and speed when creating a `SpriteSheetInfo`.

## Properties

### endIndex?

> `optional` **endIndex?**: `number`

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L23)

Ending frame index (inclusive, default: `segmentW * segmentH - 1`, clamped to `0 ~ segmentW * segmentH - 1`)

***

### frameRate?

> `optional` **frameRate?**: `number`

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L33)

Frames per second (default: `60`)

***

### loop?

> `optional` **loop?**: `boolean`

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L28)

Whether to loop playback (default: `true`)

***

### startIndex?

> `optional` **startIndex?**: `number`

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:18](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L18)

Starting frame index (inclusive, default: `0`, clamped to `0 ~ segmentW * segmentH - 1`)
