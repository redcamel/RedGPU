import ColorRGB from "../../color/ColorRGB";
import ColorRGBA from "../../color/ColorRGBA";
import RedGPUContext from "../../context/RedGPUContext";
import Sampler from "../../resources/sampler/Sampler";
import ABitmapBaseMaterial from "../core/ABitmapBaseMaterial";
import {
    buildFragmentShaderSource,
    hashWGSL,
    ShaderMaterialOptions,
    ShaderTextureSource,
    ShaderUniformValue
} from "./shaderMaterialBuilder";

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
class ShaderMaterial extends ABitmapBaseMaterial {
    #shaderSource: string;
    #uniformValues: Map<string, ShaderUniformValue> = new Map();
    #f32_1: Float32Array = new Float32Array(1);
    #f32_2: Float32Array = new Float32Array(2);
    #f32_3: Float32Array = new Float32Array(3);
    #f32_4: Float32Array = new Float32Array(4);
    #f32_16: Float32Array = new Float32Array(16);
    #u32_1: Uint32Array = new Uint32Array(1);
    #i32_1: Int32Array = new Int32Array(1);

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
    constructor(redGPUContext: RedGPUContext, options: ShaderMaterialOptions) {
        const fragmentSource = buildFragmentShaderSource(options);
        const moduleName = `SHADER_MATERIAL_${hashWGSL(fragmentSource)}`;
        super(redGPUContext, moduleName, fragmentSource, 2);

        this.#shaderSource = fragmentSource;
        if (options.label) this.name = options.label;
        if (options.transparent) this.transparent = true;

        this.initGPURenderInfos();

        if (options.samplers) {
            const samplerKeys = Object.keys(options.samplers);
            for (let i = 0; i < samplerKeys.length; i++) {
                const key = samplerKeys[i];
                this.setSampler(key, options.samplers[key]);
            }
        }

        if (options.textures) {
            const textureKeys = Object.keys(options.textures);
            for (let i = 0; i < textureKeys.length; i++) {
                const key = textureKeys[i];
                this.setTexture(key, options.textures[key]);
            }
        }

        if (options.uniforms) {
            const uniformKeys = Object.keys(options.uniforms);
            for (let i = 0; i < uniformKeys.length; i++) {
                const key = uniformKeys[i];
                this.setUniform(key, options.uniforms[key]);
            }
        }
    }

