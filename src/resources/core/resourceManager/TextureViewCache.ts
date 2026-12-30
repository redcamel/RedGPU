import CubeTexture from "../../texture/CubeTexture";
import EmptyResourcePool from "./EmptyResourcePool";

/**
 * [KO] `TextureViewCache`에서 텍스처 뷰를 조회할 때 허용되는 소스 타입입니다.
 * [EN] Source type accepted when retrieving a texture view from `TextureViewCache`.
 * @category Resource
 */
export type TextureViewSource =
    | GPUTexture
    | { gpuTexture?: GPUTexture | null; viewDescriptor?: GPUTextureViewDescriptor }
    | null
    | undefined;

/**
 * [KO] 2D/Array 및 큐브 텍스처의 `GPUTextureView`를 `WeakMap` 기반으로 캐싱하는 내부 클래스입니다.
 * [EN] Internal `WeakMap`-based cache class for 2D/Array and Cube `GPUTextureView` instances.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Resource
 */
class TextureViewCache {
    #bitmapTextureViewCache: WeakMap<GPUTexture, Map<string, GPUTextureView>> = new WeakMap();
    #cubeTextureViewCache: WeakMap<GPUTexture, Map<string, GPUTextureView>> = new WeakMap();
    #emptyResourcePool: EmptyResourcePool;

    /**
     * [KO] TextureViewCache 인스턴스를 생성합니다.
     * [EN] Creates a TextureViewCache instance.
     *
     * @param emptyResourcePool -
     * [KO] 폴백용 `EmptyResourcePool` 인스턴스
     * [EN] Fallback `EmptyResourcePool` instance
     */
    constructor(emptyResourcePool: EmptyResourcePool) {
        this.#emptyResourcePool = emptyResourcePool;
    }

    /**
     * [KO] 2D/Array 텍스처에 대한 `GPUTextureView`를 캐시에서 조회하거나 생성합니다.
     * [EN] Retrieves from cache or creates a `GPUTextureView` for a 2D/Array texture.
     *
     * @param texture -
     * [KO] 대상 텍스처 또는 `GPUTexture` (선택)
     * [EN] Target texture or `GPUTexture` (optional)
     * @param viewDescriptor -
     * [KO] 뷰 디스크립터 (선택)
     * [EN] View descriptor (optional)
     * @returns
     * [KO] 조회되거나 생성된 `GPUTextureView`
     * [EN] Retrieved or created `GPUTextureView`
     */
    getBitmapTextureView(
        texture?: TextureViewSource,
        viewDescriptor?: GPUTextureViewDescriptor
    ): GPUTextureView {
        const targetGPUTexture = texture instanceof GPUTexture ? texture : texture?.gpuTexture;
        if (!targetGPUTexture) {
            if (viewDescriptor?.dimension === '2d-array') {
                return this.#emptyResourcePool.emptyTexture2DArrayView;
            }
            return this.#emptyResourcePool.emptyBitmapTextureView;
        }
        let textureViewMap = this.#bitmapTextureViewCache.get(targetGPUTexture);
        if (!textureViewMap) {
            textureViewMap = new Map();
            this.#bitmapTextureViewCache.set(targetGPUTexture, textureViewMap);
        }
        let effectiveDescriptor: GPUTextureViewDescriptor | undefined =
            viewDescriptor || (!(texture instanceof GPUTexture) ? texture?.viewDescriptor : undefined);
        if (!effectiveDescriptor && targetGPUTexture) {
            if (targetGPUTexture.depthOrArrayLayers > 1) {
                effectiveDescriptor = {
                    dimension: '2d',
                    baseArrayLayer: 0,
                    arrayLayerCount: 1,
                    baseMipLevel: 0,
                    mipLevelCount: targetGPUTexture.mipLevelCount,
                };
            }
        }
        const cacheKey = this.#createDescriptorKey(effectiveDescriptor);
        let cachedView = textureViewMap.get(cacheKey);
        if (!cachedView) {
            const targetDescriptor = effectiveDescriptor ? {
                ...effectiveDescriptor,
                label: effectiveDescriptor.label || targetGPUTexture.label
            } : {
                label: targetGPUTexture.label
            };
            cachedView = targetGPUTexture.createView(targetDescriptor);
            textureViewMap.set(cacheKey, cachedView);
        }
        return cachedView;
    }

