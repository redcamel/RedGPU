import React, {memo, useState} from 'react';
import {useInspectorStore} from '../../store';
import MiniGraph from "../common/MiniGraph";
import formatBytes from "@redgpu/src/utils/formatBytes";
import ToggleButton from "../common/ToggleButton";

/**
 * [KO] FPS 및 프레임 타임 통계를 표시하는 컴포넌트입니다.
 */
const FPS = memo(() => {
    // [KO] 특정 필드만 선택하여 구독함으로써 불필요한 리렌더링 방지
    const fps = useInspectorStore(state => state.fps);
    const avgFps = useInspectorStore(state => state.avgFps);
    const low1Fps = useInspectorStore(state => state.low1Fps);
    const low01Fps = useInspectorStore(state => state.low01Fps);
    const frameTime = useInspectorStore(state => state.frameTime);

    const fpsHistory = useInspectorStore(state => state.fpsHistory);
    const drawCallHistory = useInspectorStore(state => state.drawCallHistory);
    const memoryHistory = useInspectorStore(state => state.memoryHistory);

    const totalNumDrawCalls = useInspectorStore(state => state.totalNumDrawCalls);
    const totalUsedVideoMemory = useInspectorStore(state => state.totalUsedVideoMemory);

    const [isExpanded, setIsExpanded] = useState(false);

    return (
        <div style={containerStyle}>
            <div style={statsContainerStyle}>
                <ToggleButton
                    isExpanded={isExpanded}
                    onClick={() => setIsExpanded(!isExpanded)}
                    style={{paddingRight: '4px'}}
                />

                <div style={fpsValueStyle}>{fps} FPS</div>
                <div style={frameTimeValueStyle}>({frameTime})</div>

                <div style={{flex: 1}}/>

                <div style={avgFpsStyle}>Avg: {avgFps}</div>
                <div style={miniDividerStyle}/>
                <div style={low1FpsStyle}>1%: {low1Fps}</div>
                <div style={miniDividerStyle}/>
                <div style={low01FpsStyle}>0.1%: {low01Fps}</div>
            </div>

            {isExpanded && (
                <div style={graphColumnStyle}>
                    <MiniGraph data={fpsHistory} height={20} color="#0f0" label="FPS" valueDisplay={`${fps} FPS`}/>
                    <MiniGraph data={drawCallHistory} height={20} color="#4af" label="Draws"
                               valueDisplay={totalNumDrawCalls.toString()}/>
                    <MiniGraph data={memoryHistory} height={20} color="#fdb48d" label="VRAM"
                               valueDisplay={formatBytes(totalUsedVideoMemory)}/>
                    <div>TODO - bundleCall</div>
                </div>
            )}
        </div>
    );
});

// Styles
const containerStyle: React.CSSProperties = {
    borderBottom: '1px solid rgba(255,255,255,0.1)',
    background: '#000'
};

const statsContainerStyle: React.CSSProperties = {
    padding: '8px 12px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    fontSize: '11px',
    justifyContent: 'flex-start',
    flexWrap: 'wrap',
    fontFamily: 'monospace, "Courier New", courier',
    fontVariantNumeric: 'tabular-nums'
};

const toggleWrapperStyle: React.CSSProperties = {
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    paddingRight: '4px'
};

const graphColumnStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    padding: '0 12px 8px 12px',
    gap: '4px'
};

const miniDividerStyle: React.CSSProperties = {
    width: '1px',
    height: '10px',
    background: 'rgba(255,255,255,0.2)',
    margin: '0 2px'
};

const fpsValueStyle: React.CSSProperties = {
    color: '#0f0',
    fontWeight: 'bold',
    fontSize: '12px',
    textAlign: 'left'
};

const frameTimeValueStyle: React.CSSProperties = {
    color: '#888',
    fontSize: '10px',
    minWidth: '65px',
    textAlign: 'left'
};

const avgFpsStyle: React.CSSProperties = {
    color: '#4af',
    minWidth: '50px'
};

const low1FpsStyle: React.CSSProperties = {
    color: '#fa0',
    minWidth: '45px'
};

const low01FpsStyle: React.CSSProperties = {
    color: '#f50',
};

export default FPS;
