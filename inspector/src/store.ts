import {create} from 'zustand';
import RedGPUContext from "@redgpu/src/context/RedGPUContext";
import {CommandBatchStats} from "@redgpu/src/commandEncoderManager/CommandEncoderManager";

export interface ResourceStatusSummary {
    count: number;
    videoMemory: number;
}

export interface HierarchyNode {
    id: string;
    name: string;
    type: string;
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
    pixelRectArray: [number, number, number, number];
    commandBatchStats: CommandBatchStats | null;
    // 계층 구조 데이터
    hierarchy: Record<string, HierarchyNode>;
    // 리소스 통계
    resourceStats: {
        bitmapTexture: ResourceStatusSummary;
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
    setStats: (stats: Partial<InspectorState>) => void;
    setUseDebugPanel: (value: boolean) => void;
    setRedGPUContext: (value: RedGPUContext | null) => void;
    setCurrentTab: (tab: string) => void;
    reset: () => void;
}

export const useInspectorStore = create<InspectorState>((set) => ({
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
    pixelRectArray: [0, 0, 0, 0],
    commandBatchStats: null,
    hierarchy: {},
    resourceStats: {
        bitmapTexture: {count: 0, videoMemory: 0},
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
    setStats: (stats) => set((state) => {
        const nextState = {...state, ...stats};

        // [KO] StrictMode 안전성을 위해 기존 히스토리 배열을 직접 변이하지 않고 불변 복사본 생성
        if (stats.fps !== undefined) {
            const prev = state.fpsHistory;
            const next = prev.length >= 100 ? prev.slice(prev.length - 99) : prev.slice();
            next.push(stats.fps);
            nextState.fpsHistory = next;
        }

        if (stats.totalUsedVideoMemory !== undefined) {
            const prev = state.memoryHistory;
            const next = prev.length >= 100 ? prev.slice(prev.length - 99) : prev.slice();
            next.push(stats.totalUsedVideoMemory);
            nextState.memoryHistory = next;
        }

        if (stats.totalNumDrawCalls !== undefined) {
            const prev = state.drawCallHistory;
            const next = prev.length >= 100 ? prev.slice(prev.length - 99) : prev.slice();
            next.push(stats.totalNumDrawCalls);
            nextState.drawCallHistory = next;
        }

        return nextState;
    }),
    setUseDebugPanel: (value) => set({useDebugPanel: value}),
    setRedGPUContext: (value) => set({redGPUContext: value}),
    setCurrentTab: (tab) => set({currentTab: tab}),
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
        pixelRectArray: [0, 0, 0, 0],
        commandBatchStats: null,
        hierarchy: {},
        fpsHistory: [],
        memoryHistory: [],
        drawCallHistory: [],
    }),
}));
