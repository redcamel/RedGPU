import RedGPUContext from "../context/RedGPUContext";
import View3D from "../display/view/View3D";
import GPU_LOAD_OP from "../gpuConst/GPU_LOAD_OP";
import GPU_STORE_OP from "../gpuConst/GPU_STORE_OP";
import GltfAnimationLooperManager from "../loader/gltf/animationLooper/GltfAnimationLooperManager";
import FinalRender, {FinalRenderPassColorAttachment, FinalRenderPassDescriptor} from "./finalRender/FinalRender";
import DebuggerRenderer from "./debuggerRenderer/DebuggerRenderer";
import {COMMAND_ENCODER_TYPE} from "../commandEncoderManager/COMMAND_ENCODER_TYPE";
import sortTransparentObjects from "../math/sortTransparentObjects";
import processAnimationsAndSkinning from "./helperFunc/processAnimationsAndSkinning";
import updateJitter from "./helperFunc/updateJitter";
import updateViewportAndScissor from "./helperFunc/updateViewportAndScissor";
import GBUFFER_TYPE from "../display/view/core/GBUFFER_TYPE";
import RenderTargetTexture from "../resources/renderTarget/RenderTargetTexture";
import SoftParticleRenderPass from "./SoftParticleRenderPass";


/**
 * [KO] RedGPU의 핵심 렌더러 클래스입니다.
 * [EN] The core renderer class of RedGPU.
 *
 * [KO] 렌더링 루프를 관리하고, 각 뷰(View3D)의 렌더링 패스를 실행하며, 최종적으로 화면에 결과를 표시합니다. 디버그 렌더링 및 애니메이션 업데이트도 담당합니다.
 * [EN] Manages the rendering loop, executes rendering passes for each View3D, and finally displays the result on the screen. It also handles debug rendering and animation updates.
 *
 * ### Example
 * ```typescript
 * const renderer = new RedGPU.Renderer();
 * renderer.start(redGPUContext, (time) => {
 *     // [KO] 사용자 정의 렌더링 로직
 *     // [EN] User custom rendering logic
 * });
 * ```
 *
 * @category Renderer
 */
