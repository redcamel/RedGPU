import React from 'react';
import {THEME} from '../../common/Theme';
import type {VramWarningLevel} from '../../../utils/inspectorWave2Utils';

const WARN_COLOR = '#f59e0b';
const CRITICAL_COLOR = '#ef4444';

/**
 * [KO] 리소스 섹션 상단에 VRAM 색상 원형 인디케이터 범례를 표시합니다.
 * [EN] Displays the VRAM color dot legend at the top of a resource section.
 */
export const VramLegend = () => (
    <div style={legendRowStyle}>
        <span style={legendTitleStyle}>VRAM</span>
        <span style={legendItemStyle}>
            <span style={{...dotBaseStyle, backgroundColor: WARN_COLOR, boxShadow: '0 0 6px rgba(245, 158, 11, 0.5)'}}/>
            <span>≥ 4 MB</span>
        </span>
        <span style={legendItemStyle}>
            <span style={{
                ...dotBaseStyle,
                backgroundColor: CRITICAL_COLOR,
                boxShadow: '0 0 6px rgba(239, 68, 68, 0.55)'
            }}/>
            <span>≥ 16 MB</span>
        </span>
    </div>
);

/**
 * [KO] 개별 리소스의 VRAM 임계치 상태를 원형 색상 도트로 표시합니다.
 * [EN] Renders a color-coded status dot for an individual resource's VRAM level.
 */
export const VramStatusDot = ({level}: { level: VramWarningLevel }) => {
    if (level === 'normal') return null;
    const isCritical = level === 'critical';
    return (
        <span
            title={isCritical ? 'VRAM ≥ 16 MB' : 'VRAM ≥ 4 MB'}
            aria-label={isCritical ? 'High VRAM usage (16 MB or more)' : 'Elevated VRAM usage (4 MB or more)'}
            style={{
                ...dotBaseStyle,
                backgroundColor: isCritical ? CRITICAL_COLOR : WARN_COLOR,
                boxShadow: isCritical
                    ? '0 0 6px rgba(239, 68, 68, 0.6)'
                    : '0 0 6px rgba(245, 158, 11, 0.5)'
            }}
        />
    );
};

const legendRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: '12px',
    padding: '2px 2px 8px 2px',
    fontSize: '10.5px',
    fontFamily: THEME.fontFamily,
    color: THEME.colors.label
};

const legendTitleStyle: React.CSSProperties = {
    color: THEME.colors.mutedValue,
    fontWeight: 600,
    letterSpacing: '0.04em',
    marginRight: 'auto'
};

const legendItemStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    fontVariantNumeric: 'tabular-nums'
};

const dotBaseStyle: React.CSSProperties = {
    display: 'inline-block',
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    flexShrink: 0
};
