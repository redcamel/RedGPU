import React, {memo} from 'react';
import {useInspectorStore} from '../store';
import TotalStats from './state/TotalStats';
import RedGPUContextView from './context/RedGPUContextView';
import CommandBatchStatsView from './state/CommandBatchStatsView';
import ResourcesView from "./resource/ResourcesView";
import ViewListView from "./view/ViewListView";
import SceneView from "./scene/SceneView";

/**
 * [KO] 현재 선택된 탭에 해당하는 컨텐츠를 렌더링하는 컴포넌트입니다.
 */
const TabContent = memo(() => {
    const currentTab = useInspectorStore(state => state.currentTab);

    switch (currentTab) {
        case 'STATS':
            return (
                <Container>
                    <TotalStats/>
                    <CommandBatchStatsView/>
                </Container>
            );
        case 'SCENE':
            return (
                <SceneView/>
            );
        case 'CONTEXT':
            return (
                <Container>
                    <RedGPUContextView/>
                </Container>
            );
        case 'VIEW':
            return <ViewListView/>;
        case 'RESOURCES':
            return <ResourcesView/>;
        default:
            return null;
    }
});

/**
 * [KO] 탭 컨텐츠를 감싸는 컨테이너 컴포넌트입니다.
 * [EN] Container component that wraps tab content.
 */
const Container = ({children, style}: { children: React.ReactNode, style?: React.CSSProperties }) => (
    <div style={{...containerStyle, ...style}}>{children}</div>
);

// Styles
const containerStyle: React.CSSProperties = {
    padding: '12px'
};

export default TabContent;
