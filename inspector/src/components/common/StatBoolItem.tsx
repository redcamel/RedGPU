import React, {memo} from 'react';
import {COMMON_STYLES, THEME} from './Theme';
import Badge from './Badge';

/**
 * [KO] 불린(boolean) 값을 공통 Badge 필 형태로 표시하는 컴포넌트입니다.
 * [EN] Component that displays a boolean value using the shared Badge pill.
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
            <Badge size="xs" shape="pill" mono uppercase variant={value ? 'success' : 'danger'}>
                {value ? trueLabel : falseLabel}
            </Badge>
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

export default StatBoolItem;
