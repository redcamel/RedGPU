[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Util](../README.md) / keepLog

# Variable: keepLog

> `const` **keepLog**: `any`

Defined in: [src/utils/keepLog.ts:12](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/utils/keepLog.ts#L12)

프로덕션 빌드에서도 제거되지 않도록 `console`에 바인딩된 `console.log` 함수입니다.

### Example
```typescript
RedGPU.Util.keepLog('Important debug message');
```
