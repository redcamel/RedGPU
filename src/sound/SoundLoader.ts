import {awaitSharedPending, throwIfAborted} from "../utils/abort/abortUtils";

const g_decodedCacheByContext = new WeakMap<BaseAudioContext, Map<string, AudioBuffer>>();
const g_pendingByContext = new WeakMap<BaseAudioContext, Map<string, Promise<AudioBuffer>>>();

const getContextCache = (context: BaseAudioContext): Map<string, AudioBuffer> => {
    let map = g_decodedCacheByContext.get(context);
    if (!map) {
        map = new Map<string, AudioBuffer>();
        g_decodedCacheByContext.set(context, map);
    }
    return map;
};

const getContextPending = (context: BaseAudioContext): Map<string, Promise<AudioBuffer>> => {
    let map = g_pendingByContext.get(context);
    if (!map) {
        map = new Map<string, Promise<AudioBuffer>>();
        g_pendingByContext.set(context, map);
    }
    return map;
};

/**
 * [KO] 오디오 파일 URL을 비동기 로드·디코딩하여 `AudioContext`별로 `AudioBuffer`를 캐싱하고 `AbortSignal` 취소를 지원하는 정적 로더입니다.
 * [EN] Static audio loader that fetches and decodes audio URLs into per-`AudioContext` cached `AudioBuffer`s with `AbortSignal` cancellation support.
 *
 * @category Sound
 */
class SoundLoader {
    /**
     * [KO] 오디오 파일을 가져와 `AudioBuffer`로 디코딩합니다. 동일 컨텍스트·URL 요청은 진행 중 요청과 디코딩 결과를 공유합니다.
     * [EN] Fetches and decodes an audio file into an `AudioBuffer`. Concurrent and repeated requests per context share the decoded result.
     *
     * @param context -
     * [KO] 디코딩에 사용할 Web Audio `BaseAudioContext`
     * [EN] Web Audio `BaseAudioContext` used for decoding
     * @param url -
     * [KO] 로드할 오디오 파일 URL
     * [EN] URL of the audio file to load
     * @param signal -
     * [KO] 요청 취소용 `AbortSignal` (선택)
     * [EN] Optional `AbortSignal` to cancel the request
     * @returns
     * [KO] 디코딩된 `AudioBuffer` Promise
     * [EN] Promise resolving to the decoded `AudioBuffer`
     */
    static async load(
        context: BaseAudioContext,
        url: string,
        signal?: AbortSignal
    ): Promise<AudioBuffer> {
        throwIfAborted(signal);

        const cache = getContextCache(context);
        const cached = cache.get(url);
        if (cached) return cached;

        const pending = getContextPending(context);
        return awaitSharedPending(
            pending,
            url,
            async (sharedSignal) => {
                const response = await fetch(url, {signal: sharedSignal});
                throwIfAborted(sharedSignal);
                if (!response.ok) {
                    throw new Error(`SoundLoader failed to load '${url}' (HTTP ${response.status}).`);
                }
                const arrayBuffer = await response.arrayBuffer();
                throwIfAborted(sharedSignal);
                const audioBuffer = await context.decodeAudioData(arrayBuffer);
                throwIfAborted(sharedSignal);
                cache.set(url, audioBuffer);
                return audioBuffer;
            },
            signal
        );
    }

    /**
     * [KO] 지정된 `AudioContext`의 디코딩된 `AudioBuffer` 캐시를 비웁니다.
     * [EN] Clears the decoded `AudioBuffer` cache for the specified `AudioContext`.
     *
     * @param context -
     * [KO] 캐시를 비울 Web Audio `BaseAudioContext`
     * [EN] Web Audio `BaseAudioContext` whose cache will be cleared
     */
    static clear(context: BaseAudioContext): void {
        const cache = g_decodedCacheByContext.get(context);
        if (cache) cache.clear();
    }
}

Object.freeze(SoundLoader);
export default SoundLoader;
