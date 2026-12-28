import React, {memo, useState} from 'react';
import {useInspectorStore} from '../../store';
import MiniGraph from "../common/MiniGraph";
import formatBytes from "@redgpu/src/utils/formatBytes";
import ToggleButton from "../common/ToggleButton";
import {THEME} from "../common/Theme";
import {formatGpuTimeMs, getGPUTimestampProfiler} from "../../utils/gpuProfilerUtils";

/**
 * [KO] FPS 및 GPU 프레임 타임 통계를 2단 KPI 스트립으로 표시하는 컴포넌트입니다.
 * [EN] Component displaying FPS and GPU frame time telemetry in a 2-row KPI strip.
 */
const FPS = memo(() => {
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
    const totalUsedVideoMemory = useInspectorStore(state => state.gpuMemoryStats.totalBytes);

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
            <div style={primaryRowStyle}>
                <div style={fpsLeftGroupStyle} onClick={() => setIsExpanded(!isExpanded)}
                     title="Toggle performance graphs">
                    <ToggleButton isExpanded={isExpanded}/>
                    <span style={fpsValueStyle}>{fps}</span>
                    <span style={fpsUnitStyle}>FPS</span>
                    <span style={frameTimeValueStyle}>{frameTime}</span>
                </div>
                <div style={rightControlsStyle}>
                    <button
                        type="button"
                        className="rg-btn"
                        onClick={() => setIsExpanded(!isExpanded)}
                        title="Show or hide real-time performance graphs"
                        style={{
                            ...graphToggleButtonStyle,
                            borderColor: isExpanded ? 'rgba(253, 180, 141, 0.45)' : THEME.colors.borderStrong,
                            color: isExpanded ? THEME.colors.primary : THEME.colors.label,
                            background: isExpanded ? THEME.colors.activeBg : 'rgba(255,255,255,0.04)'
                        }}
                    >
                        Graphs {isExpanded ? '▾' : '▸'}
                    </button>
                    <button
                        type="button"
                        className="rg-btn"
                        disabled={!gpuProfilerSupported}
                        onClick={handleToggleGpuProfiler}
                        title={gpuProfilerSupported ? 'Toggle GPU Timestamp Profiler' : 'timestamp-query not supported'}
                        style={{
                            ...gpuToggleButtonStyle,
                            opacity: gpuProfilerSupported ? 1 : 0.45,
                            cursor: gpuProfilerSupported ? 'pointer' : 'not-allowed',
                            borderColor: gpuProfilerEnabled ? THEME.colors.gpuBorder : THEME.colors.borderStrong,
                            color: gpuProfilerEnabled ? '#e9d5ff' : THEME.colors.label,
                            background: gpuProfilerEnabled ? THEME.colors.gpuBg : 'rgba(255,255,255,0.04)'
                        }}
                    >
                        <span style={{
                            ...gpuDotStyle,
                            backgroundColor: gpuProfilerEnabled ? THEME.colors.gpu : '#525b68'
                        }}/>
                        {gpuToggleLabel}
                    </button>
                </div>
            </div>

            <div style={subMetricsRowStyle}>
                <span style={subMetricItemStyle}>
                    <span style={subMetricLabelStyle}>Avg</span>
                    <span style={{...subMetricValueStyle, color: THEME.colors.info}}>{avgFps}</span>
                </span>
                <span style={miniDividerStyle}/>
                <span style={subMetricItemStyle}>
                    <span style={subMetricLabelStyle}>1% Low</span>
                    <span style={{...subMetricValueStyle, color: THEME.colors.warning}}>{low1Fps}</span>
                </span>
                <span style={miniDividerStyle}/>
                <span style={subMetricItemStyle}>
                    <span style={subMetricLabelStyle}>0.1% Low</span>
                    <span style={{...subMetricValueStyle, color: THEME.colors.danger}}>{low01Fps}</span>
                </span>
            </div>

            {isExpanded && (
                <div style={graphColumnStyle}>
                    <MiniGraph data={fpsHistory} height={22} color={THEME.colors.success} label="FPS"
                               valueDisplay={`${fps} FPS`}/>
                    {gpuProfilerEnabled && (
                        <MiniGraph
                            data={gpuTimeHistory}
                            height={22}
                            color={THEME.colors.gpu}
                            label="GPU"
                            valueDisplay={formatGpuTimeMs(emaTotalGPUTimeMs)}
                        />
                    )}
                    <MiniGraph data={drawCallHistory} height={22} color={THEME.colors.info} label="Draws"
                               valueDisplay={totalNumDrawCalls.toString()}/>
                    <MiniGraph data={memoryHistory} height={22} color={THEME.colors.primary} label="VRAM"
                               valueDisplay={formatBytes(totalUsedVideoMemory)}/>
                </div>
            )}
        </div>
    );
});

const containerStyle: React.CSSProperties = {
    borderBottom: `1px solid ${THEME.colors.border}`,
    background: THEME.colors.surface
};

const primaryRowStyle: React.CSSProperties = {
    padding: '8px 12px 4px 12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px'
};

const fpsLeftGroupStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px',
    cursor: 'pointer',
    userSelect: 'none'
};

const fpsValueStyle: React.CSSProperties = {
    color: THEME.colors.success,
    fontFamily: THEME.monoFontFamily,
    fontVariantNumeric: 'tabular-nums',
    fontWeight: 700,
    fontSize: '15px',
    lineHeight: 1
};

const fpsUnitStyle: React.CSSProperties = {
    color: THEME.colors.label,
    fontSize: '10px',
    fontWeight: 600,
    letterSpacing: '0.04em'
};

const frameTimeValueStyle: React.CSSProperties = {
    color: '#9ca3af',
    fontFamily: THEME.monoFontFamily,
    fontVariantNumeric: 'tabular-nums',
    fontSize: '10.5px',
    marginLeft: '2px'
};

const subMetricsRowStyle: React.CSSProperties = {
    padding: '2px 12px 8px 28px',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontSize: '10px'
};

const subMetricItemStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px'
};

const subMetricLabelStyle: React.CSSProperties = {
    color: '#6b7280',
    fontFamily: THEME.fontFamily
};

const subMetricValueStyle: React.CSSProperties = {
    fontFamily: THEME.monoFontFamily,
    fontVariantNumeric: 'tabular-nums',
    fontWeight: 600
};

const rightControlsStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    flexShrink: 0
};

const graphToggleButtonStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '22px',
    gap: '3px',
    fontSize: '10px',
    fontFamily: THEME.fontFamily,
    fontWeight: 600,
    padding: '0 8px',
    borderRadius: '999px',
    border: `1px solid ${THEME.colors.borderStrong}`,
    cursor: 'pointer',
    lineHeight: 1,
    whiteSpace: 'nowrap',
    boxSizing: 'border-box',
    transition: 'all 0.15s ease'
};

const gpuToggleButtonStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '22px',
    gap: '5px',
    fontSize: '10px',
    fontFamily: THEME.monoFontFamily,
    fontVariantNumeric: 'tabular-nums',
    fontWeight: 600,
    padding: '0 9px',
    borderRadius: '999px',
    border: `1px solid ${THEME.colors.borderStrong}`,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    boxSizing: 'border-box',
    transition: 'all 0.15s ease'
};

const gpuDotStyle: React.CSSProperties = {
    width: '6px',
    height: '6px',
    borderRadius: '50%',
    flexShrink: 0
};

const graphColumnStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    padding: '4px 12px 8px 12px',
    gap: '4px'
};

const miniDividerStyle: React.CSSProperties = {
    width: '1px',
    height: '9px',
    background: 'rgba(255,255,255,0.12)'
};

export default FPS;
