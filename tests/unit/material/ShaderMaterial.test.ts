import {describe, expect, it} from 'vitest';
import ColorRGB from '../../../src/color/ColorRGB';
import ColorRGBA from '../../../src/color/ColorRGBA';
import {
    buildFragmentShaderSource,
    hashWGSL,
    inferWGSLType
} from '../../../src/material/shaderMaterial/shaderMaterialBuilder';

describe('ShaderMaterial builder & hashing', () => {
    it('computes deterministic FNV-1a hashes and separates distinct shaders', () => {
        const a = hashWGSL('return vec4<f32>(1.0, 0.0, 0.0, 1.0);');
        const b = hashWGSL('return vec4<f32>(1.0, 0.0, 0.0, 1.0);');
        const c = hashWGSL('return vec4<f32>(0.0, 1.0, 0.0, 1.0);');
        expect(a).toBe(b);
        expect(a).not.toBe(c);
    });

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
});
