import consoleAndThrowError from "../../../utils/consoleAndThrowError";
import CubeTexture from "../../texture/CubeTexture";
import {GPU_ALLOCATION_CATEGORY, type GPUAllocationCategory} from "./GPU_ALLOCATION_CATEGORY";

type CreateManagedTextureFn = (
    desc: GPUTextureDescriptor,
    category?: GPUAllocationCategory
) => GPUTexture;

type CreateBindGroupLayoutFn = (
    name: string,
    descriptor: GPUBindGroupLayoutDescriptor
) => GPUBindGroupLayout;

/**
 * [KO] 바인드 그룹 슬롯의 폴백(Fallback)용 빈 텍스처 뷰 6종 및 공용 빈 바인드 그룹을 관리하는 내부 풀 클래스입니다.
 * [EN] Internal pool class managing the 6 fallback empty texture views and shared empty bind group resources.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Resource
 */
class EmptyResourcePool {
    #emptyBitmapTextureView: GPUTextureView | null = null;
    #emptyTexture2DArrayView: GPUTextureView | null = null;
    #emptyCubeTextureView: GPUTextureView | null = null;
    #emptyTexture3DView: GPUTextureView | null = null;
    #emptyDepthTextureView: GPUTextureView | null = null;
    #emptyR32FloatTextureView: GPUTextureView | null = null;
    #emptyBindGroupLayout: GPUBindGroupLayout | null = null;
    #emptyBindGroup: GPUBindGroup | null = null;
    #emptyTextures: GPUTexture[] = [];

