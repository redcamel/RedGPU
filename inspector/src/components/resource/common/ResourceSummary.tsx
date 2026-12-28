import React from 'react';
import formatBytes from '@redgpu/src/utils/formatBytes';
import {THEME} from "../../common/Theme";
import ToggleButton from "../../common/ToggleButton";

/**
 * [KO] 리소스 카테고리별 폴더형 요약 헤더 컴포넌트입니다.
 * [EN] Collapsible folder summary header component for resource categories.
 */
export const ResourceSummary = ({label, stats, isExpanded, onToggle}: {
    label: string,
    stats: { count: number, videoMemory: number },
    isExpanded: boolean,
    onToggle: () => void
}) => (
    <div
        className="rg-folder-header"
        style={{
            ...summaryHeaderStyle,
            background: isExpanded ? 'rgba(253, 180, 141, 0.08)' : THEME.colors.surfaceElevated,
            borderLeft: isExpanded
                ? `3px solid ${THEME.colors.primary}`
                : '3px solid rgba(255, 255, 255, 0.22)'
        }}
        onClick={onToggle}
    >
        <ToggleButton isExpanded={isExpanded} style={{marginRight: '8px'}}/>
        <div style={labelWrapperStyle}>
            <span style={labelGroupStyle}>
                <span style={{
                    ...labelStyle,
                    color: isExpanded ? THEME.colors.value : THEME.colors.secondaryValue
                }}>{label}</span>
                <span style={countPillStyle}>{stats?.count || 0}</span>
            </span>
            <span style={memoryStyle}>{formatBytes(stats?.videoMemory || 0)}</span>
        </div>
    </div>
);

const summaryHeaderStyle: React.CSSProperties = {
    padding: '9px 11px',
    cursor: 'pointer',
    fontSize: THEME.fontSize.content,
    fontFamily: THEME.fontFamily,
    display: 'flex',
    alignItems: 'center',
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: '7px',
    userSelect: 'none',
    transition: 'background-color 0.15s ease, border-color 0.15s ease'
};

const labelWrapperStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    flex: 1,
    alignItems: 'center',
    gap: '8px'
};

const labelGroupStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px'
};

const labelStyle: React.CSSProperties = {
    fontWeight: 600
};

const countPillStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '18px',
    minWidth: '20px',
    fontSize: '10.5px',
    lineHeight: 1,
    color: THEME.colors.label,
    background: 'rgba(255, 255, 255, 0.06)',
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: '999px',
    padding: '0 6px',
    fontVariantNumeric: 'tabular-nums',
    boxSizing: 'border-box'
};

const memoryStyle: React.CSSProperties = {
    fontSize: '11.5px',
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
    color: THEME.colors.primary
};