class Renderer {
    #finalRender: FinalRender | null = null
    #debuggerRenderer: DebuggerRenderer | null = new DebuggerRenderer()
    #gltfAnimationLooperManager: GltfAnimationLooperManager | null = new GltfAnimationLooperManager()
    #softParticleRenderPass: SoftParticleRenderPass | null = new SoftParticleRenderPass()
    #HD_render: ((time: number) => void) | null = null
    #screenViews: View3D[] = []
    #screenRenderPassDescriptors: (FinalRenderPassDescriptor | null)[] = []
    #pass2DescriptorCache: WeakMap<View3D, {
        viewName: string;
        descriptor: GPURenderPassDescriptor;
        colorAttachments: GPURenderPassColorAttachment[];
        depthStencilAttachment: GPURenderPassDepthStencilAttachment;
    }> = new WeakMap()
    #blendContinueDescriptorCache: WeakMap<View3D, {
        viewName: string;
        descriptor: GPURenderPassDescriptor;
        colorAttachments: GPURenderPassColorAttachment[];
        depthStencilAttachment: GPURenderPassDepthStencilAttachment | null;
    }> = new WeakMap()
    #tempBundleSlice: GPURenderBundle[] = []
    #tempOrigStoreOps: GPUStoreOp[] = []

    /**
     * [KO] `Renderer` 인스턴스를 생성합니다.
     * [EN] Creates a `Renderer` instance.
     */
    constructor() {
    }

    /**
     * [KO] 렌더링 루프를 시작합니다.
     * [EN] Starts the rendering loop.
     *
     * ### Example
     * ```typescript
     * renderer.start(redGPUContext, (time) => {
     *     // [KO] 매 프레임 호출되는 콜백
     *     // [EN] Callback called every frame
     * });
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param render -
     * [KO] 매 프레임 실행될 사용자 정의 콜백 함수
     * [EN] User-defined callback function to be executed every frame
     */
    start(redGPUContext: RedGPUContext, render: (time: number) => void) {
        redGPUContext.targetRenderer = this
        cancelAnimationFrame(redGPUContext.currentRequestAnimationFrame)
        this.#HD_render = (time: number) => {
            if (redGPUContext.destroyed || !this.#HD_render) return;
            render?.(time)
            redGPUContext.currentTime = time
            this.renderFrame(redGPUContext, time)
            if (redGPUContext.destroyed || !this.#HD_render) return;
            redGPUContext.currentRequestAnimationFrame = requestAnimationFrame(this.#HD_render)
        }
        redGPUContext.currentRequestAnimationFrame = requestAnimationFrame(this.#HD_render)
    }

    /**
     * [KO] 렌더러 리소스를 정리하고 렌더 루프를 중단합니다.
     * [EN] Cleans up renderer resources and stops the rendering loop.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스 (선택적)
     * [EN] RedGPUContext instance (optional)
     */
    destroy(redGPUContext?: RedGPUContext) {
        if (redGPUContext) {
            this.stop(redGPUContext);
        }
        this.#finalRender?.destroy()
        this.#finalRender = null
        this.#debuggerRenderer = null
        this.#gltfAnimationLooperManager = null
        this.#softParticleRenderPass?.destroy()
        this.#softParticleRenderPass = null
        this.#HD_render = null
    }

    /**
     * [KO] 렌더링 루프를 정지합니다.
     * [EN] Stops the rendering loop.
     *
     * ### Example
     * ```typescript
     * renderer.stop(redGPUContext);
     * ```
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    stop(redGPUContext: RedGPUContext) {
        cancelAnimationFrame(redGPUContext.currentRequestAnimationFrame)
        redGPUContext.currentRequestAnimationFrame = 0
        this.#HD_render = null
    }

    /**
     * [KO] 단일 프레임을 렌더링합니다. (내부적으로 호출됨)
     * [EN] Renders a single frame. (Called internally)
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     * @param time -
     * [KO] 현재 시간 (ms)
     * [EN] Current time (ms)
     */
    renderFrame(redGPUContext: RedGPUContext, time: number) {
        if (!this.#finalRender) this.#finalRender = new FinalRender()

        const {viewList, commandEncoderManager} = redGPUContext;
        const timestampProfiler = commandEncoderManager.timestampProfiler;
        timestampProfiler.beginFrame();
        const len = viewList.length;

        // 1. 오프스크린 RenderTarget 뷰 선행 렌더링 (동일 프레임 Read/Write Hazard 방지)
        for (let i = 0; i < len; i++) {
            const targetView = viewList[i];
            if (targetView.renderTarget && !targetView.renderTarget.destroyed) {
                this.renderToTarget(targetView, targetView.renderTarget);
            }
        }

        // 2. 메인 화면(스왑체인) 뷰 렌더링
        const screenViews = this.#screenViews;
        const screenDescriptors = this.#screenRenderPassDescriptors;
        screenViews.length = 0;
        screenDescriptors.length = 0;

        for (let i = 0; i < len; i++) {
            const targetView = viewList[i];
            if (targetView.renderTarget) continue;
            const {renderPassDescriptor} = this.renderView(targetView);
            screenViews.push(targetView);
            screenDescriptors.push(renderPassDescriptor);
            targetView.renderViewStateData.commandBatchStats = commandEncoderManager.submitAll();
        }

        if (screenDescriptors.length > 0) {
            this.#finalRender.render(redGPUContext, screenDescriptors, screenViews);
        }
        const resolvedTimestamps = commandEncoderManager.resolveTimestampProfiler();
        if (screenDescriptors.length > 0 || resolvedTimestamps) {
            commandEncoderManager.submit(COMMAND_ENCODER_TYPE.MAIN);
        }
        if (resolvedTimestamps) {
            timestampProfiler.readback();
        }

        for (let i = 0, sLen = screenViews.length; i < sLen; i++) {
            const targetView = screenViews[i];
            targetView.pickingManager?.checkEvents(targetView, time);
            if (targetView.rawCamera.useAutoExposure && targetView.builtInEffectManager.hasAutoExposure) {
                targetView.builtInEffectManager.autoExposure.resolveReadback();
            }
        }
    }

    /**
     * [KO] 지정한 `View3D`를 화면이 아닌 오프스크린 `RenderTargetTexture`으로 즉시 렌더링합니다.
     * [EN] Immediately renders the specified `View3D` into an offscreen `RenderTargetTexture` instead of the screen.
     *
     * @param view -
     * [KO] 오프스크린 렌더링할 `View3D` 인스턴스
     * [EN] `View3D` instance to render offscreen
     * @param renderTarget -
     * [KO] 출력 대상 `RenderTargetTexture` 인스턴스
     * [EN] Destination `RenderTargetTexture` instance
     */
    renderToTarget(view: View3D, renderTarget: RenderTargetTexture): void {
        if (!view || !renderTarget || renderTarget.destroyed || view.redGPUContext?.destroyed) return;
        if (!this.#finalRender) this.#finalRender = new FinalRender();

        const {redGPUContext} = view;
        const {commandEncoderManager} = redGPUContext;
        const ownsTarget = view.renderTarget === renderTarget;

        view.syncRenderTargetSize(renderTarget);
        const {renderPassDescriptor} = this.renderView(view);
        if (renderPassDescriptor) {
            this.#finalRender.renderToTarget(redGPUContext, view, renderPassDescriptor, renderTarget);
        }
        view.renderViewStateData.commandBatchStats = commandEncoderManager.submitAll();

        if (!ownsTarget) {
            if (view.renderTarget) {
                view.syncRenderTargetSize(view.renderTarget);
            } else {
                view.setPosition(view.x, view.y);
                view.setSize(view.width, view.height);
            }
        }
    }

    /**
     * [KO] 특정 View3D를 렌더링합니다.
     * [EN] Renders a specific View3D.
     *
     * @param view -
     * [KO] 렌더링할 View3D 인스턴스
     * [EN] View3D instance to render
     * @returns
     * [KO] 생성된 렌더 패스 디스크립터
     * [EN] Generated render pass descriptor
     */
    renderView(view: View3D): {
        renderPassDescriptor: FinalRenderPassDescriptor | null
    } {
        const {
            redGPUContext,
            camera,
            pickingManager,
            pixelRectObject,
            renderViewStateData,
        } = view
        if (pixelRectObject.width && pixelRectObject.height) {
            if ('update' in camera && typeof camera.update === 'function') {
                camera.update(view, redGPUContext.currentTime)
            }
        }
        view.renderViewStateData.reset()
        const {
            globalVertexSSBO,
            globalFragmentSSBO_BuiltIn,
            globalFragmentSSBO_PBR
        } = redGPUContext
        let renderPassDescriptor: FinalRenderPassDescriptor | null = null

        if (pixelRectObject.width && pixelRectObject.height) {
            const {scene} = view
            const {shadowManager} = scene

            shadowManager.localShadowManager.update(view);
            view.clusterLightManager.updateClusterLights();

            {
                if (renderViewStateData.numFixedSteps > 0) {
                    const {scene} = view
                    if (scene.physicsEngine) {
                        let i = renderViewStateData.numFixedSteps;
                        while (i--) {
                            scene.physicsEngine.step(renderViewStateData.fixedStepDeltaTime);
                        }
                    }
                }
            }

            updateJitter(view)
            {
                const landscape = scene.landscape;
                if (landscape) {
                    landscape.update(renderViewStateData);
                }
            }

            if (renderViewStateData.isDirect2DOverlay) {
                view.update();
                this.#collectSceneRenderBundles(view);
                if (
                    renderViewStateData.renderBundleResults.bundleListDebuggerLayer.length > 0 ||
                    renderViewStateData.renderBundleResults.programmableBlendIndices.length > 0
                ) {
                    // 개별 메쉬 디버거 또는 2D Programmable Blend 활성화 시 오프스크린 경로로 안전 폴백
                    renderViewStateData.isDirect2DOverlay = false;
                    const {renderBundleResults} = renderViewStateData;
                    renderBundleResults.bundleListAlphaLayer.length = 0;
                    renderBundleResults.bundleListTransparentLayer.length = 0;
                    renderBundleResults.bundleListParticleLayer.length = 0;
                    renderBundleResults.bundleListRender2PathLayer.length = 0;
                    renderBundleResults.bundleListBasicList.length = 0;
                    renderBundleResults.bundleListDebuggerLayer.length = 0;
                    renderBundleResults.programmableBlendIndices.length = 0;
                    pickingManager.resetCastingList();
                } else {
                    pickingManager.render(view);
                }
            }

            if (!renderViewStateData.isDirect2DOverlay) {
                const renderPath1ResultTextureView = view.viewRenderTextureManager.getGBufferTextureView(GBUFFER_TYPE.RENDER_PATH1_RESULT);
                const renderPath1DepthResultTextureView = view.viewRenderTextureManager.getGBufferTextureView(GBUFFER_TYPE.RENDER_PATH1_DEPTH_RESULT);
                view.update(renderPath1ResultTextureView, renderPath1DepthResultTextureView);

                this.#collectSceneRenderBundles(view);

                const {
                    colorAttachment,
                    depthStencilAttachment,
                    gBufferNormalTextureAttachment,
                    gBufferMotionVectorTextureAttachment
                } = this.#createAttachmentsForView(view)

                renderPassDescriptor = {
                    label: `${view.name} Basic Render Pass`,
                    colorAttachments: [colorAttachment, gBufferNormalTextureAttachment, gBufferMotionVectorTextureAttachment],
                    depthStencilAttachment,
                }

                if (scene.lightManager.directionalLightCount > 0 || shadowManager.localShadowManager.activeTileCount > 0) {
                    shadowManager.render(view);
                }

                const currentDepthView = view.viewRenderTextureManager.depthTextureView;
                if (currentDepthView && view.hierarchicalZBuffer) {
                    view.hierarchicalZBuffer.generate(
                        currentDepthView,
                        pixelRectObject.width,
                        pixelRectObject.height,
                        view.antialiasingManager.useMSAA
                    );
                }

                this.#renderPassViewBasicLayer(view, renderPassDescriptor)
                this.#renderPassView2PathLayer(view, renderPassDescriptor, depthStencilAttachment)
                this.#softParticleRenderPass?.render(view, renderPassDescriptor, depthStencilAttachment)
                pickingManager.render(view)
            }
        } else if (!renderViewStateData.isDirect2DOverlay) {
            const {
                colorAttachment,
                depthStencilAttachment,
                gBufferNormalTextureAttachment,
                gBufferMotionVectorTextureAttachment
            } = this.#createAttachmentsForView(view)

            renderPassDescriptor = {
                label: `${view.name} Basic Render Pass`,
                colorAttachments: [colorAttachment, gBufferNormalTextureAttachment, gBufferMotionVectorTextureAttachment],
                depthStencilAttachment,
            }
        }

        if (!renderViewStateData.isDirect2DOverlay && renderPassDescriptor) {
            const postEffectView = view.postEffectManager.render().textureView;
            this.#debuggerRenderer?.render(view, postEffectView);
            renderPassDescriptor.colorAttachments[0].postEffectView = postEffectView;
        }

        if (this.#gltfAnimationLooperManager) {
            processAnimationsAndSkinning(redGPUContext, renderViewStateData, this.#gltfAnimationLooperManager, view);
        }

        {
            globalVertexSSBO.flush()
            globalFragmentSSBO_PBR.flush()
            globalFragmentSSBO_BuiltIn.flush()
        }

        view.renderViewStateData.viewRenderCPURecordingTime = (performance.now() - view.renderViewStateData.viewRenderStartTime);
        return {
            renderPassDescriptor
        }
    }

    // 렌더 패스 생성 전 씬 계층(Grid, Axis, Light 디버거 및 자식 객체)을 순회하여 레이어별 렌더 번들과 그림자 캐스팅 목록을 수집하고 Indirect 드로우 버퍼를 플러시
    #collectSceneRenderBundles(view: View3D) {
        const {redGPUContext, renderViewStateData, scene, grid, axis} = view;
        if (grid) grid.render(renderViewStateData);
        if (axis) axis.render(renderViewStateData);
        const {lightManager} = scene;
        if (lightManager) {
            const {directionalLights, pointLights, spotLights} = lightManager;
            for (let i = 0, len = directionalLights.length; i < len; i++) {
                const light = directionalLights[i];
                if (light.enableDebugger) light.render(renderViewStateData);
            }
            for (let i = 0, len = pointLights.length; i < len; i++) {
                const light = pointLights[i];
                if (light.enableDebugger) light.render(renderViewStateData);
            }
            for (let i = 0, len = spotLights.length; i < len; i++) {
                const light = spotLights[i];
                if (light.enableDebugger) light.render(renderViewStateData);
            }
        }
        scene.shadowManager?.directionalShadowManager?.resetCastingList();
        if (scene.visible) {
            const {children} = scene;
            let i = 0;
            const len = children.length;
            for (i; i < len; i++) {
                children[i].render(renderViewStateData);
            }
        }
        redGPUContext.drawBufferManager.flushAllCommands(renderViewStateData);
    }

    #renderPassViewBasicLayer(view: View3D, renderPassDescriptor: FinalRenderPassDescriptor) {
        const {renderViewStateData, skybox, skyAtmosphere, redGPUContext, scene} = view
        const {programmableBlendIndices} = renderViewStateData.renderBundleResults;
        if (renderViewStateData.isScene2DMode && programmableBlendIndices.length > 0) {
            this.#renderPassView2DWithProgrammableBlend(view, renderPassDescriptor);
            return;
        }
        redGPUContext.commandEncoderManager.addMainRenderPass(renderPassDescriptor, (viewRenderPassEncoder) => {
            updateViewportAndScissor(view, viewRenderPassEncoder, 'DEFAULT')

            renderViewStateData.currentRenderPassEncoder = viewRenderPassEncoder

            const {landscape} = scene;
            const foliageManager = landscape?.foliageManager;
            const grassManager = landscape?.grassManager;

            landscape?.render(view, viewRenderPassEncoder);
            // #collectSceneRenderBundles(view)에서 사전 수집된 기본(불투명) 레이어 렌더 번들 일괄 실행
            viewRenderPassEncoder.executeBundles(renderViewStateData.renderBundleResults.bundleListBasicList);

            foliageManager?.render(view, viewRenderPassEncoder);
            grassManager?.render(view, viewRenderPassEncoder);

            if (!renderViewStateData.isScene2DMode) {
                if (skybox) skybox.render(renderViewStateData)
                if (skyAtmosphere) skyAtmosphere.renderBackground(renderViewStateData)
            }

            // 알파 블렌드, 투명(카메라 거리 기준 정렬), 파티클 레이어 렌더 번들 순차 실행
            const {
                bundleListAlphaLayer,
                bundleListTransparentLayer,
                bundleListParticleLayer
            } = renderViewStateData.renderBundleResults
            if (bundleListAlphaLayer.length) {
                viewRenderPassEncoder.executeBundles(bundleListAlphaLayer);
            }
            if (bundleListTransparentLayer.length) {
                viewRenderPassEncoder.executeBundles(sortTransparentObjects(view.rawCamera, bundleListTransparentLayer));
            }
            if (bundleListParticleLayer.length && !renderViewStateData.hasSoftParticle) {
                viewRenderPassEncoder.executeBundles(bundleListParticleLayer);
            }
        });
    }

    #getBlendContinueDescriptor(view: View3D, renderPassDescriptor: FinalRenderPassDescriptor, storeColor: boolean): GPURenderPassDescriptor {
        const depthStencilAttachment = renderPassDescriptor.depthStencilAttachment;
        let cache = this.#blendContinueDescriptorCache.get(view);
        if (!cache) {
            const colorAttachments: GPURenderPassColorAttachment[] = [];
            const cachedDepth: GPURenderPassDepthStencilAttachment | null = depthStencilAttachment
                ? {
                    view: depthStencilAttachment.view,
                    depthClearValue: depthStencilAttachment.depthClearValue,
                    depthLoadOp: GPU_LOAD_OP.LOAD,
                    depthStoreOp: depthStencilAttachment.depthStoreOp,
                }
                : null;
            cache = {
                viewName: view.name,
                colorAttachments,
                depthStencilAttachment: cachedDepth,
                descriptor: {
                    label: `${view.name} 2D Programmable Blend Continue Pass`,
                    colorAttachments,
                    ...(cachedDepth ? {depthStencilAttachment: cachedDepth} : {}),
                },
            };
            this.#blendContinueDescriptorCache.set(view, cache);
        } else if (cache.viewName !== view.name) {
            cache.viewName = view.name;
            cache.descriptor.label = `${view.name} 2D Programmable Blend Continue Pass`;
        }

        const srcAttachments = renderPassDescriptor.colorAttachments;
        const dstAttachments = cache.colorAttachments;
        const attachmentLen = srcAttachments.length;
        for (let i = 0; i < attachmentLen; i++) {
            const src = srcAttachments[i];
            const storeOp = storeColor ? GPU_STORE_OP.STORE : src.storeOp;
            let dst = dstAttachments[i];
            if (!dst) {
                dst = {
                    view: src.view,
                    resolveTarget: src.resolveTarget,
                    clearValue: src.clearValue,
                    loadOp: GPU_LOAD_OP.LOAD,
                    storeOp,
                };
                dstAttachments[i] = dst;
            } else {
                dst.view = src.view;
                dst.resolveTarget = src.resolveTarget;
                dst.clearValue = src.clearValue;
                dst.loadOp = GPU_LOAD_OP.LOAD;
                dst.storeOp = storeOp;
            }
        }
        dstAttachments.length = attachmentLen;

        if (depthStencilAttachment) {
            if (!cache.depthStencilAttachment) {
                cache.depthStencilAttachment = {
                    view: depthStencilAttachment.view,
                    depthClearValue: depthStencilAttachment.depthClearValue,
                    depthLoadOp: GPU_LOAD_OP.LOAD,
                    depthStoreOp: depthStencilAttachment.depthStoreOp,
                };
            } else {
                cache.depthStencilAttachment.view = depthStencilAttachment.view;
                cache.depthStencilAttachment.depthClearValue = depthStencilAttachment.depthClearValue;
                cache.depthStencilAttachment.depthLoadOp = GPU_LOAD_OP.LOAD;
                cache.depthStencilAttachment.depthStoreOp = depthStencilAttachment.depthStoreOp;
            }
            cache.descriptor.depthStencilAttachment = cache.depthStencilAttachment;
        } else {
            cache.descriptor.depthStencilAttachment = undefined;
        }
        return cache.descriptor;
    }

    #renderPassView2DWithProgrammableBlend(view: View3D, renderPassDescriptor: FinalRenderPassDescriptor) {
        const {redGPUContext, renderViewStateData} = view;
        const {commandEncoderManager, antialiasingManager} = redGPUContext;
        const {useMSAA} = antialiasingManager;
        const {bundleListBasicList, programmableBlendIndices} = renderViewStateData.renderBundleResults;
        const totalBundles = bundleListBasicList.length;
        const progCount = programmableBlendIndices.length;

        // Intermediate passes must preserve MSAA/color target for subsequent LOAD passes
        const origStoreOps = this.#tempOrigStoreOps;
        const srcAttachments = renderPassDescriptor.colorAttachments;
        origStoreOps.length = srcAttachments.length;
        for (let i = 0; i < srcAttachments.length; i++) {
            origStoreOps[i] = srcAttachments[i].storeOp;
            srcAttachments[i].storeOp = GPU_STORE_OP.STORE;
        }

        const backdropTexture = view.viewRenderTextureManager.getGBufferTexture(GBUFFER_TYPE.RENDER_PATH1_RESULT);
        const sourceTexture = useMSAA
            ? view.viewRenderTextureManager.getGBufferResolveTexture(GBUFFER_TYPE.COLOR)
            : view.viewRenderTextureManager.getGBufferTexture(GBUFFER_TYPE.COLOR);
        const copyWidth = view.pixelRectObject.width;
        const copyHeight = view.pixelRectObject.height;

        const tempSlice = this.#tempBundleSlice;

        // 1. Initial CLEAR pass for all Fast Path bundles before the first programmable blend bundle
        const firstProgIdx = programmableBlendIndices[0];
        tempSlice.length = 0;
        for (let i = 0; i < firstProgIdx; i++) {
            tempSlice[tempSlice.length] = bundleListBasicList[i];
        }
        commandEncoderManager.addMainRenderPass(renderPassDescriptor, (passEnc) => {
            updateViewportAndScissor(view, passEnc, 'DEFAULT');
            renderViewStateData.currentRenderPassEncoder = passEnc;
            if (tempSlice.length > 0) {
                passEnc.executeBundles(tempSlice);
            }
        });

        // Restore original storeOps immediately so the final continue pass preserves MSAA DISCARD
        for (let i = 0; i < srcAttachments.length; i++) {
            srcAttachments[i].storeOp = origStoreOps[i];
        }

        // 2. For each programmable blend bundle: snapshot backdrop -> execute blend bundle (+ following fast-path batch)
        for (let p = 0; p < progCount; p++) {
            const progIdx = programmableBlendIndices[p];
            const nextProgIdx = (p + 1 < progCount) ? programmableBlendIndices[p + 1] : totalBundles;
            const isLastSegment = (p === progCount - 1);

            if (sourceTexture && backdropTexture && copyWidth > 0 && copyHeight > 0) {
                commandEncoderManager.useEncoder(COMMAND_ENCODER_TYPE.MAIN, (encoder) => {
                    encoder.copyTextureToTexture(
                        {texture: sourceTexture},
                        {texture: backdropTexture},
                        {width: copyWidth, height: copyHeight, depthOrArrayLayers: 1},
                    );
                }, '2D Programmable Blend Backdrop Copy');
            }

            tempSlice.length = 0;
            for (let i = progIdx; i < nextProgIdx; i++) {
                tempSlice[tempSlice.length] = bundleListBasicList[i];
            }

            const continueDesc = this.#getBlendContinueDescriptor(view, renderPassDescriptor, !isLastSegment);
            commandEncoderManager.addMainRenderPass(continueDesc, (passEnc) => {
                updateViewportAndScissor(view, passEnc, 'DEFAULT');
                renderViewStateData.currentRenderPassEncoder = passEnc;
                if (tempSlice.length > 0) {
                    passEnc.executeBundles(tempSlice);
                }
            });
        }

        tempSlice.length = 0;
    }

    #renderPassView2PathLayer(view: View3D, renderPassDescriptor: FinalRenderPassDescriptor, depthStencilAttachment: GPURenderPassDepthStencilAttachment) {
        const {redGPUContext, renderViewStateData} = view
        const {antialiasingManager, commandEncoderManager} = redGPUContext
        const {useMSAA} = antialiasingManager
        const hasSoftParticlePass = renderViewStateData.hasSoftParticle && renderViewStateData.renderBundleResults.bundleListParticleLayer.length > 0;

        if (view.renderViewStateData.renderBundleResults.bundleListRender2PathLayer.length) {
            const {mipmapGenerator} = redGPUContext.resourceManager
            let renderPath1ResultTexture = view.viewRenderTextureManager.getGBufferTexture(GBUFFER_TYPE.RENDER_PATH1_RESULT);

            let sourceTexture = useMSAA
                ? view.viewRenderTextureManager.getGBufferResolveTexture(GBUFFER_TYPE.COLOR)
                : view.viewRenderTextureManager.getGBufferTexture(GBUFFER_TYPE.COLOR);

            if (!sourceTexture) {
                if (useMSAA) {
                    console.error('MSAA가 활성화되어 있지만 G-Buffer Color Resolve 텍스처가 정의되지 않았습니다');
                } else {
                    console.error('G-Buffer Color 텍스처가 정의되지 않았습니다');
                }
            }

            commandEncoderManager.useEncoder(COMMAND_ENCODER_TYPE.MAIN, encoder => {
                encoder.copyTextureToTexture(
                    {texture: sourceTexture,},
                    {texture: renderPath1ResultTexture,},
                    {width: view.pixelRectObject.width, height: view.pixelRectObject.height, depthOrArrayLayers: 1},
                );
            }, 'RenderPath1 Color Copy');
            view.viewRenderTextureManager.copyDepthToRenderPath1();
            mipmapGenerator.generateMipmap(renderPath1ResultTexture, view.viewRenderTextureManager.renderPath1ResultTextureDescriptor, true, COMMAND_ENCODER_TYPE.MAIN, true)

            let cache = this.#pass2DescriptorCache.get(view);
            if (!cache) {
                const colorAttachments: GPURenderPassColorAttachment[] = [];
                const cachedDepthStencil: GPURenderPassDepthStencilAttachment = {
                    view: depthStencilAttachment.view,
                    depthClearValue: depthStencilAttachment.depthClearValue,
                    depthLoadOp: GPU_LOAD_OP.LOAD,
                    depthStoreOp: depthStencilAttachment.depthStoreOp,
                };
                cache = {
                    viewName: view.name,
                    colorAttachments,
                    depthStencilAttachment: cachedDepthStencil,
                    descriptor: {
                        label: `${view.name} 2Path Render Pass`,
                        colorAttachments,
                        depthStencilAttachment: cachedDepthStencil,
                    },
                };
                this.#pass2DescriptorCache.set(view, cache);
            } else if (cache.viewName !== view.name) {
                cache.viewName = view.name;
                cache.descriptor.label = `${view.name} 2Path Render Pass`;
            }

            const srcAttachments = renderPassDescriptor.colorAttachments;
            const dstAttachments = cache.colorAttachments;
            const attachmentLen = srcAttachments.length;
            for (let i = 0; i < attachmentLen; i++) {
                const src = srcAttachments[i];
                const loadOp = src.storeOp === GPU_STORE_OP.DISCARD ? GPU_LOAD_OP.CLEAR : GPU_LOAD_OP.LOAD;
                const storeOp = (useMSAA && !hasSoftParticlePass) ? GPU_STORE_OP.DISCARD : src.storeOp;
                let dst = dstAttachments[i];
                if (!dst) {
                    dst = {
                        view: src.view,
                        resolveTarget: src.resolveTarget,
                        clearValue: src.clearValue,
                        loadOp,
                        storeOp,
                    };
                    dstAttachments[i] = dst;
                } else {
                    dst.view = src.view;
                    dst.resolveTarget = src.resolveTarget;
                    dst.clearValue = src.clearValue;
                    dst.loadOp = loadOp;
                    dst.storeOp = storeOp;
                }
            }
            dstAttachments.length = attachmentLen;

            const dstDepth = cache.depthStencilAttachment;
            dstDepth.view = depthStencilAttachment.view;
            dstDepth.depthClearValue = depthStencilAttachment.depthClearValue;
            dstDepth.depthLoadOp = GPU_LOAD_OP.LOAD;
            dstDepth.depthStoreOp = depthStencilAttachment.depthStoreOp;

            commandEncoderManager.addMainRenderPass(cache.descriptor, (renderPassEncoder) => {
                updateViewportAndScissor(view, renderPassEncoder)
                const {
                    bundleListRender2PathLayer,
                    bundleListAlphaLayer,
                    bundleListTransparentLayer
                } = renderViewStateData.renderBundleResults
                renderPassEncoder.executeBundles(sortTransparentObjects(view.rawCamera, bundleListRender2PathLayer));
                if (bundleListAlphaLayer.length) {
                    renderPassEncoder.executeBundles(bundleListAlphaLayer);
                }
                if (bundleListTransparentLayer.length) {
                    renderPassEncoder.executeBundles(bundleListTransparentLayer);
                }
            });

            if (useMSAA && this.#needSingleSampleDepthResolve(view) && !hasSoftParticlePass) {
                view.viewRenderTextureManager.copyDepthToRenderPath1();
            }
        } else if (useMSAA && this.#needSingleSampleDepthResolve(view) && !hasSoftParticlePass) {
            view.viewRenderTextureManager.copyDepthToRenderPath1();
        }
    }

    #needSingleSampleDepthResolve(view: View3D): boolean {
        const {builtInEffectManager} = view;
        return Boolean(
            (view.rawCamera.useAutoExposure && view.constructor === View3D) ||
            this.#debuggerRenderer?.hasActiveDebuggers(view) ||
            view.skyAtmosphere ||
            builtInEffectManager?.useSSAO ||
            builtInEffectManager?.useSSR ||
            builtInEffectManager?.useFog ||
            builtInEffectManager?.useHeightFog ||
            builtInEffectManager?.useDOF ||
            builtInEffectManager?.useLensFlare
        );
    }


    #createAttachmentsForView(view: View3D) {
        const {redGPUContext, viewRenderTextureManager, builtInEffectManager, renderViewStateData} = view
        const {antialiasingManager} = redGPUContext
        const {useMSAA, useTAA} = antialiasingManager

        const needNormal = Boolean(builtInEffectManager?.useSSAO || builtInEffectManager?.useSSR);
        const needMotionVector = Boolean(useTAA || builtInEffectManager?.useDOF);
        const has2PathRender = renderViewStateData.renderBundleResults.bundleListRender2PathLayer.length > 0;
        const hasSoftParticlePass = renderViewStateData.hasSoftParticle && renderViewStateData.renderBundleResults.bundleListParticleLayer.length > 0;
        const needMultiPassStore = has2PathRender || hasSoftParticlePass;

        const colorStoreOp = useMSAA
            ? (needMultiPassStore ? GPU_STORE_OP.STORE : GPU_STORE_OP.DISCARD)
            : GPU_STORE_OP.STORE;
        const normalStoreOp = !needNormal
            ? GPU_STORE_OP.DISCARD
            : (useMSAA ? (needMultiPassStore ? GPU_STORE_OP.STORE : GPU_STORE_OP.DISCARD) : GPU_STORE_OP.STORE);
        const motionStoreOp = !needMotionVector
            ? GPU_STORE_OP.DISCARD
            : (useMSAA ? (needMultiPassStore ? GPU_STORE_OP.STORE : GPU_STORE_OP.DISCARD) : GPU_STORE_OP.STORE);

        const depthTextureView = viewRenderTextureManager.depthTextureView;

        const gBufferColorTextureView = viewRenderTextureManager.getGBufferTextureView(GBUFFER_TYPE.COLOR);
        const gBufferNormalTextureView = viewRenderTextureManager.getGBufferTextureView(GBUFFER_TYPE.NORMAL);
        const gBufferMotionVectorTextureView = viewRenderTextureManager.getGBufferTextureView(GBUFFER_TYPE.MOTION_VECTOR);

        const colorAttachment: FinalRenderPassColorAttachment = {
            view: gBufferColorTextureView,
            clearValue: {r: 0, g: 0, b: 0, a: 0},
            loadOp: GPU_LOAD_OP.CLEAR,
            storeOp: colorStoreOp
        }
        const depthStencilAttachment: GPURenderPassDepthStencilAttachment = {
            view: depthTextureView,
            depthClearValue: 1.0,
            depthLoadOp: GPU_LOAD_OP.CLEAR,
            depthStoreOp: GPU_STORE_OP.STORE,
        }
        const gBufferNormalTextureAttachment: FinalRenderPassColorAttachment = {
            view: gBufferNormalTextureView,
            clearValue: {r: 0, g: 0, b: 0, a: 0},
            loadOp: GPU_LOAD_OP.CLEAR,
            storeOp: normalStoreOp
        }
        const gBufferMotionVectorTextureAttachment: FinalRenderPassColorAttachment = {
            view: gBufferMotionVectorTextureView,
            clearValue: {r: 0, g: 0, b: 0, a: 0},
            loadOp: GPU_LOAD_OP.CLEAR,
            storeOp: motionStoreOp
        }
        if (useMSAA) {
            colorAttachment.resolveTarget = viewRenderTextureManager.getGBufferResolveTextureView(GBUFFER_TYPE.COLOR);
            if (needNormal) {
                gBufferNormalTextureAttachment.resolveTarget = viewRenderTextureManager.getGBufferResolveTextureView(GBUFFER_TYPE.NORMAL);
            }
            if (needMotionVector) {
                gBufferMotionVectorTextureAttachment.resolveTarget = viewRenderTextureManager.getGBufferResolveTextureView(GBUFFER_TYPE.MOTION_VECTOR);
            }
        }
        return {
            colorAttachment,
            depthStencilAttachment,
            gBufferNormalTextureAttachment,
            gBufferMotionVectorTextureAttachment
        };
    }

}

Object.freeze(Renderer);
export default Renderer
