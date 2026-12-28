import {createContext, useContext} from 'react';
import {createStore, StoreApi, useStore} from 'zustand';
import type RedGPUContext from "@redgpu/src/context/RedGPUContext";
import type {CommandBatchStats} from "@redgpu/src/commandEncoderManager/CommandEncoderManager";
import type {GPUAllocationStats} from "@redgpu/src/resources/core/resourceManager/GPU_ALLOCATION_CATEGORY";
import {appendHistory} from "./utils/historyUtils";
import {GPUPassTiming} from "./utils/gpuProfilerUtils";

const createEmptyGPUMemoryStats = (): GPUAllocationStats => ({
    totalBytes: 0,
    textureBytes: 0,
    bufferBytes: 0,
    byCategory: {
        TEXTURE: 0,
        GBUFFER: 0,
        SHADOW: 0,
        POST_EFFECT: 0,
        PICKING: 0,
        HZB: 0,
        BUFFER: 0,
        PROFILER: 0,
        OTHER: 0,
    },
});

export interface ResourceStatusSummary {
    count: number;
    videoMemory: number;
}

export interface HierarchyNode {
    id: string;
    name: string;
    type: string;
    pathIndices: number[];
    visible: boolean;
    children: HierarchyNode[];
}

export interface InspectorState {
    useDebugPanel: boolean;
    redGPUContext: RedGPUContext | null;
    // 엔진 타임스탬프
    lastUpdateTime: number;
    // FPS 통계
    fps: number;
    avgFps: number;
    low1Fps: number;
    low01Fps: number;
    frameTime: string;
    // 엔진 통계
    totalNum3DGroups: number;
    totalNum3DObjects: number;
    totalNumInstances: number;
    totalNumDrawCalls: number;
    totalNumTriangles: number;
    totalNumPoints: number;
    totalUsedVideoMemory: number;
    gpuMemoryStats: GPUAllocationStats;
    pixelRectArray: [number, number, number, number];
    commandBatchStats: CommandBatchStats | null;
    // 계층 구조 데이터
    hierarchy: Record<string, HierarchyNode>;
    // 리소스 통계
    resourceStats: {
        bitmapTexture: ResourceStatusSummary;
        textureArray: ResourceStatusSummary;
        cubeTexture: ResourceStatusSummary;
        hdrTexture: ResourceStatusSummary;
        uniformBuffer: ResourceStatusSummary;
        vertexBuffer: ResourceStatusSummary;
        indexBuffer: ResourceStatusSummary;
        storageBuffer: ResourceStatusSummary;
        gpuBuffer: ResourceStatusSummary;
    };
    currentTab: string;
    // 히스토리 데이터 (최근 100개 데이터 포인트)
    fpsHistory: number[];
    memoryHistory: number[];
    drawCallHistory: number[];
    // GPU Timestamp Profiler 상태
    gpuProfilerSupported: boolean;
    gpuProfilerEnabled: boolean;
    totalGPUTimeMs: number;
    emaTotalGPUTimeMs: number;
    gpuPassTimings: GPUPassTiming[];
    gpuTimeHistory: number[];
    setStats: (stats: Partial<InspectorState>) => void;
    setUseDebugPanel: (value: boolean) => void;
    setRedGPUContext: (value: RedGPUContext | null) => void;
    setCurrentTab: (tab: string) => void;
    setGpuProfilerEnabled: (enabled: boolean) => void;
    reset: () => void;
}

export type InspectorStoreApi = StoreApi<InspectorState>;

/**
 * [KO] 멀티컨텍스트 격리를 위해 RedGPUInspector 인스턴스별 독립 Zustand 스토어를 생성합니다.
 * [EN] Creates an isolated Zustand store per RedGPUInspector instance for multi-context safety.
 */
