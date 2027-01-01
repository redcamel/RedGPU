import {describe, expect, it, vi} from 'vitest';
import ABaseMaterial from '../../../src/material/core/ABaseMaterial';
import BitmapMaterial from '../../../src/material/bitmapMaterial/BitmapMaterial';
import PhongMaterial from '../../../src/material/phongMaterial/PhongMaterial';
import WGSLParser from '../../../src/resources/wgslParser/WGSLParser';
import globalFragmentStructBuiltInWgsl
    from '../../../src/systemCodeManager/shader/systemStruct/globalStruct/globalFragmentStructBuiltIn.wgsl';
import globalFragmentStructPBRWgsl
    from '../../../src/systemCodeManager/shader/systemStruct/globalStruct/globalFragmentStructPBR.wgsl';
import bitmapFragmentWgsl from '../../../src/material/bitmapMaterial/fragment.wgsl';
import phongFragmentWgsl from '../../../src/material/phongMaterial/fragment.wgsl';
import pbrFragmentWgsl from '../../../src/material/pbrMaterial/fragment.wgsl';
import meshPickingVertexWgsl from '../../../src/systemCodeManager/shader/entryPoint/mesh/entryPointPickingVertex.wgsl';
import billboardPickingVertexWgsl
    from '../../../src/systemCodeManager/shader/entryPoint/billboard/entryPointPickingVertex.wgsl';
import spriteSheet2DVertexWgsl
    from '../../../src/display/sprites/spriteSheets/spriteSheet2D/shader/spriteSheet2DVertex.wgsl';
import spriteSheet3DVertexWgsl
    from '../../../src/display/sprites/spriteSheets/spriteSheet3D/shader/spriteSheet3DVertex.wgsl';
import meshVertexPbrWgsl from '../../../src/display/mesh/shader/meshVertexPbr.wgsl';
import meshVertexPbrSkinWgsl from '../../../src/display/mesh/shader/meshVertexPbrSkin.wgsl';
import textField2DVertexWgsl from '../../../src/display/textFields/textField2D/shader/textField2DVertex.wgsl';

vi.mock('wgsl_reflect', async () => {
    const esmEntry = 'wgsl_reflect/wgsl_reflect.module.js';
    return await import(/* @vite-ignore */ esmEntry);
});

const stripLineComments = (wgsl: string) => wgsl.replace(/\/\/[^\n]*/g, '');

