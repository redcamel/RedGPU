import {describe, expect, it} from 'vitest';
import defineTexture, {Texture2DSource} from '../../../src/defineProperty/funcs/texture/defineTexture';

describe('DefineGPUProperty.defineTexture', () => {
    // 텍스처 할당 및 null 해제 시 슬롯 값, use 플래그, updateTexture 이전/신규 인자 동기화 검증
    it('binds texture slots and clears slot and useTexture flag when assigned null', () => {
        class DummyMaterial {
            declare diffuseTexture: Texture2DSource | null;
            useDiffuseTexture: boolean = false;
            updatedPairs: Array<[Texture2DSource | null | undefined, Texture2DSource | null]> = [];
            redGPUContext: Record<string, unknown> = {};
            gpuRenderInfo = {
                fragmentUniformInfo: {members: {}},
                fragmentUniformBuffer: null as any,
            };

            updateTexture(prev: Texture2DSource | null | undefined, next: Texture2DSource | null) {
                this.updatedPairs.push([prev, next]);
            }
        }

        defineTexture(DummyMaterial, [{key: 'diffuseTexture'}]);
        const material = new DummyMaterial();
        const mockTexture = {name: 'albedo'} as unknown as Texture2DSource;

        material.diffuseTexture = mockTexture;
        expect(material.diffuseTexture).toBe(mockTexture);
        expect(material.useDiffuseTexture).toBe(true);

        // null 할당 시 슬롯 해제 및 useDiffuseTexture=false 전환 검증
        material.diffuseTexture = null;
        expect(material.diffuseTexture).toBeNull();
        expect(material.useDiffuseTexture).toBe(false);
        expect(material.updatedPairs).toEqual([
            [undefined, mockTexture],
            [mockTexture, null],
        ]);
    });
});
