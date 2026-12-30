/**
 * [KO] 표준 `AbortError` 인스턴스를 생성합니다.
 * [EN] Creates a standard `AbortError` instance.
 *
 * @param message -
 * [KO] 에러 메시지 (선택)
 * [EN] Optional error message
 * @returns
 * [KO] 생성된 `AbortError` 인스턴스
 * [EN] Created `AbortError` instance
 * @category Utils
 */
export const createAbortError = (message: string = 'Operation was aborted.'): Error => {
    if (typeof DOMException === 'function') {
        return new DOMException(message, 'AbortError');
    }
    const err = new Error(message);
    err.name = 'AbortError';
    return err;
};

/**
 * [KO] 주어진 에러가 `AbortError`인지 판별합니다.
 * [EN] Checks whether the given error is an `AbortError`.
 *
 * @param error -
 * [KO] 검사할 에러 값
 * [EN] Error value to inspect
 * @returns
 * [KO] `AbortError` 여부
 * [EN] Whether the error is an `AbortError`
 * @category Utils
 */
export const isAbortError = (error: unknown): boolean => {
    return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
};

/**
 * [KO] `AbortSignal`이 중단된 상태이면 즉시 `AbortError`를 발생시킵니다.
 * [EN] Throws an `AbortError` immediately if the provided `AbortSignal` is already aborted.
 *
 * @param signal -
 * [KO] 검사할 `AbortSignal` (선택)
 * [EN] Optional `AbortSignal` to check
 * @category Utils
 */
export const throwIfAborted = (signal?: AbortSignal): void => {
    if (signal?.aborted) {
        throw createAbortError();
    }
};

/**
 * [KO] 외부 `AbortSignal`을 내부 `AbortController`에 연결하고 정리(cleanup) 함수를 반환합니다.
 * [EN] Links an external `AbortSignal` to an internal `AbortController` and returns a cleanup function.
 *
 * @param externalSignal -
 * [KO] 외부에서 전달된 `AbortSignal` (선택)
 * [EN] Optional external `AbortSignal`
 * @param internalController -
 * [KO] 내부 취소 제어용 `AbortController`
 * [EN] Internal `AbortController` to trigger on external abort
 * @returns
 * [KO] 이벤트 리스너 해제 함수
 * [EN] Listener cleanup function
 * @category Utils
 */
export const linkAbortSignal = (
    externalSignal: AbortSignal | undefined,
    internalController: AbortController
): (() => void) => {
    if (!externalSignal) return () => {
    };
    if (externalSignal.aborted) {
        if (!internalController.signal.aborted) internalController.abort();
        return () => {
        };
    }
    const onAbort = () => {
        if (!internalController.signal.aborted) internalController.abort();
    };
    externalSignal.addEventListener('abort', onAbort, {once: true});
    return () => {
        externalSignal.removeEventListener('abort', onAbort);
    };
};

interface SharedAbortEntry {
    controller: AbortController;
    refCount: number;
}

const sharedAbortMap = new WeakMap<Promise<unknown>, SharedAbortEntry>();

/**
 * [KO] `pending` 맵에 공유되는 비동기 네트워크 요청을 참조 카운트(`refCount`) 기반으로 안전하게 대기·취소합니다.
 * [EN] Safely awaits and cancels a shared pending network request using reference counting (`refCount`) so one caller's abort never breaks other waiters.
 *
 * @param pending -
 * [KO] URL별 진행 중 Promise를 보관하는 공유 맵
 * [EN] Shared map storing in-flight promises keyed by URL
 * @param key -
 * [KO] 요청 식별 키(정규화 URL)
 * [EN] Request cache key (normalized URL)
 * @param createFetch -
 * [KO] 신규 요청 생성 시 공유 `AbortSignal`을 받아 Promise를 반환하는 팩토리 함수
 * [EN] Factory creating the underlying fetch promise with a shared `AbortSignal`
 * @param consumerSignal -
 * [KO] 현재 호출자의 개별 취소 `AbortSignal` (선택)
 * [EN] Optional per-caller `AbortSignal`
 * @returns
 * [KO] 공유 요청 결과를 반환하는 `Promise<T>`
 * [EN] `Promise<T>` resolving to the shared request result
 * @typeParam T -
 * [KO] 공유 비동기 요청의 반환 타입
 * [EN] Resolved value type of the shared async request
 * @category Utils
 */
export const awaitSharedPending = <T>(
    pending: Map<string, Promise<T>>,
    key: string,
    createFetch: (sharedSignal: AbortSignal) => Promise<T>,
    consumerSignal?: AbortSignal
): Promise<T> => {
    if (consumerSignal?.aborted) {
        return Promise.reject(createAbortError());
    }

    let sharedPromise = pending.get(key);
    if (!sharedPromise) {
        const controller = new AbortController();
        const entry: SharedAbortEntry = {controller, refCount: 0};
        const created = createFetch(controller.signal).finally(() => {
            if (pending.get(key) === created) {
                pending.delete(key);
            }
        });
        sharedAbortMap.set(created, entry);
        pending.set(key, created);
        sharedPromise = created;
    }

    const activeSharedPromise = sharedPromise;
    const entry = sharedAbortMap.get(activeSharedPromise);
    if (entry) entry.refCount++;

    return new Promise<T>((resolve, reject) => {
        let settled = false;

        const release = (abortIfLast: boolean) => {
            if (settled) return;
            settled = true;
            if (consumerSignal) {
                consumerSignal.removeEventListener('abort', onConsumerAbort);
            }
            if (entry) {
                entry.refCount = Math.max(0, entry.refCount - 1);
                if (abortIfLast && entry.refCount === 0 && !entry.controller.signal.aborted) {
                    if (pending.get(key) === activeSharedPromise) {
                        pending.delete(key);
                    }
                    entry.controller.abort();
                }
            }
        };

        const onConsumerAbort = () => {
            release(true);
            reject(createAbortError());
        };

        if (consumerSignal) {
            if (consumerSignal.aborted) {
                onConsumerAbort();
                return;
            }
            consumerSignal.addEventListener('abort', onConsumerAbort, {once: true});
        }

        activeSharedPromise.then(
            (value) => {
                if (settled) return;
                release(false);
                resolve(value);
            },
            (error) => {
                if (settled) return;
                release(false);
                reject(error);
            }
        );
    });
};
