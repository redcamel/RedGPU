import formatBytes from "../../../utils/formatBytes";
import {throwIfAborted} from "../../../utils/abort/abortUtils";

/**
 * [KO] `ArrayBuffer` 로딩 완료 시 호출되는 콜백 함수 타입입니다.
 * [EN] Callback function type invoked when `ArrayBuffer` loading completes.
 */
type LoaderCallback = (buffer: ArrayBuffer) => void;

/**
 * [KO] 로딩 중 에러 발생 시 호출되는 콜백 함수 타입입니다.
 * [EN] Callback function type invoked when an error occurs during loading.
 */
type ErrorCallback = (err: unknown) => void;

/**
 * [KO] 로딩 진행 상태를 전달받는 콜백 함수 타입입니다.
 * [EN] Callback function type that receives loading progress status.
 *
 * @category GLTF
 */
type ProgressCallback = (event: {
    loaded: number;
    total: number;
    lengthComputable: boolean;
    percent: number;
    transferred: string;
    totalSize: string;
}) => void;

/**
 * [KO] 지정된 URL에서 `fetch` 스트림을 통해 `ArrayBuffer`를 로드하고 진행 상태를 추적합니다.
 * [EN] Loads an `ArrayBuffer` from the specified URL via a `fetch` stream and tracks loading progress.
 *
 * @param src -
 * [KO] 로드할 리소스 URL
 * [EN] Resource URL to load
 * @param onLoad -
 * [KO] 로드 완료 시 호출될 콜백 함수
 * [EN] Callback function invoked when loading completes
 * @param onError -
 * [KO] 에러 발생 시 호출될 콜백 함수
 * [EN] Callback function invoked when an error occurs
 * @param onProgress -
 * [KO] 로딩 진행률 갱신 시 호출될 콜백 함수
 * [EN] Callback function invoked when loading progress updates
 * @param signal -
 * [KO] 로딩 취소를 제어할 `AbortSignal` (선택)
 * [EN] Optional `AbortSignal` to cancel loading
 * @returns
 * [KO] 로딩 완료를 나타내는 `Promise<void>`
 * [EN] `Promise<void>` representing completion of loading
 * @category GLTF
 */
const getArrayBufferFromSrc = async (
    src: string,
    onLoad: LoaderCallback,
    onError: ErrorCallback = () => {
    },
    onProgress: ProgressCallback = () => {
    },
    signal?: AbortSignal
): Promise<void> => {
    try {
        throwIfAborted(signal);
        const response = await fetch(src, {signal});

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        const contentLength = response.headers.get('content-length');
        const total = contentLength ? parseInt(contentLength, 10) : 0;
        const lengthComputable = total > 0;
        const totalSizeStr = lengthComputable ? formatBytes(total) : 'Unknown';


        if (!response.body) {
            const emptyBuffer = new ArrayBuffer(0);
            onLoad(emptyBuffer);
            return;
        }

        const reader = response.body.getReader();
        let loaded = 0;
        const chunks: Uint8Array[] = [];

        while (true) {
            if (signal?.aborted) {
                await reader.cancel().catch(() => {
                });
                throwIfAborted(signal);
            }
            const {done, value} = await reader.read();

            if (done) break;

            if (value) {
                chunks.push(value);
                loaded += value.length;

                onProgress({
                    loaded,
                    total,
                    lengthComputable,
                    percent: lengthComputable ? Math.min(100, parseFloat(((loaded / total) * 100).toFixed(2))) : 0,
                    transferred: formatBytes(loaded),
                    totalSize: totalSizeStr
                });
            }
        }

        throwIfAborted(signal);

        if (loaded === 0) {
            onLoad(new ArrayBuffer(0));
            return;
        }

        const merged = new Uint8Array(loaded);
        let offset = 0;
        for (let i = 0, len = chunks.length; i < len; i++) {
            merged.set(chunks[i], offset);
            offset += chunks[i].length;
        }

        onLoad(merged.buffer);

    } catch (error) {
        onError(error);
    }
};

export default getArrayBufferFromSrc;