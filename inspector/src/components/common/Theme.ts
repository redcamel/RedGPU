import React from 'react';

const UI_FONT = "'Inter', 'Pretendard Variable', 'Pretendard', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
const MONO_FONT = UI_FONT;

/**
 * [KO] RedGPU Inspector 다크 스튜디오 디자인 토큰입니다.
 * [EN] RedGPU Inspector Dark Studio design tokens.
 */
export const THEME = {
    fontFamily: UI_FONT,
    monoFontFamily: MONO_FONT,
    fontSize: {
        title: '12.5px',
        content: '12px',
        small: '11px',
        xs: '10px'
    },
    spacing: {
        xs: '4px',
        sm: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px'
    },
    radius: {
        sm: '5px',
        md: '7px',
        lg: '8px',
        xl: '10px',
        pill: '999px'
    },
    letterSpacing: {
        tight: '-0.01em',
        normal: '0',
        wide: '0.03em'
    },
    colors: {
        primary: '#fdb48d',
        label: '#b4bec9',
        value: '#f8fafc',
        secondaryValue: '#cbd5e1',
        mutedValue: '#737e8d',
        background: '#131720',
        surface: '#0f131a',
        surfaceElevated: '#181e29',
        surfaceCard: 'rgba(255, 255, 255, 0.03)',
        surfaceHover: 'rgba(255, 255, 255, 0.06)',
        border: 'rgba(255, 255, 255, 0.09)',
        borderStrong: 'rgba(255, 255, 255, 0.16)',
        rowDivider: 'rgba(255, 255, 255, 0.045)',
        activeBg: 'rgba(253, 180, 141, 0.14)',
        success: '#34d399',
        successBg: 'rgba(52, 211, 153, 0.16)',
        successBorder: 'rgba(52, 211, 153, 0.35)',
        successSolid: '#238636',
        successSolidBorder: '#2ea043',
        successSolidText: '#ffffff',
        warning: '#fbbf24',
        danger: '#f87171',
        dangerBg: 'rgba(248, 113, 113, 0.16)',
        dangerBorder: 'rgba(248, 113, 113, 0.35)',
        info: '#60a5fa',
        gpu: '#c084fc',
        gpuBg: 'rgba(192, 132, 252, 0.18)',
        gpuBorder: 'rgba(192, 132, 252, 0.45)'
    }
};

/**
 * [KO] 공통으로 사용되는 스타일 조각들입니다.
 * [EN] Commonly used style fragments.
 */
export const COMMON_STYLES = {
    label: {
        color: THEME.colors.label,
        fontFamily: UI_FONT,
        fontWeight: 400,
        lineHeight: 1.4
    } as React.CSSProperties,
    value: {
        color: THEME.colors.value,
        fontFamily: MONO_FONT,
        fontVariantNumeric: 'tabular-nums',
        fontWeight: 500,
        lineHeight: 1.4,
        textAlign: 'right',
        wordBreak: 'break-all',
        marginLeft: '12px'
    } as React.CSSProperties,
    toggleButton: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '14px',
        height: '14px',
        color: THEME.colors.label,
        flexShrink: 0,
        transition: 'transform 0.15s ease, color 0.15s ease'
    } as React.CSSProperties
};
