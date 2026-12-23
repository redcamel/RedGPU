import React, {memo} from 'react';
import {COMMON_STYLES, THEME} from './Theme';

/**
 * [KO] RGBA 색상 값을 컬러 스와치 칩과 모노스페이스 수치로 표시하는 컴포넌트입니다.
 * [EN] Component displaying an RGBA color with a swatch chip and monospace values.
 */
const StatRGBAItem = memo(({label, value}: { label: string, value: number[] }) => {
    const rgbaStr = `rgba(${value.join(', ')})`;

    return (
        <div className="rg-stat-row" style={statItemStyle}>
            <span style={COMMON_STYLES.label}>{label}</span>
            <span style={valueGroupStyle}>
                <span style={{...swatchStyle, backgroundColor: rgbaStr}} title={rgbaStr}/>
                <span style={rgbaTextStyle}>{value.join(', ')}</span>
            </span>
        </div>
    );
});

const statItemStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '4px 6px',
    borderBottom: `1px solid ${THEME.colors.rowDivider}`,
    borderRadius: '3px',
    fontSize: THEME.fontSize.content,
    fontFamily: THEME.fontFamily
};

const valueGroupStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px'
};

const swatchStyle: React.CSSProperties = {
    width: '11px',
    height: '11px',
    borderRadius: '3px',
    border: '1px solid rgba(255, 255, 255, 0.25)',
    boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.25)',
    flexShrink: 0
};

const rgbaTextStyle: React.CSSProperties = {
    ...COMMON_STYLES.value,
    marginLeft: 0,
    fontSize: '10.5px'
};

export default StatRGBAItem;
