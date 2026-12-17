import View3D from "../display/view/View3D";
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
declare class SoftParticleRenderPass {
    #private;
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
    render(view: View3D, renderPassDescriptor: GPURenderPassDescriptor, depthStencilAttachment: GPURenderPassDepthStencilAttachment): void;
    /**
     * [KO] 내부 참조를 해제합니다.
     * [EN] Releases internal references.
     */
    destroy(): void;
}
export default SoftParticleRenderPass;
