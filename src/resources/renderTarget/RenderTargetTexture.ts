import RedGPUContext from "../../context/RedGPUContext";
import validateUintRange from "../../runtimeChecker/validateFunc/validateUintRange";
import getMipLevelCount from "../../utils/texture/getMipLevelCount";
import ResourceStateBitmapTexture from "../core/resourceManager/resourceState/texture/ResourceStateBitmapTexture";
import ADirectTexture from "../texture/core/ADirectTexture";

const MANAGED_STATE_KEY = 'managedBitmapTextureState';

/**
 * [KO] `RenderTargetTexture` 생성자 옵션 인터페이스입니다.
 * [EN] Options interface for the `RenderTargetTexture` constructor.
 * @category RenderTarget
 */
export interface RenderTargetTextureOptions {
    /**
     * [KO] 렌더 타겟 텍스처 가로 해상도 (픽셀, 기본값: `512`)
     * [EN] Render target texture width in pixels (default: `512`)
     */
    width?: number;
    /**
     * [KO] 렌더 타겟 텍스처 세로 해상도 (픽셀, 기본값: `512`)
     * [EN] Render target texture height in pixels (default: `512`)
     */
    height?: number;
    /**
     * [KO] 컬러 어태치먼트 GPU 텍스처 포맷 (기본값: `navigator.gpu.getPreferredCanvasFormat()`)
     * [EN] Color attachment GPU texture format (default: `navigator.gpu.getPreferredCanvasFormat()`)
     */
    format?: GPUTextureFormat;
    /**
     * [KO] 밉맵 자동 생성 여부 (기본값: `false`)
     * [EN] Whether to automatically generate mipmaps after rendering (default: `false`)
     */
    useMipmap?: boolean;
    /**
     * [KO] 디버그용 레이블 (선택)
     * [EN] Optional debug label
     */
    label?: string;
}

/**
 * [KO] 씬을 화면이 아닌 오프스크린 `GPUTexture`로 렌더링하여 머티리얼 텍스처로 바로 재사용할 수 있는 범용 렌더 타겟 텍스처 클래스입니다.
 * [EN] General-purpose offscreen render target texture class that renders a scene into a `GPUTexture` directly reusable as a material texture.
 *
 * [KO] `ADirectTexture`를 상속하므로 `BitmapMaterial`, `PBRMaterial`, `ShaderMaterial` 등의 텍스처 슬롯에 직접 바인딩할 수 있습니다.
 * [EN] Extends `ADirectTexture`, allowing direct binding to texture slots of `BitmapMaterial`, `PBRMaterial`, and `ShaderMaterial`.
 *
 * ### Example
 * ```typescript
 * const renderTarget = new RedGPU.Resource.RenderTargetTexture(redGPUContext, {
 *     width: 512,
 *     height: 512,
 *     useMipmap: true,
 * });
 * offscreenView.renderTarget = renderTarget;
 * const screenMaterial = new RedGPU.Material.BitmapMaterial(redGPUContext, renderTarget);
 * ```
 *
 * <iframe src="/RedGPU/examples/3d/renderTarget/minimap/"></iframe>
 *
 * @see [RenderTargetTexture Minimap example](/RedGPU/examples/3d/renderTarget/minimap/)
 * @see [RenderTargetTexture Security Monitor example](/RedGPU/examples/3d/renderTarget/securityMonitor/)
 * @see [RenderTargetTexture Planar Reflection example](/RedGPU/examples/3d/renderTarget/planarReflection/)
 * @category RenderTarget
 */
class RenderTargetTexture extends ADirectTexture {
    #width: number = 512;
    #height: number = 512;
    #targetFormat: GPUTextureFormat;
    #useMipmap: boolean = false;
    #label: string = '';
    #renderAttachmentView: GPUTextureView | null = null;
    #textureDescriptor: GPUTextureDescriptor | null = null;
    #destroyed: boolean = false;

    /**
     * [KO] `RenderTargetTexture` 인스턴스를 생성합니다.
     * [EN] Creates a `RenderTargetTexture` instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param options -
     * [KO] 해상도, 포맷, 밉맵, 레이블 설정 옵션
     * [EN] Options for dimensions, format, mipmaps, and label
     */
    constructor(redGPUContext: RedGPUContext, options: RenderTargetTextureOptions = {}) {
        const label = options.label || `RenderTargetTexture`;
        const cacheKey = `${label}_${crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2)}`;
        super(redGPUContext, MANAGED_STATE_KEY, cacheKey);

        this.#label = label;
        this.#targetFormat = options.format ?? (typeof navigator !== 'undefined' && navigator.gpu ? navigator.gpu.getPreferredCanvasFormat() : 'rgba8unorm');
        this.#useMipmap = Boolean(options.useMipmap);

        const width = options.width ?? 512;
        const height = options.height ?? 512;
        this.#validateDimensions(width, height);
        this.#width = width;
        this.#height = height;

        this.registerResource();
        this.#createTexture();
    }

    /**
     * [KO] 렌더 타겟 텍스처의 가로 해상도(픽셀)를 반환합니다.
     * [EN] Returns the width of the render target texture in pixels.
     */
    get width(): number {
        return this.#width;
    }