    /**
     * [KO] 큐브 텍스처에 대한 `GPUTextureView`를 캐시에서 조회하거나 생성합니다.
     * [EN] Retrieves from cache or creates a `GPUTextureView` for a cube texture.
     *
     * @param cubeTexture -
     * [KO] 대상 큐브 텍스처 또는 `GPUTexture` (선택)
     * [EN] Target cube texture or `GPUTexture` (optional)
     * @param viewDescriptor -
     * [KO] 뷰 디스크립터 (선택)
     * [EN] View descriptor (optional)
     * @returns
     * [KO] 조회되거나 생성된 `GPUTextureView` 또는 `null`
     * [EN] Retrieved or created `GPUTextureView` or `null`
     */
    getCubeTextureView(
        cubeTexture?: TextureViewSource,
        viewDescriptor?: GPUTextureViewDescriptor
    ): GPUTextureView | null {
        const targetGPUTexture = cubeTexture instanceof GPUTexture ? cubeTexture : cubeTexture?.gpuTexture;
        if (!targetGPUTexture) {
            return this.#emptyResourcePool.emptyCubeTextureViewOrNull;
        }
        let textureViewMap = this.#cubeTextureViewCache.get(targetGPUTexture);
        if (!textureViewMap) {
            textureViewMap = new Map();
            this.#cubeTextureViewCache.set(targetGPUTexture, textureViewMap);
        }
        const effectiveDescriptor: GPUTextureViewDescriptor = viewDescriptor || (
            cubeTexture instanceof GPUTexture
                ? CubeTexture.defaultViewDescriptor
                : (cubeTexture?.viewDescriptor || CubeTexture.defaultViewDescriptor)
        );
        const cacheKey = this.#createDescriptorKey(effectiveDescriptor);
        let cachedView = textureViewMap.get(cacheKey);
        if (!cachedView) {
            const targetDescriptor = {
                ...effectiveDescriptor,
                label: targetGPUTexture.label
            };
            cachedView = targetGPUTexture.createView(targetDescriptor);
            if (cachedView) textureViewMap.set(cacheKey, cachedView);
        }
        return cachedView ?? null;
    }

    /**
     * [KO] 지정된 `GPUTexture`와 연관된 캐시된 뷰 항목을 모두 제거합니다.
     * [EN] Clears all cached view entries associated with the specified `GPUTexture`.
     *
     * @param texture -
     * [KO] 캐시를 비울 `GPUTexture`
     * [EN] `GPUTexture` whose cached views should be cleared
     */
    clearTexture(texture: GPUTexture): void {
        this.#bitmapTextureViewCache.get(texture)?.clear();
        this.#bitmapTextureViewCache.delete(texture);
        this.#cubeTextureViewCache.get(texture)?.clear();
        this.#cubeTextureViewCache.delete(texture);
    }

    #createDescriptorKey(viewDescriptor?: GPUTextureViewDescriptor): string {
        if (!viewDescriptor) return 'default';
        return `${viewDescriptor.format ?? ''}|${viewDescriptor.dimension ?? ''}|${viewDescriptor.usage ?? ''}|${viewDescriptor.aspect ?? ''}|${viewDescriptor.baseMipLevel ?? ''}|${viewDescriptor.mipLevelCount ?? ''}|${viewDescriptor.baseArrayLayer ?? ''}|${viewDescriptor.arrayLayerCount ?? ''}`;
    }
}

Object.freeze(TextureViewCache);
export default TextureViewCache;
