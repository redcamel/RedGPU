[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Util](../README.md) / createUUID

# Function: createUUID()

> **createUUID**(): `string`

Defined in: [src/utils/uuid/createUUID.ts:23](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/utils/uuid/createUUID.ts#L23)

Generates a random UUID (version 4) string.

Reuses an internal static character buffer; the format is `xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx` (uppercase hex).

### Example
```typescript
const uuid = RedGPU.Util.createUUID();
```

## Returns

`string`

Generated UUID string
