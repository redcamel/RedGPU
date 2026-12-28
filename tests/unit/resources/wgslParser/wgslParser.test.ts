import {describe, expect, it, vi} from 'vitest';
import WGSLParser from '../../../../src/resources/wgslParser/WGSLParser';

vi.mock('wgsl_reflect', async () => {
    const esmEntry = 'wgsl_reflect/wgsl_reflect.module.js';
    return await import(/* @vite-ignore */ esmEntry);
});

describe('WGSLParser & ShaderVariantGenerator (Phase 6 Type Hardening)', () => {
    it('parses uniforms, nested structs, struct arrays, storage buffers, and entries with typed offsets', () => {
        const parser = new WGSLParser();
        const wgsl = `
            struct Nested {
                color: vec4<f32>,
                intensity: f32,
            };
            struct Item {
                matrix: mat4x4<f32>,
                factor: f32,
            };
            struct Uniforms {
                nested: Nested,
                items: array<Item, 2>,
                time: f32,
            };
            struct StorageEntry {
                pos: vec4<f32>,
            };

            @group(0) @binding(0) var<uniform> uniforms: Uniforms;
            @group(0) @binding(1) var<storage, read> entries: array<StorageEntry>;

            @vertex
            fn mainVertex() -> @builtin(position) vec4<f32> {
                let _t = uniforms.time;
                let _p = entries[0].pos;
                return _p + vec4<f32>(_t, 0.0, 0.0, 0.0);
            }

            @fragment
            fn mainFragment() -> @location(0) vec4<f32> {
                return uniforms.nested.color;
            }
        `;

        const parsed = parser.parse('TEST_STRUCT_AND_STORAGE', wgsl);

        expect(parsed.vertexEntries).toEqual(['mainVertex']);
        expect(parsed.fragmentEntries).toEqual(['mainFragment']);
        expect(parsed.computeEntries).toEqual([]);

        const uniformInfo = parsed.uniforms.uniforms;
        expect(uniformInfo.group).toBe(0);
        expect(uniformInfo.binding).toBe(0);
        expect(uniformInfo.members.nested.members.color.uniformOffset).toBe(0);
        expect(uniformInfo.members.nested.members.color.View).toBe(Float32Array);
        expect(uniformInfo.members.nested.members.intensity.uniformOffset).toBe(16);
        expect(uniformInfo.members.items.memberList).toHaveLength(2);
        expect(uniformInfo.members.items.memberList?.[0].matrix.uniformOffset).toBe(32);
        expect(uniformInfo.members.items.memberList?.[1].matrix.uniformOffset).toBeGreaterThan(32);

        const storageInfo = parsed.storage.entries;
        expect(storageInfo.group).toBe(0);
        expect(storageInfo.binding).toBe(1);
        expect(storageInfo.access).toBe('read');
        expect('acccess' in storageInfo).toBe(false);
        expect(storageInfo.type.format?.members?.pos.uniformOffset).toBe(0);
        expect(storageInfo.type.format?.members?.pos.View).toBe(Float32Array);

        parser.destroy();
    });

    it('tracks conditional variant textures and samplers via ShaderVariantGenerator', () => {
        const parser = new WGSLParser();
        const wgsl = `
            @group(1) @binding(0) var baseSampler: sampler;
            @group(1) @binding(1) var baseTexture: texture_2d<f32>;

            #redgpu_if useNormalTexture
            @group(1) @binding(2) var normalSampler: sampler;
            @group(1) @binding(3) var normalTexture: texture_2d<f32>;
            #redgpu_endIf

            @fragment
            fn main() -> @location(0) vec4<f32> {
                let c = textureSample(baseTexture, baseSampler, vec2<f32>(0.5, 0.5));
                #redgpu_if useNormalTexture
                let n = textureSample(normalTexture, normalSampler, vec2<f32>(0.5, 0.5));
                return c + n;
                #redgpu_else
                return c;
                #redgpu_endIf
            }
        `;

        const parsed = parser.parse('TEST_VARIANTS', wgsl);
        const variant = parsed.shaderSourceVariant;

        expect(parsed.conditionalBlocks).toEqual(['useNormalTexture']);
        expect(variant.getVariantTextures('none').map(t => t.name)).toEqual(['baseTexture']);
        expect(variant.getVariantSamplers('none').map(s => s.name)).toEqual(['baseSampler']);
        expect(variant.getVariantTextures('useNormalTexture').map(t => t.name)).toEqual(['baseTexture', 'normalTexture']);
        expect(variant.getVariantSamplers('useNormalTexture').map(s => s.name)).toEqual(['baseSampler', 'normalSampler']);
        expect(parsed.textures.map(t => t.name)).toEqual(['baseTexture', 'normalTexture']);
        expect(parsed.samplers.map(s => s.name)).toEqual(['baseSampler', 'normalSampler']);

        parser.destroy();
        expect(variant.getCachedVariants()).toEqual([]);
    });

    it('resolves #redgpu_include from registered extension libraries', () => {
        WGSLParser.registerLibrary('testPhase6Lib', {
            helper: `fn helperGain(v: f32) -> f32 { return v * 2.0; }`
        });

        const parser = new WGSLParser();
        const wgsl = `
            #redgpu_include testPhase6Lib.helper;
            @fragment
            fn main() -> @location(0) vec4<f32> {
                return vec4<f32>(helperGain(0.5), 0.0, 0.0, 1.0);
            }
        `;

        const parsed = parser.parse('TEST_EXTENSION_LIB', wgsl);
        expect(parsed.defaultSource).toContain('fn helperGain');
        expect(parsed.fragmentEntries).toEqual(['main']);

        parser.destroy();
    });
});
