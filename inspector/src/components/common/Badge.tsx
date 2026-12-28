import React from 'react';
import {THEME} from './Theme';

export type BadgeSize = 'xs' | 'sm' | 'md';
export type BadgeShape = 'tag' | 'pill';
export type BadgeVariant =
    | 'neutral'
    | 'muted'
    | 'accent'
    | 'accentActive'
    | 'success'
    | 'successSoft'
    | 'danger'
    | 'solidBlue'
    | 'solidCyan'
    | 'solidPink'
    | 'solidPurple'
    | 'solidIndigo'
    | 'solidAmber'
    | 'solidEmerald'
    | 'solidCoral'
    | 'solidSlate';

export interface BadgeProps {
    children: React.ReactNode;
    size?: BadgeSize;
    shape?: BadgeShape;
    variant?: BadgeVariant;
    mono?: boolean;
    uppercase?: boolean;
    title?: string;
    onClick?: React.MouseEventHandler<HTMLButtonElement>;
    style?: React.CSSProperties;
}

const BASE_STYLE: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    boxSizing: 'border-box',
    lineHeight: 1,
    whiteSpace: 'nowrap',
    flexShrink: 0,
    fontFamily: THEME.fontFamily,
    fontVariantNumeric: 'tabular-nums',
    border: '1px solid transparent',
    verticalAlign: 'middle',
    transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease'
};

const SIZE_STYLES: Record<BadgeSize, React.CSSProperties> = {
    xs: {
        height: '18px',
        padding: '0 7px',
        fontSize: '10px',
        fontWeight: 600,
    },
    sm: {
        height: '20px',
        padding: '0 8px',
        fontSize: '10.5px',
        fontWeight: 600,
    },
    md: {
        height: '24px',
        padding: '0 10px',
        fontSize: '11px',
        fontWeight: 600,
    },
};

const SHAPE_STYLES: Record<BadgeShape, React.CSSProperties> = {
    tag: {borderRadius: '5px'},
    pill: {borderRadius: THEME.radius.pill},
};

const VARIANT_STYLES: Record<BadgeVariant, React.CSSProperties> = {
    neutral: {
        color: THEME.colors.secondaryValue,
        background: 'rgba(255, 255, 255, 0.04)',
        borderColor: 'rgba(255, 255, 255, 0.09)',
    },
    muted: {
        color: THEME.colors.mutedValue,
        background: 'rgba(255, 255, 255, 0.05)',
        borderColor: 'rgba(255, 255, 255, 0.09)',
    },
    accent: {
        color: THEME.colors.primary,
        background: 'rgba(253, 180, 141, 0.1)',
        borderColor: 'rgba(253, 180, 141, 0.28)',
    },
    accentActive: {
        color: THEME.colors.primary,
        background: THEME.colors.activeBg,
        borderColor: THEME.colors.primary,
    },
    success: {
        color: THEME.colors.successSolidText,
        background: THEME.colors.successSolid,
        borderColor: THEME.colors.successSolidBorder,
        fontWeight: 700,
    },
    successSoft: {
        color: THEME.colors.success,
        background: THEME.colors.successBg,
        borderColor: THEME.colors.successBorder,
    },
    danger: {
        color: THEME.colors.danger,
        background: THEME.colors.dangerBg,
        borderColor: THEME.colors.dangerBorder,
    },
    solidBlue: {
        color: '#ffffff',
        background: '#2563eb',
        borderColor: '#3b82f6',
        fontWeight: 700,
    },
    solidCyan: {
        color: '#ffffff',
        background: '#0891b2',
        borderColor: '#06b6d4',
        fontWeight: 700,
    },
    solidPink: {
        color: '#ffffff',
        background: '#db2777',
        borderColor: '#ec4899',
        fontWeight: 700,
    },
    solidPurple: {
        color: '#ffffff',
        background: '#7c3aed',
        borderColor: '#8b5cf6',
        fontWeight: 700,
    },
    solidIndigo: {
        color: '#ffffff',
        background: '#4f46e5',
        borderColor: '#6366f1',
        fontWeight: 700,
    },
    solidAmber: {
        color: '#ffffff',
        background: '#d97706',
        borderColor: '#f59e0b',
        fontWeight: 700,
    },
    solidEmerald: {
        color: '#ffffff',
        background: '#059669',
        borderColor: '#10b981',
        fontWeight: 700,
    },
    solidCoral: {
        color: '#ffffff',
        background: '#c2410c',
        borderColor: '#ea580c',
        fontWeight: 700,
    },
    solidSlate: {
        color: '#ffffff',
        background: '#475569',
        borderColor: '#64748b',
        fontWeight: 700,
    },
};

export const getResourceKindBadgeVariant = (kind: string): BadgeVariant => {
    switch (kind) {
        case 'Bitmap':
        case 'Direct':
        case 'Uniform':
            return 'solidBlue';
        case 'Canvas':
        case 'Index':
            return 'solidCyan';
        case 'Video':
            return 'solidPink';
        case 'RT':
        case 'Storage':
            return 'solidPurple';
        case 'Data':
        case 'Noise':
            return 'solidIndigo';
        case 'Cube':
        case 'DirectCube':
        case 'Array':
            return 'solidAmber';
        case 'HDR':
        case 'Vertex':
            return 'solidEmerald';
        case 'Packed':
            return 'solidCoral';
        default:
            return 'solidSlate';
    }
};

export const getTextureFormatBadgeVariant = (format: string): BadgeVariant => {
    const f = format.toLowerCase();
    if (f.startsWith('depth') || f.startsWith('stencil')) return 'solidPurple';
    if (f.includes('float')) return 'solidEmerald';
    if (f.includes('uint') || f.includes('sint')) return 'solidAmber';
    if (f.includes('8unorm') || f.includes('8snorm')) return 'solidBlue';
    return 'solidSlate';
};

/**
 * [KO] 인스펙터 전역의 태그·칩·상태 필을 단일 규격으로 렌더링하는 공통 뱃지 컴포넌트입니다.
 * [EN] Shared badge component rendering all inspector tags, chips, and status pills with consistent metrics.
 */
const Badge = ({
                   children,
                   size = 'xs',
                   shape = 'tag',
                   variant = 'neutral',
                   mono = false,
                   uppercase = false,
                   title,
                   onClick,
                   style
               }: BadgeProps) => {
    const mergedStyle: React.CSSProperties = {
        ...BASE_STYLE,
        ...SIZE_STYLES[size],
        ...SHAPE_STYLES[shape],
        ...VARIANT_STYLES[variant],
        ...(mono ? {fontFamily: THEME.monoFontFamily, letterSpacing: '0.03em'} : null),
        ...(uppercase ? {textTransform: 'uppercase'} : null),
        ...(onClick ? {cursor: 'pointer'} : null),
        ...style,
    };

    if (onClick) {
        return (
            <button
                type="button"
                className="rg-btn"
                title={title}
                onClick={onClick}
                style={mergedStyle}
            >
                {children}
            </button>
        );
    }

    return (
        <span title={title} style={mergedStyle}>
            {children}
        </span>
    );
};

export default Badge;
