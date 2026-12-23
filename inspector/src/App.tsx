import React from 'react';
import {useInspectorStore} from './store';
import FPS from './components/monitor/FPS';
import TabContent from './components/TabContent';
import Tabs, {TabItem} from "./components/common/Tabs";

const INSPECTOR_TABS: TabItem[] = [
    {id: 'STATE', label: 'State'},
    {id: 'CONTEXT', label: 'RedGPUContext'},
    {id: 'VIEWS', label: 'View'},
    {id: 'HIERARCHY', label: 'Scene'},
    {id: 'RESOURCES', label: 'Resources'}
];

/**
 * [KO] 인스펙터의 메인 애플리케이션 컴포넌트입니다.
 * [EN] Main application component of the inspector.
 */
const App = () => {
    const useDebugPanel = useInspectorStore(state => state.useDebugPanel);
    const setUseDebugPanel = useInspectorStore(state => state.setUseDebugPanel);
    const currentTab = useInspectorStore(state => state.currentTab);
    const setCurrentTab = useInspectorStore(state => state.setCurrentTab);

    if (!useDebugPanel) return null;

    return (
        <div style={panelStyle}>
            <div style={headerStyle}>
                <div style={titleLabelStyle}>Performance Monitor</div>
                <button onClick={() => setUseDebugPanel(false)} style={closeBtnStyle}>CLOSE</button>
            </div>
            <FPS/>
            <Tabs tabs={INSPECTOR_TABS} activeTab={currentTab} onTabChange={setCurrentTab}>
                <TabContent/>
            </Tabs>
        </div>
    );
};

// Styles
const panelStyle: React.CSSProperties = {
    position: 'fixed',
    left: 0,
    top: 0,
    width: '410px',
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
