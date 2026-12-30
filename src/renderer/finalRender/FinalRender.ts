import OrthographicCamera from "../../camera/camera/OrthographicCamera";
import PerspectiveCamera from "../../camera/camera/PerspectiveCamera";
import IsometricController from "../../camera/controller/IsometricController";
import consoleAndThrowError from "../../utils/consoleAndThrowError";
import getPreferredSrgbFormat from "../../utils/texture/getPreferredSrgbFormat";
import RedGPUContext from "../../context/RedGPUContext";
import View3D from "../../display/view/View3D";
import GPU_BLEND_FACTOR from "../../gpuConst/GPU_BLEND_FACTOR";
import GPU_BLEND_OPERATION from "../../gpuConst/GPU_BLEND_OPERATION";
import GPU_LOAD_OP from "../../gpuConst/GPU_LOAD_OP";
import GPU_STORE_OP from "../../gpuConst/GPU_STORE_OP";
import {getUnionBindGroupLayoutDescriptorFromShaderInfos} from "../../material/core";
import Sampler from "../../resources/sampler/Sampler";
import RenderTargetTexture from "../../resources/renderTarget/RenderTargetTexture";
import {COMMAND_ENCODER_TYPE} from "../../commandEncoderManager/COMMAND_ENCODER_TYPE";
import type {WGSLParsedResult} from "../../resources/wgslParser/core/WGSLParserTypes";

import fragmentModuleSource from './fragment.wgsl'
import vertexModuleSource from './vertex.wgsl'


const UNIFORM_BUFFER_SIZE = 48
const UNIFORM_FLOAT_COUNT = 12
const AA_MODE_COUNT = 3

const AA_MODE = {
    NONE: 0,
    FXAA: 1,
    CAS: 2,
} as const
Object.freeze(AA_MODE)

const FRAGMENT_ENTRY_POINTS = Object.freeze([
    'mainNone',
    'mainFXAA',
    'mainCAS',
])

const FINAL_RENDER_TEXTURE_VIEW_DESCRIPTOR: GPUTextureViewDescriptor = Object.freeze({
    label: 'FINAL_RENDER',
})
const CLEAR_COLOR_TRANSPARENT: GPUColorDict = Object.freeze({
    r: 0,
    g: 0,
    b: 0,
    a: 0,
})

/**
 * [KO] 최종 렌더 패스에서 사용되는 컬러 어태치먼트 확장 인터페이스입니다.
 * [EN] Extended color attachment interface used in the final render pass.
 * @category Renderer
 */
export interface FinalRenderPassColorAttachment extends GPURenderPassColorAttachment {
    /**
     * [KO] 컬러 어태치먼트 대상 텍스처 뷰
     * [EN] Target texture view for the color attachment
     */
    view: GPUTextureView;
    /**
     * [KO] MSAA 리졸브 대상 텍스처 뷰
     * [EN] Resolve target texture view for MSAA
     */
    resolveTarget?: GPUTextureView;
    /**
     * [KO] 후처리 효과가 적용된 결과 텍스처 뷰
     * [EN] Result texture view with post-effects applied
     */
    postEffectView?: GPUTextureView;
    /**
     * [KO] 피킹 결과 텍스처 뷰
     * [EN] Picking result texture view
     */
    pickingView?: GPUTextureView;
}

/**
 * [KO] 최종 렌더 패스 및 뷰 렌더링에서 사용되는 렌더 패스 디스크립터 확장 인터페이스입니다.
 * [EN] Extended render pass descriptor interface used in view rendering and the final render pass.
 * @category Renderer
 */
export interface FinalRenderPassDescriptor extends GPURenderPassDescriptor {
    /**
     * [KO] 컬러 어태치먼트 배열
     * [EN] Array of color attachments
     */
    colorAttachments: FinalRenderPassColorAttachment[];
}

/**
 * [KO] 개별 뷰(`View3D`)의 렌더링 결과 텍스처들을 최종 캔버스 화면에 합성하여 출력하는 클래스입니다.
 * [EN] Class that composites and outputs rendering result textures of individual views (`View3D`) onto the final canvas screen.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Renderer
 */
