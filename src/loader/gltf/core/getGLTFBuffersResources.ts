import getAbsoluteURL from "../../../utils/file/getAbsoluteURL";
import {awaitSharedPending} from "../../../utils/abort/abortUtils";
import {GLTF} from "../GLTF";
import GLTFLoader, {GLTFLoadingProgressInfo} from "../GLTFLoader";
import decodeMeshoptBufferViews, {hasMeshoptCompression, isMeshoptFallbackBuffer} from "./decodeMeshoptBufferViews";
import {createAbortError} from "./gltfAsyncUtils";

/**
 * [KO] glTF 버퍼 로딩 진행률을 계산하여 로더의 진행 상태 정보를 갱신합니다.
 * [EN] Calculates glTF buffer loading progress and updates the loader's progress status information.
 *
 * @param gltfLoader -
 * [KO] 대상 GLTF 로더 인스턴스
 * [EN] Target GLTF loader instance
 * @param gltfData -
 * [KO] 파싱된 glTF 데이터 객체
 * [EN] Parsed glTF data object
 * @param loadedBuffers -
 * [KO] 현재까지 로드 완료된 버퍼 개수
 * [EN] Number of buffers loaded so far
 */
const checkProgress = (gltfLoader: GLTFLoader, gltfData: GLTF, loadedBuffers: number) => {
    const buffers = gltfData.buffers ?? []
    const totalBuffers = buffers.length;

    gltfLoader.loadingProgressInfo.buffers = {
        loaded: loadedBuffers,
        total: totalBuffers,
        percent: Math.min(100, parseFloat(((loadedBuffers / totalBuffers) * 100).toFixed(2)))
    }
}

/**
 * [KO] glTF 데이터에 정의된 모든 버퍼 리소스를 로드하고 `DataView`로 변환하여 저장합니다.
 * [EN] Loads all buffer resources defined in the glTF data, converts them into `DataView` instances, and stores them.
 *
 * @param gltfLoader -
 * [KO] 대상 `GLTFLoader` 인스턴스
 * [EN] Target `GLTFLoader` instance
 * @param gltfData -
 * [KO] 파싱된 glTF 데이터 객체
 * [EN] Parsed glTF data object
 * @param callback -
 * [KO] 모든 버퍼 로드 완료 콜백 (선택)
 * [EN] Callback invoked when all buffers finish loading (optional)
 * @param onProgress -
 * [KO] 버퍼 로딩 진행률 갱신 콜백 (선택)
 * [EN] Callback invoked when buffer loading progress updates (optional)
 * @param onError -
 * [KO] 로드 에러 콜백 (선택)
 * [EN] Error callback (optional)
 * @param signal -
 * [KO] 로딩 취소용 `AbortSignal` (선택)
 * [EN] `AbortSignal` to cancel loading (optional)
 * @param outBuffers -
 * [KO] 로드된 `DataView`를 기록할 대상 배열 (선택)
 * [EN] Target array to store loaded `DataView` instances (optional)
 * @category GLTF
 */
