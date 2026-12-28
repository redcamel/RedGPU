import React, {useEffect, useRef, useState} from 'react';
import {useInspectorStore} from './store';
import FPS from './components/monitor/FPS';
import CompactHUD from './components/monitor/CompactHUD';
import TabContent from './components/TabContent';
import Tabs, {TabItem} from "./components/common/Tabs";
import {THEME} from './components/common/Theme';
import {loadSavedCompactMode, loadSavedPanelWidth, saveCompactMode, savePanelWidth} from './utils/inspectorUtils';

const INSPECTOR_TABS: TabItem[] = [
    {id: 'STATS', label: 'Stats'},
    {id: 'CONTEXT', label: 'Context'},
    {id: 'VIEW', label: 'View'},
    {id: 'SCENE', label: 'Scene'},
    {id: 'RESOURCES', label: 'Resources'}
];

const DEFAULT_PANEL_WIDTH = 410;
const MIN_PANEL_WIDTH = 320;
const MAX_PANEL_WIDTH = 640;

const SCOPED_INSPECTOR_CSS = `
.redgpu-inspector-root, .redgpu-inspector-root * { box-sizing: border-box; font-feature-settings: 'cv02', 'cv03', 'cv04', 'cv11'; }
.redgpu-inspector-root ::-webkit-scrollbar { width: 6px; height: 6px; }
.redgpu-inspector-root ::-webkit-scrollbar-track { background: transparent; }
.redgpu-inspector-root ::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.14); border-radius: 3px; }
.redgpu-inspector-root ::-webkit-scrollbar-thumb:hover { background: rgba(253, 180, 141, 0.45); }
.redgpu-inspector-root .rg-stat-row:hover { background: rgba(255, 255, 255, 0.04); }
.redgpu-inspector-root .rg-folder-header:hover { filter: brightness(1.18); border-left-color: #fdb48d !important; }
.redgpu-inspector-root .rg-tab-item:hover { color: #e6edf3 !important; background: rgba(255, 255, 255, 0.04); }
.redgpu-inspector-root .rg-btn:hover:not(:disabled) { filter: brightness(1.15); }
.redgpu-inspector-root .rg-resource-card:hover { background: rgba(255, 255, 255, 0.055) !important; border-color: rgba(253, 180, 141, 0.35) !important; }
.redgpu-inspector-root .rg-resize-handle:hover .rg-resize-grip { background: rgba(253, 180, 141, 0.75) !important; height: 48px !important; }
.redgpu-inspector-root .rg-input:focus { border-color: #fdb48d !important; box-shadow: 0 0 0 2px rgba(253, 180, 141, 0.18); }
`;

/**
 * [KO] 인스펙터의 메인 애플리케이션 컴포넌트입니다.
 * [EN] Main application component of the inspector.
 */
