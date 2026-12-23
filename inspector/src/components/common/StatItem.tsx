import React, {memo} from 'react';
import {COMMON_STYLES, THEME} from './Theme';

/**
 * [KO] 라벨과 값을 쌍으로 표시하는 통계 항목 컴포넌트입니다.
 */
const StatItem = memo(({label, value, color = THEME.colors.value, isBold = false}: {
    label: string,
    value: React.ReactNode,
    color?: string,
    isBold?: boolean
}) => {
    const isZero = value === 0 || value === '0';
    const resolvedColor = isZero ? THEME.colors.mutedValue : color;

    return (
        <div className="rg-stat-row" style={statItemStyle}>
            <span style={COMMON_STYLES.label}>{label}</span>
            <span style={{
                ...COMMON_STYLES.value,
                color: resolvedColor,
                fontWeight: isBold ? 600 : 500
            }}>
                {value !== undefined && value !== null ? value : 'N/A'}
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

export default StatItem;