    /**
     * [KO] 렌더 타겟 텍스처의 세로 해상도(픽셀)를 반환합니다.
     * [EN] Returns the height of the render target texture in pixels.
     */
    get height(): number {
        return this.#height;
    }

    /**
     * [KO] 밉맵 자동 생성 사용 여부를 반환합니다.
     * [EN] Returns whether automatic mipmap generation is enabled.
     */
    get useMipmap(): boolean {
        return this.#useMipmap;
    }

    /**
     * [KO] 렌더 타겟 텍스처 디버그 레이블을 반환합니다.
     * [EN] Returns the debug label of the render target texture.
     */
    get label(): string {
        return this.#label;
    }

    /**
     * [KO] 렌더 패스 컬러 어태치먼트 전용 단일 밉 레벨(`mipLevelCount: 1`) `GPUTextureView`를 반환합니다.
     * [EN] Returns the single-mip (`mipLevelCount: 1`) `GPUTextureView` dedicated to render pass color attachments.
     */
    get renderAttachmentView(): GPUTextureView | null {
        return this.#renderAttachmentView;
    }

    /**
     * [KO] 현재 GPU 텍스처 생성에 사용된 `GPUTextureDescriptor`를 반환합니다.
     * [EN] Returns the `GPUTextureDescriptor` used to create the current GPU texture.
     */
    get textureDescriptor(): GPUTextureDescriptor | null {
        return this.#textureDescriptor;
    }

    /**
     * [KO] 파기 여부를 반환합니다.
     * [EN] Returns whether this render target texture has been destroyed.
     */
    get destroyed(): boolean {
        return this.#destroyed;
    }

    /**
     * [KO] 2D 텍스처 샘플링용 `GPUTextureViewDescriptor`를 반환합니다.
     * [EN] Returns the `GPUTextureViewDescriptor` for 2D texture sampling.
     */
    get viewDescriptor(): GPUTextureViewDescriptor {
        return {
            dimension: '2d',
            format: this.format ?? undefined,
            mipLevelCount: this.mipLevelCount,
            baseMipLevel: 0,
            arrayLayerCount: 1,
            baseArrayLayer: 0,
            aspect: 'all',
        };
    }

    /**
     * [KO] 렌더 타겟 텍스처 해상도를 변경하고 기존 GPU 텍스처를 지연 파기 후 재생성합니다.
     * [EN] Resizes the render target texture, safely defer-destroying the previous GPU texture and recreating it.
     *
     * @param width -
     * [KO] 새 가로 해상도 (픽셀)
     * [EN] New width in pixels
     * @param height -
     * [KO] 새 세로 해상도 (픽셀)
     * [EN] New height in pixels
     */
    resize(width: number, height: number): void {
        if (this.#destroyed || this.redGPUContext?.destroyed) return;
        this.#validateDimensions(width, height);
        if (this.#width === width && this.#height === height) return;

        const prevTexture = this.gpuTexture;
        this.#width = width;
        this.#height = height;
        this.#createTexture();
        if (prevTexture) {
            this.redGPUContext.commandEncoderManager.addDeferredDestroy(prevTexture);
        }
    }

    /**
     * [KO] 렌더 타겟 텍스처와 GPU 리소스를 안전하게 파기하고 VRAM 등록을 해제합니다.
     * [EN] Safely destroys the render target texture and GPU resources, releasing VRAM tracking.
     */
    destroy(): void {
        if (this.#destroyed) return;
        this.#destroyed = true;
        this.#renderAttachmentView = null;
        this.#textureDescriptor = null;
        super.destroy();
    }

    registerResource(): void {
        this.redGPUContext.resourceManager.registerManagementResource(this, new ResourceStateBitmapTexture(this));
    }

    unregisterResource(): void {
        this.redGPUContext.resourceManager.unregisterManagementResource(this);
    }

    #validateDimensions(width: number, height: number): void {
        const maxDim = this.redGPUContext?.gpuDevice?.limits?.maxTextureDimension2D ?? 8192;
        validateUintRange(width, 1, maxDim);
        validateUintRange(height, 1, maxDim);
    }

    #createTexture(): void {
        const resourceManager = this.redGPUContext?.resourceManager;
        if (!resourceManager || this.redGPUContext.destroyed) return;

        const mipLevelCount = this.#useMipmap ? getMipLevelCount(this.#width, this.#height) : 1;
        const descriptor: GPUTextureDescriptor = {
            label: `${this.#label}_${this.#width}x${this.#height}`,
            size: [this.#width, this.#height, 1],
            format: this.#targetFormat,
            mipLevelCount,
            usage:
                GPUTextureUsage.RENDER_ATTACHMENT |
                GPUTextureUsage.TEXTURE_BINDING |
                GPUTextureUsage.COPY_SRC |
                GPUTextureUsage.COPY_DST,
        };
        this.#textureDescriptor = descriptor;
        const texture = resourceManager.createManagedTexture(descriptor);
        this.setGpuTexture(texture);
        this.#renderAttachmentView = texture.createView({
            label: `${this.#label}_AttachmentView`,
            dimension: '2d',
            format: this.#targetFormat,
            baseMipLevel: 0,
            mipLevelCount: 1,
            baseArrayLayer: 0,
            arrayLayerCount: 1,
            aspect: 'all',
        });
    }
}

Object.freeze(RenderTargetTexture);
export default RenderTargetTexture;
