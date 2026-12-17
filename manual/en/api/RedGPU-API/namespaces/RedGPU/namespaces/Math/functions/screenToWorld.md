[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Math](../README.md) / screenToWorld

# Function: screenToWorld()

> **screenToWorld**(`screenX`, `screenY`, `view`): \[`number`, `number`, `number`\]

Defined in: [src/math/coordinates/screenToWorld.ts:35](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/math/coordinates/screenToWorld.ts#L35)

Converts 2D screen pixel coordinates (`screenX`, `screenY`) into 3D world coordinates (`[x, y, z]`) using the inverse view-projection matrix of the view (`AView`).

### Example
```typescript
const [worldX, worldY, worldZ] = RedGPU.Math.screenToWorld(mouseX, mouseY, view);
```

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `screenX` | `number` | Canvas-relative screen X coordinate (in CSS pixels) |
| `screenY` | `number` | Canvas-relative screen Y coordinate (in CSS pixels) |
| `view` | [`AView`](../../Display/namespaces/CoreView/classes/AView.md) | Target `AView` instance for transformation |

## Returns

\[`number`, `number`, `number`\]

Transformed 3D world coordinate array (`[x, y, z]`)

## See

[Screen to World example](https://redcamel.github.io/RedGPU/examples/3d/coordinateTransformation/screenToWorld/)
