import type RedGPUContext from "@redgpu/src/context/RedGPUContext";
import {HierarchyNode, InspectorState} from "../store";
import type {CommandBatchStats} from "@redgpu/src/commandEncoderManager/CommandEncoderManager";
import type View3D from "@redgpu/src/display/view/View3D";
import type RenderViewStateData from "@redgpu/src/display/view/core/RenderViewStateData";
import {getGPUTimestampProfiler, GPUPassTiming} from "./gpuProfilerUtils";

interface HierarchySourceNode {
    uuid?: string;
    instanceId?: string | number;
    name?: string;
    visible?: boolean;
    children?: HierarchySourceNode[];
    lightManager?: unknown;
    shadowManager?: unknown;
    geometry?: unknown;
    material?: unknown;
    text?: unknown;
    fontSize?: unknown;
    spriteSheetInfo?: unknown;
}

interface ManagedGPUBufferState {
    size: number;
    videoMemory?: number;
}

const resolveNodeType = (node: HierarchySourceNode): string => {
    if (node.lightManager !== undefined && node.shadowManager !== undefined) return 'Scene';
    if (node.text !== undefined && node.fontSize !== undefined) return 'TextField';
    if (node.spriteSheetInfo !== undefined) return 'SpriteSheet';
    if (node.geometry !== undefined || node.material !== undefined) return 'Mesh';
    if (Array.isArray(node.children)) return 'Group';
    return 'Node';
};

/**
 * [KO] Object3DContainer의 계층 구조를 재귀적으로 탐색하여 HierarchyNode로 변환합니다.
 */
const getHierarchy = (
    container: HierarchySourceNode,
    pathKey: string,
    pathIndices: number[] = []
): HierarchyNode => {
    const rawChildren = Array.isArray(container.children) ? container.children : null;
    const childLen = rawChildren ? rawChildren.length : 0;
    const stableId = container.uuid ?? container.instanceId ?? pathKey;
    const nodeType = resolveNodeType(container);
    const displayName = container.name || nodeType;
    const visible = typeof container.visible === 'boolean' ? container.visible : true;

    const children = new Array<HierarchyNode>(childLen);
    if (rawChildren) {
        const parentDepth = pathIndices.length;
        for (let i = 0; i < childLen; i++) {
            const nextPath = new Array<number>(parentDepth + 1);
            for (let k = 0; k < parentDepth; k++) {
                nextPath[k] = pathIndices[k];
            }
            nextPath[parentDepth] = i;
            children[i] = getHierarchy(rawChildren[i], `${pathKey}/${i}`, nextPath);
        }
    }

    return {
        id: String(stableId),
        name: displayName,
        type: nodeType,
        pathIndices,
        visible,
        children
    };
};

export interface CollectStatsOptions {
    includeHierarchy?: boolean;
}

/**
 * [KO] 엔진의 실시간 통계를 수집하여 반환합니다.
 */