    get emptyBitmapTextureView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyBitmapTextureView, 'emptyBitmapTextureView');
    }

    get emptyTexture2DArrayView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyTexture2DArrayView, 'emptyTexture2DArrayView');
    }

    get emptyCubeTextureView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyCubeTextureView, 'emptyCubeTextureView');
    }

    get emptyCubeTextureViewOrNull(): GPUTextureView | null {
        return this.#emptyCubeTextureView;
    }

    get emptyTexture3DView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyTexture3DView, 'emptyTexture3DView');
    }

    get emptyDepthTextureView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyDepthTextureView, 'emptyDepthTextureView');
    }

    get emptyR32FloatTextureView(): GPUTextureView {
        return this.#requireInitialized(this.#emptyR32FloatTextureView, 'emptyR32FloatTextureView');
    }

    init(gpuDevice: GPUDevice, createManagedTexture: CreateManagedTextureFn): void {
        const emptyBitmapTexture = createManagedTexture({
            size: {width: 1, height: 1, depthOrArrayLayers: 1},
            format: 'rgba8unorm',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
            label: 'EMPTY_BITMAP_TEXTURE',
        }, GPU_ALLOCATION_CATEGORY.OTHER);
        this.#emptyTextures.push(emptyBitmapTexture);
        this.#emptyBitmapTextureView = emptyBitmapTexture.createView({label: emptyBitmapTexture.label});
        const transparentPixel = new Uint8Array([0, 0, 0, 0]);
        gpuDevice.queue.writeTexture(
            {texture: emptyBitmapTexture},
            transparentPixel,
            {bytesPerRow: 4, rowsPerImage: 1},
            {width: 1, height: 1, depthOrArrayLayers: 1}
        );

        const emptyTexture2DArray = createManagedTexture({
            size: {width: 1, height: 1, depthOrArrayLayers: 1},
            format: 'rgba8unorm',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
            label: 'EMPTY_TEXTURE_2D_ARRAY',
        }, GPU_ALLOCATION_CATEGORY.OTHER);
        this.#emptyTextures.push(emptyTexture2DArray);
        this.#emptyTexture2DArrayView = emptyTexture2DArray.createView({
            label: emptyTexture2DArray.label,
            dimension: '2d-array'
        });
        gpuDevice.queue.writeTexture(
            {texture: emptyTexture2DArray},
            transparentPixel,
            {bytesPerRow: 4, rowsPerImage: 1},
            {width: 1, height: 1, depthOrArrayLayers: 1}
        );

        const emptyCubeTexture = createManagedTexture({
            size: {width: 1, height: 1, depthOrArrayLayers: 6},
            format: 'rgba8unorm',
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
            label: 'EMPTY_CUBE_TEXTURE',
        }, GPU_ALLOCATION_CATEGORY.OTHER);
        this.#emptyTextures.push(emptyCubeTexture);
        this.#emptyCubeTextureView = emptyCubeTexture.createView(CubeTexture.defaultViewDescriptor);
        const cubeTransparentPixels = new Uint8Array([0, 0, 0, 0]);
        for (let i = 0; i < 6; i++) {
            gpuDevice.queue.writeTexture(
                {texture: emptyCubeTexture, origin: {x: 0, y: 0, z: i}},
                cubeTransparentPixels,
                {bytesPerRow: 4, rowsPerImage: 1},
                {width: 1, height: 1, depthOrArrayLayers: 1}
            );
        }

        const emptyTexture3D = createManagedTexture({
            size: {width: 1, height: 1, depthOrArrayLayers: 1},
            dimension: '3d',
            format: 'rgba8unorm',
            usage: GPUTextureUsage.TEXTURE_BINDING,
            label: 'EMPTY_TEXTURE_3D',
        }, GPU_ALLOCATION_CATEGORY.OTHER);
        this.#emptyTextures.push(emptyTexture3D);
        this.#emptyTexture3DView = emptyTexture3D.createView({
            label: emptyTexture3D.label,
            dimension: '3d'
        });

        const emptyDepthTexture = createManagedTexture({
            size: {width: 1, height: 1, depthOrArrayLayers: 1},
            format: 'depth32float',
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
            label: 'EMPTY_DEPTH_TEXTURE',
        }, GPU_ALLOCATION_CATEGORY.OTHER);
        this.#emptyTextures.push(emptyDepthTexture);
        this.#emptyDepthTextureView = emptyDepthTexture.createView({label: emptyDepthTexture.label});

        const emptyR32FloatTexture = createManagedTexture({
            size: {width: 1, height: 1, depthOrArrayLayers: 1},
            format: 'r32float',
            usage: GPUTextureUsage.TEXTURE_BINDING,
            label: 'EMPTY_R32FLOAT_TEXTURE',
        }, GPU_ALLOCATION_CATEGORY.OTHER);
        this.#emptyTextures.push(emptyR32FloatTexture);
        this.#emptyR32FloatTextureView = emptyR32FloatTexture.createView({label: emptyR32FloatTexture.label});
    }

    getEmptyBindGroupLayout(createBindGroupLayout: CreateBindGroupLayoutFn): GPUBindGroupLayout {
        if (!this.#emptyBindGroupLayout) {
            this.#emptyBindGroupLayout = createBindGroupLayout(
                'RedGPU_ResourceManager_EmptyBindGroupLayout',
                {entries: []}
            );
        }
        return this.#emptyBindGroupLayout;
    }

    getEmptyBindGroup(gpuDevice: GPUDevice, createBindGroupLayout: CreateBindGroupLayoutFn): GPUBindGroup {
        if (!this.#emptyBindGroup) {
            this.#emptyBindGroup = gpuDevice.createBindGroup({
                label: 'RedGPU_ResourceManager_EmptyBindGroup',
                layout: this.getEmptyBindGroupLayout(createBindGroupLayout),
                entries: [],
            });
        }
        return this.#emptyBindGroup;
    }

    destroy(): void {
        this.#emptyBitmapTextureView = null;
        this.#emptyTexture2DArrayView = null;
        this.#emptyCubeTextureView = null;
        this.#emptyTexture3DView = null;
        this.#emptyDepthTextureView = null;
        this.#emptyR32FloatTextureView = null;
        for (const texture of this.#emptyTextures) {
            try {
                texture.destroy();
            } catch {
            }
        }
        this.#emptyTextures.length = 0;
        this.#emptyBindGroupLayout = null;
        this.#emptyBindGroup = null;
    }

    #requireInitialized<T>(value: T | null, name: string): T {
        if (value === null) {
            consoleAndThrowError(`ResourceManager.${name} is not initialized or already destroyed.`);
        }
        return value;
    }
}

Object.freeze(EmptyResourcePool);
export default EmptyResourcePool;
