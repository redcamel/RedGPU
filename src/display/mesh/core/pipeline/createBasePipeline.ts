import RedGPUContext from "../../../../context/RedGPUContext";
import BLEND_MODE, {
    getHardwareBlendState,
    isProgrammableBlendMode,
    PROGRAMMABLE_REPLACE_BLEND_STATE
} from "../../../../material/BLEND_MODE";
import type ABaseMaterial from "../../../../material/core/ABaseMaterial";
import GPU_COMPARE_FUNCTION from "../../../../gpuConst/GPU_COMPARE_FUNCTION";
import DepthStencilState from "../../../../renderState/DepthStencilState";
import PrimitiveState from "../../../../renderState/PrimitiveState";
import ResourceManager from "../../../../resources/core/resourceManager/ResourceManager";
import getPreferredSrgbFormat from "../../../../utils/texture/getPreferredSrgbFormat";
import PIPELINE_TYPE from "./PIPELINE_TYPE";

interface CreateBasePipelineTarget {
    redGPUContext: RedGPUContext;
    material: ABaseMaterial | null;
    vertexStateBuffers: GPUVertexBufferLayout[];
    primitiveState: PrimitiveState;
    depthStencilState: DepthStencilState;
    is2DMeshType?: boolean;
    blendModeValue?: number;
}

/**
 * [KO] 메시 렌더링을 위한 기본 GPURenderPipeline을 생성합니다.
 * [EN] Creates a base GPURenderPipeline for mesh rendering.
 *
 * ::: warning
 * [KO] 이 함수는 시스템에 의해 내부적으로 호출됩니다.<br/>직접 호출하지 마십시오.
 * [EN] This function is called internally by the system.<br/>Do not call it directly.
 * :::
 *
 * @param mesh -
 * [KO] 대상 Mesh 인스턴스
 * [EN] Target Mesh instance
 * @param module -
 * [KO] 버텍스 GPUShaderModule
 * [EN] Vertex GPUShaderModule
 * @param vertexBindGroupLayout -
 * [KO] 버텍스 GPUBindGroupLayout
 * [EN] Vertex GPUBindGroupLayout
 * @param pipelineType -
 * [KO] 파이프라인 타입 (`PIPELINE_TYPE.SHADOW`, `PIPELINE_TYPE.PICKING`, `PIPELINE_TYPE.DIRECT_2D_OVERLAY`, 또는 기본값)
 * [EN] Pipeline type (`PIPELINE_TYPE.SHADOW`, `PIPELINE_TYPE.PICKING`, `PIPELINE_TYPE.DIRECT_2D_OVERLAY`, or default)
 * @returns
 * [KO] 생성된 GPURenderPipeline 인스턴스
 * [EN] Created GPURenderPipeline instance
 * @category Core
 */
