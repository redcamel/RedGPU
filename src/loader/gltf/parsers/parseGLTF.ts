import consoleAndThrowError from "../../../utils/consoleAndThrowError";
import TextureLoader, {TextureLoaderData} from "../../TextureLoader";
import decodeDracoPrimitives, {hasDracoCompression} from "../core/decodeDracoPrimitives";
import getGLTFBuffersResources from "../core/getGLTFBuffersResources";
import {createAbortError, nextFrame, throwIfAborted} from "../core/gltfAsyncUtils";
import GLTFParseContext, {
    clearActiveParseContext,
    type GLTFTextureRawEntry,
    setActiveParseContext
} from "../core/GLTFParseContext";
import {extractMaterialVariantNames, MaterialVariantEntry} from "../core/materialVariantsHelper";
import {GLTF} from "../GLTF";
import GLTFLoader, {GLTFLoadingProgressInfo} from "../GLTFLoader";
import parseAnimation_GLTF from "./animation/parseAnimations";
import parseCameras_GLTF from "./parseCameras_GLTF";
import parseScene_GLTF from "./parseScene_GLTF";

const validateAssetVersion = (gltfData: GLTF): void => {
    const asset = gltfData?.asset;
    if (!asset) consoleAndThrowError('GLTFLoader - asset must be defined');
    if (!asset.version) consoleAndThrowError('GLTFLoader - asset version must be defined');
    const versionNumber = parseFloat(asset.version);
    if (isNaN(versionNumber)) consoleAndThrowError('GLTFLoader - asset version must be a numerical value');
    if (versionNumber < 2) consoleAndThrowError('GLTFLoader - asset version must be 2.0 or higher');
};

/**
 * [KO] glTF 파싱 완료 시 파싱된 데이터와 Material Variants 정보를 전달받는 내부 콜백 타입입니다.
 * [EN] Internal callback type receiving parsed glTF data and Material Variants info upon completion.
 *
 * @category GLTF
 */
export type GLTFOnParsedCallback = (
    gltfData: GLTF,
    materialVariants: string[],
    materialVariantEntries: MaterialVariantEntry[]
) => void;

const loadBuffersAsync = (
    gltfLoader: GLTFLoader,
    gltfData: GLTF,
    parseContext: GLTFParseContext,
    onProgress?: (info: GLTFLoadingProgressInfo) => void,
    signal?: AbortSignal
): Promise<void> => {
    return new Promise<void>((resolve, reject) => {
        getGLTFBuffersResources(gltfLoader, gltfData, resolve, onProgress, reject, signal, parseContext.buffers);
    });
};

const loadTexturesAsync = (
    gltfLoader: GLTFLoader,
    parseContext: GLTFParseContext,
    onProgress?: (info: GLTFLoadingProgressInfo) => void,
    signal?: AbortSignal
): Promise<{ textures: TextureLoaderData<GLTFTextureRawEntry>[] }> => {
    if (signal?.aborted) {
        return Promise.reject(createAbortError());
    }
    const rawList = Array.from(parseContext.textureRawList.values());
    if (rawList.length === 0) {
        return Promise.resolve({textures: []});
    }
    return new Promise((resolve, reject) => {
        let settled = false;
        const onAbort = () => {
            if (settled) return;
            settled = true;
            reject(createAbortError());
        };
        if (signal) {
            signal.addEventListener('abort', onAbort, {once: true});
        }
        new TextureLoader(
            gltfLoader.redGPUContext,
            rawList,
            (result) => {
                if (signal) signal.removeEventListener('abort', onAbort);
                if (settled) return;
                settled = true;
                if (signal?.aborted) {
                    reject(createAbortError());
                } else {
                    resolve(result);
                }
            },
            (e) => {
                if (settled || signal?.aborted) return;
                gltfLoader.loadingProgressInfo.textures = e;
                onProgress?.(gltfLoader.loadingProgressInfo);
            }
        );
    });
};

const revokeBlobURLOnce = (url: unknown, revokedURLs: Set<string>): void => {
    if (typeof url === 'string' && url.startsWith('blob:') && !revokedURLs.has(url)) {
        revokedURLs.add(url);
        URL.revokeObjectURL(url);
    }
};

const revokeTextureBlobURLs = (parseContext: GLTFParseContext, revokedURLs: Set<string>): void => {
    parseContext.textureRawList.forEach((item) => {
        revokeBlobURLOnce(item?.src, revokedURLs);
    });
};

const revokeGltfImageBlobURLs = (gltfData: GLTF, revokedURLs: Set<string>): void => {
    if (!Array.isArray(gltfData?.images)) return;
    for (let i = 0, len = gltfData.images.length; i < len; i++) {
        revokeBlobURLOnce(gltfData.images[i]?.uri, revokedURLs);
    }
};