export const collectStats = (
    redGPUContext: RedGPUContext,
    time: number,
    options: CollectStatsOptions = {}
): Partial<InspectorState> => {
    if (redGPUContext.destroyed) return {};
    const includeHierarchy = Boolean(options.includeHierarchy);
    let totalNum3DGroups = 0;
    let totalNum3DObjects = 0;
    let totalNumInstances = 0;
    let totalNumDrawCalls = 0;
    let totalNumTriangles = 0;
    let totalNumPoints = 0;
    let totalUsedVideoMemory = 0;
    let totalDeferredDestroyCount = 0;
    const aggregatedBatchStats: CommandBatchStats = {
        phases: {},
        deferredDestroyCount: 0
    };
    const hierarchy: Record<string, HierarchyNode> = {};

    const viewList = redGPUContext.viewList as View3D[];
    const viewListLen = viewList.length;
    const seenScenes = new Set<unknown>();

    // [KO] 모든 뷰의 통계 합산 (for 루프 최적화, 동일 씬 Shadow VRAM 중복 합산 차단)
    for (let i = 0; i < viewListLen; i++) {
        const view = viewList[i];
        const state: RenderViewStateData = view.renderViewStateData;
        const {renderResults} = state;
        totalNum3DGroups += renderResults.num3DGroups;
        totalNum3DObjects += renderResults.num3DObjects;
        totalNumInstances += renderResults.numInstances;
        totalNumDrawCalls += renderResults.numDrawCalls;
        totalNumTriangles += renderResults.numTriangles;
        totalNumPoints += renderResults.numPoints;
        totalUsedVideoMemory += state.usedVideoMemory;

        if (view.scene && !seenScenes.has(view.scene)) {
            seenScenes.add(view.scene);
            const shadowVram = view.scene.shadowManager?.directionalShadowManager?.videoMemorySize || 0;
            totalUsedVideoMemory += shadowVram;
        }

        // 계층 구조 수집 (HIERARCHY 탭 활성 시에만 수행)
        if (includeHierarchy && view.scene) {
            const viewKey = view.name || `View ${i}`;
            hierarchy[viewKey] = getHierarchy(view.scene, viewKey);
        }

        if (state.commandBatchStats) {
            totalDeferredDestroyCount += state.commandBatchStats.deferredDestroyCount;
            for (const phase in state.commandBatchStats.phases) {
                const phaseStats = state.commandBatchStats.phases[phase];
                if (!aggregatedBatchStats.phases[phase]) {
                    aggregatedBatchStats.phases[phase] = {
                        'Command Buffers': 0,
                        'Render Passes': {count: 0, list: []},
                        'Compute Passes': {count: 0, list: []},
                        'Raw Usages': {count: 0, list: []}
                    };
                }
                const agg = aggregatedBatchStats.phases[phase];
                agg['Command Buffers'] += phaseStats['Command Buffers'];
                agg['Render Passes'].count += phaseStats['Render Passes'].count;

                // List merging optimization: avoid unnecessary Set objects and spreads
                const renderList = phaseStats['Render Passes'].list;
                const aggRenderList = agg['Render Passes'].list;
                for (let j = 0; j < renderList.length; j++) {
                    if (aggRenderList.indexOf(renderList[j]) === -1) aggRenderList.push(renderList[j]);
                }

                agg['Compute Passes'].count += phaseStats['Compute Passes'].count;
                const computeList = phaseStats['Compute Passes'].list;
                const aggComputeList = agg['Compute Passes'].list;
                for (let j = 0; j < computeList.length; j++) {
                    if (aggComputeList.indexOf(computeList[j]) === -1) aggComputeList.push(computeList[j]);
                }

                agg['Raw Usages'].count += phaseStats['Raw Usages'].count;
                const rawList = phaseStats['Raw Usages'].list;
                const aggRawList = agg['Raw Usages'].list;
                for (let j = 0; j < rawList.length; j++) {
                    aggRawList.push(rawList[j]);
                }
            }
        }
    }
    aggregatedBatchStats.deferredDestroyCount = totalDeferredDestroyCount;

    const rm = redGPUContext.resourceManager;
    const resourceStats = {
        bitmapTexture: {
            count: rm.managedBitmapTextureState.table.size,
            videoMemory: rm.managedBitmapTextureState.videoMemory
        },
        textureArray: {
            count: rm.managedTextureArrayState.table.size,
            videoMemory: rm.managedTextureArrayState.videoMemory
        },
        cubeTexture: {
            count: rm.managedCubeTextureState.table.size,
            videoMemory: rm.managedCubeTextureState.videoMemory
        },
        hdrTexture: {count: rm.managedHDRTextureState.table.size, videoMemory: rm.managedHDRTextureState.videoMemory},
        uniformBuffer: {
            count: rm.managedUniformBufferState.table.size,
            videoMemory: rm.managedUniformBufferState.videoMemory
        },
        vertexBuffer: {
            count: rm.managedVertexBufferState.table.size,
            videoMemory: rm.managedVertexBufferState.videoMemory
        },
        indexBuffer: {
            count: rm.managedIndexBufferState.table.size,
            videoMemory: rm.managedIndexBufferState.videoMemory
        },
        storageBuffer: {
            count: rm.managedStorageBufferState.table.size,
            videoMemory: rm.managedStorageBufferState.videoMemory
        },
        gpuBuffer: {count: 0, videoMemory: 0}
    };

    totalUsedVideoMemory += resourceStats.bitmapTexture.videoMemory;
    totalUsedVideoMemory += resourceStats.textureArray.videoMemory;
    totalUsedVideoMemory += resourceStats.cubeTexture.videoMemory;
    totalUsedVideoMemory += resourceStats.hdrTexture.videoMemory;
    totalUsedVideoMemory += resourceStats.uniformBuffer.videoMemory;
    totalUsedVideoMemory += resourceStats.vertexBuffer.videoMemory;
    totalUsedVideoMemory += resourceStats.indexBuffer.videoMemory;
    totalUsedVideoMemory += resourceStats.storageBuffer.videoMemory;

    const gpuBufferMap = rm.resources.get('GPUBuffer') as ManagedGPUBufferState | undefined;
    if (gpuBufferMap) {
        resourceStats.gpuBuffer.count = gpuBufferMap.size;
        resourceStats.gpuBuffer.videoMemory = gpuBufferMap.videoMemory || 0;
        totalUsedVideoMemory += resourceStats.gpuBuffer.videoMemory;
    }

    const gpuProfiler = getGPUTimestampProfiler(redGPUContext);
    const gpuProfilerSupported = gpuProfiler ? gpuProfiler.isSupported : false;
    const gpuProfilerEnabled = gpuProfiler ? gpuProfiler.enabled : false;
    let totalGPUTimeMs = 0;
    let emaTotalGPUTimeMs = 0;
    let gpuPassTimings: GPUPassTiming[] = [];

    if (gpuProfiler && gpuProfilerEnabled) {
        totalGPUTimeMs = gpuProfiler.totalGPUTimeMs;
        emaTotalGPUTimeMs = gpuProfiler.emaTotalGPUTimeMs;
        const rawTimings = gpuProfiler.passTimings;
        gpuPassTimings = new Array<GPUPassTiming>(rawTimings.length);
        for (let i = 0; i < rawTimings.length; i++) {
            const t = rawTimings[i];
            gpuPassTimings[i] = {
                label: t.label,
                phase: t.phase,
                type: t.type,
                durationMs: t.durationMs
            };
        }
    }

    const result: Partial<InspectorState> = {
        lastUpdateTime: time,
        totalNum3DGroups,
        totalNum3DObjects,
        totalNumInstances,
        totalNumDrawCalls,
        totalNumTriangles,
        totalNumPoints,
        totalUsedVideoMemory,
        pixelRectArray: redGPUContext.sizeManager.pixelRectArray,
        commandBatchStats: aggregatedBatchStats,
        resourceStats,
        gpuProfilerSupported,
        gpuProfilerEnabled,
        totalGPUTimeMs,
        emaTotalGPUTimeMs,
        gpuPassTimings
    };
    if (includeHierarchy) {
        result.hierarchy = hierarchy;
    }
    return result;
};
