import ResourceManager from "../../../../resources/core/resourceManager/ResourceManager";
import RenderViewStateData from "../../../view/core/RenderViewStateData";
import Mesh from "../../Mesh";
import createMeshVertexShaderModule from "../shader/createMeshVertexShaderModule";
import createBasePipeline from "./createBasePipeline";
import PIPELINE_TYPE from "./PIPELINE_TYPE";

const tempUint32_1 = new Uint32Array(1);

/**
 * [KO] 메시의 변경된 파이프라인 상태와 버텍스 셰이더 모듈을 갱신합니다.
 * [EN] Updates the dirty pipeline state and vertex shader module of a mesh.
 *
 * ::: warning
 * [KO] 이 함수는 시스템에 의해 내부적으로 호출됩니다.<br/>직접 호출하지 마십시오.
 * [EN] This function is called internally by the system.<br/>Do not call it directly.
 * :::
 *
 * @param mesh -
 * [KO] 파이프라인을 갱신할 대상 Mesh 인스턴스
 * [EN] Target Mesh instance to update the pipeline for
 * @param renderViewStateData -
 * [KO] 현재 렌더링 뷰 상태 데이터 (선택)
 * [EN] Current render view state data (optional)
 * @category Core
 */
const updateMeshDirtyPipeline = (
    mesh: Mesh,
    renderViewStateData?: RenderViewStateData
) => {
    const {material, gpuRenderInfo, redGPUContext} = mesh
    const {resourceManager} = redGPUContext
    mesh.dirtyTransform = true
    if (material.dirtyPipeline) material._updateFragmentState()
    const vertexShader = createMeshVertexShaderModule(mesh)
    const customLayout = 'customVertexBindGroupLayout' in mesh
        ? (mesh as Mesh & { customVertexBindGroupLayout?: GPUBindGroupLayout }).customVertexBindGroupLayout
        : undefined
    const vertexBindGroupLayout: GPUBindGroupLayout = customLayout || resourceManager.getGPUBindGroupLayout(
        gpuRenderInfo.vertexStructInfo.uniforms.vertexUniforms ? ResourceManager.PRESET_VERTEX_GPUBindGroupLayout :
            mesh.animationInfo.skinInfo ? ResourceManager.PRESET_GLOBAL_VERTEX_GPUBindGroupLayout_SKIN : ResourceManager.PRESET_GLOBAL_VERTEX_GPUBindGroupLayout
    )
    gpuRenderInfo.vertexShaderModule = vertexShader
    const pipelineType = (renderViewStateData?.isDirect2DOverlay && !material.isDebuggerMaterial)
        ? PIPELINE_TYPE.DIRECT_2D_OVERLAY
        : undefined
    gpuRenderInfo.pipeline = createBasePipeline(mesh, vertexShader, vertexBindGroupLayout, pipelineType)
    gpuRenderInfo.shadowPipeline = null
    gpuRenderInfo.pickingPipeline = null
    const {vertexUniformInfo} = mesh.gpuRenderInfo

    if (vertexUniformInfo) {
        const {members} = vertexUniformInfo
        const meshRecord = mesh as Record<string, any>
        for (const k in members) {
            if (k !== 'pickingId' && k !== 'pixelSize' && k !== 'renderRatioX' && k !== 'renderRatioY' && k in mesh) meshRecord[k] = meshRecord[k]
        }
    }

    tempUint32_1[0] = mesh.pickingId
    mesh.redGPUContext.globalVertexSSBO.updateUintData(
        mesh.globalVertexSlotIndex,
        tempUint32_1,
        resourceManager.GLOBAL_VERTEX_STRUCT.members.pickingId.uniformOffset / 4
    )
    material.dirtyPipeline = false
    mesh.dirtyPipeline = false
    if (renderViewStateData) renderViewStateData.renderResults.numDirtyPipelines++
}
export default updateMeshDirtyPipeline
