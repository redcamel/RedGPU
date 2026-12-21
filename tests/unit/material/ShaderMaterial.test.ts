import {describe, expect, it, vi} from 'vitest';
import ColorRGB from '../../../src/color/ColorRGB';
import ColorRGBA from '../../../src/color/ColorRGBA';
import ShaderMaterial from '../../../src/material/shaderMaterial/ShaderMaterial';
import {
    buildFragmentShaderSource,
    hashWGSL,
    inferWGSLType
} from '../../../src/material/shaderMaterial/shaderMaterialBuilder';

vi.hoisted(() => {
    const g = globalThis as any;
    g.GPUColorWrite ??= {RED: 1, GREEN: 2, BLUE: 4, ALPHA: 8, ALL: 15};
    g.GPUShaderStage ??= {VERTEX: 1, FRAGMENT: 2, COMPUTE: 4};
});

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

describe('ShaderMaterial builder, hashing & diagnostics API', () => {
    // 동일 셰이더 소스에 대한 결정론적 FNV-1a 해시 및 상이한 소스 구분 검증
    it('computes deterministic FNV-1a hashes and separates distinct shaders', () => {
        const a = hashWGSL('return vec4<f32>(1.0, 0.0, 0.0, 1.0);');
        const b = hashWGSL('return vec4<f32>(1.0, 0.0, 0.0, 1.0);');
        const c = hashWGSL('return vec4<f32>(0.0, 1.0, 0.0, 1.0);');
        expect(a).toBe(b);
        expect(a).not.toBe(c);
    });

    // 수치, 배열, TypedArray, Color 객체로부터 WGSL 유니폼 타입 추론 검증
    it('infers WGSL uniform types from numbers, arrays, TypedArrays, and Color objects', () => {
        expect(inferWGSLType(1.0)).toBe('f32');
        expect(inferWGSLType([1, 2])).toBe('vec2<f32>');
        expect(inferWGSLType([1, 2, 3])).toBe('vec3<f32>');
        expect(inferWGSLType([1, 2, 3, 4])).toBe('vec4<f32>');
        expect(inferWGSLType(new Float32Array(16))).toBe('mat4x4<f32>');
        expect(inferWGSLType(new Uint32Array([1]))).toBe('u32');
        expect(inferWGSLType(new Int32Array([1, 2]))).toBe('vec2<i32>');
        expect(inferWGSLType(new ColorRGB(255, 0, 0))).toBe('vec3<f32>');
        expect(inferWGSLType(new ColorRGBA(255, 0, 0, 1))).toBe('vec4<f32>');
    });

    // fragmentBody 모드에서 RedGPU 공용 include, 유니폼, 텍스처, 모션 벡터, 피킹 래핑 검증
    it('wraps fragmentBody with RedGPU includes, Uniforms struct, textures/samplers, TAA motion vectors, and picking', () => {
        const wgsl = buildFragmentShaderSource({
            uniforms: {
                uTime: 0,
                uColor: [0.1, 0.8, 1.0, 1.0],
            },
            textures: {
                uNoise: null,
            },
            helpers: `fn pulse(t: f32) -> f32 { return sin(t) * 0.5 + 0.5; }`,
            fragmentBody: `return vec4<f32>(uniforms.uColor.rgb * pulse(uniforms.uTime), 1.0);`
        });

        expect(wgsl).toContain('#redgpu_include SYSTEM_UNIFORM');
        expect(wgsl).toContain('#redgpu_include entryPoint.mesh.entryPointPickingFragment');
        expect(wgsl).toContain('#redgpu_include systemStruct.OutputFragment');
        expect(wgsl).toContain('#redgpu_include math.getMotionVector');
        expect(wgsl).toContain('struct Uniforms');
        expect(wgsl).toContain('uTime: f32,');
        expect(wgsl).toContain('uColor: vec4<f32>,');
        expect(wgsl).toContain('@group(2) @binding(0) var<uniform> uniforms: Uniforms;');
        expect(wgsl).toContain('@group(2) @binding(1) var uNoiseSampler: sampler;');
        expect(wgsl).toContain('@group(2) @binding(2) var uNoise: texture_2d<f32>;');
        expect(wgsl).toContain('fn pulse(t: f32)');
        expect(wgsl).toContain('output.gBufferMotionVector = getMotionVector(inputData.currentClipPos, inputData.prevClipPos);');
    });

    // fragmentShader 전체 커스텀 모드 패스스루 및 잘못된 옵션 조합 예외 발생 검증
    it('passes fragmentShader directly in full custom mode and rejects invalid option combinations', () => {
        const raw = `@fragment fn main() -> @location(0) vec4<f32> { return vec4<f32>(1.0); }`;
        expect(buildFragmentShaderSource({fragmentShader: raw})).toBe(raw);

        expect(() => buildFragmentShaderSource({})).toThrow();
        expect(() => buildFragmentShaderSource({fragmentBody: '   '})).toThrow();
        expect(() => buildFragmentShaderSource({
            fragmentBody: 'return vec4<f32>(1.0);',
            fragmentShader: raw
        })).toThrow();
    });

    // getCompilationInfo 및 getPreprocessedFragmentSource 진단 API와 컨텍스트 파기 가드 검증
    it('returns compilation info and active preprocessed WGSL source and returns null when destroyed', async () => {
        const mockCompilationInfo = {messages: [{type: 'warning', lineNum: 12, message: 'test'}]};
        const getCompilationInfo = vi.fn(async () => mockCompilationInfo);
        const getVariant = vi.fn((key: string) => `// variant:${key}\n@fragment fn main() {}`);

        const fakeShaderMaterial = Object.create(ShaderMaterial.prototype);
        Object.defineProperty(fakeShaderMaterial, 'redGPUContext', {
            value: {destroyed: false},
            configurable: true,
        });
        fakeShaderMaterial.useMapB = true;
        fakeShaderMaterial.useMapA = true;
        fakeShaderMaterial.gpuRenderInfo = {
            fragmentShaderModule: {getCompilationInfo},
            fragmentShaderSourceVariant: {getVariant},
            fragmentShaderVariantConditionalBlocks: ['useMapB', 'useMapA'],
        };

        const info = await fakeShaderMaterial.getCompilationInfo();
        expect(info).toBe(mockCompilationInfo);
        expect(getCompilationInfo).toHaveBeenCalledTimes(1);

        // 활성 조건부 블록이 알파벳순으로 정렬된 바리안트 키로 조회되는지 확인
        const source = fakeShaderMaterial.getPreprocessedFragmentSource();
        expect(getVariant).toHaveBeenCalledWith('useMapA+useMapB');
        expect(source).toContain('// variant:useMapA+useMapB');

        // 컨텍스트 파기 후 안전하게 null 반환 확인
        Object.defineProperty(fakeShaderMaterial, 'redGPUContext', {
            value: {destroyed: true},
            configurable: true,
        });
        expect(await fakeShaderMaterial.getCompilationInfo()).toBeNull();
        expect(fakeShaderMaterial.getPreprocessedFragmentSource()).toBeNull();
    });
});
