export interface FilterableHierarchyNode {
    id: string;
    name: string;
    type: string;
    pathIndices: number[];
    visible: boolean;
    children: FilterableHierarchyNode[];
}

export type VramWarningLevel = 'normal' | 'warn' | 'critical';

const VRAM_WARN_BYTES = 4 * 1024 * 1024;
const VRAM_CRITICAL_BYTES = 16 * 1024 * 1024;
const PANEL_WIDTH_STORAGE_KEY = 'redgpu.inspector.panelWidth';

/**
 * [KO] 씬 트리를 이름 검색어 및 노드 타입으로 필터링합니다. 자식이 일치하면 조상 경로를 보존합니다.
 * [EN] Filters a scene hierarchy tree by search query and node type, preserving ancestor paths of matching descendants.
 */
export const filterHierarchyTree = <T extends FilterableHierarchyNode>(
    node: T,
    query: string,
    typeFilter: string = 'ALL'
): T | null => {
    const normalizedQuery = query.trim().toLowerCase();
    const normalizedType = typeFilter.trim();
    const hasQuery = normalizedQuery.length > 0;
    const hasTypeFilter = normalizedType.length > 0 && normalizedType !== 'ALL';

    if (!hasQuery && !hasTypeFilter) return node;

    const filteredChildren: T[] = [];
    for (let i = 0; i < node.children.length; i++) {
        const matchedChild = filterHierarchyTree(node.children[i] as T, normalizedQuery, normalizedType);
        if (matchedChild) {
            filteredChildren.push(matchedChild);
        }
    }

    const nameMatches = !hasQuery ||
        node.name.toLowerCase().includes(normalizedQuery) ||
        node.type.toLowerCase().includes(normalizedQuery);
    const typeMatches = !hasTypeFilter || node.type === normalizedType;
    const selfMatches = nameMatches && typeMatches;

    if (!selfMatches && filteredChildren.length === 0) {
        return null;
    }

    return {
        ...node,
        children: filteredChildren
    };
};

/**
 * [KO] 바이트 추출 함수를 기준으로 원본 배열을 변이하지 않고 내림차순 정렬된 복사본을 반환합니다.
 * [EN] Returns a new array sorted in descending order by byte size without mutating the original array.
 */
export const sortByMemoryDesc = <T>(
    items: readonly T[],
    getBytes: (item: T) => number
): T[] => {
    return [...items].sort((a, b) => {
        const bytesA = getBytes(a);
        const bytesB = getBytes(b);
        const safeA = Number.isFinite(bytesA) ? bytesA : 0;
        const safeB = Number.isFinite(bytesB) ? bytesB : 0;
        return safeB - safeA;
    });
};

/**
 * [KO] 리소스 바이트 크기에 따른 VRAM 경고 등급을 반환합니다 (`>= 16 MB`: critical, `>= 4 MB`: warn).
 * [EN] Returns the VRAM warning level for a given byte size (`>= 16 MB`: critical, `>= 4 MB`: warn).
 */
export const getVramWarningLevel = (bytes: number): VramWarningLevel => {
    if (!Number.isFinite(bytes) || bytes < VRAM_WARN_BYTES) return 'normal';
    if (bytes >= VRAM_CRITICAL_BYTES) return 'critical';
    return 'warn';
};

export interface InspectorSnapshotInput {
    fps: number;
    avgFps: number;
    low1Fps: number;
    low01Fps: number;
    frameTime: string;
    totalNum3DGroups: number;
    totalNum3DObjects: number;
    totalNumInstances: number;
    totalNumDrawCalls: number;
    totalNumTriangles: number;
    totalNumPoints: number;
    totalUsedVideoMemory: number;
    pixelRectArray: [number, number, number, number];
    gpuProfilerSupported: boolean;
    gpuProfilerEnabled: boolean;
    totalGPUTimeMs: number;
    emaTotalGPUTimeMs: number;
    gpuPassTimings: readonly {
        label: string;
        phase: string;
        type: 'render' | 'compute';
        durationMs: number;
    }[];
    resourceStats: Record<string, { count: number; videoMemory: number }>;
}

/**
 * [KO] 1프레임 진단 리포트 JSON 직렬화용 순수 스냅샷 객체를 생성합니다.
 * [EN] Builds a pure JSON-serializable single-frame diagnostic snapshot object.
 */
export const buildInspectorSnapshot = (
    state: InspectorSnapshotInput,
    timestampIso: string = new Date().toISOString()
) => ({
    schemaVersion: 1,
    capturedAt: timestampIso,
    performance: {
        fps: state.fps,
        avgFps: state.avgFps,
        low1Fps: state.low1Fps,
        low01Fps: state.low01Fps,
        frameTime: state.frameTime,
    },
    renderStats: {
        groups: state.totalNum3DGroups,
        objects: state.totalNum3DObjects,
        instances: state.totalNumInstances,
        drawCalls: state.totalNumDrawCalls,
        triangles: state.totalNumTriangles,
        points: state.totalNumPoints,
        videoMemoryBytes: state.totalUsedVideoMemory,
        pixelRectArray: [...state.pixelRectArray],
    },
    gpuProfiler: {
        supported: state.gpuProfilerSupported,
        enabled: state.gpuProfilerEnabled,
        totalGPUTimeMs: state.totalGPUTimeMs,
        emaTotalGPUTimeMs: state.emaTotalGPUTimeMs,
        passTimings: state.gpuPassTimings.map((p) => ({
            label: p.label,
            phase: p.phase,
            type: p.type,
            durationMs: p.durationMs,
        })),
    },
    resources: state.resourceStats,
});

/**
 * [KO] 저장된 패널 폭을 `localStorage`에서 안전하게 복원합니다.
 * [EN] Safely restores saved inspector panel width from `localStorage`.
 */
export const loadSavedPanelWidth = (
    defaultWidth: number,
    minWidth: number,
    maxWidth: number
): number => {
    try {
        if (typeof localStorage === 'undefined') return defaultWidth;
        const raw = localStorage.getItem(PANEL_WIDTH_STORAGE_KEY);
        if (!raw) return defaultWidth;
        const parsed = Number(raw);
        if (!Number.isFinite(parsed)) return defaultWidth;
        return Math.min(maxWidth, Math.max(minWidth, Math.round(parsed)));
    } catch {
        return defaultWidth;
    }
};

/**
 * [KO] 패널 폭을 `localStorage`에 안전하게 저장합니다.
 * [EN] Safely persists inspector panel width to `localStorage`.
 */
export const savePanelWidth = (width: number): void => {
    try {
        if (typeof localStorage === 'undefined' || !Number.isFinite(width)) return;
        localStorage.setItem(PANEL_WIDTH_STORAGE_KEY, String(Math.round(width)));
    } catch {
        // Ignore storage quota or private browsing restrictions
    }
};
