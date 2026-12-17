[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Display](../README.md) / SpriteSheetInfoOptions

# Interface: SpriteSheetInfoOptions

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:13](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L13)

`SpriteSheetInfo` 생성 시 재생 구간 및 속도를 지정하는 옵션 인터페이스입니다.

## Properties

### endIndex?

> `optional` **endIndex?**: `number`

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L23)

종료 프레임 인덱스 (inclusive, 기본값: `segmentW * segmentH - 1`, `0 ~ segmentW * segmentH - 1` 범위로 클램프)

***

### frameRate?

> `optional` **frameRate?**: `number`

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:33](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L33)

초당 재생 프레임 수 (기본값: `60`)

***

### loop?

> `optional` **loop?**: `boolean`

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:28](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L28)

반복 재생 여부 (기본값: `true`)

***

### startIndex?

> `optional` **startIndex?**: `number`

Defined in: [src/display/sprites/spriteSheets/SpriteSheetInfo.ts:18](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/display/sprites/spriteSheets/SpriteSheetInfo.ts#L18)

시작 프레임 인덱스 (inclusive, 기본값: `0`, `0 ~ segmentW * segmentH - 1` 범위로 클램프)