    /**
     * [KO] 최종 생성된 프래그먼트 WGSL 소스 코드를 반환합니다.
     * [EN] Returns the final generated fragment WGSL source code.
     */
    get shaderSource(): string {
        return this.#shaderSource;
    }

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
    setUniform(name: string, value: ShaderUniformValue): void {
        if (this.redGPUContext?.destroyed || !this.gpuRenderInfo) return;
        const {fragmentUniformInfo, fragmentUniformBuffer} = this.gpuRenderInfo;
        if (!fragmentUniformInfo || !fragmentUniformBuffer) return;
        const memberInfo = fragmentUniformInfo.members?.[name];
        if (!memberInfo) return;

        this.#uniformValues.set(name, value);

        if (name === 'opacity' && typeof value === 'number') {
            this.opacity = value;
            return;
        }

        if (typeof value === 'number') {
            if (memberInfo.View === Uint32Array) {
                this.#u32_1[0] = value;
                fragmentUniformBuffer.writeOnlyBuffer(memberInfo, this.#u32_1);
            } else if (memberInfo.View === Int32Array) {
                this.#i32_1[0] = value;
                fragmentUniformBuffer.writeOnlyBuffer(memberInfo, this.#i32_1);
            } else {
                this.#f32_1[0] = value;
                fragmentUniformBuffer.writeOnlyBuffer(memberInfo, this.#f32_1);
            }
            return;
        }

        if (value instanceof ColorRGBA) {
            const rgba = value.rgbaNormalLinear;
            this.#f32_4[0] = rgba[0];
            this.#f32_4[1] = rgba[1];
            this.#f32_4[2] = rgba[2];
            this.#f32_4[3] = rgba[3];
            fragmentUniformBuffer.writeOnlyBuffer(memberInfo, this.#f32_4);
            return;
        }

        if (value instanceof ColorRGB) {
            const rgb = value.rgbNormalLinear;
            this.#f32_3[0] = rgb[0];
            this.#f32_3[1] = rgb[1];
            this.#f32_3[2] = rgb[2];
            fragmentUniformBuffer.writeOnlyBuffer(memberInfo, this.#f32_3);
            return;
        }

        if (ArrayBuffer.isView(value)) {
            fragmentUniformBuffer.writeOnlyBuffer(memberInfo, value);
            return;
        }

        if (Array.isArray(value)) {
            const len = value.length;
            let buf: Float32Array;
            if (len === 1) buf = this.#f32_1;
            else if (len === 2) buf = this.#f32_2;
            else if (len === 3) buf = this.#f32_3;
            else if (len === 4) buf = this.#f32_4;
            else if (len === 16) buf = this.#f32_16;
            else {
                fragmentUniformBuffer.writeOnlyBuffer(memberInfo, value);
                return;
            }
            for (let i = 0; i < len; i++) {
                buf[i] = value[i];
            }
            fragmentUniformBuffer.writeOnlyBuffer(memberInfo, buf);
        }
    }

    /**
     * [KO] 설정된 커스텀 유니폼의 마지막 값을 반환합니다.
     * [EN] Returns the last set value of a custom uniform.
     *
     * @param name -
     * [KO] 조회할 WGSL `Uniforms` 구조체의 멤버 이름
     * [EN] Member name in the WGSL `Uniforms` struct to query
     * @returns
     * [KO] 저장된 유니폼 값 또는 미설정 시 `undefined`
     * [EN] Stored uniform value, or `undefined` if not set
     */
    getUniform(name: string): ShaderUniformValue | undefined {
        return this.#uniformValues.get(name);
    }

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
    setTexture(name: string, texture: ShaderTextureSource): void {
        if (this.redGPUContext?.destroyed || !this.gpuRenderInfo) return;
        const target: object = this;
        const prevTexture = Reflect.get(target, name);
        if (prevTexture === texture) return;
        Reflect.set(target, name, texture);
        this.updateTexture(prevTexture, texture);
    }

    /**
     * [KO] 커스텀 텍스처 슬롯에 바인딩된 텍스처를 반환합니다.
     * [EN] Returns the texture bound to a custom texture slot.
     *
     * @param name -
     * [KO] 조회할 WGSL `@group(2)` 텍스처 변수 이름
     * [EN] WGSL `@group(2)` texture variable name to query
     * @returns
     * [KO] 바인딩된 텍스처 인스턴스 또는 `null`
     * [EN] Bound texture instance, or `null`
     */
    getTexture(name: string): ShaderTextureSource {
        const target: object = this;
        return Reflect.get(target, name) ?? null;
    }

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
    setSampler(name: string, sampler: Sampler | null): void {
        if (this.redGPUContext?.destroyed || !this.gpuRenderInfo) return;
        const target: object = this;
        const prevSampler = Reflect.get(target, name);
        if (prevSampler === sampler) return;
        Reflect.set(target, name, sampler);
        this.updateSampler(prevSampler, sampler);
    }

    /**
     * [KO] 커스텀 샘플러 슬롯에 바인딩된 샘플러를 반환합니다.
     * [EN] Returns the sampler bound to a custom sampler slot.
     *
     * @param name -
     * [KO] 조회할 WGSL `@group(2)` 샘플러 변수 이름
     * [EN] WGSL `@group(2)` sampler variable name to query
     * @returns
     * [KO] 바인딩된 `Sampler` 인스턴스 또는 `null`
     * [EN] Bound `Sampler` instance, or `null`
     */
    getSampler(name: string): Sampler | null {
        const target: object = this;
        return Reflect.get(target, name) ?? null;
    }

    /**
     * [KO] 현재 컴파일된 프래그먼트 `GPUShaderModule`의 WebGPU 컴파일 진단 정보(`GPUCompilationInfo`)를 비동기로 반환합니다.
     * [EN] Asynchronously returns the WebGPU compilation diagnostics (`GPUCompilationInfo`) of the currently compiled fragment `GPUShaderModule`.
     *
     * @returns
     * [KO] `GPUCompilationInfo` 객체 또는 모듈이 없거나 파기된 경우 `null`
     * [EN] `GPUCompilationInfo` object, or `null` if the module is unavailable or destroyed
     */
    async getCompilationInfo(): Promise<GPUCompilationInfo | null> {
        if (this.redGPUContext?.destroyed) return null;
        const shaderModule = this.gpuRenderInfo?.fragmentShaderModule;
        if (!shaderModule || typeof shaderModule.getCompilationInfo !== 'function') return null;
        return await shaderModule.getCompilationInfo();
    }

    /**
     * [KO] `#redgpu_include` 및 조건부 바리안트 전처리가 완료되어 실제 GPU에 전달되는 최종 프래그먼트 WGSL 소스를 반환합니다.
     * [EN] Returns the final preprocessed fragment WGSL source (with `#redgpu_include` and conditional variants resolved) passed to the GPU.
     *
     * [KO] `getCompilationInfo()`의 에러/경고 라인 번호(`lineNum`)와 1:1로 대응합니다.
     * [EN] Maps 1:1 with error/warning line numbers (`lineNum`) from `getCompilationInfo()`.
     *
     * @returns
     * [KO] 전처리된 WGSL 문자열 또는 사용할 수 없는 경우 `null`
     * [EN] Preprocessed WGSL string, or `null` if unavailable
     */
    getPreprocessedFragmentSource(): string | null {
        if (this.redGPUContext?.destroyed || !this.gpuRenderInfo) return null;
        const {fragmentShaderSourceVariant, fragmentShaderVariantConditionalBlocks} = this.gpuRenderInfo;
        if (!fragmentShaderSourceVariant) return null;
        try {
            let variantKey = 'none';
            if (fragmentShaderVariantConditionalBlocks?.length) {
                const activeFeatures: string[] = [];
                for (let i = 0; i < fragmentShaderVariantConditionalBlocks.length; i++) {
                    const uniformName = fragmentShaderVariantConditionalBlocks[i];
                    if (Reflect.get(this, uniformName)) activeFeatures.push(uniformName);
                }
                if (activeFeatures.length > 0) {
                    variantKey = activeFeatures.sort().join('+');
                }
            }
            return fragmentShaderSourceVariant.getVariant(variantKey) ?? null;
        } catch {
            return null;
        }
    }

    /**
     * [KO] 머티리얼과 내부 리스너·유니폼 버퍼를 파기합니다.
     * [EN] Destroys the material and releases its listeners and uniform buffer.
     */
    destroy(): void {
        this.#uniformValues.clear();
        super.destroy();
    }
}

Object.freeze(ShaderMaterial);
export default ShaderMaterial;