describe('Phase 24-2: pickingAlphaCutoff', () => {
    it('defines pickingAlphaCutoff on ABaseMaterial prototype with default 0 and [0, 1] validation', () => {
        const mockInstance = Object.create(ABaseMaterial.prototype) as {
            pickingAlphaCutoff: number;
        };
        Object.defineProperty(mockInstance, 'redGPUContext', {value: undefined});

        expect(mockInstance.pickingAlphaCutoff).toBe(0);

        mockInstance.pickingAlphaCutoff = 0.01;
        expect(mockInstance.pickingAlphaCutoff).toBe(0.01);

        mockInstance.pickingAlphaCutoff = 0.5;
        expect(mockInstance.pickingAlphaCutoff).toBe(0.5);

        mockInstance.pickingAlphaCutoff = 1;
        expect(mockInstance.pickingAlphaCutoff).toBe(1);

        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {
        });
        mockInstance.pickingAlphaCutoff = 1.5;
        expect(mockInstance.pickingAlphaCutoff).toBe(1);
        expect(warnSpy).toHaveBeenCalled();
        warnSpy.mockRestore();

        expect(() => {
            mockInstance.pickingAlphaCutoff = -0.1;
        }).toThrow();

        expect(() => {
            mockInstance.pickingAlphaCutoff = Number.NaN;
        }).toThrow();
    });

    it('packs pickingAlphaCutoff into existing 4B padding slots of BuiltIn and PBR global fragment SSBOs (VRAM +0 B)', () => {
        const parser = new WGSLParser();
        const wgsl = `
            ${stripLineComments(globalFragmentStructBuiltInWgsl)}
            ${stripLineComments(globalFragmentStructPBRWgsl)}
            @group(0) @binding(18) var<storage> globalFragmentSSBO_PBR: array<GlobalFragmentStructPBR>;
            @group(0) @binding(19) var<storage> globalFragmentSSBO_BuiltIn: array<GlobalFragmentStructBuiltIn>;
            @fragment
            fn main() -> @location(0) vec4<f32> {
                let a = globalFragmentSSBO_BuiltIn[0].pickingAlphaCutoff;
                let b = globalFragmentSSBO_PBR[0].pickingAlphaCutoff;
                return vec4<f32>(a, b, 0.0, 1.0);
            }
        `;
        const parsed = parser.parse('TEST_GLOBAL_FRAGMENT_STRUCTS', wgsl);

        const builtInMembers = parsed.storage.globalFragmentSSBO_BuiltIn.type.format?.members;
        expect(builtInMembers).toBeDefined();
        expect(builtInMembers?.pickingAlphaCutoff?.uniformOffset).toBe(12);
        expect(builtInMembers?.tint?.uniformOffset).toBe(16);
        expect(builtInMembers?.cutOff?.uniformOffset).toBe(104);
        expect(parsed.storage.globalFragmentSSBO_BuiltIn.type.format?.size).toBe(112);

        const pbrMembers = parsed.storage.globalFragmentSSBO_PBR.type.format?.members;
        expect(pbrMembers).toBeDefined();
        expect(pbrMembers?.pickingAlphaCutoff?.uniformOffset).toBe(36);
        expect(pbrMembers?.tint?.uniformOffset).toBe(48);
    });

    it('passes globalFragmentSlotIndex in all 7 picking vertex entry points and uv1 in PBR picking vertices', () => {
        const shaders = [
            meshPickingVertexWgsl,
            billboardPickingVertexWgsl,
            spriteSheet2DVertexWgsl,
            spriteSheet3DVertexWgsl,
            meshVertexPbrWgsl,
            meshVertexPbrSkinWgsl,
            textField2DVertexWgsl
        ];
        for (const src of shaders) {
            const pickingIdx = src.indexOf('fn entryPointPickingVertex');
            expect(pickingIdx).toBeGreaterThanOrEqual(0);
            const pickingBody = src.slice(pickingIdx);
            expect(pickingBody).toContain('output.globalFragmentSlotIndex = globalVertexData.globalFragmentSlotIndex;');
        }

        for (const pbrSrc of [meshVertexPbrWgsl, meshVertexPbrSkinWgsl]) {
            const pickingBody = pbrSrc.slice(pbrSrc.indexOf('fn entryPointPickingVertex'));
            expect(pickingBody).toContain('output.uv = inputData.uv;');
            expect(pickingBody).toContain('output.uv1 = inputData.uv1;');
        }
    });

    it('includes pickingAlphaCutoff cutout logic in BitmapMaterial, PhongMaterial, and PBRMaterial picking fragments', () => {
        expect(bitmapFragmentWgsl).toContain('fn entryPointPickingFragment');
        expect(bitmapFragmentWgsl).toContain('pickingAlphaCutoff');

        expect(phongFragmentWgsl).toContain('fn entryPointPickingFragment');
        expect(phongFragmentWgsl).toContain('pickingAlphaCutoff');

        expect(pbrFragmentWgsl).toContain('fn entryPointPickingFragment');
        expect(pbrFragmentWgsl).toContain('pickingAlphaCutoff');
        expect(pbrFragmentWgsl).toContain('effectivePickingCutoff');
    });

    it('defines cutOff on BitmapMaterial and PhongMaterial prototypes with default 0 and [0, 1] validation', () => {
        for (const Proto of [BitmapMaterial.prototype, PhongMaterial.prototype]) {
            const mockMat = Object.create(Proto) as { cutOff: number };
            Object.defineProperty(mockMat, 'redGPUContext', {value: undefined});

            expect(mockMat.cutOff).toBe(0);
            mockMat.cutOff = 0.5;
            expect(mockMat.cutOff).toBe(0.5);
            mockMat.cutOff = 0.8;
            expect(mockMat.cutOff).toBe(0.8);

            expect(() => {
                mockMat.cutOff = -0.1;
            }).toThrow();
        }

        expect(bitmapFragmentWgsl).toContain('globalFragmentData.cutOff');
        expect(phongFragmentWgsl).toContain('globalFragmentData.cutOff');
    });
});
