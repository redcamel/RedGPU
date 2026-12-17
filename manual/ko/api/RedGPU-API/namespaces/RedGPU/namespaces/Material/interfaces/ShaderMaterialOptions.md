[**RedGPU API v4.7.1**](../../../../../../README.md)

***

[RedGPU API](../../../../../../README.md) / [RedGPU](../../../README.md) / [Material](../README.md) / ShaderMaterialOptions

# Interface: ShaderMaterialOptions

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:34](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L34)

`ShaderMaterial` 생성자 옵션 인터페이스입니다.

## Properties

### fragmentBody?

> `optional` **fragmentBody?**: `string`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:44](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L44)

초간편 모드: `vec4<f32>` 최종 색상을 반환하는 WGSL 본문. 엔진이 `SYSTEM_UNIFORM`, `OutputFragment`, TAA 모션 벡터, GPU 피킹, `Uniforms` 구조체를 자동 래핑합니다.

***

### fragmentShader?

> `optional` **fragmentShader?**: `string`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:54](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L54)

풀 커스텀 모드: 전체 `@fragment` WGSL 소스 코드 (`fragmentBody`와 상호 배타적)

***

### helpers?

> `optional` **helpers?**: `string`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:49](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L49)

초간편 모드에서 `fragmentBody` 상단에 삽입할 선택적 WGSL 헬퍼 함수 코드

***

### label?

> `optional` **label?**: `string`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:39](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L39)

머티리얼 디버그 이름 (선택)

***

### samplers?

> `optional` **samplers?**: `Record`\<`string`, [`Sampler`](../../Resource/classes/Sampler.md) \| `null`\>

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:69](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L69)

초기 커스텀 샘플러 맵 (키: WGSL `@group(2)` 샘플러 변수명). 생략 시 각 텍스처마다 `<텍스처명>Sampler`가 자동 선언되며, 지정 시 선언된 샘플러만 바인딩됩니다.

***

### textures?

> `optional` **textures?**: `Record`\<`string`, [`ShaderTextureSource`](../type-aliases/ShaderTextureSource.md)\>

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:64](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L64)

초기 커스텀 텍스처 맵 (키: WGSL `@group(2)` 텍스처 변수명)

***

### transparent?

> `optional` **transparent?**: `boolean`

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:74](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L74)

투명 렌더링 활성화 여부 (기본값: `false`)

***

### uniforms?

> `optional` **uniforms?**: `Record`\<`string`, [`ShaderUniformValue`](../type-aliases/ShaderUniformValue.md)\>

Defined in: [src/material/shaderMaterial/shaderMaterialBuilder.ts:59](https://github.com/redcamel/RedGPU/blob/0d8a6a2ea275d66016f050755550fe7701b46b10/src/material/shaderMaterial/shaderMaterialBuilder.ts#L59)

초기 커스텀 유니폼 값 맵 (키: WGSL `Uniforms` 멤버명)
