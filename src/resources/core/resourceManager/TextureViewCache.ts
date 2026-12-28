import CubeTexture from "../../texture/CubeTexture";
import EmptyResourcePool from "./EmptyResourcePool";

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
    readonly #bitmapTextureViewCache: WeakMap<GPUTexture, Map<string, GPUTextureView>> = new WeakMap();
    readonly #cubeTextureViewCache: WeakMap<GPUTexture, Map<string, GPUTextureView>> = new WeakMap();
    readonly #emptyResourcePool: EmptyResourcePool;

    constructor(emptyResourcePool: EmptyResourcePool) {
        this.#emptyResourcePool = emptyResourcePool;
    }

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
