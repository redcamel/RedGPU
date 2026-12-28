import React, {memo} from 'react';
import {COMMON_STYLES, THEME} from './Theme';

/**
 * [KO] 불린(boolean) 값을 모던 Soft Pill 뱃지 형태로 표시하는 컴포넌트입니다.
 * [EN] Component that displays a boolean value as a modern soft pill badge.
 */
const StatBoolItem = memo(({
                               label,
                               value,
                               trueLabel = 'TRUE',
                               falseLabel = 'FALSE'
                           }: {
    label: string,
    value: boolean,
    trueLabel?: string,
    falseLabel?: string
}) => {
    return (
        <div className="rg-stat-row" style={statItemStyle}>
            <span style={COMMON_STYLES.label}>{label}</span>
            <span style={{
                ...badgeStyle,
                backgroundColor: value ? THEME.colors.successSolid : THEME.colors.dangerBg,
                borderColor: value ? THEME.colors.successSolidBorder : THEME.colors.dangerBorder,
                color: value ? THEME.colors.successSolidText : THEME.colors.danger,
                fontWeight: value ? 700 : 600
            }}>
                {value ? trueLabel : falseLabel}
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

const badgeStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '18px',
    fontFamily: THEME.monoFontFamily,
    fontSize: '10px',
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: '0.03em',
    textTransform: 'uppercase',
    padding: '1px 7px 0 7px',
    borderRadius: '999px',
    border: '1px solid transparent',
    boxSizing: 'border-box'
};

export default StatBoolItem;
