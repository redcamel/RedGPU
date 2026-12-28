import React, {memo} from 'react';
import {useInspectorStore} from '../../store';
import formatBytes from '@redgpu/src/utils/formatBytes';
import {THEME} from '../common/Theme';
import {formatGpuTimeMs} from '../../utils/gpuProfilerUtils';

interface CompactHUDProps {
    onExpand: () => void;
    onClose: () => void;
}

/**
 * [KO] 3D 뷰포트를 가리지 않고 핵심 성능 지표를 1줄로 표시하는 미니 플로팅 HUD 컴포넌트입니다.
 * [EN] Compact floating single-row HUD displaying key telemetry without obscuring the 3D viewport.
 */
const CompactHUD = memo(({onExpand, onClose}: CompactHUDProps) => {
    const fps = useInspectorStore(state => state.fps);
    const frameTime = useInspectorStore(state => state.frameTime);
    const gpuProfilerEnabled = useInspectorStore(state => state.gpuProfilerEnabled);
    const emaTotalGPUTimeMs = useInspectorStore(state => state.emaTotalGPUTimeMs);
    const totalNumDrawCalls = useInspectorStore(state => state.totalNumDrawCalls);
    const totalUsedVideoMemory = useInspectorStore(state => state.gpuMemoryStats.totalBytes);

    return (
        <div className="redgpu-inspector-root" style={hudContainerStyle}>
            <div style={metricsGroupStyle} onClick={onExpand} title="Click to expand RedGPU Inspector">
                <span style={brandDotStyle}/>
                <span style={metricItemStyle}>
                    <span style={{
                        ...metricValueStyle,
                        color: THEME.colors.success,
                        minWidth: '24px',
                        textAlign: 'right'
                    }}>{fps}</span>
                    <span style={metricUnitStyle}>FPS</span>
                    <span style={frameTimeStyle}>{frameTime}</span>
                </span>
                {gpuProfilerEnabled && (
                    <>
                        <span style={dividerStyle}/>
                        <span style={metricItemStyle}>
                            <span style={metricUnitStyle}>GPU</span>
                            <span style={{
                                ...metricValueStyle,
                                color: THEME.colors.gpu,
                                minWidth: '52px',
                                textAlign: 'right'
                            }}>
                                {formatGpuTimeMs(emaTotalGPUTimeMs)}
                            </span>
                        </span>
                    </>
                )}
                <span style={dividerStyle}/>
                <span style={metricItemStyle}>
                    <span style={{
                        ...metricValueStyle,
                        color: THEME.colors.info,
                        minWidth: '26px',
                        textAlign: 'right'
                    }}>{totalNumDrawCalls}</span>
                    <span style={metricUnitStyle}>Draws</span>
                </span>
                <span style={dividerStyle}/>
                <span style={metricItemStyle}>
                    <span style={{
                        ...metricValueStyle,
                        color: THEME.colors.primary,
                        minWidth: '64px',
                        textAlign: 'right'
                    }}>
                        {formatBytes(totalUsedVideoMemory)}
                    </span>
                </span>
            </div>
            <div style={actionsGroupStyle}>
                <button
                    type="button"
                    className="rg-btn"
                    onClick={onExpand}
                    title="Expand Inspector"
                    aria-label="Expand Inspector"
                    style={expandBtnStyle}
                >
                    EXPAND
                </button>
                <button
                    type="button"
                    className="rg-btn"
                    onClick={onClose}
                    title="Close Inspector"
                    aria-label="Close Inspector"
                    style={closeBtnStyle}
                >
                    ×
                </button>
            </div>
        </div>
    );
});

const hudContainerStyle: React.CSSProperties = {
    position: 'fixed',
    left: '12px',
    top: '12px',
    maxWidth: 'calc(100vw - 24px)',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '10px',
    padding: '6px 10px 6px 12px',
    backgroundColor: 'rgba(15, 19, 26, 0.96)',
    border: `1px solid ${THEME.colors.borderStrong}`,
    borderRadius: '10px',
    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.48)',
    fontFamily: THEME.fontFamily,
    color: THEME.colors.value,
    zIndex: 100000,
    userSelect: 'none'
};

const metricsGroupStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    cursor: 'pointer',
    overflow: 'hidden'
};

const brandDotStyle: React.CSSProperties = {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    backgroundColor: THEME.colors.primary,
    boxShadow: '0 0 8px rgba(253, 180, 141, 0.65)',
    flexShrink: 0
};

const metricItemStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'baseline',
    gap: '4px',
    whiteSpace: 'nowrap'
};

const metricValueStyle: React.CSSProperties = {
    display: 'inline-block',
    fontSize: '12px',
    fontWeight: 700,
    fontVariantNumeric: 'tabular-nums'
};

const metricUnitStyle: React.CSSProperties = {
    fontSize: '10px',
    fontWeight: 600,
    color: THEME.colors.label
};

const frameTimeStyle: React.CSSProperties = {
    display: 'inline-block',
    minWidth: '46px',
    textAlign: 'right',
    fontSize: '10.5px',
    color: '#9ca3af',
    fontVariantNumeric: 'tabular-nums'
};

const dividerStyle: React.CSSProperties = {
    width: '1px',
    height: '11px',
    backgroundColor: THEME.colors.borderStrong,
    flexShrink: 0
};

const actionsGroupStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    flexShrink: 0
};

const expandBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '22px',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    color: THEME.colors.secondaryValue,
    border: `1px solid ${THEME.colors.borderStrong}`,
    padding: '0 8px',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '10px',
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: '0.03em',
    fontFamily: THEME.fontFamily,
    boxSizing: 'border-box'
};

const closeBtnStyle: React.CSSProperties = {
    backgroundColor: THEME.colors.dangerBg,
    color: THEME.colors.danger,
    border: `1px solid ${THEME.colors.dangerBorder}`,
    width: '22px',
    height: '22px',
    borderRadius: '5px',
    cursor: 'pointer',
    fontSize: '13px',
    fontWeight: 700,
    lineHeight: 1,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: THEME.fontFamily
};

export default CompactHUD;
