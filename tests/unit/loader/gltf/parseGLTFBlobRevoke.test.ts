// parseGLTF 조기 종료(Abort·Destroyed·예외) 및 미참조 이미지의 GLB blob URL 누수 방지 단위 테스트
import {afterEach, describe, expect, it, vi} from 'vitest';
import {GLTF} from '../../../../src/loader/gltf/GLTF';
import type GLTFLoader from '../../../../src/loader/gltf/GLTFLoader';
import parseGLTF from '../../../../src/loader/gltf/parsers/parseGLTF';

vi.mock('wgsl_reflect', () => ({
    WgslReflect: class {
    }
}));

const createMockLoader = (destroyed: boolean = false): GLTFLoader => ({
    redGPUContext: {destroyed}
} as unknown as GLTFLoader);

describe('parseGLTF — GLB image blob URL revocation guard', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    // AbortSignal로 파싱 시작 직후 취소될 때 gltfData.images의 blob URL을 모두 revoke하는지 검증
    it('revokes all gltfData.images blob URLs when aborted before scene parsing', async () => {
        const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {
        });
        const controller = new AbortController();
        controller.abort();

        const gltfData: GLTF = {
            asset: {version: '2.0'},
            images: [
                {uri: 'blob:https://example.com/img-1', mimeType: 'image/png'},
                {uri: 'blob:https://example.com/img-2', mimeType: 'image/webp'}
            ]
        };

        await expect(
            parseGLTF(createMockLoader(false), gltfData, undefined, undefined, controller.signal)
        ).rejects.toThrow();

        expect(revokeSpy).toHaveBeenCalledTimes(2);
        expect(revokeSpy).toHaveBeenCalledWith('blob:https://example.com/img-1');
        expect(revokeSpy).toHaveBeenCalledWith('blob:https://example.com/img-2');
    });

    // redGPUContext가 이미 파기된 상태(destroyed=true)로 조기 반환할 때 blob URL을 revoke하는지 검증
    it('revokes gltfData.images blob URLs when redGPUContext is already destroyed', async () => {
        const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {
        });
        const gltfData: GLTF = {
            asset: {version: '2.0'},
            images: [
                {uri: 'blob:https://example.com/destroyed-img', mimeType: 'image/png'}
            ]
        };

        await parseGLTF(createMockLoader(true), gltfData);

        expect(revokeSpy).toHaveBeenCalledTimes(1);
        expect(revokeSpy).toHaveBeenCalledWith('blob:https://example.com/destroyed-img');
    });

    // 동일 blob URL을 여러 이미지가 공유하고 일반 URL이 섞여 있을 때 blob URL만 중복 없이 1회씩 revoke하는지 검증
    it('deduplicates shared blob URLs and ignores non-blob image URIs', async () => {
        const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {
        });
        const gltfData: GLTF = {
            asset: {version: '2.0'},
            images: [
                {uri: 'blob:https://example.com/shared-img', mimeType: 'image/png'},
                {uri: 'blob:https://example.com/shared-img', mimeType: 'image/png'},
                {uri: 'https://example.com/external.png', mimeType: 'image/png'},
                {mimeType: 'image/png'}
            ]
        };

        await parseGLTF(createMockLoader(true), gltfData);

        expect(revokeSpy).toHaveBeenCalledTimes(1);
        expect(revokeSpy).toHaveBeenCalledWith('blob:https://example.com/shared-img');
    });
});
