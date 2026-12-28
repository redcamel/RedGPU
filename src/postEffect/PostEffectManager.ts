import {mat4} from "gl-matrix";
import RedGPUObject from "../base/RedGPUObject";
import OrthographicCamera from "../camera/camera/OrthographicCamera";
import PerspectiveCamera from "../camera/camera/PerspectiveCamera";
import IsometricController from "../camera/controller/IsometricController";
import type View3D from "../display/view/View3D";
import UniformBuffer from "../resources/buffer/uniformBuffer/UniformBuffer";
import type {WGSLUniformBufferInfo} from "../resources/wgslParser/core/WGSLParserTypes";
import AMultiPassPostEffect from "./core/AMultiPassPostEffect";
import ASingleComputePassPostEffect from "./core/ASingleComputePassPostEffect";
import ASingleRenderPassPostEffect from "./core/ASingleRenderPassPostEffect";
import ShaderLibrary from "../systemCodeManager/ShaderLibrary";
import SystemUniformUpdater from "../renderer/helperFunc/SystemUniformUpdater";
import {writeSystemUniformScalar} from "../renderer/helperFunc/updateSystemUniformData";
import GBUFFER_TYPE from "../display/view/core/GBUFFER_TYPE";
import PostEffectTexturePool from "./core/PostEffectTexturePool";
import {IPostEffectResult} from "./core/types";


/**
 * [KO] `View3D`의 후처리 파이프라인과 사용자 후처리 이펙트 리스트를 통합 관리하는 클래스입니다.
 * [EN] Class that manages the post-processing pipeline and user post-processing effect list of a `View3D`.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] View3D의 postEffectManager를 통해 접근
 * // [EN] Access via View3D's postEffectManager
 * const postEffectManager = view.postEffectManager;
 * postEffectManager.addEffect(new RedGPU.PostEffect.Sharpen(redGPUContext));
 * ```
 *
 * @category PostEffect
 */
class PostEffectManager extends RedGPUObject {
    #view: View3D
    #postEffects: Array<ASingleComputePassPostEffect | ASingleRenderPassPostEffect | AMultiPassPostEffect> = []
    #texturePool: PostEffectTexturePool | null

