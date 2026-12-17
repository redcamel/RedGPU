[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Material](../README.md) / ShaderMaterialOptions

# Interface: ShaderMaterialOptions

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:34](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L34)

Options interface for the `ShaderMaterial` constructor.

## Properties

### fragmentBody?

> `optional` **fragmentBody?**: `string`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:44](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L44)

Simple mode: WGSL body returning final `vec4<f32>` color. The engine automatically wraps `SYSTEM_UNIFORM`, `OutputFragment`, TAA motion vectors, GPU picking, and `Uniforms` struct.

***

### fragmentShader?

> `optional` **fragmentShader?**: `string`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:54](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L54)

Full custom mode: complete `@fragment` WGSL source code (mutually exclusive with `fragmentBody`)

***

### helpers?

> `optional` **helpers?**: `string`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:49](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L49)

Optional WGSL helper functions inserted above `fragmentBody` in simple mode

***

### label?

> `optional` **label?**: `string`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:39](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L39)

Optional material debug label

***

### samplers?

> `optional` **samplers?**: `Record`\<`string`, [`Sampler`](../../Resource/classes/Sampler.md) \| `null`\>

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:69](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L69)

Initial custom samplers map (key: WGSL `@group(2)` sampler variable name). When omitted, `<textureName>Sampler` is auto-declared per texture; when provided, only the declared samplers are bound.

***

### textures?

> `optional` **textures?**: `Record`\<`string`, [`ShaderTextureSource`](../type-aliases/ShaderTextureSource.md)\>

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:64](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L64)

Initial custom textures map (key: WGSL `@group(2)` texture variable name)

***

### transparent?

> `optional` **transparent?**: `boolean`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:74](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L74)

Whether transparent rendering is enabled (default: `false`)

***

### uniforms?

> `optional` **uniforms?**: `Record`\<`string`, [`ShaderUniformValue`](../type-aliases/ShaderUniformValue.md)\>

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:59](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L59)

Initial custom uniform values map (key: WGSL `Uniforms` member name)