const releaseTemporaryBuffers = (gltfData: GLTF): void => {
    if (Array.isArray(gltfData?.buffers)) {
        for (let i = 0, len = gltfData.buffers.length; i < len; i++) {
            const buffer = gltfData.buffers[i];
            if (buffer && typeof buffer.uri !== 'string') {
                buffer.uri = undefined;
            }
        }
    }
};

/**
 * [KO] glTF 데이터를 프레임 단위로 분산 파싱하여 버퍼, 씬, 카메라, 텍스처, 애니메이션 리소스를 순차적으로 구성합니다.
 * [EN] Parses glTF data across frames via a flat async/await pipeline to sequentially construct buffers, scenes, cameras, textures, and animation resources.
 *
 * @param gltfLoader -
 * [KO] 대상 `GLTFLoader` 인스턴스
 * [EN] Target `GLTFLoader` instance
 * @param gltfData -
 * [KO] 파싱할 원본 `GLTF` 데이터 객체
 * [EN] Source `GLTF` data object to parse
 * @param callBack -
 * [KO] 전체 파싱 및 리소스 로딩 완료 시 호출할 콜백 함수 (선택)
 * [EN] Callback function invoked when all parsing and resource loading complete (optional)
 * @param onProgress -
 * [KO] 로딩 진행 상태를 전달받는 콜백 함수 (선택)
 * [EN] Callback function receiving loading progress information (optional)
 * @param signal -
 * [KO] 로딩 취소를 제어할 `AbortSignal` (선택)
 * [EN] Optional `AbortSignal` to cancel loading
 * @param onParsed -
 * [KO] 파싱 완료 메타데이터 전달 콜백 (선택)
 * [EN] Optional callback receiving parsed metadata
 * @category GLTF
 */
const parseGLTF = async (
    gltfLoader: GLTFLoader,
    gltfData: GLTF,
    callBack?: () => void,
    onProgress?: (info: GLTFLoadingProgressInfo) => void,
    signal?: AbortSignal,
    onParsed?: GLTFOnParsedCallback
): Promise<void> => {
    const parseContext = new GLTFParseContext();
    const revokedBlobURLs = new Set<string>();
    setActiveParseContext(gltfLoader, parseContext);
    const isDestroyed = () => Boolean(gltfLoader.redGPUContext?.destroyed);
    try {
        throwIfAborted(signal);
        if (isDestroyed()) return;
        const variantNames = extractMaterialVariantNames(gltfData);
        onParsed?.(gltfData, variantNames, parseContext.materialVariantEntries);

        await nextFrame(signal);
        if (isDestroyed()) return;
        validateAssetVersion(gltfData);

        await nextFrame(signal);
        if (isDestroyed()) return;
        await loadBuffersAsync(gltfLoader, gltfData, parseContext, onProgress, signal);
        if (isDestroyed()) return;

        if (hasDracoCompression(gltfData)) {
            await decodeDracoPrimitives(gltfData, parseContext.buffers);
            throwIfAborted(signal);
            if (isDestroyed()) return;
        }

        await nextFrame(signal);
        if (isDestroyed()) return;
        parseScene_GLTF(gltfLoader, gltfData, parseContext);

        await nextFrame(signal);
        if (isDestroyed()) return;
        parseCameras_GLTF(gltfLoader, gltfData);

        try {
            const result = await loadTexturesAsync(gltfLoader, parseContext, onProgress, signal);
            throwIfAborted(signal);
            if (isDestroyed()) return;
            result.textures.forEach((textureLoaderData: TextureLoaderData<GLTFTextureRawEntry>) => {
                const {
                    targetTextureKey,
                    targetSamplerKey,
                    samplerList
                } = textureLoaderData.srcInfo;
                textureLoaderData.srcInfo.materialList.forEach((material, index: number) => {
                    Reflect.set(material, targetTextureKey, textureLoaderData.texture);
                    if (samplerList[index]) {
                        Reflect.set(material, targetSamplerKey, samplerList[index]);
                    }
                });
            });
        } finally {
            revokeTextureBlobURLs(parseContext, revokedBlobURLs);
        }

        throwIfAborted(signal);
        if (isDestroyed()) return;
        await parseAnimation_GLTF(gltfLoader, gltfData, parseContext);

        throwIfAborted(signal);
        if (isDestroyed()) return;
    } finally {
        revokeGltfImageBlobURLs(gltfData, revokedBlobURLs);
        clearActiveParseContext(gltfLoader);
        parseContext.clear();
        releaseTemporaryBuffers(gltfData);
    }

    if (isDestroyed()) return;
    callBack?.();
};

export default parseGLTF;