const getGLTFBuffersResources = (
    gltfLoader: GLTFLoader,
    gltfData: GLTF,
    callback?: () => void,
    onProgress?: (info: GLTFLoadingProgressInfo) => void,
    onError?: (error: unknown) => void,
    signal?: AbortSignal,
    outBuffers?: DataView[]
) => {
    const resultContainer: DataView[] = outBuffers ?? [];
    const buffers = gltfData.buffers ?? []
    const totalBuffers = buffers.length;
    let loadedBuffers = 0;
    let settled = false;

    const fail = (error: unknown) => {
        if (settled) return;
        settled = true;
        if (onError) onError(error);
        else console.error(error);
    };

    const complete = () => {
        if (settled) return;
        if (signal?.aborted) {
            fail(createAbortError());
            return;
        }
        settled = true;
        callback?.();
    };

    if (signal?.aborted) {
        fail(createAbortError());
        return;
    }

    if (totalBuffers === 0) {
        complete();
        return;
    }

    checkProgress(gltfLoader, gltfData, loadedBuffers)

    buffers.forEach((buffer, bufferIndex) => {
        if (buffer.uri instanceof ArrayBuffer) {
            const uriDataView = new DataView(buffer.uri);
            processArrayBuffer(uriDataView);
        } else if (ArrayBuffer.isView(buffer.uri)) {
            const uriDataView = new DataView(buffer.uri.buffer, buffer.uri.byteOffset, buffer.uri.byteLength);
            processArrayBuffer(uriDataView);
        } else if (typeof buffer.uri === 'string') {
            processNonArrayBuffer(buffer.uri);
        } else if (isMeshoptFallbackBuffer(buffer) || !buffer.uri) {
            loadedBuffers++;
            checkLoadingStatus();
        }

        function processArrayBuffer(uriDataView: DataView) {
            if (settled) return;
            loadedBuffers++;
            resultContainer[bufferIndex] = uriDataView;
            checkLoadingStatus();
        }

        function processNonArrayBuffer(uri: string) {
            const tSrc = uri.startsWith('data:') ? uri : gltfLoader.filePath + uri;
            arrayBufferLoader(
                gltfLoader,
                tSrc,
                function (request: ArrayBuffer) {
                    if (settled) return;
                    if (signal?.aborted) {
                        fail(createAbortError());
                        return;
                    }
                    loadedBuffers++;
                    resultContainer[bufferIndex] = new DataView(request);
                    checkLoadingStatus()
                },
                function (error: unknown) {
                    fail(error);
                },
                signal
            );
        }

        function checkLoadingStatus() {
            if (settled) return;
            if (signal?.aborted) {
                fail(createAbortError());
                return;
            }
            checkProgress(gltfLoader, gltfData, loadedBuffers)
            onProgress?.(gltfLoader.loadingProgressInfo);
            if (loadedBuffers === totalBuffers) {
                if (hasMeshoptCompression(gltfData)) {
                    decodeMeshoptBufferViews(gltfData, resultContainer)
                        .then(() => {
                            complete();
                        })
                        .catch((error) => {
                            fail(error);
                        });
                } else {
                    complete();
                }
            }
        }
    });
};
export default getGLTFBuffersResources

/**
 * [KO] URL로부터 `ArrayBuffer`를 비동기로 로드하며, 캐시 매니저를 통해 중복 요청을 방지합니다.
 * [EN] Asynchronously loads an `ArrayBuffer` from a URL and prevents duplicate requests through the cache manager.
 *
 * @param gltfLoader -
 * [KO] 대상 GLTF 로더 인스턴스
 * [EN] Target GLTF loader instance
 * @param url -
 * [KO] 로드할 버퍼 리소스 URL
 * [EN] Buffer resource URL to load
 * @param onSuccess -
 * [KO] 로드 성공 시 호출될 콜백 함수
 * [EN] Callback function invoked on successful load
 * @param onError -
 * [KO] 로드 실패 시 호출될 콜백 함수
 * [EN] Callback function invoked on load failure
 * @param signal -
 * [KO] 로딩 취소용 `AbortSignal` (선택)
 * [EN] Optional `AbortSignal` to cancel loading
 */
const arrayBufferLoader = (
    gltfLoader: GLTFLoader,
    url: string,
    onSuccess: (data: ArrayBuffer) => void,
    onError: (error: unknown) => void,
    signal?: AbortSignal
) => {
    const {cache, pending} = gltfLoader.redGPUContext.resourceManager.gltfCacheManager.bufferCache;

    url = getAbsoluteURL(window.location.href, url)
    const cachedBuffer = cache.get(url);
    if (cachedBuffer) {
        onSuccess?.(cachedBuffer);
        return;
    }
    awaitSharedPending<ArrayBuffer>(
        pending,
        url,
        (sharedSignal) => fetch(url, {signal: sharedSignal})
            .then(response => {
                if (!response.ok) throw new Error(`Network response was not ok: ${response.statusText}`);
                return response.arrayBuffer();
            })
            .then(data => {
                cache.set(url, data);
                return data;
            }),
        signal
    )
        .then(data => onSuccess?.(data))
        .catch(err => onError?.(err));
};

