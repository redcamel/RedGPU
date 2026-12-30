import RedGPUContext from "../context/RedGPUContext";
import DirectionalShadowManager from "./DirectionalShadowManager";
import LocalShadowManager from "./LocalShadowManager";
import View3D from "../display/view/View3D";
import createBasePipeline from "../display/mesh/core/pipeline/createBasePipeline";
import PIPELINE_TYPE from "../display/mesh/core/pipeline/PIPELINE_TYPE";
import GPU_STORE_OP from "../gpuConst/GPU_STORE_OP";
import GPU_LOAD_OP from "../gpuConst/GPU_LOAD_OP";
import updateViewportAndScissor from "../renderer/helperFunc/updateViewportAndScissor";


/**
 * [KO] 씬의 전체적인 그림자 렌더링을 총괄하는 관리자 클래스입니다.
 * [EN] Manager class that oversees the overall shadow rendering of the scene.
 *
 * ::: warning
 * [KO] 이 클래스는 시스템에 의해 자동으로 생성됩니다.<br/>'new' 키워드를 사용하여 직접 인스턴스를 생성하지 마십시오.
 * [EN] This class is automatically created by the system.<br/>Do not create an instance directly using the 'new' keyword.
 * :::
 *
 * ### Example
 * ```typescript
 * // [KO] Scene 인스턴스를 통해 ShadowManager에 접근
 * // [EN] Access ShadowManager through a Scene instance
 * const shadowManager = scene.shadowManager;
 * ```
 *
 * @see [Directional Shadow Example](/RedGPU/examples/3d/shadow/directionalShadow/)
 * @see [SpotLight Shadow Example](/RedGPU/examples/3d/shadow/spotLightShadow/)
 * @see [PointLight Shadow Example](/RedGPU/examples/3d/shadow/pointLightShadow/)
 * @category Shadow
 */
class ShadowManager {
    #directionalShadowManager: DirectionalShadowManager | null = new DirectionalShadowManager();
    #localShadowManager: LocalShadowManager | null = new LocalShadowManager();
    #needsClear: boolean = true;
    #cascadePassDescriptors: GPURenderPassDescriptor[] = [];
    #clearPassDescriptors: GPURenderPassDescriptor[] = [];
    #localAtlasPassDescriptor: GPURenderPassDescriptor | null = null;

    constructor() {
    }

    /**
     * [KO] 직사광(Directional Light) 섀도우 매니저를 반환합니다.
     * [EN] Returns the DirectionalShadowManager.
     *
     * @returns
     * [KO] DirectionalShadowManager 인스턴스
     * [EN] DirectionalShadowManager instance
     */
    get directionalShadowManager(): DirectionalShadowManager {
        if (!this.#directionalShadowManager) {
            throw new Error('ShadowManager has been destroyed.');
        }
        return this.#directionalShadowManager;
    }

    /**
     * [KO] 로컬 광원(`SpotLight` · `PointLight`) Shadow Atlas 매니저를 반환합니다.
     * [EN] Returns the `LocalShadowManager` for `SpotLight` and `PointLight` Shadow Atlas rendering.
     *
     * @returns
     * [KO] LocalShadowManager 인스턴스
     * [EN] LocalShadowManager instance
     */
    get localShadowManager(): LocalShadowManager {
        if (!this.#localShadowManager) {
            throw new Error('ShadowManager has been destroyed.');
        }
        return this.#localShadowManager;
    }

