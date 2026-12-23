import RedGPUContext from "@redgpu/src/context/RedGPUContext";
import React from 'react';
import ReactDOM from 'react-dom/client';
import {useInspectorStore} from './store';
import App from './App';
import {collectStats} from './utils/collectStats';
import {FPSMeter} from './utils/FPSMeter';
import {getGPUTimestampProfiler} from './utils/gpuProfilerUtils';

const STATS_UPDATE_INTERVAL_MS = 150;
const HIERARCHY_UPDATE_INTERVAL_MS = 500;

/**
 * RedGPUInspector (React Version)
 * 엔진과 리액트 UI 사이의 브릿지 역할을 수행합니다.
 */
class RedGPUInspector {
    #root: ReactDOM.Root | null = null;
    #domRoot: HTMLElement | null = null;
    #rafId: number | null = null;
    #redGPUContext: RedGPUContext | null = null;
    #fpsMeter: FPSMeter = new FPSMeter();
    #unsubscribe: (() => void) | null = null;
    #isDisposed: boolean = false;
    #lastStatsUpdateTime: number = 0;
    #lastHierarchyUpdateTime: number = 0;
    #lastTab: string = '';

    constructor(redGPUContext: RedGPUContext) {
        this.#redGPUContext = redGPUContext;

        // [KO] 스토어에 redGPUContext 저장
        // [EN] Store redGPUContext in the store
        useInspectorStore.getState().setRedGPUContext(redGPUContext);
        this.#lastTab = useInspectorStore.getState().currentTab;

        // [KO] Zustand 스토어 상태 변화 구독 (패널 활성화/비활성화 및 탭 전환 감지)
        // [EN] Subscribe to Zustand store state changes (Detect panel activation/deactivation and tab changes)
        this.#unsubscribe = useInspectorStore.subscribe((state) => {
            if (state.currentTab !== this.#lastTab) {
                this.#lastTab = state.currentTab;
                this.#lastStatsUpdateTime = 0;
                if (state.currentTab === 'HIERARCHY') {
                    this.#lastHierarchyUpdateTime = 0;
                }
            }
            if (state.useDebugPanel) {
                this.#ensureMounted();
                this.#startLoop();
            } else {
                this.#disableGpuProfiler();
                this.#stopLoop();
                this.#unmount();
            }
        });

        // [KO] 브라우징이 변경되거나 리로드/언로드될 때 자동으로 리소스 해제
        // [EN] Automatically release resources when browsing changes or page reloads/unloads
        window.addEventListener('beforeunload', this.#handleUnload);
        window.addEventListener('pagehide', this.#handleUnload);
    }

    dispose() {
        if (this.#isDisposed) return;
        this.#isDisposed = true;

        window.removeEventListener('beforeunload', this.#handleUnload);
        window.removeEventListener('pagehide', this.#handleUnload);

        this.#disableGpuProfiler();
        this.#stopLoop();
        this.#unmount();

        if (this.#unsubscribe) {
            this.#unsubscribe();
            this.#unsubscribe = null;
        }

        // [KO] Zustand 스토어 초기화 및 Context 참조 제거
        // [EN] Reset Zustand store and remove Context reference
        useInspectorStore.getState().reset();

        this.#redGPUContext = null;

        // [KO] 전역 변수 참조 제거
        // [EN] Remove global variable reference
        if ((window as any).redGPUInspector === this) {
            (window as any).redGPUInspector = null;
        }
    }

    /**
     * 엔진의 렌더 루프에서 호출됩니다.
     */
    render() {
        if (this.useDebugPanel) {
            this.#ensureMounted();
            this.#startLoop();
        }
    }

    get useDebugPanel(): boolean {
        return useInspectorStore.getState().useDebugPanel;
    }

    set useDebugPanel(value: boolean) {
        useInspectorStore.getState().setUseDebugPanel(value);
    }

    #handleUnload = () => {
        this.dispose();
    };

    #disableGpuProfiler() {
        const profiler = getGPUTimestampProfiler(this.#redGPUContext);
        if (profiler && profiler.enabled) {
            profiler.enabled = false;
        }
    }

    #startLoop() {
        if (this.#rafId) return;
        this.#lastStatsUpdateTime = 0;
        this.#lastHierarchyUpdateTime = 0;
        const loop = (time: number) => {
            if (!this.useDebugPanel || this.#isDisposed) {
                this.#stopLoop();
                return;
            }

            this.#updateStats(time);
            if (!this.#isDisposed && this.useDebugPanel) {
                this.#rafId = requestAnimationFrame(loop);
            }
        };
        this.#rafId = requestAnimationFrame(loop);
    }

    #stopLoop() {
        if (this.#rafId) {
            cancelAnimationFrame(this.#rafId);
            this.#rafId = null;
        }
    }

    #updateStats(time: number) {
        if (!this.#redGPUContext || this.#redGPUContext.destroyed) {
            this.dispose();
            return;
        }

        const fpsStats = this.#fpsMeter.update(time);
        const shouldUpdateStats =
            this.#lastStatsUpdateTime === 0 || (time - this.#lastStatsUpdateTime) >= STATS_UPDATE_INTERVAL_MS;

        let stats: Partial<ReturnType<typeof collectStats>> | null = null;
        if (shouldUpdateStats) {
            const isHierarchyTab = useInspectorStore.getState().currentTab === 'HIERARCHY';
            const includeHierarchy =
                isHierarchyTab &&
                (this.#lastHierarchyUpdateTime === 0 || (time - this.#lastHierarchyUpdateTime) >= HIERARCHY_UPDATE_INTERVAL_MS);

            stats = collectStats(this.#redGPUContext, time, {includeHierarchy});
            this.#lastStatsUpdateTime = time;
            if (includeHierarchy) {
                this.#lastHierarchyUpdateTime = time;
            }
        }

        if (stats || fpsStats) {
            useInspectorStore.getState().setStats({
                ...(stats || {}),
                ...(fpsStats || {})
            });
        }
    }

    #ensureMounted() {
        if (!this.#domRoot) {
            this.#domRoot = document.createElement('div');
            this.#domRoot.className = 'RedGPUDebugPanel-React';
            document.body.appendChild(this.#domRoot);

            this.#root = ReactDOM.createRoot(this.#domRoot);
            this.#root.render(
                <React.StrictMode>
                    <App/>
                </React.StrictMode>
            );
        }
    }

    #unmount() {
        if (this.#root) {
            this.#root.unmount();
            this.#root = null;
        }
        if (this.#domRoot) {
            this.#domRoot.remove();
            this.#domRoot = null;
        }
    }
}

export default RedGPUInspector;
