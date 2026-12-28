import React, {memo, useState} from 'react';
import formatBytes from '@redgpu/src/utils/formatBytes';
import type {GPUAllocationCategory} from '@redgpu/src/resources/core/resourceManager/GPU_ALLOCATION_CATEGORY';
import {useInspectorStore} from '../../store';
import {COMMON_STYLES, THEME} from '../common/Theme';
import ToggleButton from '../common/ToggleButton';

interface CategoryMeta {
    readonly key: GPUAllocationCategory;
    readonly label: string;
    readonly color: string;
}

const CATEGORY_META: readonly CategoryMeta[] = [
    {key: 'GBUFFER', label: 'G-Buffer', color: THEME.colors.primary},
    {key: 'SHADOW', label: 'Shadow', color: THEME.colors.gpu},
    {key: 'POST_EFFECT', label: 'Post-Effect', color: THEME.colors.info},
    {key: 'TEXTURE', label: 'Textures', color: THEME.colors.success},
    {key: 'BUFFER', label: 'Buffers', color: THEME.colors.warning},
    {key: 'HZB', label: 'Hi-Z', color: '#38bdf8'},
    {key: 'PICKING', label: 'Picking', color: '#f472b6'},
    {key: 'PROFILER', label: 'Profiler', color: '#a78bfa'},
    {key: 'OTHER', label: 'Other', color: '#94a3b8'},
];

/**
 * [KO] Total State의 Video Memory 행에 통합된 인라인 VRAM Breakdown 컴포넌트입니다.
 * [EN] Inline VRAM Breakdown component integrated into the Video Memory row of Total State.
 */
const VramBreakdownInline = memo(() => {
    const gpuMemoryStats = useInspectorStore(state => state.gpuMemoryStats);
    const [isExpanded, setIsExpanded] = useState(false);

    const {totalBytes, textureBytes, bufferBytes, byCategory} = gpuMemoryStats;

    const activeItems = CATEGORY_META
        .map(meta => ({
            meta,
            bytes: byCategory[meta.key] || 0,
        }))
        .filter(item => item.bytes > 0)
        .sort((a, b) => b.bytes - a.bytes);

    return (
        <div style={wrapperStyle}>
            <div
                className="rg-stat-row"
                style={headerRowStyle}
                onClick={() => setIsExpanded(prev => !prev)}
                title="Click to toggle VRAM breakdown by category"
            >
                <div style={headerLeftStyle}>
                    <span style={COMMON_STYLES.label}>Video Memory</span>
                    <ToggleButton isExpanded={isExpanded}/>
                </div>
                <span style={{
                    ...COMMON_STYLES.value,
                    color: totalBytes > 0 ? THEME.colors.primary : THEME.colors.mutedValue,
                    fontWeight: 600,
                }}>
                    {formatBytes(totalBytes)}
                </span>
            </div>

            {totalBytes > 0 && (
                <div style={barContainerStyle} onClick={() => setIsExpanded(prev => !prev)}>
                    <div style={barTrackStyle}>
                        {activeItems.map(({meta, bytes}) => {
                            const pct = (bytes / totalBytes) * 100;
                            return (
                                <div
                                    key={meta.key}
                                    title={`${meta.label}: ${formatBytes(bytes)} (${pct.toFixed(1)}%)`}
                                    style={{
                                        width: `${pct}%`,
                                        minWidth: pct > 0 ? '2px' : '0',
                                        height: '100%',
                                        background: meta.color,
                                        transition: 'width 0.15s ease',
                                    }}
                                />
                            );
                        })}
                    </div>
                </div>
            )}

            {isExpanded && (
                <div style={detailBoxStyle}>
                    <div style={summaryRowStyle}>
                        <span style={summaryLabelStyle}>
                            Textures <strong style={summaryValueStyle}>{formatBytes(textureBytes)}</strong>
                        </span>
                        <span style={summaryDividerStyle}>|</span>
                        <span style={summaryLabelStyle}>
                            Buffers <strong style={summaryValueStyle}>{formatBytes(bufferBytes)}</strong>
                        </span>
                    </div>

                    {activeItems.length > 0 ? (
                        <div style={listStyle}>
                            {activeItems.map(({meta, bytes}) => {
                                const pct = (bytes / totalBytes) * 100;
                                return (
                                    <div key={meta.key} style={rowStyle}>
                                        <div style={rowLeftStyle}>
                                            <span style={{...dotStyle, background: meta.color}}/>
                                            <span style={rowLabelStyle}>{meta.label}</span>
                                        </div>
                                        <div style={rowRightStyle}>
                                            <span style={rowBytesStyle}>{formatBytes(bytes)}</span>
                                            <span style={rowPctStyle}>{pct.toFixed(1)}%</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div style={emptyStyle}>0 B allocated</div>
                    )}
                </div>
            )}
        </div>
    );
});

const wrapperStyle: React.CSSProperties = {
    borderBottom: `1px solid ${THEME.colors.rowDivider}`,
};

const headerRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '4px 6px',
    borderRadius: '3px',
    fontSize: THEME.fontSize.content,
    fontFamily: THEME.fontFamily,
    cursor: 'pointer',
    userSelect: 'none',
};

const headerLeftStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
};

const barContainerStyle: React.CSSProperties = {
    padding: '0 6px 6px 6px',
    cursor: 'pointer',
};

const barTrackStyle: React.CSSProperties = {
    display: 'flex',
    width: '100%',
    height: '5px',
    borderRadius: THEME.radius.pill,
    overflow: 'hidden',
    background: 'rgba(255, 255, 255, 0.06)',
    gap: '1px',
};

const detailBoxStyle: React.CSSProperties = {
    margin: '0 6px 8px 6px',
    padding: '6px 8px',
    background: 'rgba(0, 0, 0, 0.22)',
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: THEME.radius.md,
};

const summaryRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: THEME.spacing.md,
    paddingBottom: '6px',
    fontSize: THEME.fontSize.small,
    fontFamily: THEME.fontFamily,
};

const summaryLabelStyle: React.CSSProperties = {
    color: THEME.colors.label,
    fontVariantNumeric: 'tabular-nums',
};

const summaryValueStyle: React.CSSProperties = {
    color: THEME.colors.value,
    fontWeight: 600,
    marginLeft: '4px',
};

const summaryDividerStyle: React.CSSProperties = {
    color: THEME.colors.borderStrong,
};

const listStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
};

const rowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '3px 0',
    borderTop: `1px solid ${THEME.colors.rowDivider}`,
    fontSize: THEME.fontSize.small,
    fontFamily: THEME.fontFamily,
};

const rowLeftStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    minWidth: 0,
};

const dotStyle: React.CSSProperties = {
    width: '7px',
    height: '7px',
    borderRadius: THEME.radius.pill,
    flexShrink: 0,
};

const rowLabelStyle: React.CSSProperties = {
    color: THEME.colors.label,
    fontWeight: 500,
    whiteSpace: 'nowrap',
};

const rowRightStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    fontVariantNumeric: 'tabular-nums',
    flexShrink: 0,
};

const rowBytesStyle: React.CSSProperties = {
    color: THEME.colors.value,
    fontWeight: 500,
};

const rowPctStyle: React.CSSProperties = {
    color: THEME.colors.mutedValue,
    width: '38px',
    textAlign: 'right',
};

const emptyStyle: React.CSSProperties = {
    padding: '2px 0',
    fontSize: THEME.fontSize.small,
    color: THEME.colors.mutedValue,
};

export default VramBreakdownInline;