const createBasePipeline = (
    mesh: CreateBasePipelineTarget,
    module: GPUShaderModule,
    vertexBindGroupLayout: GPUBindGroupLayout,
    pipelineType?: string,
): GPURenderPipeline => {
    const {redGPUContext} = mesh
    const {gpuDevice, resourceManager} = redGPUContext
    const material = mesh.material;
    const material_gpuRenderInfo = material?.gpuRenderInfo;
    if (!material || !material_gpuRenderInfo) {
        throw new Error('createBasePipeline: material.gpuRenderInfo is not initialized.');
    }
    let entryPoint: string;
    let pipelineLabel: string;
    switch (pipelineType) {
        case PIPELINE_TYPE.SHADOW :
            entryPoint = 'entryPointShadowVertex'
            pipelineLabel = `${module.label}_shadow_pipeline`
            break
        case PIPELINE_TYPE.PICKING :
            entryPoint = 'entryPointPickingVertex'
            pipelineLabel = `${module.label}_picking_pipeline`
            break
        case PIPELINE_TYPE.DIRECT_2D_OVERLAY :
            entryPoint = 'main'
            pipelineLabel = `${module.label}_direct2d_overlay_pipeline`
            break
        default :
            entryPoint = 'main'
            pipelineLabel = `${module.label}_pipeline`
    }
    const vertexState: GPUVertexState = {
        module,
        entryPoint,
        buffers: mesh.vertexStateBuffers
    }
    const systemBindGroupLayout = resourceManager.getGPUBindGroupLayout(ResourceManager.PRESET_GPUBindGroupLayout_System);
    if (!systemBindGroupLayout) {
        throw new Error('createBasePipeline: PRESET_GPUBindGroupLayout_System is not initialized.');
    }
    const bindGroupLayouts: GPUBindGroupLayout[] = [
        systemBindGroupLayout,
        vertexBindGroupLayout
    ]
    if (pipelineType !== PIPELINE_TYPE.SHADOW) bindGroupLayouts.push(material_gpuRenderInfo.fragmentBindGroupLayout)
    const pipelineLayoutDescriptor: GPUPipelineLayoutDescriptor = {
        bindGroupLayouts,
        label: `${pipelineLabel}_${material_gpuRenderInfo.fragmentBindGroupLayout.label}`
    }
    const pipelineLayout: GPUPipelineLayout = resourceManager.createGPUPipelineLayout(`${pipelineLayoutDescriptor.label}`, pipelineLayoutDescriptor);
    const pipelineDescriptor: GPURenderPipelineDescriptor = {
        label: pipelineLabel,
        layout: pipelineLayout,
        vertex: vertexState,
        primitive: mesh.primitiveState.state,
    }
    switch (pipelineType) {
        case PIPELINE_TYPE.SHADOW :
            pipelineDescriptor.depthStencil = {
                depthWriteEnabled: true,
                depthCompare: GPU_COMPARE_FUNCTION.LESS_EQUAL,
                format: 'depth32float',
                depthBias: 1,
                depthBiasSlopeScale: 1.25,
                depthBiasClamp: 0.005,
            }
            break
        case PIPELINE_TYPE.PICKING :
            if (mesh.material) {
                pipelineDescriptor.fragment = {
                    module: material_gpuRenderInfo.fragmentShaderModule,
                    entryPoint: 'entryPointPickingFragment',
                    targets: [
                        {
                            format: navigator.gpu.getPreferredCanvasFormat(),
                        }
                    ]
                }
                pipelineDescriptor.depthStencil = {
                    ...mesh.depthStencilState.state,
                    depthWriteEnabled: true,
                    depthCompare: GPU_COMPARE_FUNCTION.LESS_EQUAL,
                }
            }
            break
        case PIPELINE_TYPE.DIRECT_2D_OVERLAY : {
            const presentationFormat = navigator.gpu.getPreferredCanvasFormat();
            const srgbFormat: GPUTextureFormat = getPreferredSrgbFormat(presentationFormat);
            const blendModeValue = mesh.blendModeValue;
            const use2DBlend = Boolean(
                mesh.is2DMeshType &&
                blendModeValue !== undefined &&
                blendModeValue !== BLEND_MODE.NORMAL
            );
            const useProgrammable = Boolean(
                use2DBlend &&
                blendModeValue !== undefined &&
                isProgrammableBlendMode(blendModeValue) &&
                blendModeValue !== BLEND_MODE.MULTIPLY
            );
            const blendState: GPUBlendState = useProgrammable
                ? PROGRAMMABLE_REPLACE_BLEND_STATE
                : (use2DBlend && blendModeValue !== undefined)
                    ? getHardwareBlendState(blendModeValue)
                    : {
                        color: material.blendColorState.state,
                        alpha: material.blendAlphaState.state,
                    };
            pipelineDescriptor.fragment = {
                module: material_gpuRenderInfo.fragmentShaderModule,
                entryPoint: 'main',
                ...(useProgrammable && blendModeValue !== undefined
                    ? {
                        constants: {
                            BLEND_MODE_ID: blendModeValue,
                            BLEND_OUTPUT_LINEAR: 1,
                        }
                    }
                    : {}),
                targets: [
                    {
                        format: srgbFormat,
                        blend: blendState,
                        writeMask: material.writeMaskState,
                    }
                ]
            }
            pipelineDescriptor.multisample = {
                count: 1,
            }
            break
        }
        default : {
            const baseFragmentState = material_gpuRenderInfo.fragmentState;
            const blendModeValue = mesh.blendModeValue;
            if (
                baseFragmentState &&
                mesh.is2DMeshType &&
                blendModeValue !== undefined &&
                blendModeValue !== BLEND_MODE.NORMAL
            ) {
                const useProgrammable = isProgrammableBlendMode(blendModeValue);
                const clonedTargets: (GPUColorTargetState | null | undefined)[] = Array.from(baseFragmentState.targets);
                let isLinearTarget = 1;
                if (clonedTargets[0]) {
                    const fmt = clonedTargets[0].format;
                    isLinearTarget = (fmt === 'rgba16float' || fmt.endsWith('-srgb')) ? 1 : 0;
                    clonedTargets[0] = {
                        ...clonedTargets[0],
                        blend: useProgrammable
                            ? PROGRAMMABLE_REPLACE_BLEND_STATE
                            : getHardwareBlendState(blendModeValue),
                    };
                }
                pipelineDescriptor.fragment = {
                    ...baseFragmentState,
                    ...(useProgrammable
                        ? {
                            constants: {
                                ...baseFragmentState.constants,
                                BLEND_MODE_ID: blendModeValue,
                                BLEND_OUTPUT_LINEAR: isLinearTarget,
                            }
                        }
                        : {}),
                    targets: clonedTargets,
                };
            } else {
                pipelineDescriptor.fragment = baseFragmentState ?? undefined
            }
            pipelineDescriptor.depthStencil = mesh.depthStencilState.state
            pipelineDescriptor.multisample = {
                count: material.isDebuggerMaterial ? 1 : (redGPUContext.antialiasingManager.useMSAA ? 4 : 1),
            }
        }
    }
    return gpuDevice.createRenderPipeline(pipelineDescriptor)
}
export default createBasePipeline
