import RedGPUContext from "../../../../context/RedGPUContext";
import backgroundVertexShaderCode_wgsl from "./wgsl/backgroundVertexShaderCode.wgsl";
import backgroundFragmentShaderCode_wgsl from "./wgsl/backgroundFragmentShaderCode.wgsl";
import ResourceManager from "../../../../resources/core/resourceManager/ResourceManager";
import RenderViewStateData from "../../../view/core/RenderViewStateData";
import Sampler from "../../../../resources/sampler/Sampler";
import DirectTexture from "../../../../resources/texture/DirectTexture";
import RedGPUObject from "../../../../base/RedGPUObject";

/**
 * [KO] 사전 계산된 SkyView LUT를 참조하여 무한 거리의 하늘 배경을 렌더링하는 클래스입니다.
 * [EN] Class that renders the sky background at infinite distance by referencing the precomputed SkyView LUT.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * @category SkyAtmosphere
 */
class SkyAtmosphereBackground extends RedGPUObject {
    #backgroundBindGroupLayout: GPUBindGroupLayout | null;

    #backgroundBindGroup: GPUBindGroup | null = null;
    #backgroundPipeline: GPURenderPipeline | null = null;
    #singleBundleArray: GPURenderBundle[] = [];

    #prevBackgroundSystemUniformBindGroup: GPUBindGroup | null = null;
    #lastUpdateMSAAID: string = '';

