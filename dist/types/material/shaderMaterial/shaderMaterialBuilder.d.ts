import ColorRGB from "../../color/ColorRGB";
import ColorRGBA from "../../color/ColorRGBA";
import { Texture2DSource } from "../../defineProperty/funcs/texture/defineTexture";
import Sampler from "../../resources/sampler/Sampler";
import CubeTexture from "../../resources/texture/CubeTexture";
/**
 * [KO] `ShaderMaterial` 커스텀 유니폼에 전달할 수 있는 값 타입입니다.
 * [EN] Value types accepted by `ShaderMaterial` custom uniforms.
 * @category Material
 */
export type ShaderUniformValue = number | number[] | Float32Array | Uint32Array | Int32Array | ColorRGB | ColorRGBA;
/**
 * [KO] `ShaderMaterial` 텍스처 슬롯에 바인딩 가능한 텍스처 타입입니다.
 * [EN] Texture types bindable to `ShaderMaterial` texture slots.
 * @category Material
 */
export type ShaderTextureSource = Texture2DSource | CubeTexture | null;
/**
 * [KO] `ShaderMaterial` 생성자 옵션 인터페이스입니다.
 * [EN] Options interface for the `ShaderMaterial` constructor.
 * @category Material
 */
export interface ShaderMaterialOptions {
    /**
     * [KO] 머티리얼 디버그 이름 (선택)
     * [EN] Optional material debug label
     */
    label?: string;
    /**
     * [KO] 초간편 모드: `vec4<f32>` 최종 색상을 반환하는 WGSL 본문. 엔진이 `SYSTEM_UNIFORM`, `OutputFragment`, TAA 모션 벡터, GPU 피킹, `Uniforms` 구조체를 자동 래핑합니다.
     * [EN] Simple mode: WGSL body returning final `vec4<f32>` color. The engine automatically wraps `SYSTEM_UNIFORM`, `OutputFragment`, TAA motion vectors, GPU picking, and `Uniforms` struct.
     */
    fragmentBody?: string;
    /**
     * [KO] 초간편 모드에서 `fragmentBody` 상단에 삽입할 선택적 WGSL 헬퍼 함수 코드
     * [EN] Optional WGSL helper functions inserted above `fragmentBody` in simple mode
     */
    helpers?: string;
    /**
     * [KO] 풀 커스텀 모드: 전체 `@fragment` WGSL 소스 코드 (`fragmentBody`와 상호 배타적)
     * [EN] Full custom mode: complete `@fragment` WGSL source code (mutually exclusive with `fragmentBody`)
     */
    fragmentShader?: string;
    /**
     * [KO] 초기 커스텀 유니폼 값 맵 (키: WGSL `Uniforms` 멤버명)
     * [EN] Initial custom uniform values map (key: WGSL `Uniforms` member name)
     */
    uniforms?: Record<string, ShaderUniformValue>;
    /**
     * [KO] 초기 커스텀 텍스처 맵 (키: WGSL `@group(2)` 텍스처 변수명)
     * [EN] Initial custom textures map (key: WGSL `@group(2)` texture variable name)
     */
    textures?: Record<string, ShaderTextureSource>;
    /**
     * [KO] 초기 커스텀 샘플러 맵 (키: WGSL `@group(2)` 샘플러 변수명). 생략 시 각 텍스처마다 `<텍스처명>Sampler`가 자동 선언되며, 지정 시 선언된 샘플러만 바인딩됩니다.
     * [EN] Initial custom samplers map (key: WGSL `@group(2)` sampler variable name). When omitted, `<textureName>Sampler` is auto-declared per texture; when provided, only the declared samplers are bound.
     */
    samplers?: Record<string, Sampler | null>;
    /**
     * [KO] 투명 렌더링 활성화 여부 (기본값: `false`)
     * [EN] Whether transparent rendering is enabled (default: `false`)
     */
    transparent?: boolean;
}
/**
 * [KO] WGSL 소스 문자열에 대한 결정론적 FNV-1a 32비트 해시 문자열을 생성합니다.
 * [EN] Computes a deterministic FNV-1a 32-bit hash string for a WGSL source string.
 */
export declare function hashWGSL(source: string): string;
/**
 * [KO] JavaScript 초기값으로부터 WGSL 유니폼 멤버 타입 문자열을 추론합니다.
 * [EN] Infers a WGSL uniform member type string from a JavaScript initial value.
 */
export declare function inferWGSLType(value: ShaderUniformValue): string;
/**
 * [KO] `ShaderMaterialOptions`로부터 최종 프래그먼트 WGSL 소스를 생성합니다.
 * [EN] Builds the final fragment WGSL source string from `ShaderMaterialOptions`.
 */
export declare function buildFragmentShaderSource(options: ShaderMaterialOptions): string;
