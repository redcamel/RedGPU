import ColorRGB from "../../color/ColorRGB";
import ColorRGBA from "../../color/ColorRGBA";
import {Texture2DSource} from "../../defineProperty/funcs/texture/defineTexture";
import Sampler from "../../resources/sampler/Sampler";
import CubeTexture from "../../resources/texture/CubeTexture";
import consoleAndThrowError from "../../utils/consoleAndThrowError";

/**
 * [KO] `ShaderMaterial` 커스텀 유니폼에 전달할 수 있는 값 타입입니다.
 * [EN] Value types accepted by `ShaderMaterial` custom uniforms.
 * @category Material
 */
export type ShaderUniformValue =
    | number
    | number[]
    | Float32Array
    | Uint32Array
    | Int32Array
    | ColorRGB
    | ColorRGBA;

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
 *
 * @param source -
 * [KO] 해시를 계산할 WGSL 소스 문자열
 * [EN] WGSL source string to hash
 * @returns
 * [KO] 36진수 인코딩된 32비트 FNV-1a 해시 문자열
 * [EN] Base-36 encoded 32-bit FNV-1a hash string
 * @category Material
 */
export function hashWGSL(source: string): string {
    let hash = 0x811c9dc5;
    for (let i = 0, len = source.length; i < len; i++) {
        hash ^= source.charCodeAt(i);
        hash = Math.imul(hash, 0x01000193);
    }
    return (hash >>> 0).toString(36);
}

/**
 * [KO] JavaScript 초기값으로부터 WGSL 유니폼 멤버 타입 문자열을 추론합니다.
 * [EN] Infers a WGSL uniform member type string from a JavaScript initial value.
 *
 * @param value -
 * [KO] 타입을 추론할 유니폼 초기값
 * [EN] Initial uniform value to infer the WGSL type from
 * @returns
 * [KO] 추론된 WGSL 타입 문자열 (예: `'f32'`, `'vec4<f32>'`, `'mat4x4<f32>'`)
 * [EN] Inferred WGSL type string (e.g., `'f32'`, `'vec4<f32>'`, `'mat4x4<f32>'`)
 * @category Material
 */
export function inferWGSLType(value: ShaderUniformValue): string {
    if (typeof value === 'number') return 'f32';
    if (value instanceof ColorRGBA) return 'vec4<f32>';
    if (value instanceof ColorRGB) return 'vec3<f32>';
    if (value instanceof Uint32Array) {
        if (value.length === 1) return 'u32';
        if (value.length === 2) return 'vec2<u32>';
        if (value.length === 3) return 'vec3<u32>';
        if (value.length === 4) return 'vec4<u32>';
    }
    if (value instanceof Int32Array) {
        if (value.length === 1) return 'i32';
        if (value.length === 2) return 'vec2<i32>';
        if (value.length === 3) return 'vec3<i32>';
        if (value.length === 4) return 'vec4<i32>';
    }
    if (Array.isArray(value) || value instanceof Float32Array) {
        if (value.length === 1) return 'f32';
        if (value.length === 2) return 'vec2<f32>';
        if (value.length === 3) return 'vec3<f32>';
        if (value.length === 4) return 'vec4<f32>';
        if (value.length === 16) return 'mat4x4<f32>';
    }
    consoleAndThrowError(`ShaderMaterial: Unsupported uniform value type/length.`);
    return 'f32';
}

/**
 * [KO] `ShaderMaterialOptions`로부터 최종 프래그먼트 WGSL 소스를 생성합니다.
 * [EN] Builds the final fragment WGSL source string from `ShaderMaterialOptions`.
 *
 * @param options -
 * [KO] `ShaderMaterial` 구성 옵션 객체
 * [EN] `ShaderMaterial` configuration options object
 * @returns
 * [KO] 전처리 지시문과 바인딩 선언이 포함된 최종 프래그먼트 WGSL 소스 문자열
 * [EN] Final fragment WGSL source string including preprocessor directives and binding declarations
 * @category Material
 */