const App = () => {
    const useDebugPanel = useInspectorStore(state => state.useDebugPanel);
    const setUseDebugPanel = useInspectorStore(state => state.setUseDebugPanel);
    const currentTab = useInspectorStore(state => state.currentTab);
    const setCurrentTab = useInspectorStore(state => state.setCurrentTab);

    const [panelWidth, setPanelWidth] = useState(() =>
        loadSavedPanelWidth(DEFAULT_PANEL_WIDTH, MIN_PANEL_WIDTH, MAX_PANEL_WIDTH)
    );
    const [isCompact, setIsCompact] = useState(() => loadSavedCompactMode());
    const [isResizing, setIsResizing] = useState(false);
    const latestWidthRef = useRef(panelWidth);
    latestWidthRef.current = panelWidth;

    const handleSetCompact = (compact: boolean) => {
        setIsResizing(false);
        setIsCompact(compact);
        saveCompactMode(compact);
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

    if (isCompact) {
        return (
            <>
                <style>{SCOPED_INSPECTOR_CSS}</style>
                <CompactHUD
                    onExpand={() => handleSetCompact(false)}
                    onClose={() => {
                        setIsResizing(false);
                        setUseDebugPanel(false);
                    }}
                />
            </>
        );
    }

    return (
        <div className="redgpu-inspector-root" style={{...panelStyle, width: `${panelWidth}px`}}>
            <style>{SCOPED_INSPECTOR_CSS}</style>
            <div style={headerStyle}>
                <div style={brandGroupStyle}>
                    <span style={brandDotStyle}/>
                    <div style={titleLabelStyle}>RedGPU Inspector</div>
                </div>
                <div style={headerActionsStyle}>
                    <button
                        type="button"
                        className="rg-btn"
                        onClick={() => handleSetCompact(true)}
                        title="Switch to Compact Floating HUD"
                        aria-label="Minimize to Compact HUD"
                        style={miniBtnStyle}
                    >
                        MINI
                    </button>
                    <button
                        type="button"
                        className="rg-btn"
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
                className="rg-resize-handle"
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize Inspector Panel"
                onPointerDown={(e) => {
                    e.preventDefault();
                    setIsResizing(true);
                }}
                style={{
                    ...resizeHandleStyle,
                    backgroundColor: isResizing ? 'rgba(253, 180, 141, 0.25)' : 'transparent'
                }}
            >
                <div
                    className="rg-resize-grip"
                    style={{
                        ...resizeGripStyle,
                        backgroundColor: isResizing ? THEME.colors.primary : 'rgba(255, 255, 255, 0.16)'
                    }}
                />
            </div>
        </div>
    );
};

const panelStyle: React.CSSProperties = {
    position: 'fixed',
    left: 0,
    top: 0,
    width: `${DEFAULT_PANEL_WIDTH}px`,
    maxWidth: '100vw',
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'rgba(15, 19, 26, 0.98)',
    color: THEME.colors.value,
    fontFamily: THEME.fontFamily,
    zIndex: 100000,
    boxShadow: '4px 0 28px rgba(0, 0, 0, 0.55)',
    borderRight: `1px solid ${THEME.colors.borderStrong}`,
    overflow: 'hidden'
};

const headerStyle: React.CSSProperties = {
    padding: '10px 12px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'linear-gradient(180deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.01) 100%)',
    borderBottom: `1px solid ${THEME.colors.border}`
};

const brandGroupStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '8px'
};

const brandDotStyle: React.CSSProperties = {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: THEME.colors.primary,
    boxShadow: '0 0 8px rgba(253, 180, 141, 0.65)'
};

const titleLabelStyle: React.CSSProperties = {
    fontSize: '12.5px',
    fontWeight: 700,
    letterSpacing: '0.02em',
    color: '#f0f6fc'
};

const headerActionsStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '6px'
};

const miniBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '24px',
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    color: THEME.colors.secondaryValue,
    border: `1px solid ${THEME.colors.borderStrong}`,
    padding: '0 10px',
    cursor: 'pointer',
    fontSize: '10px',
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: '0.04em',
    borderRadius: '5px',
    fontFamily: THEME.fontFamily,
    boxSizing: 'border-box',
    transition: 'filter 0.15s ease'
};

const closeBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '24px',
    backgroundColor: THEME.colors.dangerBg,
    color: THEME.colors.danger,
    border: `1px solid ${THEME.colors.dangerBorder}`,
    padding: '0 10px',
    cursor: 'pointer',
    fontSize: '10px',
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: '0.04em',
    borderRadius: '5px',
    fontFamily: THEME.fontFamily,
    boxSizing: 'border-box',
    transition: 'filter 0.15s ease'
};

const resizeHandleStyle: React.CSSProperties = {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '7px',
    height: '100%',
    cursor: 'ew-resize',
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'background-color 0.15s ease'
};

const resizeGripStyle: React.CSSProperties = {
    width: '2px',
    height: '32px',
    borderRadius: '2px',
    transition: 'all 0.15s ease'
};

export default App;
