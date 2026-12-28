import RedGPUContext from "../../context/RedGPUContext";
import RenderViewStateData from "../../display/view/core/RenderViewStateData";
import GltfAnimationLooperManager from "../../loader/gltf/animationLooper/GltfAnimationLooperManager";
import View3D from "../../display/view/View3D";
import type {PlayAnimationInfo} from "../../loader/gltf/GLTFLoader";

const scratchFlatAnimations: PlayAnimationInfo[] = [];

/**
 * [KO] 컴퓨트 패스를 통해 glTF 애니메이션 업데이트 및 정점 스키닝 연산을 수행합니다.
 * [EN] Performs glTF animation updates and vertex skinning calculations via a compute pass.
 *
 * @param redGPUContext -
 * [KO] `RedGPUContext` 인스턴스
 * [EN] `RedGPUContext` instance
 * @param renderViewStateData -
 * [KO] 현재 뷰의 렌더링 상태 데이터 (`RenderViewStateData`)
 * [EN] Render state data of the current view (`RenderViewStateData`)
 * @param gltfAnimationLooperManager -
 * [KO] glTF 애니메이션 루퍼 매니저 인스턴스 (`GltfAnimationLooperManager`)
 * [EN] glTF animation looper manager instance (`GltfAnimationLooperManager`)
 * @param view -
 * [KO] 대상 `View3D` 인스턴스
 * [EN] Target `View3D` instance
 * @category Renderer
 */
