import OrthographicCamera from "../../camera/camera/OrthographicCamera";
import PerspectiveCamera from "../../camera/camera/PerspectiveCamera";
import IsometricController from "../../camera/controller/IsometricController";
import View3D from "../../display/view/View3D";

const haltonSequence = (index: number, base: number): number => {
    let result = 0;
    let f = 1;
    let i = index;
    while (i > 0) {
        f = f / base;
        result = result + f * (i % base);
        i = Math.floor(i / base);
    }
    return result;
}
/**
 * [KO] TAA(Temporal Anti-Aliasing)를 위해 Halton 시퀀스 기반의 서브픽셀 지터(Jitter) 오프셋(`[-0.5, 0.5]`)을 계산하여 `View3D`에 적용합니다.
 * [EN] Calculates sub-pixel jitter offsets (`[-0.5, 0.5]`) based on the Halton sequence for TAA (Temporal Anti-Aliasing) and applies them to `View3D`.
 *
 * @param view -
 * [KO] 지터 오프셋을 적용할 대상 `View3D` 인스턴스
 * [EN] Target `View3D` instance to apply jitter offsets
 * @category Renderer
 */
const updateJitter = (view: View3D) => {
    const isJitterSupported =
        view.isView3D &&
        view.rawCamera instanceof PerspectiveCamera &&
        !(view.rawCamera instanceof OrthographicCamera) &&
        !(view.camera instanceof IsometricController) &&
        view.redGPUContext.antialiasingManager.useTAA;

    if (!isJitterSupported) {
        view.clearJitterOffset();
        return;
    }

    const {taa} = view;
    const frameIndex = taa.frameIndex || 0;
    const sampleCount = 16;
    const currentSample = frameIndex % sampleCount;

    const haltonX = haltonSequence(currentSample + 1, 2);
    const haltonY = haltonSequence(currentSample + 1, 3);

    const jitterX = haltonX - 0.5;
    const jitterY = haltonY - 0.5;

    view.setJitterOffset(jitterX, jitterY);
}

export default updateJitter