    /**
     * [KO] 그림자 렌더링을 수행합니다.
     * [EN] Performs shadow rendering.
     *
     * @param view -
     * [KO] 대상 View3D
     * [EN] Target View3D
     */
    render(view: View3D) {
        const {redGPUContext, scene} = view;
        const lightManager = scene?.lightManager;
        const hasDirectional = Boolean(lightManager && lightManager.directionalLightCount > 0);
        const localTileCount = this.#localShadowManager?.activeTileCount ?? 0;
        const hasLocal = localTileCount > 0;

        if (!hasDirectional && !hasLocal) {
            this.#directionalShadowManager?.resetCastingList();
            this.#needsClear = true;
            return;
        }

        const hasCasters = this.#hasAnyShadowCaster(view);

        if (!hasCasters) {
            this.#directionalShadowManager?.resetCastingList();
            if (hasDirectional && this.#needsClear) {
                this.#clearShadowDepthTextures(view);
                this.#needsClear = false;
            }
            if (hasLocal) {
                this.#clearLocalShadowAtlas(view);
            }
            return;
        }

        if (hasDirectional) {
            this.#needsClear = true;
        }

        if (!this.#directionalShadowManager) return;
        const list = this.#directionalShadowManager.castingList;
        const len = list.length;
        for (let i = 0; i < len; i++) {
            const target = list[i];
            const {gpuRenderInfo} = target;
            if (gpuRenderInfo && !gpuRenderInfo.shadowPipeline && target.material && gpuRenderInfo.vertexShaderModule && gpuRenderInfo.vertexBindGroupLayout) {
                gpuRenderInfo.shadowPipeline = gpuRenderInfo.vertexStructInfo?.vertexEntries.includes('entryPointShadowVertex') ? createBasePipeline(target, gpuRenderInfo.vertexShaderModule, gpuRenderInfo.vertexBindGroupLayout, PIPELINE_TYPE.SHADOW) : null
            }
        }

        if (hasDirectional) {
            const cascadeCount = Math.min(4, Math.max(1, this.directionalShadowManager.cascadeCount || 3));
            const {landscape} = scene;
            const foliageManager = landscape?.foliageManager;
            const grassManager = landscape?.grassManager;

            for (let c = 0; c < cascadeCount; c++) {
                const cascadePassDescriptor = this.#getCascadePassDescriptor(c);

                redGPUContext.commandEncoderManager.addMainRenderPass(cascadePassDescriptor, (viewShadowRenderPassEncoder) => {
                    view.currentCascadeIndex = c;
                    updateViewportAndScissor(view, viewShadowRenderPassEncoder, 'SHADOW');

                    if (this.#directionalShadowManager?.castingList.length) {
                        this.#directionalShadowManager.render(view, viewShadowRenderPassEncoder, c);
                    }

                    foliageManager?.renderShadow(view, viewShadowRenderPassEncoder);

                    if (c <= 1) {
                        grassManager?.renderShadow(view, viewShadowRenderPassEncoder);
                    }

                    view.currentCascadeIndex = undefined;
                });
            }
        }

        if (hasLocal && this.#localShadowManager) {
            const localAtlasPassDescriptor = this.#getLocalAtlasPassDescriptor();
            if (localAtlasPassDescriptor) {
                const localShadowManager = this.#localShadowManager;
                redGPUContext.commandEncoderManager.addMainRenderPass(localAtlasPassDescriptor, (passEncoder) => {
                    for (let t = 0; t < localTileCount; t++) {
                        const {pixelX, pixelY, pixelSize} = localShadowManager.getTileInfo(t).rect;
                        passEncoder.setViewport(pixelX, pixelY, pixelSize, pixelSize, 0, 1);
                        passEncoder.setScissorRect(pixelX, pixelY, pixelSize, pixelSize);
                        localShadowManager.render(view, passEncoder, t);
                    }
                });
            }
        }
    }

    /**
     * [KO] 사용 중인 그림자 GPU 리소스를 해제합니다.
     * [EN] Releases GPU resources in use for shadow rendering.
     */
    destroy() {
        if (this.#directionalShadowManager) {
            this.#directionalShadowManager.destroy();
            this.#directionalShadowManager = null;
        }
        if (this.#localShadowManager) {
            this.#localShadowManager.destroy();
            this.#localShadowManager = null;
        }
        this.#cascadePassDescriptors.length = 0;
        this.#clearPassDescriptors.length = 0;
        this.#localAtlasPassDescriptor = null;
    }

    /**
     * [KO] 매니저의 상태를 업데이트합니다.
     * [EN] Updates the state of the manager.
     *
     * @param redGPUContext -
     * [KO] RedGPUContext 인스턴스
     * [EN] RedGPUContext instance
     */
    update(redGPUContext: RedGPUContext) {
        if (this.#directionalShadowManager && this.#directionalShadowManager.update(redGPUContext)) {
            this.#needsClear = true;
        }
        this.#localShadowManager?.ensureBaseResources(redGPUContext);
    }

    #getLocalAtlasPassDescriptor(): GPURenderPassDescriptor | null {
        const atlasView = this.#localShadowManager?.atlasTextureView;
        if (!atlasView) return null;
        if (!this.#localAtlasPassDescriptor) {
            const depthStencilAttachment: GPURenderPassDepthStencilAttachment = {
                view: atlasView,
                depthClearValue: 1.0,
                depthLoadOp: GPU_LOAD_OP.CLEAR,
                depthStoreOp: GPU_STORE_OP.STORE,
            };
            this.#localAtlasPassDescriptor = {
                label: 'Local Shadow Atlas Pass',
                colorAttachments: [],
                depthStencilAttachment,
            };
        } else if (this.#localAtlasPassDescriptor.depthStencilAttachment) {
            this.#localAtlasPassDescriptor.depthStencilAttachment.view = atlasView;
        }
        return this.#localAtlasPassDescriptor;
    }

    #clearLocalShadowAtlas(view: View3D): void {
        const localAtlasPassDescriptor = this.#getLocalAtlasPassDescriptor();
        if (!localAtlasPassDescriptor) return;
        view.redGPUContext.commandEncoderManager.addMainRenderPass(localAtlasPassDescriptor, () => {
        });
    }

    #getCascadePassDescriptor(c: number): GPURenderPassDescriptor {
        let descriptor = this.#cascadePassDescriptors[c];
        const layerView = this.directionalShadowManager.getCascadeLayerView(c);
        if (!descriptor) {
            const depthStencilAttachment: GPURenderPassDepthStencilAttachment = {
                view: layerView,
                depthClearValue: 1.0,
                depthLoadOp: GPU_LOAD_OP.CLEAR,
                depthStoreOp: GPU_STORE_OP.STORE,
            };
            descriptor = {
                label: `CSM Cascade ${c} Pass`,
                colorAttachments: [],
                depthStencilAttachment,
            };
            this.#cascadePassDescriptors[c] = descriptor;
        } else if (descriptor.depthStencilAttachment) {
            descriptor.depthStencilAttachment.view = layerView;
        }
        return descriptor;
    }

    #hasAnyShadowCaster(view: View3D): boolean {
        if (this.#directionalShadowManager && this.#directionalShadowManager.castingList.length > 0) return true;

        const scene = view.scene;
        if (!scene) return false;

        const landscape = scene.landscape;
        if (landscape) {
            const foliage = landscape.foliageManager;
            if (foliage && foliage.enabled) {
                const types = foliage.types;
                const typeCount = types.length;
                for (let t = 0; t < typeCount; t++) {
                    if (types[t].castShadow) return true;
                }
            }

            const grass = landscape.grassManager;
            if (grass && grass.enabled) {
                const types = grass.types;
                const typeCount = types.length;
                for (let t = 0; t < typeCount; t++) {
                    if (types[t].castShadow) return true;
                }
            }
        }

        return false;
    }

    #getClearPassDescriptor(c: number): GPURenderPassDescriptor {
        let descriptor = this.#clearPassDescriptors[c];
        const layerView = this.directionalShadowManager.getCascadeLayerView(c);
        if (!descriptor) {
            const depthStencilAttachment: GPURenderPassDepthStencilAttachment = {
                view: layerView,
                depthClearValue: 1.0,
                depthLoadOp: GPU_LOAD_OP.CLEAR,
                depthStoreOp: GPU_STORE_OP.STORE,
            };
            descriptor = {
                label: `CSM Cascade ${c} Cleanup Clear Pass`,
                colorAttachments: [],
                depthStencilAttachment,
            };
            this.#clearPassDescriptors[c] = descriptor;
        } else if (descriptor.depthStencilAttachment) {
            descriptor.depthStencilAttachment.view = layerView;
        }
        return descriptor;
    }

    #clearShadowDepthTextures(view: View3D): void {
        const {redGPUContext} = view;
        const cascadeCount = Math.min(4, Math.max(1, this.directionalShadowManager.cascadeCount || 3));
        for (let c = 0; c < cascadeCount; c++) {
            const cascadePassDescriptor = this.#getClearPassDescriptor(c);
            redGPUContext.commandEncoderManager.addMainRenderPass(cascadePassDescriptor, () => {
            });
        }
    }
}

Object.freeze(ShadowManager)
export default ShadowManager