class FinalRender {
    #vertexState: GPUVertexState | null = null
    #fragmentShader: GPUShaderModule | null = null
    #bindGroupLayout: GPUBindGroupLayout | null = null
    #bindGroupCache: WeakMap<GPUTextureView, GPUBindGroup>[] = []
    #pipelines: Map<GPUTextureFormat, GPURenderPipeline[]> = new Map()
    #sampler: Sampler | null = null
    #uniformBuffers: GPUBuffer[] = []
    #uniformDataList: Float32Array[] = []
    #prevUniformDataList: Float64Array[] = []
    #offscreenUniformBuffer: GPUBuffer | null = null
    #offscreenUniformData: Float32Array | null = null
    #offscreenPrevUniformData: Float64Array | null = null
    #offscreenBindGroupCache: WeakMap<GPUTextureView, GPUBindGroup> = new WeakMap()
    #lastUpdateMSAAID: string | null = null
    #VERTEX_SHADER_INFO: WGSLParsedResult | null = null
    #FRAGMENT_SHADER_INFO: WGSLParsedResult | null = null
    #colorAttachment: GPURenderPassColorAttachment | null = null
    #renderPassDescriptor: GPURenderPassDescriptor | null = null
    #currentRedGPUContext: RedGPUContext | null = null
    #currentRenderPassDescriptorList: (FinalRenderPassDescriptor | null)[] | null = null
    #currentTargetViewList: View3D[] | null = null
    #currentCanvasW: number = 0
    #currentCanvasH: number = 0
    #currentDirtyMSAA: boolean = false
    #currentTargetFormat: GPUTextureFormat = 'bgra8unorm'
    #currentOffscreenView: View3D | null = null
    #currentOffscreenRenderPassDesc: FinalRenderPassDescriptor | null = null
    #currentRangeStart: number = 0
    #currentRangeEnd: number = 0
    #direct2DClearColor: GPUColorDict = {r: 0, g: 0, b: 0, a: 0}
    #srgbTextureViewDescriptor: GPUTextureViewDescriptor = {
        label: 'FINAL_RENDER_DIRECT_2D_SRGB',
        format: undefined,
    }

    /**
     * [KO] `FinalRender` 인스턴스를 생성합니다.
     * [EN] Creates a `FinalRender` instance.
     */
    constructor() {
    }

    /**
     * [KO] `FinalRender` 내부에서 생성된 WebGPU 버퍼, 셰이더 모듈, 파이프라인 및 바인드 그룹 캐시 자원을 모두 해제합니다.
     * [EN] Releases all WebGPU buffers, shader modules, pipelines, and bind group cache resources created within `FinalRender`.
     */
    destroy(): void {
        this.#FRAGMENT_SHADER_INFO = null
        this.#VERTEX_SHADER_INFO = null

        this.#uniformBuffers.forEach(buffer => {
            if (buffer) buffer.destroy();
        });
        this.#uniformBuffers = [];
        this.#uniformDataList = [];
        this.#prevUniformDataList = [];
        if (this.#offscreenUniformBuffer) {
            this.#offscreenUniformBuffer.destroy();
            this.#offscreenUniformBuffer = null;
        }
        this.#offscreenUniformData = null;
        this.#offscreenPrevUniformData = null;
        this.#offscreenBindGroupCache = new WeakMap();

        this.#fragmentShader = null;
        this.#pipelines.clear();
        this.#vertexState = null;

        this.#bindGroupLayout = null;
        this.#sampler = null;
        this.#lastUpdateMSAAID = null;

        this.#bindGroupCache = [];
        this.#colorAttachment = null;
        this.#renderPassDescriptor = null;
        this.#currentRedGPUContext = null;
        this.#currentRenderPassDescriptorList = null;
        this.#currentTargetViewList = null;
        this.#currentOffscreenView = null;
        this.#currentOffscreenRenderPassDesc = null;


    }

    /**
     * [KO] 전달된 뷰별 렌더 패스 디스크립터 목록의 결과물들을 최종 캔버스에 렌더링합니다.
     * [EN] Renders the outputs of the given per-view render pass descriptor list onto the final canvas.
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     * @param viewList_renderPassDescriptorList -
     * [KO] 렌더링할 뷰별 렌더 패스 디스크립터 배열
     * [EN] Array of per-view render pass descriptors to render
     * @param targetViewList -
     * [KO] 렌더링 대상 뷰 배열 (생략 시 `redGPUContext.viewList` 사용)
     * [EN] Array of target views to render (defaults to `redGPUContext.viewList` if omitted)
     */
    render(
        redGPUContext: RedGPUContext,
        viewList_renderPassDescriptorList: (FinalRenderPassDescriptor | null)[],
        targetViewList?: View3D[]
    ): void {
        const {sizeManager, antialiasingManager, commandEncoderManager} = redGPUContext
        const {msaaID} = antialiasingManager
        const canvasPixelRectArray = sizeManager.pixelRectArray
        const canvasW = canvasPixelRectArray[2]
        const canvasH = canvasPixelRectArray[3]

        if (canvasW === 0 || canvasH === 0) return
        const targetViews = targetViewList || redGPUContext.viewList
        const len = targetViews.length
        if (len === 0) return

        const dirtyMSAA = this.#lastUpdateMSAAID !== msaaID
        const presentationFormat = navigator.gpu.getPreferredCanvasFormat()
        const srgbFormat: GPUTextureFormat = getPreferredSrgbFormat(presentationFormat)
        const swapchainTexture = redGPUContext.gpuContext.getCurrentTexture()

        this.#currentRedGPUContext = redGPUContext
        this.#currentRenderPassDescriptorList = viewList_renderPassDescriptorList
        this.#currentTargetViewList = targetViews
        this.#currentCanvasW = canvasW
        this.#currentCanvasH = canvasH
        this.#currentDirtyMSAA = dirtyMSAA
        this.#currentTargetFormat = presentationFormat

        let isFirstPass = true
        let i = 0
        try {
            while (i < len) {
                const isDirect = Boolean(
                    targetViews[i]?.renderViewStateData?.isDirect2DOverlay
                    && !viewList_renderPassDescriptorList[i]
                )
                const start = i
                i++
                while (
                    i < len
                    && Boolean(targetViews[i]?.renderViewStateData?.isDirect2DOverlay && !viewList_renderPassDescriptorList[i]) === isDirect
                    ) {
                    i++
                }
                this.#currentRangeStart = start
                this.#currentRangeEnd = i

                if (isDirect) {
                    this.#srgbTextureViewDescriptor.format = srgbFormat
                    const colorAttachment = this.#ensureColorAttachment(swapchainTexture.createView(this.#srgbTextureViewDescriptor))
                    colorAttachment.loadOp = isFirstPass ? GPU_LOAD_OP.CLEAR : GPU_LOAD_OP.LOAD
                    if (isFirstPass) {
                        const bgLinear = redGPUContext.backgroundColor.rgbNormalLinear
                        const bgA = redGPUContext.backgroundColor.rgbaNormal[3]
                        this.#direct2DClearColor.r = bgLinear[0] * bgA
                        this.#direct2DClearColor.g = bgLinear[1] * bgA
                        this.#direct2DClearColor.b = bgLinear[2] * bgA
                        this.#direct2DClearColor.a = bgA
                        colorAttachment.clearValue = this.#direct2DClearColor
                    }
                    if (this.#renderPassDescriptor) {
                        commandEncoderManager.addMainRenderPass(this.#renderPassDescriptor, this.#executeDirect2DOverlayPass)
                    }
                } else {
                    const colorAttachment = this.#ensureColorAttachment(swapchainTexture.createView(FINAL_RENDER_TEXTURE_VIEW_DESCRIPTOR))
                    colorAttachment.loadOp = isFirstPass ? GPU_LOAD_OP.CLEAR : GPU_LOAD_OP.LOAD
                    if (isFirstPass) {
                        const bgRGBA = redGPUContext.backgroundColor.rgbaNormal
                        const bgA = bgRGBA[3]
                        this.#direct2DClearColor.r = bgRGBA[0] * bgA
                        this.#direct2DClearColor.g = bgRGBA[1] * bgA
                        this.#direct2DClearColor.b = bgRGBA[2] * bgA
                        this.#direct2DClearColor.a = bgA
                        colorAttachment.clearValue = this.#direct2DClearColor
                    } else {
                        colorAttachment.clearValue = CLEAR_COLOR_TRANSPARENT
                    }
                    if (this.#renderPassDescriptor) {
                        commandEncoderManager.addMainRenderPass(this.#renderPassDescriptor, this.#executeRenderPass)
                    }
                }
                isFirstPass = false
            }
        } finally {
            if (this.#colorAttachment) {
                this.#colorAttachment.view = redGPUContext.resourceManager.emptyBitmapTextureView
                this.#colorAttachment.loadOp = GPU_LOAD_OP.CLEAR
                this.#colorAttachment.clearValue = CLEAR_COLOR_TRANSPARENT
            }
            this.#currentRedGPUContext = null
            this.#currentRenderPassDescriptorList = null
            this.#currentTargetViewList = null
            this.#currentRangeStart = 0
            this.#currentRangeEnd = 0
        }
        this.#lastUpdateMSAAID = msaaID
    }

    /**
     * [KO] 단일 뷰의 렌더링 결과물을 오프스크린 `RenderTargetTexture`에 출력하고 필요 시 밉맵을 생성합니다.
     * [EN] Outputs a single view's rendered result to an offscreen `RenderTargetTexture` and generates mipmaps if enabled.
     *
     * @param redGPUContext -
     * [KO] `RedGPUContext` 인스턴스
     * [EN] `RedGPUContext` instance
     * @param view -
     * [KO] 오프스크린 렌더링된 `View3D` 인스턴스
     * [EN] Offscreen-rendered `View3D` instance
     * @param renderPassDescriptor -
     * [KO] 뷰의 렌더 패스 디스크립터
     * [EN] Render pass descriptor of the view
     * @param renderTarget -
     * [KO] 출력 대상 `RenderTargetTexture` 인스턴스
     * [EN] Destination `RenderTargetTexture` instance
     */
    renderToTarget(
        redGPUContext: RedGPUContext,
        view: View3D,
        renderPassDescriptor: FinalRenderPassDescriptor,
        renderTarget: RenderTargetTexture
    ): void {
        if (!renderTarget || renderTarget.destroyed || !renderTarget.renderAttachmentView) return;
        const {antialiasingManager, commandEncoderManager, resourceManager} = redGPUContext;
        const {msaaID} = antialiasingManager;
        const targetW = renderTarget.width;
        const targetH = renderTarget.height;
        const targetFormat = renderTarget.format;
        if (targetW === 0 || targetH === 0 || !targetFormat) return;

        const dirtyMSAA = this.#lastUpdateMSAAID !== msaaID;
        const colorAttachment = this.#ensureColorAttachment(renderTarget.renderAttachmentView);
        colorAttachment.loadOp = GPU_LOAD_OP.CLEAR;
        colorAttachment.clearValue = CLEAR_COLOR_TRANSPARENT;
        this.#currentRedGPUContext = redGPUContext;
        this.#currentOffscreenView = view;
        this.#currentOffscreenRenderPassDesc = renderPassDescriptor;
        this.#currentCanvasW = targetW;
        this.#currentCanvasH = targetH;
        this.#currentDirtyMSAA = dirtyMSAA;
        this.#currentTargetFormat = targetFormat;
        try {
            if (this.#renderPassDescriptor) {
                commandEncoderManager.addMainRenderPass(this.#renderPassDescriptor, this.#executeOffscreenRenderPass);
            }
        } finally {
            if (this.#colorAttachment) {
                this.#colorAttachment.view = resourceManager.emptyBitmapTextureView;
            }
            this.#currentRedGPUContext = null;
            this.#currentOffscreenView = null;
            this.#currentOffscreenRenderPassDesc = null;
        }
        this.#lastUpdateMSAAID = msaaID;

        if (renderTarget.useMipmap && renderTarget.gpuTexture && renderTarget.textureDescriptor) {
            resourceManager.mipmapGenerator.generateMipmap(
                renderTarget.gpuTexture,
                renderTarget.textureDescriptor,
                true,
                COMMAND_ENCODER_TYPE.MAIN
            );
        }
    }

    #executeRenderPass = (finalRenderPassEnc: GPURenderPassEncoder): void => {
        const redGPUContext = this.#currentRedGPUContext
        const viewList_renderPassDescriptorList = this.#currentRenderPassDescriptorList
        const targetViewList = this.#currentTargetViewList
        if (!redGPUContext || !viewList_renderPassDescriptorList || !targetViewList) return
        const canvasW = this.#currentCanvasW
        const canvasH = this.#currentCanvasH
        const dirtyMSAA = this.#currentDirtyMSAA

        finalRenderPassEnc.setViewport(0, 0, canvasW, canvasH, 0, 1);
        finalRenderPassEnc.setScissorRect(0, 0, canvasW, canvasH);
        if (!this.#bindGroupLayout || dirtyMSAA) {
            this.#initGPUDetails(redGPUContext);
            this.#bindGroupCache.length = 0;
            this.#offscreenBindGroupCache = new WeakMap();
            this.#pipelines.clear();
        }
        this.#renderViewList(
            redGPUContext,
            finalRenderPassEnc,
            viewList_renderPassDescriptorList,
            targetViewList,
            canvasW,
            canvasH,
            this.#currentTargetFormat,
            this.#currentRangeStart,
            this.#currentRangeEnd
        )
    }

    #executeDirect2DOverlayPass = (direct2DPassEnc: GPURenderPassEncoder): void => {
        const targetViews = this.#currentTargetViewList
        if (!targetViews) return
        const canvasW = this.#currentCanvasW
        const canvasH = this.#currentCanvasH
        const start = this.#currentRangeStart
        const end = this.#currentRangeEnd

        for (let index = start; index < end; index++) {
            const view = targetViews[index]
            if (!view) continue
            const bundles = view.renderViewStateData.renderBundleResults.bundleListBasicList
            if (bundles.length === 0) continue

            const rect = view.pixelRectArray
            const vx = rect[0]
            const vy = rect[1]
            const vw = rect[2]
            const vh = rect[3]
            if (vw <= 0 || vh <= 0) continue

            // Scissor rect는 반드시 캔버스 경계 [0..canvasW, 0..canvasH] 내부로 클램핑
            const scX = Math.max(0, Math.min(canvasW, Math.floor(vx)))
            const scY = Math.max(0, Math.min(canvasH, Math.floor(vy)))
            const scRight = Math.max(scX, Math.min(canvasW, Math.ceil(vx + vw)))
            const scBottom = Math.max(scY, Math.min(canvasH, Math.ceil(vy + vh)))
            const scW = scRight - scX
            const scH = scBottom - scY
            if (scW <= 0 || scH <= 0) continue

            direct2DPassEnc.setViewport(vx, vy, vw, vh, 0, 1)
            direct2DPassEnc.setScissorRect(scX, scY, scW, scH)
            direct2DPassEnc.executeBundles(bundles)
        }
    }

    #executeOffscreenRenderPass = (finalRenderPassEnc: GPURenderPassEncoder): void => {
        const redGPUContext = this.#currentRedGPUContext;
        const targetView = this.#currentOffscreenView;
        const renderPassDesc = this.#currentOffscreenRenderPassDesc;
        if (!redGPUContext || !targetView || !renderPassDesc) return;
        const targetW = this.#currentCanvasW;
        const targetH = this.#currentCanvasH;
        const dirtyMSAA = this.#currentDirtyMSAA;
        const targetFormat = this.#currentTargetFormat;

        finalRenderPassEnc.setViewport(0, 0, targetW, targetH, 0, 1);
        finalRenderPassEnc.setScissorRect(0, 0, targetW, targetH);
        if (!this.#bindGroupLayout || dirtyMSAA) {
            this.#initGPUDetails(redGPUContext);
            this.#bindGroupCache.length = 0;
            this.#offscreenBindGroupCache = new WeakMap();
            this.#pipelines.clear();
        }

        const attachment = renderPassDesc.colorAttachments[0];
        const gpuTextureView = attachment?.postEffectView || attachment?.pickingView || attachment?.resolveTarget || attachment?.view;
        if (!gpuTextureView) return;
        const hasPostEffectView = Boolean(attachment?.postEffectView) && !attachment?.pickingView;

        this.#validateOffscreenGpuDetails(redGPUContext);
        const pipelineKey = this.#updateOffscreenUniforms(targetView, hasPostEffectView);
        const pipeline = this.#getPipeline(redGPUContext, pipelineKey, targetFormat);
        finalRenderPassEnc.setPipeline(pipeline);

        let bindGroup = this.#offscreenBindGroupCache.get(gpuTextureView);
        if (!bindGroup) {
            const layout = this.#bindGroupLayout;
            const sampler = this.#sampler;
            const offscreenUniformBuffer = this.#offscreenUniformBuffer;
            if (!layout || !sampler || !offscreenUniformBuffer) return;
            bindGroup = redGPUContext.gpuDevice.createBindGroup({
                layout,
                label: 'FINAL_RENDER_OFFSCREEN_BIND_GROUP_DESCRIPTOR',
                entries: [
                    {binding: 0, resource: sampler.gpuSampler},
                    {binding: 1, resource: gpuTextureView},
                    {
                        binding: 2,
                        resource: {
                            buffer: offscreenUniformBuffer,
                            offset: 0,
                            size: offscreenUniformBuffer.size,
                        },
                    },
                ],
            });
            this.#offscreenBindGroupCache.set(gpuTextureView, bindGroup);
        }
        finalRenderPassEnc.setBindGroup(0, bindGroup);
        finalRenderPassEnc.draw(6, 1, 0, 0);
    }

    #ensureColorAttachment(view: GPUTextureView): GPURenderPassColorAttachment {
        if (!this.#colorAttachment) {
            this.#colorAttachment = {
                view,
                clearValue: CLEAR_COLOR_TRANSPARENT,
                loadOp: GPU_LOAD_OP.CLEAR,
                storeOp: GPU_STORE_OP.STORE
            };
            this.#renderPassDescriptor = {
                colorAttachments: [this.#colorAttachment]
            };
        } else {
            this.#colorAttachment.view = view;
        }
        return this.#colorAttachment;
    }

    #renderViewList(
        redGPUContext: RedGPUContext,
        finalRenderPassEnc: GPURenderPassEncoder,
        viewList_renderPassDescriptorList: (FinalRenderPassDescriptor | null)[],
        viewList: View3D[],
        canvasW: number,
        canvasH: number,
        targetFormat: GPUTextureFormat,
        rangeStart: number = 0,
        rangeEnd: number = viewList_renderPassDescriptorList.length
    ) {
        if (rangeEnd <= rangeStart) return

        let currentPipeline: GPURenderPipeline | null = null

        for (let index = rangeStart; index < rangeEnd; index++) {
            const renderPassDesc = viewList_renderPassDescriptorList[index]
            if (!renderPassDesc) continue
            const attachment = renderPassDesc.colorAttachments[0]
            const gpuTextureView = attachment?.postEffectView || attachment?.pickingView || attachment?.resolveTarget || attachment?.view
            if (!gpuTextureView) continue
            const hasPostEffectView = Boolean(attachment?.postEffectView) && !attachment?.pickingView
            const targetView = viewList[index]

            this.#validateViewGpuDetails(redGPUContext, index)

            const pipelineKey = this.#updateViewUniforms(targetView, index, hasPostEffectView, canvasW, canvasH)
            const pipeline = this.#getPipeline(redGPUContext, pipelineKey, targetFormat)
            if (currentPipeline !== pipeline) {
                finalRenderPassEnc.setPipeline(pipeline)
                currentPipeline = pipeline
            }

            const bindGroup = this.#getBindGroup(redGPUContext, index, gpuTextureView)
            finalRenderPassEnc.setBindGroup(0, bindGroup)
            finalRenderPassEnc.draw(6, 1, 0, 0)
        }
    }

    #updateViewUniforms(
        view: View3D,
        index: number,
        hasPostEffectView: boolean,
        canvasW: number,
        canvasH: number
    ): number {
        const {scene, redGPUContext, pixelRectArray} = view
        const {gpuDevice, antialiasingManager} = redGPUContext
        const viewX = pixelRectArray[0]
        const viewY = pixelRectArray[1]
        const viewW = pixelRectArray[2]
        const viewH = pixelRectArray[3]

        // 1. NDC Scale & Offset (mat4 직교 투영과 0 ULP 동치)
        const invCanvasW2 = 2.0 / canvasW
        const invCanvasH2 = 2.0 / canvasH
        const halfViewW = viewW * 0.5
        const halfViewH = viewH * 0.5
        const ndcScaleX = invCanvasW2 * halfViewW
        const ndcScaleY = invCanvasH2 * halfViewH
        const ndcOffsetX = invCanvasW2 * (halfViewW + viewX) - 1.0
        const ndcOffsetY = invCanvasH2 * (canvasH - halfViewH - viewY) - 1.0

        // 2. 프리멀티플라이드 배경색 알파 합성 (index === 0만 Context 배경 포함, 오버레이 뷰는 Scene 배경만 반영)
        const {backgroundColor, useBackgroundColor} = scene
        const useContextBg = index === 0
        const contextRGBA = redGPUContext.backgroundColor.rgbaNormal
        const cA = useContextBg ? contextRGBA[3] : 0
        const cR = useContextBg ? contextRGBA[0] * cA : 0
        const cG = useContextBg ? contextRGBA[1] * cA : 0
        const cB = useContextBg ? contextRGBA[2] * cA : 0

        let outR = cR
        let outG = cG
        let outB = cB
        let outA = cA
        if (useBackgroundColor) {
            const sceneRGBA = backgroundColor.rgbaNormal
            const sA = sceneRGBA[3]
            const invSA = 1.0 - sA
            outR = sceneRGBA[0] * sA + cR * invSA
            outG = sceneRGBA[1] * sA + cG * invSA
            outB = sceneRGBA[2] * sA + cB * invSA
            outA = sA + cA * invSA
        }

        // 3. AA 모드 및 샤프닝/서브픽셀 파라미터 결정
        let aaMode: number = AA_MODE.NONE
        let casPeak = 0
        let subpix = 0
        let edgeThreshold = 0
        let edgeThresholdMin = 0
        if (hasPostEffectView) {
            const {useFXAA, useTAA} = antialiasingManager
            const isTAASupported =
                view instanceof View3D &&
                view.rawCamera instanceof PerspectiveCamera &&
                !(view.rawCamera instanceof OrthographicCamera) &&
                !(view.camera instanceof IsometricController)
            if (useFXAA || (useTAA && !isTAASupported)) {
                const {fxaa} = view
                aaMode = AA_MODE.FXAA
                subpix = fxaa.subpix
                edgeThreshold = fxaa.edgeThreshold
                edgeThresholdMin = fxaa.edgeThresholdMin
            } else if (useTAA && isTAASupported) {
                const {sharpness} = view.taa
                if (sharpness > 0) {
                    aaMode = AA_MODE.CAS
                    casPeak = -1.0 / (8.0 - 3.0 * sharpness)
                }
            }
        }

        const isOpaque = outA >= 1.0
        const pipelineKey = isOpaque ? aaMode : aaMode + AA_MODE_COUNT

        // 4. Dirty-Only Uniform Buffer 업로드 (16B × 3 = 48B)
        const prev = this.#prevUniformDataList[index]
        if (
            prev[0] === ndcScaleX && prev[1] === ndcScaleY && prev[2] === ndcOffsetX && prev[3] === ndcOffsetY &&
            prev[4] === outR && prev[5] === outG && prev[6] === outB && prev[7] === outA &&
            prev[8] === casPeak && prev[9] === subpix && prev[10] === edgeThreshold && prev[11] === edgeThresholdMin
        ) {
            return pipelineKey
        }

        prev[0] = ndcScaleX;
        prev[1] = ndcScaleY;
        prev[2] = ndcOffsetX;
        prev[3] = ndcOffsetY
        prev[4] = outR;
        prev[5] = outG;
        prev[6] = outB;
        prev[7] = outA
        prev[8] = casPeak;
        prev[9] = subpix;
        prev[10] = edgeThreshold;
        prev[11] = edgeThresholdMin

        const f32 = this.#uniformDataList[index]
        f32[0] = ndcScaleX;
        f32[1] = ndcScaleY;
        f32[2] = ndcOffsetX;
        f32[3] = ndcOffsetY
        f32[4] = outR;
        f32[5] = outG;
        f32[6] = outB;
        f32[7] = outA
        f32[8] = casPeak;
        f32[9] = subpix;
        f32[10] = edgeThreshold;
        f32[11] = edgeThresholdMin

        gpuDevice.queue.writeBuffer(this.#uniformBuffers[index], 0, f32 as BufferSource)
        return pipelineKey
    }

    #getBindGroup(redGPUContext: RedGPUContext, index: number, gpuTextureView: GPUTextureView): GPUBindGroup {
        let cache = this.#bindGroupCache[index]
        if (!cache) {
            cache = new WeakMap()
            this.#bindGroupCache[index] = cache
        }
        let bindGroup = cache.get(gpuTextureView)
        if (!bindGroup) {
            const layout = this.#bindGroupLayout
            const sampler = this.#sampler
            if (!layout || !sampler) consoleAndThrowError('FinalRender GPU details are not initialized.')
            const uniformBuffer = this.#uniformBuffers[index]
            bindGroup = redGPUContext.gpuDevice.createBindGroup({
                layout,
                label: 'FINAL_RENDER_BIND_GROUP_DESCRIPTOR',
                entries: [
                    {binding: 0, resource: sampler.gpuSampler},
                    {binding: 1, resource: gpuTextureView},
                    {
                        binding: 2,
                        resource: {
                            buffer: uniformBuffer,
                            offset: 0,
                            size: uniformBuffer.size
                        }
                    }
                ]
            })
            cache.set(gpuTextureView, bindGroup)
        }
        return bindGroup
    }

    #initGPUDetails(redGPUContext: RedGPUContext) {
        const {resourceManager} = redGPUContext
        this.#VERTEX_SHADER_INFO = resourceManager.wgslParser.parse('FINAL_RENDER_VERTEX', vertexModuleSource)
        this.#FRAGMENT_SHADER_INFO = resourceManager.wgslParser.parse('FINAL_RENDER_FRAGMENT', fragmentModuleSource)
        const vertexShader = resourceManager.createGPUShaderModule('VERTEX_MODULE_FINAL_RENDER', {code: vertexModuleSource})
        if (!vertexShader) consoleAndThrowError('Failed to create FinalRender vertex shader module.')
        this.#vertexState = {module: vertexShader, entryPoint: 'main'}
        this.#fragmentShader = resourceManager.createGPUShaderModule('FRAGMENT_MODULE_FINAL_RENDER', {code: fragmentModuleSource})
        this.#bindGroupLayout = resourceManager.createBindGroupLayout(
            'FINAL_RENDER_BIND_GROUP_LAYOUT',
            getUnionBindGroupLayoutDescriptorFromShaderInfos(
                [
                    {shaderInfo: this.#VERTEX_SHADER_INFO, visibility: GPUShaderStage.VERTEX},
                    {shaderInfo: this.#FRAGMENT_SHADER_INFO, visibility: GPUShaderStage.FRAGMENT}
                ],
                0
            )
        )
        if (!this.#sampler) {
            this.#sampler = new Sampler(redGPUContext, {minFilter: 'linear'})
        }
    }

    #validateViewGpuDetails(redGPUContext: RedGPUContext, index: number) {
        if (!this.#uniformBuffers[index]) {
            this.#uniformBuffers[index] = redGPUContext.resourceManager.createManagedBuffer({
                label: `FINAL_RENDER_UNIFORM_BUFFER_${index}`,
                size: UNIFORM_BUFFER_SIZE,
                usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
            })
            const uniformData = new Float32Array(UNIFORM_FLOAT_COUNT)
            uniformData[4] = 1
            uniformData[7] = 1
            this.#uniformDataList[index] = uniformData

            const prevData = new Float64Array(UNIFORM_FLOAT_COUNT)
            prevData.fill(NaN)
            this.#prevUniformDataList[index] = prevData
        }
    }

    #validateOffscreenGpuDetails(redGPUContext: RedGPUContext) {
        if (!this.#offscreenUniformBuffer) {
            this.#offscreenUniformBuffer = redGPUContext.resourceManager.createManagedBuffer({
                label: 'FINAL_RENDER_OFFSCREEN_UNIFORM_BUFFER',
                size: UNIFORM_BUFFER_SIZE,
                usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
            });
            this.#offscreenUniformData = new Float32Array(UNIFORM_FLOAT_COUNT);
            this.#offscreenPrevUniformData = new Float64Array(UNIFORM_FLOAT_COUNT);
            this.#offscreenPrevUniformData.fill(NaN);
        }
    }

    #updateOffscreenUniforms(view: View3D, hasPostEffectView: boolean): number {
        const {scene, redGPUContext} = view;
        const {gpuDevice, antialiasingManager} = redGPUContext;

        const ndcScaleX = 1.0;
        const ndcScaleY = 1.0;
        const ndcOffsetX = 0.0;
        const ndcOffsetY = 0.0;

        const {backgroundColor, useBackgroundColor} = scene;
        const contextRGBA = redGPUContext.backgroundColor.rgbaNormal;
        const cA = contextRGBA[3];
        const cR = contextRGBA[0] * cA;
        const cG = contextRGBA[1] * cA;
        const cB = contextRGBA[2] * cA;

        let outR = cR;
        let outG = cG;
        let outB = cB;
        let outA = cA;
        if (useBackgroundColor) {
            const sceneRGBA = backgroundColor.rgbaNormal;
            const sA = sceneRGBA[3];
            const invSA = 1.0 - sA;
            outR = sceneRGBA[0] * sA + cR * invSA;
            outG = sceneRGBA[1] * sA + cG * invSA;
            outB = sceneRGBA[2] * sA + cB * invSA;
            outA = sA + cA * invSA;
        }

        let aaMode: number = AA_MODE.NONE;
        let casPeak = 0;
        let subpix = 0;
        let edgeThreshold = 0;
        let edgeThresholdMin = 0;
        if (hasPostEffectView) {
            const {useFXAA, useTAA} = antialiasingManager;
            const isTAASupported =
                view instanceof View3D &&
                view.rawCamera instanceof PerspectiveCamera &&
                !(view.rawCamera instanceof OrthographicCamera) &&
                !(view.camera instanceof IsometricController);
            if (useFXAA || (useTAA && !isTAASupported)) {
                const {fxaa} = view;
                aaMode = AA_MODE.FXAA;
                subpix = fxaa.subpix;
                edgeThreshold = fxaa.edgeThreshold;
                edgeThresholdMin = fxaa.edgeThresholdMin;
            } else if (useTAA && isTAASupported) {
                const {sharpness} = view.taa;
                if (sharpness > 0) {
                    aaMode = AA_MODE.CAS;
                    casPeak = -1.0 / (8.0 - 3.0 * sharpness);
                }
            }
        }

        const isOpaque = outA >= 1.0;
        const pipelineKey = isOpaque ? aaMode : aaMode + AA_MODE_COUNT;

        const prev = this.#offscreenPrevUniformData;
        const f32 = this.#offscreenUniformData;
        const offscreenUniformBuffer = this.#offscreenUniformBuffer;
        if (!prev || !f32 || !offscreenUniformBuffer) return pipelineKey;
        if (
            prev[0] === ndcScaleX && prev[1] === ndcScaleY && prev[2] === ndcOffsetX && prev[3] === ndcOffsetY &&
            prev[4] === outR && prev[5] === outG && prev[6] === outB && prev[7] === outA &&
            prev[8] === casPeak && prev[9] === subpix && prev[10] === edgeThreshold && prev[11] === edgeThresholdMin
        ) {
            return pipelineKey;
        }

        prev[0] = ndcScaleX;
        prev[1] = ndcScaleY;
        prev[2] = ndcOffsetX;
        prev[3] = ndcOffsetY;
        prev[4] = outR;
        prev[5] = outG;
        prev[6] = outB;
        prev[7] = outA;
        prev[8] = casPeak;
        prev[9] = subpix;
        prev[10] = edgeThreshold;
        prev[11] = edgeThresholdMin;

        f32[0] = ndcScaleX;
        f32[1] = ndcScaleY;
        f32[2] = ndcOffsetX;
        f32[3] = ndcOffsetY;
        f32[4] = outR;
        f32[5] = outG;
        f32[6] = outB;
        f32[7] = outA;
        f32[8] = casPeak;
        f32[9] = subpix;
        f32[10] = edgeThreshold;
        f32[11] = edgeThresholdMin;

        gpuDevice.queue.writeBuffer(offscreenUniformBuffer, 0, f32 as BufferSource);
        return pipelineKey;
    }

    #getPipeline(redGPUContext: RedGPUContext, pipelineKey: number, targetFormat: GPUTextureFormat): GPURenderPipeline {
        let formatPipelines = this.#pipelines.get(targetFormat);
        if (!formatPipelines) {
            formatPipelines = [];
            this.#pipelines.set(targetFormat, formatPipelines);
        }
        let pipeline = formatPipelines[pipelineKey]
        if (!pipeline) {
            const {gpuDevice, resourceManager} = redGPUContext
            const isOpaque = pipelineKey < AA_MODE_COUNT
            const aaMode = isOpaque ? pipelineKey : pipelineKey - AA_MODE_COUNT
            const entryPoint = FRAGMENT_ENTRY_POINTS[aaMode]
            const pipelineLayout: GPUPipelineLayout = resourceManager.createGPUPipelineLayout(
                'FINAL_RENDER_PIPELINE_LAYOUT',
                {
                    bindGroupLayouts: [
                        this.#bindGroupLayout
                    ]
                }
            );
            const targetState: GPUColorTargetState = isOpaque
                ? {format: targetFormat}
                : {
                    format: targetFormat,
                    blend: {
                        color: {
                            srcFactor: GPU_BLEND_FACTOR.SRC_ALPHA,
                            dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA,
                            operation: GPU_BLEND_OPERATION.ADD
                        },
                        alpha: {
                            srcFactor: GPU_BLEND_FACTOR.ONE,
                            dstFactor: GPU_BLEND_FACTOR.ONE_MINUS_SRC_ALPHA,
                            operation: GPU_BLEND_OPERATION.ADD
                        }
                    }
                }
            const vertexState = this.#vertexState
            const fragmentShader = this.#fragmentShader
            if (!vertexState || !fragmentShader) consoleAndThrowError('FinalRender shaders are not initialized.')
            const pipelineDesc: GPURenderPipelineDescriptor = {
                label: `PIPELINE_DESCRIPTOR_FINAL_RENDER_${entryPoint}_${isOpaque ? 'OPAQUE' : 'BLEND'}_${targetFormat}`,
                layout: pipelineLayout,
                vertex: vertexState,
                fragment: {
                    module: fragmentShader,
                    entryPoint,
                    targets: [targetState]
                }
            }
            pipeline = gpuDevice.createRenderPipeline(pipelineDesc)
            formatPipelines[pipelineKey] = pipeline
        }
        return pipeline
    }
}

Object.freeze(FinalRender)
export default FinalRender
