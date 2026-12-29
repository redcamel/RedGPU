import {createAbortError, isAbortError, throwIfAborted} from "../../../utils/abort/abortUtils";

export {createAbortError, isAbortError, throwIfAborted};

/**
 * [KO] 다음 애니메이션 프레임까지 비동기로 대기하며, 대기 중 `AbortSignal`이 중단되면 즉시 취소합니다.
 * [EN] Asynchronously yields until the next animation frame, rejecting immediately if the `AbortSignal` aborts.
 *
 * @param signal -
 * [KO] 대기 취소용 `AbortSignal` (선택)
 * [EN] Optional `AbortSignal` to cancel waiting
 * @returns
 * [KO] 다음 프레임 도달 시 완료되는 `Promise<void>`
 * [EN] `Promise<void>` resolving on the next frame
 * @category GLTF
 */
export const nextFrame = (signal?: AbortSignal): Promise<void> => {
    if (signal?.aborted) {
        return Promise.reject(createAbortError());
    }
    return new Promise<void>((resolve, reject) => {
        let rafId: number | null = null;
        let timeoutId: ReturnType<typeof setTimeout> | null = null;
        const useRAF = typeof requestAnimationFrame === 'function';

        const cleanup = () => {
            if (signal) {
                signal.removeEventListener('abort', onAbort);
            }
        };

        const onAbort = () => {
            if (rafId !== null) {
                if (typeof cancelAnimationFrame === 'function') {
                    cancelAnimationFrame(rafId);
                }
                rafId = null;
            }
            if (timeoutId !== null) {
                clearTimeout(timeoutId);
                timeoutId = null;
            }
            cleanup();
            reject(createAbortError());
        };

        const onTick = () => {
            rafId = null;
            timeoutId = null;
            cleanup();
            if (signal?.aborted) {
                reject(createAbortError());
            } else {
                resolve();
            }
        };

        if (signal) {
            signal.addEventListener('abort', onAbort, {once: true});
        }

        if (useRAF) {
            rafId = requestAnimationFrame(onTick);
        } else {
            timeoutId = setTimeout(onTick, 0);
        }
    });
};