export const createInspectorStore = (): InspectorStoreApi => createStore<InspectorState>((set) => ({
    useDebugPanel: false,
    redGPUContext: null,
    lastUpdateTime: 0,
    fps: 0,
    avgFps: 0,
    low1Fps: 0,
    low01Fps: 0,
    frameTime: '0ms',
    totalNum3DGroups: 0,
    totalNum3DObjects: 0,
    totalNumInstances: 0,
    totalNumDrawCalls: 0,
    totalNumTriangles: 0,
    totalNumPoints: 0,
    totalUsedVideoMemory: 0,
    gpuMemoryStats: createEmptyGPUMemoryStats(),
    pixelRectArray: [0, 0, 0, 0],
    commandBatchStats: null,
    hierarchy: {},
    resourceStats: {
        bitmapTexture: {count: 0, videoMemory: 0},
        textureArray: {count: 0, videoMemory: 0},
        cubeTexture: {count: 0, videoMemory: 0},
        hdrTexture: {count: 0, videoMemory: 0},
        uniformBuffer: {count: 0, videoMemory: 0},
        vertexBuffer: {count: 0, videoMemory: 0},
        indexBuffer: {count: 0, videoMemory: 0},
        storageBuffer: {count: 0, videoMemory: 0},
        gpuBuffer: {count: 0, videoMemory: 0}
    },
    currentTab: 'STATE',
    fpsHistory: [],
    memoryHistory: [],
    drawCallHistory: [],
    gpuProfilerSupported: false,
    gpuProfilerEnabled: false,
    totalGPUTimeMs: 0,
    emaTotalGPUTimeMs: 0,
    gpuPassTimings: [],
    gpuTimeHistory: [],
    setStats: (stats) => set((state) => {
        const nextState = {...state, ...stats};

        // [KO] StrictMode 안전성을 위해 기존 히스토리 배열을 직접 변이하지 않고 불변 복사본 생성
        if (stats.fps !== undefined) {
            nextState.fpsHistory = appendHistory(state.fpsHistory, stats.fps);
        }

        if (stats.totalUsedVideoMemory !== undefined) {
            nextState.memoryHistory = appendHistory(state.memoryHistory, stats.totalUsedVideoMemory);
        }

        if (stats.totalNumDrawCalls !== undefined) {
            nextState.drawCallHistory = appendHistory(state.drawCallHistory, stats.totalNumDrawCalls);
        }

        const isGpuEnabled = stats.gpuProfilerEnabled ?? state.gpuProfilerEnabled;
        if (isGpuEnabled && stats.emaTotalGPUTimeMs !== undefined) {
            nextState.gpuTimeHistory = appendHistory(state.gpuTimeHistory, stats.emaTotalGPUTimeMs);
        }

        return nextState;
    }),
    setUseDebugPanel: (value) => set({useDebugPanel: value}),
    setRedGPUContext: (value) => set({redGPUContext: value}),
    setCurrentTab: (tab) => set({currentTab: tab}),
    setGpuProfilerEnabled: (enabled) => set(
        enabled
            ? {gpuProfilerEnabled: true}
            : {
                gpuProfilerEnabled: false,
                totalGPUTimeMs: 0,
                emaTotalGPUTimeMs: 0,
                gpuPassTimings: []
            }
    ),
    reset: () => set({
        useDebugPanel: false,
        redGPUContext: null,
        lastUpdateTime: 0,
        fps: 0,
        avgFps: 0,
        low1Fps: 0,
        low01Fps: 0,
        frameTime: '0ms',
        totalNum3DGroups: 0,
        totalNum3DObjects: 0,
        totalNumInstances: 0,
        totalNumDrawCalls: 0,
        totalNumTriangles: 0,
        totalNumPoints: 0,
        totalUsedVideoMemory: 0,
        gpuMemoryStats: createEmptyGPUMemoryStats(),
        pixelRectArray: [0, 0, 0, 0],
        commandBatchStats: null,
        hierarchy: {},
        fpsHistory: [],
        memoryHistory: [],
        drawCallHistory: [],
        gpuProfilerSupported: false,
        gpuProfilerEnabled: false,
        totalGPUTimeMs: 0,
        emaTotalGPUTimeMs: 0,
        gpuPassTimings: [],
        gpuTimeHistory: [],
    }),
}));

const fallbackInspectorStore = createInspectorStore();

export const InspectorStoreContext = createContext<InspectorStoreApi | null>(null);

export const useInspectorStoreApi = (): InspectorStoreApi => {
    return useContext(InspectorStoreContext) ?? fallbackInspectorStore;
};

export function useInspectorStore<T>(selector: (state: InspectorState) => T): T {
    const store = useInspectorStoreApi();
    return useStore(store, selector);
}
