import {COMMAND_ENCODER_TYPE} from "../commandEncoderManager/COMMAND_ENCODER_TYPE";
import View3D from "../display/view/View3D";
import GPU_LOAD_OP from "../gpuConst/GPU_LOAD_OP";
import GPU_STORE_OP from "../gpuConst/GPU_STORE_OP";
import type {FinalRenderPassDescriptor} from "./finalRender/FinalRender";
import updateViewportAndScissor from "./helperFunc/updateViewportAndScissor";

/**
 * [KO] Soft Particle(`softParticleDistance > 0`) 전용 Zero-GC 분리 렌더 패스를 전담 실행하는 내부 헬퍼 클래스입니다.
 * [EN] Internal helper class dedicated to executing the Zero-GC separated render pass for Soft Particles (`softParticleDistance > 0`).
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category Renderer
 */
class SoftParticleRenderPass {
    #colorAttachments: GPURenderPassColorAttachment[] = [];
    #depthAttachment: GPURenderPassDepthStencilAttachment | null = null;
    #passDescriptor: GPURenderPassDescriptor | null = null;
    #activeView: View3D | null = null;

    /**
     * [KO] 현재 프레임의 씬 깊이를 단일 샘플 깊이 텍스처로 복사/리졸브한 뒤 Soft Particle 패스를 실행합니다.
     * [EN] Copies/resolves the current frame's scene depth into the single-sample depth texture and executes the Soft Particle pass.
     *
     * @param view -
     * [KO] 렌더링 대상 `View3D` 인스턴스
     * [EN] Target `View3D` instance
     * @param renderPassDescriptor -
     * [KO] 기본 렌더 패스 디스크립터
     * [EN] Base render pass descriptor
     * @param depthStencilAttachment -
     * [KO] 깊이/스텐실 첨부 객체
     * [EN] Depth/stencil attachment descriptor
     */
    render(
        view: View3D,
        renderPassDescriptor: FinalRenderPassDescriptor,
        depthStencilAttachment: GPURenderPassDepthStencilAttachment
    ): void {
        const {redGPUContext, renderViewStateData} = view;
        const {bundleListParticleLayer} = renderViewStateData.renderBundleResults;
        if (!renderViewStateData.hasSoftParticle || !bundleListParticleLayer.length) return;

        const {antialiasingManager, commandEncoderManager} = redGPUContext;
        const {useMSAA} = antialiasingManager;

        this.#activeView = view;
        commandEncoderManager.useEncoder(COMMAND_ENCODER_TYPE.MAIN, this.#copyExecutor, 'SoftParticle Depth Copy');

        const srcAttachments = renderPassDescriptor.colorAttachments;
        const dstAttachments = this.#colorAttachments;
        const count = srcAttachments.length;
        dstAttachments.length = count;
        for (let i = 0; i < count; i++) {
            const src = srcAttachments[i];
            let dst = dstAttachments[i];
            if (!dst) {
                dst = {
                    view: src.view,
                    clearValue: src.clearValue,
                    loadOp: GPU_LOAD_OP.LOAD,
                    storeOp: GPU_STORE_OP.STORE,
                };
                dstAttachments[i] = dst;
            }
            dst.view = src.view;
            dst.resolveTarget = src.resolveTarget;
            dst.clearValue = src.clearValue;
            dst.loadOp = src.storeOp === GPU_STORE_OP.DISCARD ? GPU_LOAD_OP.CLEAR : GPU_LOAD_OP.LOAD;
            dst.storeOp = useMSAA ? GPU_STORE_OP.DISCARD : src.storeOp;
        }

        let dstDepth = this.#depthAttachment;
        if (!dstDepth) {
            dstDepth = {
                view: depthStencilAttachment.view,
                depthClearValue: depthStencilAttachment.depthClearValue,
                depthLoadOp: GPU_LOAD_OP.LOAD,
                depthStoreOp: depthStencilAttachment.depthStoreOp,
            };
            this.#depthAttachment = dstDepth;
        } else {
            dstDepth.view = depthStencilAttachment.view;
            dstDepth.depthClearValue = depthStencilAttachment.depthClearValue;
            dstDepth.depthLoadOp = GPU_LOAD_OP.LOAD;
            dstDepth.depthStoreOp = depthStencilAttachment.depthStoreOp;
        }

        const passDescriptor = this.#passDescriptor ?? (this.#passDescriptor = {
            label: 'Soft Particle Render Pass',
            colorAttachments: this.#colorAttachments,
            depthStencilAttachment: dstDepth,
        });
        passDescriptor.label = `${view.name} Soft Particle Render Pass`;
        commandEncoderManager.addMainRenderPass(passDescriptor, this.#passExecutor);
        this.#activeView = null;
    }

    /**
     * [KO] 내부 참조를 해제합니다.
     * [EN] Releases internal references.
     */
    destroy(): void {
        this.#activeView = null;
        this.#colorAttachments.length = 0;
        this.#depthAttachment = null;
        this.#passDescriptor = null;
    }

    #copyExecutor = (encoder: GPUCommandEncoder) => {
        this.#activeView?.viewRenderTextureManager.copyDepthToRenderPath1(encoder);
    };

    #passExecutor = (renderPassEncoder: GPURenderPassEncoder) => {
        const view = this.#activeView;
        if (!view) return;
        updateViewportAndScissor(view, renderPassEncoder, 'DEFAULT');
        renderPassEncoder.executeBundles(view.renderViewStateData.renderBundleResults.bundleListParticleLayer);
    };
}

Object.freeze(SoftParticleRenderPass);
export default SoftParticleRenderPass;
