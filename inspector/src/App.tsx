import React, {useEffect, useRef, useState} from 'react';
import {useInspectorStore, useInspectorStoreApi} from './store';
import FPS from './components/monitor/FPS';
import TabContent from './components/TabContent';
import Tabs, {TabItem} from "./components/common/Tabs";
import {buildInspectorSnapshot, loadSavedPanelWidth, savePanelWidth} from './utils/inspectorWave2Utils';

const INSPECTOR_TABS: TabItem[] = [
    {id: 'STATE', label: 'State'},
    {id: 'CONTEXT', label: 'RedGPUContext'},
    {id: 'VIEWS', label: 'View'},
    {id: 'HIERARCHY', label: 'Scene'},
    {id: 'RESOURCES', label: 'Resources'}
];

const DEFAULT_PANEL_WIDTH = 410;
const MIN_PANEL_WIDTH = 320;
const MAX_PANEL_WIDTH = 640;

/**
 * [KO] 인스펙터의 메인 애플리케이션 컴포넌트입니다.
 * [EN] Main application component of the inspector.
 */
const App = () => {
    const storeApi = useInspectorStoreApi();
    const useDebugPanel = useInspectorStore(state => state.useDebugPanel);
    const setUseDebugPanel = useInspectorStore(state => state.setUseDebugPanel);
    const currentTab = useInspectorStore(state => state.currentTab);
    const setCurrentTab = useInspectorStore(state => state.setCurrentTab);

    const [panelWidth, setPanelWidth] = useState(() =>
        loadSavedPanelWidth(DEFAULT_PANEL_WIDTH, MIN_PANEL_WIDTH, MAX_PANEL_WIDTH)
    );
    const [isResizing, setIsResizing] = useState(false);
    const latestWidthRef = useRef(panelWidth);
    latestWidthRef.current = panelWidth;

    const handleExportSnapshot = () => {
        const snapshot = buildInspectorSnapshot(storeApi.getState());
        const json = JSON.stringify(snapshot, null, 2);
        const blob = new Blob([json], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        try {
            const link = document.createElement('a');
            link.href = url;
            link.download = `redgpu-inspector-snapshot-${Date.now()}.json`;
            document.body.appendChild(link);
            link.click();
            link.remove();
        } finally {
            URL.revokeObjectURL(url);
        }
    };

    useEffect(() => {
        if (!isResizing || !useDebugPanel) return;

        const prevUserSelect = document.body.style.userSelect;
        document.body.style.userSelect = 'none';

        const handlePointerMove = (e: PointerEvent) => {
            const clampedWidth = Math.min(MAX_PANEL_WIDTH, Math.max(MIN_PANEL_WIDTH, e.clientX));
            latestWidthRef.current = clampedWidth;
            setPanelWidth(clampedWidth);
        };

        const handlePointerEnd = () => {
            savePanelWidth(latestWidthRef.current);
            setIsResizing(false);
        };

        window.addEventListener('pointermove', handlePointerMove);
        window.addEventListener('pointerup', handlePointerEnd);
        window.addEventListener('pointercancel', handlePointerEnd);

        return () => {
            document.body.style.userSelect = prevUserSelect;
            window.removeEventListener('pointermove', handlePointerMove);
            window.removeEventListener('pointerup', handlePointerEnd);
            window.removeEventListener('pointercancel', handlePointerEnd);
        };
    }, [isResizing, useDebugPanel]);

    if (!useDebugPanel) return null;

    return (
        <div style={{...panelStyle, width: `${panelWidth}px`}}>
            <div style={headerStyle}>
                <div style={titleLabelStyle}>Performance Monitor</div>
                <div style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                    <button
                        type="button"
                        onClick={handleExportSnapshot}
                        title="Export 1-frame diagnostic snapshot (JSON)"
                        style={exportBtnStyle}
                    >
                        EXPORT
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            setIsResizing(false);
                            setUseDebugPanel(false);
                        }}
                        style={closeBtnStyle}
                    >
                        CLOSE
                    </button>
                </div>
            </div>
            <FPS/>
            <Tabs tabs={INSPECTOR_TABS} activeTab={currentTab} onTabChange={setCurrentTab}>
                <TabContent/>
            </Tabs>
            <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize Inspector Panel"
                onPointerDown={(e) => {
                    e.preventDefault();
                    setIsResizing(true);
                }}
                style={{
                    ...resizeHandleStyle,
                    backgroundColor: isResizing ? 'rgba(253, 180, 141, 0.45)' : 'transparent'
                }}
            />
        </div>
    );
};

// Styles
const panelStyle: React.CSSProperties = {
    position: 'fixed',
    left: 0,
    top: 0,
    width: `${DEFAULT_PANEL_WIDTH}px`,
    maxWidth: '100vw',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    color: 'white',
    fontFamily: 'monospace',
    zIndex: 100000,
    boxShadow: '0 0 20px rgba(0,0,0,0.5)',
    borderTopRightRadius: '8px',
    overflow: 'hidden'
};

const resizeHandleStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '6px',
    height: '100%',
    cursor: 'ew-resize',
    zIndex: 10,
    transition: 'background-color 0.15s ease'
};

const headerStyle: React.CSSProperties = {
    padding: '10px 12px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(255, 255, 255, 0.05)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)'
};

const titleLabelStyle: React.CSSProperties = {
    fontSize: '14px',
    fontWeight: 'bold',
    color: '#fdb48d'
};

const exportBtnStyle: React.CSSProperties = {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    color: '#ddd',
    border: '1px solid rgba(255, 255, 255, 0.2)',
    padding: '4px 8px',
    cursor: 'pointer',
    fontSize: '10px',
    fontWeight: 'bold',
    borderRadius: '4px',
    fontFamily: 'monospace'
};

const closeBtnStyle: React.CSSProperties = {
    backgroundColor: '#c00',
    color: 'white',
    border: 'none',
    padding: '4px 8px',
    cursor: 'pointer',
    fontSize: '10px',
    fontWeight: 'bold',
    borderRadius: '4px'
};

export default App;
