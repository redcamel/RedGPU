import RedGPUContext from "../../context/RedGPUContext";
import Sampler from "../../resources/sampler/Sampler";
import ABitmapBaseMaterial from "../core/ABitmapBaseMaterial";
import { ShaderMaterialOptions, ShaderTextureSource, ShaderUniformValue } from "./shaderMaterialBuilder";
/**
 * [KO] 사용자 커스텀 WGSL 프래그먼트 셰이더와 유니폼·텍스처·샘플러를 선언적으로 작성할 수 있는 머티리얼 클래스입니다.
 * [EN] Material class that allows declaratively writing custom WGSL fragment shaders with custom uniforms, textures, and samplers.
 *
 * [KO] RedGPU의 `SYSTEM_UNIFORM`, 스키닝, 인스턴싱, TAA 모션 벡터, GPU 피킹 파이프라인을 자동으로 상속합니다.
 * [EN] Automatically inherits RedGPU's `SYSTEM_UNIFORM`, skinning, instancing, TAA motion vector, and GPU picking pipelines.
 *
 * ### Example
 * ```typescript
 * const material = new RedGPU.Material.ShaderMaterial(redGPUContext, {
 *     label: 'WaveMaterial',
 *     uniforms: { uTime: 0, uColor: [0.2, 0.85, 1.0, 1.0] },
 *     fragmentBody: `
 *         let wave = sin(inputData.uv.y * 20.0 + uniforms.uTime * 4.0) * 0.5 + 0.5;
 *         return vec4<f32>(uniforms.uColor.rgb * wave, 1.0);
 *     `
 * });
 * // [KO] 매 프레임 Zero-GC 유니폼 갱신
 * // [EN] Zero-GC per-frame uniform update
 * material.setUniform('uTime', time * 0.001);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/material/shaderMaterial/toonShading/"></iframe>
 *
 * @see [ShaderMaterial Toon Shading example](/RedGPU/examples/3d/material/shaderMaterial/toonShading/)
 * @see [ShaderMaterial Hologram example](/RedGPU/examples/3d/material/shaderMaterial/hologram/)
 * @see [ShaderMaterial Dissolve example](/RedGPU/examples/3d/material/shaderMaterial/dissolve/)
 * @category Material
 */
declare class ShaderMaterial extends ABitmapBaseMaterial {
    #private;
    /**
     * [KO] `ShaderMaterial` 인스턴스를 생성합니다.
     * [EN] Creates a `ShaderMaterial` instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param options -
     * [KO] 셰이더 소스(`fragmentBody` 또는 `fragmentShader`), 초기 `uniforms`, `textures`, `samplers` 옵션
     * [EN] Shader source (`fragmentBody` or `fragmentShader`), initial `uniforms`, `textures`, and `samplers` options
     */
    constructor(redGPUContext: RedGPUContext, options: ShaderMaterialOptions);
    /**
     * [KO] 최종 생성된 프래그먼트 WGSL 소스 코드를 반환합니다.
     * [EN] Returns the final generated fragment WGSL source code.
     */
    get shaderSource(): string;
    /**
     * [KO] 커스텀 유니폼 값을 Zero-GC 방식으로 GPU 유니폼 버퍼에 즉시 기록합니다.
     * [EN] Writes a custom uniform value directly to the GPU uniform buffer in a Zero-GC manner.
     *
     * @param name -
     * [KO] WGSL `Uniforms` 구조체의 멤버 이름
     * [EN] Member name in the WGSL `Uniforms` struct
     * @param value -
     * [KO] 기록할 수치, 배열, TypedArray, `ColorRGB`, 또는 `ColorRGBA`
     * [EN] Number, array, TypedArray, `ColorRGB`, or `ColorRGBA` to write
     */
    setUniform(name: string, value: ShaderUniformValue): void;
    /**
     * [KO] 설정된 커스텀 유니폼의 마지막 값을 반환합니다.
     * [EN] Returns the last set value of a custom uniform.
     */
    getUniform(name: string): ShaderUniformValue | undefined;
    /**
     * [KO] 커스텀 텍스처 슬롯을 갱신하고 바인드 그룹 및 더티 리스너를 동기화합니다.
     * [EN] Updates a custom texture slot and synchronizes bind groups and dirty listeners.
     *
     * @param name -
     * [KO] WGSL `@group(2)` 텍스처 변수 이름
     * [EN] WGSL `@group(2)` texture variable name
     * @param texture -
     * [KO] 바인딩할 텍스처 인스턴스 (`null` 전달 시 해제)
     * [EN] Texture instance to bind (`null` to unbind)
     */
    setTexture(name: string, texture: ShaderTextureSource): void;
    /**
     * [KO] 커스텀 텍스처 슬롯에 바인딩된 텍스처를 반환합니다.
     * [EN] Returns the texture bound to a custom texture slot.
     */
    getTexture(name: string): ShaderTextureSource;
    /**
     * [KO] 커스텀 샘플러 슬롯을 갱신하고 바인드 그룹 및 더티 리스너를 동기화합니다.
     * [EN] Updates a custom sampler slot and synchronizes bind groups and dirty listeners.
     *
     * @param name -
     * [KO] WGSL `@group(2)` 샘플러 변수 이름
     * [EN] WGSL `@group(2)` sampler variable name
     * @param sampler -
     * [KO] 바인딩할 `Sampler` 인스턴스 (`null` 전달 시 기본 샘플러 사용)
     * [EN] `Sampler` instance to bind (`null` to fall back to default sampler)
     */
    setSampler(name: string, sampler: Sampler | null): void;
    /**
     * [KO] 커스텀 샘플러 슬롯에 바인딩된 샘플러를 반환합니다.
     * [EN] Returns the sampler bound to a custom sampler slot.
     */
    getSampler(name: string): Sampler | null;
    /**
     * [KO] 머티리얼과 내부 리스너·유니폼 버퍼를 파기합니다.
     * [EN] Destroys the material and releases its listeners and uniform buffer.
     */
    destroy(): void;
}
export default ShaderMaterial;
