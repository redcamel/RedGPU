import {afterEach, describe, expect, it, vi} from 'vitest';
import {
    awaitSharedPending,
    createAbortError,
    isAbortError,
    linkAbortSignal,
    throwIfAborted
} from '../../../src/utils/abort/abortUtils';
import getArrayBufferFromSrc from '../../../src/loader/gltf/core/getArrayBufferFromSrc';
import loadImageToImageBitmap from '../../../src/utils/texture/textureParser/imageBitmap/loadImageToImageBitmap';
import HDRLoader from '../../../src/resources/texture/hdr/HDRLoader';
import {loadKtx2Container} from '../../../src/resources/texture/BitmapTexture';

describe('AbortSignal 에셋 로더 통합 취소 파이프라인', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    describe('abortUtils 기본 유틸리티', () => {
        it('createAbortError / isAbortError / throwIfAborted가 표준 AbortError를 일관되게 판별해야 한다', () => {
            const err = createAbortError('custom cancel');
            expect(err.name).toBe('AbortError');
            expect(isAbortError(err)).toBe(true);
            expect(isAbortError(new Error('normal error'))).toBe(false);
            expect(isAbortError(null)).toBe(false);

            const controller = new AbortController();
            expect(() => throwIfAborted(controller.signal)).not.toThrow();

            controller.abort();
            expect(() => throwIfAborted(controller.signal)).toThrow();
            try {
                throwIfAborted(controller.signal);
            } catch (thrown) {
                expect(isAbortError(thrown)).toBe(true);
            }
        });

        it('linkAbortSignal은 이미 취소된 외부 시그널과 런타임 취소를 전파하고 unlink 시 리스너를 정리해야 한다', () => {
            const preAborted = new AbortController();
            preAborted.abort();
            const target1 = new AbortController();
            const unlink1 = linkAbortSignal(preAborted.signal, target1);
            expect(target1.signal.aborted).toBe(true);
            unlink1();

            const liveExternal = new AbortController();
            const target2 = new AbortController();
            linkAbortSignal(liveExternal.signal, target2);
            expect(target2.signal.aborted).toBe(false);
            liveExternal.abort();
            expect(target2.signal.aborted).toBe(true);

            const unlinkedExternal = new AbortController();
            const target3 = new AbortController();
            const unlink3 = linkAbortSignal(unlinkedExternal.signal, target3);
            unlink3();
            unlinkedExternal.abort();
            expect(target3.signal.aborted).toBe(false);
        });
    });

    describe('awaitSharedPending 참조 카운트 격리 (GLTF pending 공유)', () => {
        it('동일 URL에 2개의 호출자가 대기 중일 때 1개만 취소하면 나머지 호출자는 정상 완료되어야 한다', async () => {
            const pendingMap = new Map<string, Promise<string>>();
            let sharedSignalRef: AbortSignal | null = null;
            let resolveLoad: ((val: string) => void) | null = null;

            const startLoad = (sharedSignal: AbortSignal) => {
                sharedSignalRef = sharedSignal;
                return new Promise<string>((resolve, reject) => {
                    resolveLoad = resolve;
                    sharedSignal.addEventListener('abort', () => reject(createAbortError()), {once: true});
                });
            };

            const ctrlA = new AbortController();
            const ctrlB = new AbortController();

            const promiseA = awaitSharedPending(pendingMap, 'model.glb', startLoad, ctrlA.signal);
            const promiseB = awaitSharedPending(pendingMap, 'model.glb', startLoad, ctrlB.signal);

            expect(pendingMap.size).toBe(1);
            expect(sharedSignalRef).not.toBeNull();

            // 호출자 A만 취소
            ctrlA.abort();
            await expect(promiseA).rejects.toSatisfy((err: unknown) => isAbortError(err));

            // B가 아직 대기 중이므로 공유 다운로드는 취소되지 않아야 함
            expect(sharedSignalRef && (sharedSignalRef as AbortSignal).aborted).toBe(false);
            expect(pendingMap.has('model.glb')).toBe(true);

            // 로드 완료 시 B는 정상 수신
            if (resolveLoad) {
                (resolveLoad as (val: string) => void)('GLB_DATA');
            }
            await expect(promiseB).resolves.toBe('GLB_DATA');
            expect(pendingMap.size).toBe(0);
        });

        it('모든 호출자가 취소하면 공유 AbortSignal도 abort되고 pending 맵에서 정리되어야 한다', async () => {
            const pendingMap = new Map<string, Promise<string>>();
            let sharedSignalRef: AbortSignal | null = null;

            const startLoad = (sharedSignal: AbortSignal) => {
                sharedSignalRef = sharedSignal;
                return new Promise<string>((_resolve, reject) => {
                    sharedSignal.addEventListener('abort', () => reject(createAbortError()), {once: true});
                });
            };

            const ctrlA = new AbortController();
            const ctrlB = new AbortController();

            const promiseA = awaitSharedPending(pendingMap, 'shared.bin', startLoad, ctrlA.signal);
            const promiseB = awaitSharedPending(pendingMap, 'shared.bin', startLoad, ctrlB.signal);

            ctrlA.abort();
            await expect(promiseA).rejects.toSatisfy((err: unknown) => isAbortError(err));
            expect(sharedSignalRef && (sharedSignalRef as AbortSignal).aborted).toBe(false);

            ctrlB.abort();
            await expect(promiseB).rejects.toSatisfy((err: unknown) => isAbortError(err));
            expect(sharedSignalRef && (sharedSignalRef as AbortSignal).aborted).toBe(true);
            expect(pendingMap.size).toBe(0);
        });

        it('이미 취소된 signal로 호출 시 로더를 시작하지 않고 즉시 AbortError로 거부되어야 한다', async () => {
            const pendingMap = new Map<string, Promise<string>>();
            const startLoad = vi.fn(() => Promise.resolve('never'));
            const ctrl = new AbortController();
            ctrl.abort();

            await expect(
                awaitSharedPending(pendingMap, 'aborted.glb', startLoad, ctrl.signal)
            ).rejects.toSatisfy((err: unknown) => isAbortError(err));
            expect(startLoad).not.toHaveBeenCalled();
            expect(pendingMap.size).toBe(0);
        });
    });

    describe('하위 fetch 로더 AbortSignal 전파', () => {
        it('getArrayBufferFromSrc는 스트림 읽기 도중 abort 시 reader.cancel()을 호출하고 AbortError로 거부해야 한다', async () => {
            const controller = new AbortController();
            const cancelSpy = vi.fn(async () => undefined);
            let readCallCount = 0;

            const fakeReader = {
                read: vi.fn(async () => {
                    readCallCount++;
                    if (readCallCount === 1) {
                        // 첫 청크 반환 직후 외부에서 취소 발생
                        controller.abort();
                        return {done: false, value: new Uint8Array([1, 2, 3, 4])};
                    }
                    return {done: true, value: undefined};
                }),
                cancel: cancelSpy
            };

            const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
                ok: true,
                status: 200,
                statusText: 'OK',
                headers: new Headers({'content-length': '8'}),
                body: {
                    getReader: () => fakeReader
                }
            } as unknown as Response);

            const errorPromise = new Promise<unknown>((resolve) => {
                getArrayBufferFromSrc(
                    'https://example.com/large.glb',
                    () => {
                    },
                    (err) => resolve(err),
                    undefined,
                    controller.signal
                );
            });

            const receivedError = await errorPromise;
            expect(isAbortError(receivedError)).toBe(true);
            expect(fetchSpy).toHaveBeenCalledWith('https://example.com/large.glb', {signal: controller.signal});
            expect(cancelSpy).toHaveBeenCalledTimes(1);
        });

        it('loadImageToImageBitmap은 이미 취소된 signal이면 fetch를 호출하지 않고 AbortError로 거부해야 한다', async () => {
            const fetchSpy = vi.spyOn(globalThis, 'fetch');
            const controller = new AbortController();
            controller.abort();

            await expect(
                loadImageToImageBitmap('https://example.com/tex.png', 'none', 'none', controller.signal)
            ).rejects.toSatisfy((err: unknown) => isAbortError(err));

            expect(fetchSpy).not.toHaveBeenCalled();
        });

        it('HDRLoader.loadHDRFile은 이미 취소된 signal이면 fetch를 호출하지 않고 AbortError로 거부해야 한다', async () => {
            const fetchSpy = vi.spyOn(globalThis, 'fetch');
            const controller = new AbortController();
            controller.abort();
            const loader = new HDRLoader();

            await expect(
                loader.loadHDRFile('https://example.com/env.hdr', controller.signal)
            ).rejects.toSatisfy((err: unknown) => isAbortError(err));

            expect(fetchSpy).not.toHaveBeenCalled();
        });

        it('loadKtx2Container는 이미 취소된 signal이면 fetch를 호출하지 않고 AbortError로 거부해야 한다', async () => {
            const fetchSpy = vi.spyOn(globalThis, 'fetch');
            const controller = new AbortController();
            controller.abort();

            await expect(
                loadKtx2Container('https://example.com/tex.ktx2', controller.signal)
            ).rejects.toSatisfy((err: unknown) => isAbortError(err));

            expect(fetchSpy).not.toHaveBeenCalled();
        });
    });
});
