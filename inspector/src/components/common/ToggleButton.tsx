import React from 'react';
import {COMMON_STYLES, THEME} from './Theme';

interface ToggleButtonProps {
    isExpanded: boolean;
    onClick?: (e: React.MouseEvent) => void;
    visible?: boolean;
    style?: React.CSSProperties;
}

/**
 * [KO] 접고 펼치기 상태를 회전 Chevron 아이콘으로 표시하는 공통 토글 버튼 컴포넌트입니다.
 * [EN] Common toggle button displaying expanded/collapsed state with a rotating chevron.
 */
const ToggleButton: React.FC<ToggleButtonProps> = ({
                                                       isExpanded,
                                                       onClick,
                                                       visible = true,
                                                       style
                                                   }) => {
    return (
        <div
            onClick={onClick}
            style={{
                cursor: onClick ? 'pointer' : 'default',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                visibility: visible ? 'visible' : 'hidden',
                flexShrink: 0,
                ...style
            }}
        >
            <svg
                width="10"
                height="10"
                viewBox="0 0 10 10"
                fill="none"
                style={{
                    ...COMMON_STYLES.toggleButton,
                    width: '10px',
                    height: '10px',
                    color: isExpanded ? THEME.colors.primary : THEME.colors.label,
                    transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)'
                }}
            >
                <path
                    d="M3 1.75L7.25 5L3 8.25"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        </div>
    );
};

export default ToggleButton;