    #prevWidth: number = 0
    #prevHeight: number = 0
    #postEffectSystemUniformBuffer: UniformBuffer | null;
    #postEffectSystemUniformBufferStructInfo: WGSLUniformBufferInfo | null = null;
    #videoMemorySize: number = 0
    #uniformData: ArrayBuffer
    #uniformDataF32: Float32Array
    #uniformDataU32: Uint32Array
    #initialResult: IPostEffectResult | null = null;
    #projectionInfo: {
        projectionMatrix: mat4;
        projectionViewMatrix: mat4;
        noneJitterProjectionMatrix: mat4;
        noneJitterProjectionViewMatrix: mat4;
        inverseProjectionMatrix: mat4;
        inverseProjectionViewMatrix: mat4;
        prevNoneJitterProjectionViewMatrix: mat4;
    } = {
        projectionMatrix: mat4.create(),
        projectionViewMatrix: mat4.create(),
        noneJitterProjectionMatrix: mat4.create(),
        noneJitterProjectionViewMatrix: mat4.create(),
        inverseProjectionMatrix: mat4.create(),
        inverseProjectionViewMatrix: mat4.create(),
        prevNoneJitterProjectionViewMatrix: mat4.create()
    };

    #gbufferBindGroupLayout: GPUBindGroupLayout;
    #gbufferBindGroupSwap0: GPUBindGroup | null = null;
    #gbufferBindGroupSwap1: GPUBindGroup | null = null;
    #prevMsaaIdForGbuffer: string = '';
    #destroyed: boolean = false

    /**
     * [KO] PostEffectManager 인스턴스를 생성합니다.
     * [EN] Creates a PostEffectManager instance.
     *
     * @param view -
     * [KO] 연결할 `View3D` 인스턴스
     * [EN] `View3D` instance to bind
     */
    constructor(view: View3D) {
        super(view.redGPUContext);
        this.#view = view;
        this.#texturePool = new PostEffectTexturePool(this.redGPUContext);
        const {
            postEffectSystemUniformBuffer,
            uniformData,
            uniformDataF32,
            uniformDataU32,
        } = this.#init();
        this.#postEffectSystemUniformBuffer = postEffectSystemUniformBuffer;
        this.#uniformData = uniformData;
        this.#uniformDataF32 = uniformDataF32;
        this.#uniformDataU32 = uniformDataU32;
        this.#gbufferBindGroupLayout = this.#initGBufferLayouts();
    }

    /**
     * [KO] 공유 G-Buffer 바인드 그룹 레이아웃을 반환합니다.
     * [EN] Returns the shared G-Buffer bind group layout.
     *
     * @returns
     * [KO] G-Buffer `GPUBindGroupLayout`
     * [EN] G-Buffer `GPUBindGroupLayout`
     */
    get gbufferBindGroupLayout(): GPUBindGroupLayout {
        return this.#gbufferBindGroupLayout;
    }

    /**
     * [KO] 현재 스왑 버퍼 인덱스에 맞는 공유 G-Buffer 바인드 그룹을 반환합니다.
     * [EN] Returns the shared G-Buffer bind group for the current swap buffer index.
     *
     * @returns
     * [KO] 공유 G-Buffer `GPUBindGroup`
     * [EN] Shared G-Buffer `GPUBindGroup`
     */
    get gbufferBindGroup(): GPUBindGroup | null {
        return this.#view.renderViewStateData.swapBufferIndex ? this.#gbufferBindGroupSwap1 : this.#gbufferBindGroupSwap0;
    }

    /**
     * [KO] 후처리 텍스처 풀 인스턴스를 반환합니다.
     * [EN] Returns the post-effect texture pool instance.
     *
     * @returns
     * [KO] `PostEffectTexturePool` 인스턴스
     * [EN] `PostEffectTexturePool` instance
     */
    get texturePool(): PostEffectTexturePool {
        if (!this.#texturePool) throw new Error('PostEffectManager has been destroyed.');
        return this.#texturePool;
    }

    /**
     * [KO] 후처리 시스템 공용 유니폼 버퍼를 반환합니다.
     * [EN] Returns the post-effect system common uniform buffer.
     *
     * @returns
     * [KO] 시스템 `UniformBuffer` 인스턴스
     * [EN] System `UniformBuffer` instance
     */
    get postEffectSystemUniformBuffer(): UniformBuffer {
        if (!this.#postEffectSystemUniformBuffer) throw new Error('PostEffectManager has been destroyed.');
        return this.#postEffectSystemUniformBuffer;
    }

    /**
     * [KO] 연결된 `View3D` 인스턴스를 반환합니다.
     * [EN] Returns the bound `View3D` instance.
     *
     * @returns
     * [KO] `View3D` 인스턴스
     * [EN] `View3D` instance
     */
    get view(): View3D {
        return this.#view;
    }

    /**
     * [KO] 등록된 사용자 후처리 이펙트 배열을 반환합니다.
     * [EN] Returns the array of registered user post-processing effects.
     *
     * @returns
     * [KO] 후처리 이펙트 배열 (`Array<ASingleComputePassPostEffect | ASingleRenderPassPostEffect | AMultiPassPostEffect>`)
     * [EN] Array of post-processing effects (`Array<ASingleComputePassPostEffect | ASingleRenderPassPostEffect | AMultiPassPostEffect>`)
     */
    get effectList(): Array<ASingleComputePassPostEffect | ASingleRenderPassPostEffect | AMultiPassPostEffect> {
        return this.#postEffects;
    }

    /**
     * [KO] 텍스처 풀과 등록된 이펙트들의 총 비디오 메모리 사용량(바이트)을 반환합니다.
     * [EN] Returns the total video memory usage (in bytes) of the texture pool and registered effects.
     *
     * @returns
     * [KO] 비디오 메모리 사용량 (단위: 바이트)
     * [EN] Video memory usage (unit: bytes)
     */
    get videoMemorySize(): number {
        this.#calcVideoMemory()
        return this.#videoMemorySize;
    }

    /**
     * [KO] `ResourceManager`가 관리하지 않는 순수 후처리 텍스처 풀의 비디오 메모리 사용량(바이트)을 반환합니다.
     * (`UniformBuffer` 이중 합산 방지용)
     * [EN] Returns the video memory usage (in bytes) of the unmanaged post-effect texture pool only, avoiding double counting with `ResourceManager`.
     *
     * @returns
     * [KO] 후처리 텍스처 풀 비디오 메모리 사용량 (단위: 바이트)
     * [EN] Post-effect texture pool video memory usage in bytes
     */
    get texturePoolVideoMemorySize(): number {
        return this.#texturePool ? this.#texturePool.videoMemorySize : 0;
    }

    /**
     * [KO] 등록된 모든 후처리 이펙트, 텍스처 풀, 시스템 버퍼를 파기합니다.
     * [EN] Destroys all registered post-processing effects, texture pool, and system buffers.
     */
    destroy() {
        if (this.#destroyed) return;
        this.#destroyed = true

        const effects = this.#postEffects;
        for (let i = 0, len = effects.length; i < len; i++) {
            effects[i].destroy();
        }
        this.#postEffects.length = 0;

        this.#texturePool?.clear();
        this.#texturePool = null;

        this.#postEffectSystemUniformBuffer?.destroy()
        this.#postEffectSystemUniformBuffer = null
        this.#postEffectSystemUniformBufferStructInfo = null

    }

    /**
     * [KO] 후처리 파이프라인에 이펙트를 추가합니다.
     * [EN] Adds an effect to the post-processing pipeline.
     *
     * ### Example
     * ```typescript
     * view.postEffectManager.addEffect(new RedGPU.PostEffect.Sharpen(redGPUContext));
     * ```
     *
     * @param v -
     * [KO] 추가할 후처리 이펙트 인스턴스
     * [EN] Post-processing effect instance to add
     */
    addEffect(v: ASingleComputePassPostEffect | ASingleRenderPassPostEffect | AMultiPassPostEffect) {
        if (!v.isLdr) {
            console.warn(`[PostEffectManager] ${v.constructor.name} is not an LDR effect (isLdr: false).`);
        }
        this.#postEffects.push(v)
    }

    /**
     * [KO] 지정된 인덱스의 후처리 이펙트를 반환합니다.
     * [EN] Returns the post-processing effect at the specified index.
     *
     * @param index -
     * [KO] 조회할 인덱스
     * [EN] Index to retrieve
     * @returns
     * [KO] 해당 인덱스의 후처리 이펙트 인스턴스
     * [EN] Post-processing effect instance at the specified index
     */
    getEffectAt(index: number): ASingleComputePassPostEffect | ASingleRenderPassPostEffect | AMultiPassPostEffect {
        return this.#postEffects[index]
    }

    /**
     * [KO] 특정 후처리 이펙트를 파이프라인에서 제거하고 리소스를 정리합니다.
     * [EN] Removes a specific post-processing effect from the pipeline and clears its resources.
     *
     * @param v -
     * [KO] 제거할 후처리 이펙트 인스턴스
     * [EN] Post-processing effect instance to remove
     */
    removeEffect(v: ASingleComputePassPostEffect | ASingleRenderPassPostEffect | AMultiPassPostEffect) {
        const index = this.#postEffects.indexOf(v);
        if (index > -1) {
            v.clear();
            this.#postEffects.splice(index, 1);
        }
    }

    /**
     * [KO] 지정된 인덱스의 후처리 이펙트를 파이프라인에서 제거하고 리소스를 정리합니다.
     * [EN] Removes the post-processing effect at the specified index from the pipeline and clears its resources.
     *
     * @param index -
     * [KO] 제거할 이펙트의 인덱스
     * [EN] Index of the effect to remove
     */
    removeEffectAt(index: number) {
        if (this.#postEffects[index]) {
            this.#postEffects[index].clear();
            this.#postEffects.splice(index, 1);
        }
    }

    /**
     * [KO] 등록된 모든 후처리 이펙트를 제거하고 리소스를 정리합니다.
     * [EN] Removes all registered post-processing effects and clears their resources.
     */
    removeAllEffect() {
        const effects = this.#postEffects;
        for (let i = 0, len = effects.length; i < len; i++) {
            effects[i].clear();
        }
        effects.length = 0;
    }

    /**
     * [KO] 전체 후처리 파이프라인을 실행하고 최종 출력 텍스처 정보를 반환합니다.
     * [EN] Executes the entire post-processing pipeline and returns the final output texture information.
     *
     * @returns
     * [KO] 최종 렌더링 결과 텍스처 정보 (`IPostEffectResult`)
     * [EN] Final rendering result texture information (`IPostEffectResult`)
     */
    render(): IPostEffectResult {
        this.#updateSystemUniforms();
        this.#updateGbufferBindGroup();

        let currentTextureView = this.#renderBuiltIn(this.#view, this.#prepareInitialSourceTexture(this.#view));
        currentTextureView = this.#renderLDRToScreen(this.#view, currentTextureView);

        this.#texturePool?.releaseAll();

        return currentTextureView;
    }

    #renderBuiltIn(view: View3D, sourceTextureInfo: IPostEffectResult): IPostEffectResult {
        const {width, height} = sourceTextureInfo.texture;
        const {redGPUContext, rawCamera, skyAtmosphere, builtInEffectManager, toneMappingManager} = view;
        const {antialiasingManager} = redGPUContext;
        const {useTAA} = antialiasingManager;
        const {useAutoExposure} = rawCamera;
        const {
            useSSAO,
            useSSR,
            useFog,
            useHeightFog,
            useDOF,
            useBloom,
            useLensFlare,
            useChromaticAberration,
            useLensDistortion,
            useVignetting,
            useFilmGrain
        } = builtInEffectManager;

        let currentTextureView = sourceTextureInfo;
        if (skyAtmosphere) {
            currentTextureView = this.#applySingleEffect(skyAtmosphere, currentTextureView, width, height);
        }

        if (useSSAO) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.ssao, currentTextureView, width, height);
        }
        if (useSSR) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.ssr, currentTextureView, width, height);
        }
        if (useFog) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.fog, currentTextureView, width, height);
        }
        if (useHeightFog) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.heightFog, currentTextureView, width, height);
        }

        const isTAASupported =
            view.isView3D &&
            rawCamera instanceof PerspectiveCamera &&
            !(rawCamera instanceof OrthographicCamera) &&
            !(view.camera instanceof IsometricController);

        if (useTAA && isTAASupported) {
            currentTextureView = this.#applySingleEffect(view.taa, currentTextureView, width, height);
        }

        if (useAutoExposure && view.isView3D) {
            builtInEffectManager.autoExposure.render(currentTextureView);
        }
        if (useDOF) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.dof, currentTextureView, width, height);
        }
        if (useBloom) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.bloom, currentTextureView, width, height);
        }
        if (useLensFlare) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.lensFlare, currentTextureView, width, height);
        }
        currentTextureView = this.#applySingleEffect(toneMappingManager, currentTextureView, width, height);

        if (useChromaticAberration) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.chromaticAberration, currentTextureView, width, height);
        }
        if (useLensDistortion) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.lensDistortion, currentTextureView, width, height);
        }
        if (useVignetting) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.vignetting, currentTextureView, width, height);
        }
        if (useFilmGrain) {
            currentTextureView = this.#applySingleEffect(builtInEffectManager.filmGrain, currentTextureView, width, height);
        }
        return currentTextureView;
    }

    #renderLDRToScreen(view: View3D, sourceTextureInfo: IPostEffectResult): IPostEffectResult {
        const {width, height} = sourceTextureInfo.texture;

        let currentTextureView = sourceTextureInfo;
        const effects = this.#postEffects;
        for (let i = 0, len = effects.length; i < len; i++) {
            currentTextureView = this.#applySingleEffect(effects[i], currentTextureView, width, height);
        }
        return currentTextureView;
    }

    /**
     * [KO] 등록된 모든 이펙트와 텍스처 풀의 캐시된 리소스를 비웁니다.
     * [EN] Clears cached resources of all registered effects and the texture pool.
     */
    clear() {
        const effects = this.#postEffects;
        for (let i = 0, len = effects.length; i < len; i++) {
            effects[i].clear();
        }
        if (this.#texturePool) {
            this.#texturePool.clear();
        }
    }

    #applySingleEffect(
        effect: {
            render(view: View3D, width: number, height: number, sourceTextureInfo: IPostEffectResult): IPostEffectResult
        },
        currentTextureView: IPostEffectResult,
        width: number,
        height: number
    ): IPostEffectResult {
        const nextTextureView = effect.render(this.#view, width, height, currentTextureView);
        if (
            currentTextureView &&
            currentTextureView.texture &&
            currentTextureView.texture !== nextTextureView?.texture
        ) {
            this.#texturePool?.release(currentTextureView.texture);
        }
        return nextTextureView;
    }

    #initGBufferLayouts() {
        const {resourceManager} = this.#view.redGPUContext;
        const sharedVisibility = GPUShaderStage.COMPUTE | GPUShaderStage.FRAGMENT;

        return resourceManager.createBindGroupLayout('POST_EFFECT_SHARED_GBUFFER_BGL', {
            label: 'PostEffect_Shared_GBuffer_BGL',
            entries: [
                {
                    binding: 0,
                    visibility: sharedVisibility,
                    texture: {sampleType: 'depth', multisampled: false}
                },
                {binding: 1, visibility: sharedVisibility, texture: {}},
                {binding: 2, visibility: sharedVisibility, texture: {}},
                {
                    binding: 3,
                    visibility: sharedVisibility,
                    texture: {sampleType: 'depth', multisampled: false}
                },
                {binding: 4, visibility: sharedVisibility, buffer: {type: 'uniform'}},
                {binding: 5, visibility: sharedVisibility, sampler: {}}
            ]
        });
    }

    #updateGbufferBindGroup() {
        const {viewRenderTextureManager, redGPUContext} = this.#view;
        const {gpuDevice, antialiasingManager, resourceManager} = redGPUContext;
        const {useMSAA, msaaID} = antialiasingManager;

        const gBufferColorTexture = viewRenderTextureManager.getGBufferTexture(GBUFFER_TYPE.COLOR);
        const {width, height} = gBufferColorTexture;

        const msaaChanged = this.#prevMsaaIdForGbuffer !== msaaID;
        const dimensionsChanged = this.#prevWidth !== width || this.#prevHeight !== height;

        if (msaaChanged || dimensionsChanged) {
            const depthView0 = useMSAA
                ? viewRenderTextureManager.renderPath1DepthResultTextureView
                : viewRenderTextureManager.depthTextureView;
            const depthView1 = useMSAA
                ? viewRenderTextureManager.renderPath1DepthResultTextureView
                : viewRenderTextureManager.prevDepthTextureView;

            const normalView = useMSAA
                ? viewRenderTextureManager.getGBufferResolveTextureView(GBUFFER_TYPE.NORMAL)
                : viewRenderTextureManager.getGBufferTextureView(GBUFFER_TYPE.NORMAL);

            const motionVectorView = useMSAA
                ? viewRenderTextureManager.getGBufferResolveTextureView(GBUFFER_TYPE.MOTION_VECTOR)
                : viewRenderTextureManager.getGBufferTextureView(GBUFFER_TYPE.MOTION_VECTOR);

            const basicSampler = resourceManager.basicSampler.gpuSampler;
            const systemUniformBuffer = {
                buffer: this.postEffectSystemUniformBuffer.gpuBuffer,
                offset: 0,
                size: this.postEffectSystemUniformBuffer.size
            };

            const layout = this.#gbufferBindGroupLayout;

            this.#gbufferBindGroupSwap0 = gpuDevice.createBindGroup({
                label: 'PostEffect_Shared_GBuffer_BG_Swap0',
                layout,
                entries: [
                    {binding: 0, resource: depthView0},
                    {binding: 1, resource: normalView},
                    {binding: 2, resource: motionVectorView},
                    {binding: 3, resource: depthView1},
                    {binding: 4, resource: systemUniformBuffer},
                    {binding: 5, resource: basicSampler}
                ]
            });

            this.#gbufferBindGroupSwap1 = gpuDevice.createBindGroup({
                label: 'PostEffect_Shared_GBuffer_BG_Swap1',
                layout,
                entries: [
                    {binding: 0, resource: depthView1},
                    {binding: 1, resource: normalView},
                    {binding: 2, resource: motionVectorView},
                    {binding: 3, resource: depthView0},
                    {binding: 4, resource: systemUniformBuffer},
                    {binding: 5, resource: basicSampler}
                ]
            });

            this.#prevMsaaIdForGbuffer = msaaID;
        }
    }

    #updateSystemUniforms() {
        const {
            noneJitterProjectionMatrix,
            projectionMatrix,
            inverseProjectionMatrix,
            rawCamera,
            redGPUContext,
            renderViewStateData,
            skyAtmosphere,
            builtInEffectManager
        } = this.#view;
        const {gpuDevice, antialiasingManager} = redGPUContext;
        const {viewMatrix} = rawCamera;
        if (!this.#postEffectSystemUniformBuffer || !this.#postEffectSystemUniformBufferStructInfo) return;
        const {gpuBuffer} = this.#postEffectSystemUniformBuffer;
        const {members} = this.#postEffectSystemUniformBufferStructInfo;
        const {camera, time, projection} = members;

        rawCamera.updateExposure(this.#view);

        const projectionViewMatrix = mat4.multiply(temp, projectionMatrix, viewMatrix);
        const noneJitterProjectionViewMatrix = mat4.multiply(temp2, noneJitterProjectionMatrix, viewMatrix);

        SystemUniformUpdater.updateCamera(rawCamera, camera.members, this.#uniformDataF32, this.#uniformDataU32);

        SystemUniformUpdater.updateTime(renderViewStateData, time.members, this.#uniformDataF32, this.#uniformDataU32);

        const projectionInfo = this.#projectionInfo;
        projectionInfo.projectionMatrix = projectionMatrix;
        projectionInfo.projectionViewMatrix = projectionViewMatrix;
        projectionInfo.noneJitterProjectionMatrix = noneJitterProjectionMatrix;
        projectionInfo.noneJitterProjectionViewMatrix = noneJitterProjectionViewMatrix;
        projectionInfo.inverseProjectionMatrix = inverseProjectionMatrix;
        projectionInfo.inverseProjectionViewMatrix = mat4.invert(temp3, projectionViewMatrix) ?? temp3;
        projectionInfo.prevNoneJitterProjectionViewMatrix = antialiasingManager.useTAA ? this.#view.taa.prevNoneJitterProjectionViewMatrix : noneJitterProjectionViewMatrix;

        SystemUniformUpdater.updateProjection(
            projectionInfo,
            projection.members,
            this.#uniformDataF32,
            this.#uniformDataU32
        );

        SystemUniformUpdater.updateSkyAtmosphere(skyAtmosphere ?? undefined, members, this.#uniformDataF32, this.#uniformDataU32);

        writeSystemUniformScalar(members.preExposure, this.#uniformDataF32, this.#uniformDataU32, builtInEffectManager.getPreExposure());
        writeSystemUniformScalar(members.preExposureRatio, this.#uniformDataF32, this.#uniformDataU32, 1.0);
        writeSystemUniformScalar(members.devicePixelRatio, this.#uniformDataF32, this.#uniformDataU32, devicePixelRatio);

        gpuDevice.queue.writeBuffer(gpuBuffer, 0, this.#uniformData);

        if (rawCamera.useAutoExposure && this.#view.isView3D && members.preExposure) {
            builtInEffectManager.autoExposure.syncPostEffectSystemUniformBuffer(
                gpuBuffer,
                members.preExposure.uniformOffset
            );
        }
    }

    #init() {
        const {redGPUContext} = this.#view;
        const {resourceManager} = redGPUContext
        const SHADER_INFO = resourceManager.wgslParser.parse('POST_EFFECT_SYSTEM_UNIFORM', ShaderLibrary.POST_EFFECT_SYSTEM_UNIFORM)
        const UNIFORM_STRUCT = SHADER_INFO.uniforms.systemUniforms;
        const postEffectSystemUniformData = new ArrayBuffer(UNIFORM_STRUCT.arrayBufferByteLength)
        this.#postEffectSystemUniformBufferStructInfo = UNIFORM_STRUCT;
        const postEffectSystemUniformBuffer = new UniformBuffer(redGPUContext, postEffectSystemUniformData, `${this.#view.name}_POST_EFFECT_SYSTEM_UNIFORM_BUFFER`);
        const uniformData = new ArrayBuffer(this.#postEffectSystemUniformBufferStructInfo.endOffset)
        const uniformDataF32 = new Float32Array(uniformData)
        const uniformDataU32 = new Uint32Array(uniformData)
        return {
            postEffectSystemUniformBuffer,
            uniformData,
            uniformDataF32,
            uniformDataU32,
        };
    }

    #calcVideoMemory() {
        this.#videoMemorySize = 0;
        if (this.#postEffectSystemUniformBuffer) {
            this.#videoMemorySize += this.#postEffectSystemUniformBuffer.videoMemorySize;
        }
        if (this.#texturePool) {
            this.#videoMemorySize += this.#texturePool.videoMemorySize;
        }
        const postEffects = this.#postEffects;
        for (let i = 0, len = postEffects.length; i < len; i++) {
            this.#videoMemorySize += postEffects[i].videoMemorySize;
        }
    }

    #prepareInitialSourceTexture(view: View3D): IPostEffectResult {
        const {redGPUContext, viewRenderTextureManager} = view;
        const gBufferColorTexture = viewRenderTextureManager.getGBufferTexture(GBUFFER_TYPE.COLOR);
        const {antialiasingManager} = redGPUContext;
        const {width, height} = gBufferColorTexture;

        const dimensionsChanged = width !== this.#prevWidth || height !== this.#prevHeight;
        if (dimensionsChanged) {
            this.#texturePool?.clear();
            this.#prevWidth = width;
            this.#prevHeight = height;
        }
        const initialSourceTexture = antialiasingManager.useMSAA
            ? viewRenderTextureManager.getGBufferResolveTexture(GBUFFER_TYPE.COLOR)
            : viewRenderTextureManager.getGBufferTexture(GBUFFER_TYPE.COLOR);

        const initialTextureView = antialiasingManager.useMSAA
            ? viewRenderTextureManager.getGBufferResolveTextureView(GBUFFER_TYPE.COLOR)
            : viewRenderTextureManager.getGBufferTextureView(GBUFFER_TYPE.COLOR);
        if (!this.#initialResult) {
            this.#initialResult = {
                texture: initialSourceTexture,
                textureView: initialTextureView,
            };
        } else {
            this.#initialResult.texture = initialSourceTexture;
            this.#initialResult.textureView = initialTextureView;
        }

        return this.#initialResult;
    }
}

let temp = mat4.create()
let temp2 = mat4.create()
let temp3 = mat4.create()
Object.freeze(PostEffectManager)
export default PostEffectManager