export function buildFragmentShaderSource(options: ShaderMaterialOptions): string {
    if (!options || (typeof options.fragmentShader !== 'string' && typeof options.fragmentBody !== 'string')) {
        consoleAndThrowError('ShaderMaterial: Either `fragmentBody` or `fragmentShader` must be provided.');
    }
    if (options.fragmentShader && options.fragmentBody) {
        consoleAndThrowError('ShaderMaterial: Provide either `fragmentBody` or `fragmentShader`, not both.');
    }
    if (options.fragmentShader) {
        const trimmed = options.fragmentShader.trim();
        if (!trimmed) {
            consoleAndThrowError('ShaderMaterial: `fragmentShader` cannot be empty.');
        }
        return trimmed;
    }

    const body = options.fragmentBody ? options.fragmentBody.trim() : '';
    if (!body) {
        consoleAndThrowError('ShaderMaterial: `fragmentBody` cannot be empty.');
    }

    const declarations: string[] = [];
    let bindingIndex = 0;

    const uniformEntries = options.uniforms ? Object.entries(options.uniforms) : [];
    const hasCustomOpacity = uniformEntries.some(([key]) => key === 'opacity');
    const fields = uniformEntries.map(([key, val]) => `    ${key}: ${inferWGSLType(val)},`);
    if (!hasCustomOpacity) {
        fields.push('    opacity: f32,');
    }
    declarations.push(
        `struct Uniforms {\n${fields.join('\n')}\n};\n@group(2) @binding(${bindingIndex++}) var<uniform> uniforms: Uniforms;`
    );

    const declaredSamplers = new Set<string>();
    const samplerKeys = options.samplers ? Object.keys(options.samplers) : [];
    for (let i = 0; i < samplerKeys.length; i++) {
        const name = samplerKeys[i];
        declaredSamplers.add(name);
        declarations.push(`@group(2) @binding(${bindingIndex++}) var ${name}: sampler;`);
    }

    const textureEntries = options.textures ? Object.entries(options.textures) : [];
    for (let i = 0; i < textureEntries.length; i++) {
        const [name, tex] = textureEntries[i];
        const autoSamplerName = `${name}Sampler`;
        if (!declaredSamplers.has(autoSamplerName) && samplerKeys.length === 0) {
            declaredSamplers.add(autoSamplerName);
            declarations.push(`@group(2) @binding(${bindingIndex++}) var ${autoSamplerName}: sampler;`);
        }
        const isCube = tex instanceof CubeTexture;
        const wgslTexType = isCube ? 'texture_cube<f32>' : 'texture_2d<f32>';
        declarations.push(`@group(2) @binding(${bindingIndex++}) var ${name}: ${wgslTexType};`);
    }

    const helpersBlock = options.helpers ? `\n${options.helpers.trim()}\n` : '';

    return `#redgpu_include SYSTEM_UNIFORM
#redgpu_include entryPoint.mesh.entryPointPickingFragment
#redgpu_include systemStruct.OutputFragment
#redgpu_include math.getMotionVector

${declarations.join('\n')}

struct InputData {
    @builtin(position) position: vec4<f32>,
    @location(0) vertexPosition: vec3<f32>,
    @location(1) vertexNormal: vec3<f32>,
    @location(2) uv: vec2<f32>,
    @location(7) currentClipPos: vec4<f32>,
    @location(8) prevClipPos: vec4<f32>,
    @location(9) @interpolate(flat) globalFragmentSlotIndex: u32,
    @location(11) combinedOpacity: f32,
    @location(15) @interpolate(flat) pickingId: vec4<f32>,
};
${helpersBlock}
fn redgpuUserFragment(inputData: InputData) -> vec4<f32> {
${body}
}

@fragment
fn main(inputData: InputData) -> OutputFragment {
    var output: OutputFragment;
    let userColor = redgpuUserFragment(inputData);
    let finalAlpha = userColor.a * uniforms.opacity * inputData.combinedOpacity;
    output.color = vec4<f32>(userColor.rgb, finalAlpha);
    output.gBufferNormal = vec4<f32>(normalize(inputData.vertexNormal) * 0.5 + 0.5, 1.0);
    output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);
    return output;
};`;
}