const processAnimationsAndSkinning = (
    redGPUContext: RedGPUContext,
    renderViewStateData: RenderViewStateData,
    gltfAnimationLooperManager: GltfAnimationLooperManager,
    view: View3D
) => {
    const {animationList, skinList} = renderViewStateData;
    const skinListNum = skinList.length
    const animationListNum = animationList.length
    if (!skinListNum && !animationListNum) return;
    const {gpuDevice, commandEncoderManager} = redGPUContext;

    commandEncoderManager.addPreProcessComputePass('ProcessAnimationsAndSkinning_ComputePass', (passEncoder) => {
        if (animationListNum) {
            scratchFlatAnimations.length = 0;
            for (let i = 0; i < animationListNum; i++) {
                const item = animationList[i];
                if (Array.isArray(item)) {
                    const itemLen = item.length;
                    for (let j = 0; j < itemLen; j++) {
                        scratchFlatAnimations[scratchFlatAnimations.length] = item[j];
                    }
                } else {
                    scratchFlatAnimations[scratchFlatAnimations.length] = item;
                }
            }
            gltfAnimationLooperManager.render(
                redGPUContext,
                renderViewStateData.timestamp,
                passEncoder,
                scratchFlatAnimations
            );
            scratchFlatAnimations.length = 0;
        }

        passEncoder.setBindGroup(0, view.systemUniform_Vertex_UniformBindGroup);

        for (let i = 0; i < skinListNum; i++) {
            const mesh = skinList[i];
            const skinInfo = mesh.animationInfo.skinInfo;
            if (!skinInfo) continue;
            if (!skinInfo.usedJoints) {
                skinInfo.usedJoints = skinInfo.getUsedJointIndices(mesh);
            }
            const neededSize = (1 + skinInfo.usedJoints.length) * 16;
            if (!skinInfo.jointData || skinInfo.jointData.length !== neededSize) {
                skinInfo.jointData = new Float32Array(neededSize);
                skinInfo.computeShader = null
            }

            skinInfo.invertNodeGlobalTransform = skinInfo.invertNodeGlobalTransform || new Float32Array(16);
            {
                const sourceMatrix = mesh.modelMatrix;
                const resultMatrix = skinInfo.invertNodeGlobalTransform;
                const m00 = sourceMatrix[0], m01 = sourceMatrix[1], m02 = sourceMatrix[2], m03 = sourceMatrix[3];
                const m10 = sourceMatrix[4], m11 = sourceMatrix[5], m12 = sourceMatrix[6], m13 = sourceMatrix[7];
                const m20 = sourceMatrix[8], m21 = sourceMatrix[9], m22 = sourceMatrix[10], m23 = sourceMatrix[11];
                const m30 = sourceMatrix[12], m31 = sourceMatrix[13], m32 = sourceMatrix[14], m33 = sourceMatrix[15];
                const c00 = m11 * (m22 * m33 - m23 * m32) - m12 * (m21 * m33 - m23 * m31) + m13 * (m21 * m32 - m22 * m31);
                const c01 = -(m10 * (m22 * m33 - m23 * m32) - m12 * (m20 * m33 - m23 * m30) + m13 * (m20 * m32 - m22 * m30));
                const c02 = m10 * (m21 * m33 - m23 * m31) - m11 * (m20 * m33 - m23 * m30) + m13 * (m20 * m31 - m21 * m30);
                const c03 = -(m10 * (m21 * m32 - m22 * m31) - m11 * (m20 * m32 - m22 * m30) + m12 * (m20 * m31 - m21 * m30));
                const c10 = -(m01 * (m22 * m33 - m23 * m32) - m02 * (m21 * m33 - m23 * m31) + m03 * (m21 * m32 - m22 * m31));
                const c11 = m00 * (m22 * m33 - m23 * m32) - m02 * (m20 * m33 - m23 * m30) + m03 * (m20 * m32 - m22 * m30);
                const c12 = -(m00 * (m21 * m33 - m23 * m31) - m01 * (m20 * m33 - m23 * m30) + m03 * (m20 * m31 - m21 * m30));
                const c13 = m00 * (m21 * m32 - m22 * m31) - m01 * (m20 * m32 - m22 * m30) + m02 * (m20 * m31 - m21 * m30);
                const c20 = m01 * (m12 * m33 - m13 * m32) - m02 * (m11 * m33 - m13 * m31) + m03 * (m11 * m32 - m12 * m31);
                const c21 = -(m00 * (m12 * m33 - m13 * m32) - m02 * (m10 * m33 - m13 * m30) + m03 * (m10 * m32 - m12 * m30));
                const c22 = m00 * (m11 * m33 - m13 * m31) - m01 * (m10 * m33 - m13 * m30) + m03 * (m10 * m31 - m11 * m30);
                const c23 = -(m00 * (m11 * m32 - m12 * m31) - m01 * (m10 * m32 - m12 * m30) + m02 * (m10 * m31 - m11 * m30));
                const c30 = -(m01 * (m12 * m23 - m13 * m22) - m02 * (m11 * m23 - m13 * m21) + m03 * (m11 * m22 - m12 * m21));
                const c31 = m00 * (m12 * m23 - m13 * m22) - m02 * (m10 * m23 - m13 * m20) + m03 * (m10 * m22 - m12 * m20);
                const c32 = -(m00 * (m11 * m23 - m13 * m21) - m01 * (m10 * m23 - m13 * m20) + m03 * (m10 * m21 - m11 * m20));
                const c33 = m00 * (m11 * m22 - m12 * m21) - m01 * (m10 * m22 - m12 * m20) + m02 * (m10 * m21 - m11 * m20);
                const determinant = m00 * c00 + m01 * c01 + m02 * c02 + m03 * c03;
                if (Math.abs(determinant) < 1e-10) {
                    resultMatrix[0] = 1;
                    resultMatrix[1] = 0;
                    resultMatrix[2] = 0;
                    resultMatrix[3] = 0;
                    resultMatrix[4] = 0;
                    resultMatrix[5] = 1;
                    resultMatrix[6] = 0;
                    resultMatrix[7] = 0;
                    resultMatrix[8] = 0;
                    resultMatrix[9] = 0;
                    resultMatrix[10] = 1;
                    resultMatrix[11] = 0;
                    resultMatrix[12] = 0;
                    resultMatrix[13] = 0;
                    resultMatrix[14] = 0;
                    resultMatrix[15] = 1;
                } else {
                    const invDet = 1.0 / determinant;
                    resultMatrix[0] = c00 * invDet;
                    resultMatrix[1] = c10 * invDet;
                    resultMatrix[2] = c20 * invDet;
                    resultMatrix[3] = c30 * invDet;
                    resultMatrix[4] = c01 * invDet;
                    resultMatrix[5] = c11 * invDet;
                    resultMatrix[6] = c21 * invDet;
                    resultMatrix[7] = c31 * invDet;
                    resultMatrix[8] = c02 * invDet;
                    resultMatrix[9] = c12 * invDet;
                    resultMatrix[10] = c22 * invDet;
                    resultMatrix[11] = c32 * invDet;
                    resultMatrix[12] = c03 * invDet;
                    resultMatrix[13] = c13 * invDet;
                    resultMatrix[14] = c23 * invDet;
                    resultMatrix[15] = c33 * invDet;
                }
            }

            const geometry = mesh.geometry;
            if (!geometry || !mesh.animationInfo.weightBuffer || !mesh.animationInfo.jointBuffer) return;

            if (!skinInfo.computeShader) {
                skinInfo.createCompute(
                    redGPUContext,
                    gpuDevice,
                    geometry.vertexBuffer,
                    mesh.animationInfo.weightBuffer,
                    mesh.animationInfo.jointBuffer,
                    mesh
                );
            }

            if (!skinInfo.uniformBuffer || !skinInfo.computePipeline) continue;
            const invertNodeGlobalTransformOffset = 16 + (skinInfo.joints.length * 16) + (skinInfo.joints.length * 64) + 16 + (Math.ceil(skinInfo.usedJoints.length / 4) * 16);
            gpuDevice.queue.writeBuffer(
                skinInfo.uniformBuffer,
                invertNodeGlobalTransformOffset,
                skinInfo.invertNodeGlobalTransform as BufferSource
            );

            if (skinInfo.prevGlobalVertexSSBOBuffer !== redGPUContext.globalVertexSSBO.gpuBuffer) {
                skinInfo.updateBindGroup(redGPUContext,
                    gpuDevice,
                    geometry.vertexBuffer,
                    mesh.animationInfo.weightBuffer,
                    mesh.animationInfo.jointBuffer,
                )
            }

            if (!skinInfo.bindGroup) continue;
            passEncoder.setPipeline(skinInfo.computePipeline);
            passEncoder.setBindGroup(1, skinInfo.bindGroup);
            passEncoder.dispatchWorkgroups(Math.ceil(geometry.vertexBuffer.vertexCount / skinInfo.WORK_SIZE));
        }
    });
}
export default processAnimationsAndSkinning;