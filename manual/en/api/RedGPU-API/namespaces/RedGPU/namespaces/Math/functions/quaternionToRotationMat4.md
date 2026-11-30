[**RedGPU API v4.6.0**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Math](../README.md) / quaternionToRotationMat4

# Function: quaternionToRotationMat4()

> **quaternionToRotationMat4**(`q`, `m`): `any`

Defined in: [src/math/quaternionToRotationMat4.ts:21](https://github.com/redcamel/RedGPU/blob/1ae6cd190dcc600670289e6e0f7edde12e775e61/src/math/quaternionToRotationMat4.ts#L21)

Converts a quaternion (`[x, y, z, w]`) into a column-major 4x4 rotation matrix.

### Example
```typescript
RedGPU.Math.quaternionToRotationMat4([0, 0, 0, 1], outMatrix);
```

## Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `q` | `any` | Quaternion array (`[x, y, z, w]`) |
| `m` | `any` | Target 4x4 matrix buffer to store the result |

## Returns

`any`

Converted 4x4 rotation matrix (`m`)