    /**
     * [KO] SkyAtmosphereBackground 인스턴스를 생성합니다.
     * [EN] Creates a SkyAtmosphereBackground instance.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    constructor(redGPUContext: RedGPUContext) {
        super(redGPUContext,)

        this.#backgroundBindGroupLayout = this.gpuDevice.createBindGroupLayout({
            label: 'SKY_ATMOSPHERE_BACKGROUND_BGL',
            entries: [
                {binding: 0, visibility: GPUShaderStage.FRAGMENT, texture: {}},
                {binding: 1, visibility: GPUShaderStage.FRAGMENT, texture: {}},
                {binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: {}},
                {binding: 3, visibility: GPUShaderStage.FRAGMENT, sampler: {}}
            ]
        });
    }

    /**
     * [KO] 전체 화면 삼각형(Full-screen Triangle)을 사용하여 하늘과 지면의 산란광 배경을 렌더링합니다.
     * [EN] Renders the scattered light background for the sky and ground using a full-screen triangle.
     *
     * @param renderViewStateData -
     * [KO] 현재 뷰의 렌더링 상태 데이터
     * [EN] Render state data of the current view
     * @param transmittanceLUT -
     * [KO] 대기 투과율(Transmittance) LUT 텍스처
     * [EN] Transmittance LUT texture
     * @param multiScatteringLUT -
     * [KO] 다중 산란(Multi-Scattering) LUT 텍스처
     * [EN] Multi-Scattering LUT texture
     * @param skyViewLUT -
     * [KO] 스카이 뷰(Sky View) LUT 텍스처
     * [EN] Sky View LUT texture
     * @param sampler -
     * [KO] LUT 샘플링용 샘플러
     * [EN] Sampler for LUT sampling
     */
    render(
        renderViewStateData: RenderViewStateData,
        transmittanceLUT: DirectTexture,
        multiScatteringLUT: DirectTexture,
        skyViewLUT: DirectTexture,
        sampler: Sampler
    ) {
        const {currentRenderPassEncoder, view} = renderViewStateData;
        const {gpuDevice, antialiasingManager} = this;
        const {useMSAA, msaaID} = antialiasingManager;

        if (!this.#backgroundBindGroupLayout) return;
        const isDirtyMSAA = this.#lastUpdateMSAAID !== msaaID;
        if (!this.#backgroundPipeline || isDirtyMSAA || this.#prevBackgroundSystemUniformBindGroup !== view.systemUniform_Vertex_UniformBindGroup) {
            if (!this.#backgroundPipeline || isDirtyMSAA) {
                this.#lastUpdateMSAAID = msaaID;
                this.#updateBackgroundPipeline(useMSAA);
            }
            this.#prevBackgroundSystemUniformBindGroup = view.systemUniform_Vertex_UniformBindGroup;

            if (!this.#backgroundBindGroup) {
                const transmittanceView = transmittanceLUT.gpuTextureView;
                const multiScatteringView = multiScatteringLUT.gpuTextureView;
                const skyViewView = skyViewLUT.gpuTextureView;
                if (!transmittanceView || !multiScatteringView || !skyViewView) return;
                this.#backgroundBindGroup = gpuDevice.createBindGroup({
                    label: 'SKY_ATMOSPHERE_BACKGROUND_BG',
                    layout: this.#backgroundBindGroupLayout,
                    entries: [
                        {binding: 0, resource: transmittanceView},
                        {binding: 1, resource: multiScatteringView},
                        {binding: 2, resource: skyViewView},
                        {binding: 3, resource: sampler.gpuSampler}
                    ]
                });
            }

            const bundleEncoder = gpuDevice.createRenderBundleEncoder({
                ...view.basicRenderBundleEncoderDescriptor,
                label: 'SKY_ATMOSPHERE_BACKGROUND_BUNDLE_ENCODER'
            });

            if (!this.#backgroundPipeline) return;
            bundleEncoder.setPipeline(this.#backgroundPipeline);
            bundleEncoder.setBindGroup(0, view.systemUniform_Vertex_UniformBindGroup);
            bundleEncoder.setBindGroup(1, this.#backgroundBindGroup);
            bundleEncoder.draw(3, 1, 0, 0);

            this.#singleBundleArray[0] = bundleEncoder.finish({label: 'SKY_ATMOSPHERE_BACKGROUND_BUNDLE'});
        }

        if (currentRenderPassEncoder && this.#singleBundleArray.length > 0) {
            currentRenderPassEncoder.executeBundles(this.#singleBundleArray);
            const {renderResults} = renderViewStateData;
            renderResults.numDrawCalls++;
            renderResults.numTriangles += 1;
            renderResults.numPoints += 3;
        }
    }

    /**
     * [KO] 배경 렌더러 및 내부 파이프라인 리소스 참조를 해제합니다.
     * [EN] Releases the background renderer and internal pipeline resource references.
     */
    destroy(): void {
        this.#singleBundleArray.length = 0;
        this.#backgroundBindGroup = null;
        this.#backgroundPipeline = null;
        this.#prevBackgroundSystemUniformBindGroup = null;
        this.#backgroundBindGroupLayout = null;
    }

    #updateBackgroundPipeline(useMSAA: boolean) {
        if (!this.#backgroundBindGroupLayout) return;
        const {gpuDevice, resourceManager} = this;
        const vertexModule = resourceManager.createGPUShaderModule('SkyAtmosphere_Background_Vertex_ShaderModule', {code: backgroundVertexShaderCode_wgsl});
        const fragmentModule = resourceManager.createGPUShaderModule('SkyAtmosphere_Background_Fragment_ShaderModule', {code: backgroundFragmentShaderCode_wgsl});

        this.#backgroundPipeline = gpuDevice.createRenderPipeline({
            label: 'SkyAtmosphere_Background_Pipeline',
            layout: gpuDevice.createPipelineLayout({
                bindGroupLayouts: [
                    resourceManager.getGPUBindGroupLayout(ResourceManager.PRESET_GPUBindGroupLayout_System),
                    this.#backgroundBindGroupLayout
                ]
            }),
            vertex: {
                module: vertexModule,
                entryPoint: 'main',
                buffers: []
            },
            fragment: {
                module: fragmentModule,
                entryPoint: 'main',
                targets: [
                    {format: 'rgba16float'},
                    {format: navigator.gpu.getPreferredCanvasFormat()},
                    {format: 'rg16float'}
                ]
            },
            primitive: {topology: 'triangle-list', cullMode: 'none'},
            depthStencil: {
                format: 'depth32float',
                depthWriteEnabled: false,
                depthCompare: 'less-equal'
            },
            multisample: {count: useMSAA ? 4 : 1}
        });
    }
}

Object.freeze(SkyAtmosphereBackground);
export default SkyAtmosphereBackground;
