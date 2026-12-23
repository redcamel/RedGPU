import React, {memo, useState} from 'react';
import {useInspectorStore} from '../../store';
import MiniGraph from "../common/MiniGraph";
import formatBytes from "@redgpu/src/utils/formatBytes";
import ToggleButton from "../common/ToggleButton";
import {formatGpuTimeMs, getGPUTimestampProfiler} from "../../utils/gpuProfilerUtils";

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
    const gpuTimeHistory = useInspectorStore(state => state.gpuTimeHistory);

    const totalNumDrawCalls = useInspectorStore(state => state.totalNumDrawCalls);
    const totalUsedVideoMemory = useInspectorStore(state => state.totalUsedVideoMemory);

    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const gpuProfilerSupported = useInspectorStore(state => state.gpuProfilerSupported);
    const gpuProfilerEnabled = useInspectorStore(state => state.gpuProfilerEnabled);
    const emaTotalGPUTimeMs = useInspectorStore(state => state.emaTotalGPUTimeMs);
    const setGpuProfilerEnabled = useInspectorStore(state => state.setGpuProfilerEnabled);

    const [isExpanded, setIsExpanded] = useState(false);

    const handleToggleGpuProfiler = () => {
        const profiler = getGPUTimestampProfiler(redGPUContext);
        if (!profiler || !profiler.isSupported) return;
        const nextEnabled = !profiler.enabled;
        profiler.enabled = nextEnabled;
        setGpuProfilerEnabled(nextEnabled);
    };

    const gpuToggleLabel = !gpuProfilerSupported
        ? 'GPU N/A'
        : (gpuProfilerEnabled ? `GPU ${formatGpuTimeMs(emaTotalGPUTimeMs)}` : 'GPU OFF');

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
                <button
                    type="button"
                    disabled={!gpuProfilerSupported}
                    onClick={handleToggleGpuProfiler}
                    title={gpuProfilerSupported ? 'Toggle GPU Timestamp Profiler' : 'timestamp-query not supported'}
                    style={{
                        ...gpuToggleButtonStyle,
                        opacity: gpuProfilerSupported ? 1 : 0.45,
                        cursor: gpuProfilerSupported ? 'pointer' : 'not-allowed',
                        borderColor: gpuProfilerEnabled ? '#c084fc' : 'rgba(255,255,255,0.2)',
                        color: gpuProfilerEnabled ? '#e9d5ff' : '#aaa',
                        background: gpuProfilerEnabled ? 'rgba(192, 132, 252, 0.2)' : 'rgba(255,255,255,0.05)'
                    }}
                >
                    {gpuToggleLabel}
                </button>
            </div>

            {isExpanded && (
                <div style={graphColumnStyle}>
                    <MiniGraph data={fpsHistory} height={20} color="#0f0" label="FPS" valueDisplay={`${fps} FPS`}/>
                    {gpuProfilerEnabled && (
                        <MiniGraph
                            data={gpuTimeHistory}
                            height={20}
                            color="#c084fc"
                            label="GPU"
                            valueDisplay={formatGpuTimeMs(emaTotalGPUTimeMs)}
                        />
                    )}
                    <MiniGraph data={drawCallHistory} height={20} color="#4af" label="Draws"
                               valueDisplay={totalNumDrawCalls.toString()}/>
                    <MiniGraph data={memoryHistory} height={20} color="#fdb48d" label="VRAM"
                               valueDisplay={formatBytes(totalUsedVideoMemory)}/>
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

const gpuToggleButtonStyle: React.CSSProperties = {
    fontSize: '9px',
    fontFamily: 'monospace',
    fontWeight: 'bold',
    padding: '2px 6px',
    borderRadius: '3px',
    border: '1px solid rgba(255,255,255,0.2)',
    lineHeight: '1.2',
    whiteSpace: 'nowrap'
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
