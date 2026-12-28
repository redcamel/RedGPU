import React from 'react';
import {THEME} from '../../common/Theme';

export const resourceSortBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '24px',
    padding: '0 10px',
    background: 'rgba(255, 255, 255, 0.08)',
    border: `1px solid ${THEME.colors.borderStrong}`,
    color: THEME.colors.value,
    fontSize: THEME.fontSize.small,
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: '0.02em',
    fontFamily: THEME.fontFamily,
    borderRadius: '6px',
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.07)',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease, filter 0.15s ease'
};

export const resourceToggleBtnStyle: React.CSSProperties = {
    ...resourceSortBtnStyle,
    color: THEME.colors.label,
    background: 'rgba(255, 255, 255, 0.055)',
    border: '1px solid rgba(255, 255, 255, 0.14)'
};

export const resourceToggleActiveBtnStyle: React.CSSProperties = {
    ...resourceSortBtnStyle,
    color: THEME.colors.primary,
    background: THEME.colors.activeBg,
    border: `1px solid ${THEME.colors.primary}`,
    boxShadow: '0 1px 2px rgba(0, 0, 0, 0.28), inset 0 1px 0 rgba(253, 180, 141, 0.18)'
};

export const resourceGroupStackStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
};

export const resourceListContainerStyle: React.CSSProperties = {
    padding: '6px 0 2px 0',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
};

export const resourceCardStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    background: 'rgba(255, 255, 255, 0.025)',
    padding: '12px 14px',
    borderRadius: '8px',
    border: '1px solid rgba(255, 255, 255, 0.07)',
    cursor: 'pointer',
    transition: 'background-color 0.15s ease, border-color 0.15s ease',
    fontFamily: THEME.fontFamily
};

export const resourceCardTopRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '10px',
    minWidth: 0
};

export const resourceCardTitleGroupStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    minWidth: 0,
    flex: 1
};

export const resourceCardTitleStyle: React.CSSProperties = {
    color: '#f1f5f9',
    fontSize: '12.5px',
    fontWeight: 600,
    lineHeight: 1.3,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
};

export const resourceCardSubtitleStyle: React.CSSProperties = {
    fontSize: '10.5px',
    color: '#7d8590',
    lineHeight: 1.3,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
};

export const resourceCardRightMetaStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    flexShrink: 0,
    paddingTop: '1px'
};

export const resourceUsePillStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '18px',
    fontSize: '10px',
    fontWeight: 600,
    lineHeight: 1,
    color: THEME.colors.mutedValue,
    background: 'rgba(255, 255, 255, 0.05)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    padding: '0 7px',
    borderRadius: '999px',
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
    boxSizing: 'border-box'
};

export const resourceUseActivePillStyle: React.CSSProperties = {
    ...resourceUsePillStyle,
    fontWeight: 700,
    color: THEME.colors.successSolidText,
    background: THEME.colors.successSolid,
    border: `1px solid ${THEME.colors.successSolidBorder}`
};

export const resourceMemoryStyle: React.CSSProperties = {
    color: THEME.colors.primary,
    fontWeight: 700,
    fontSize: '12px',
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums'
};

export const resourceSpecRowStyle: React.CSSProperties = {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: '6px'
};

export const resourceSpecChipStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '20px',
    fontSize: '10.5px',
    color: THEME.colors.secondaryValue,
    background: 'rgba(255, 255, 255, 0.04)',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    padding: '0 8px',
    borderRadius: '5px',
    lineHeight: 1,
    whiteSpace: 'nowrap',
    fontVariantNumeric: 'tabular-nums',
    boxSizing: 'border-box'
};

export const resourceSpecAccentChipStyle: React.CSSProperties = {
    ...resourceSpecChipStyle,
    color: THEME.colors.primary,
    background: 'rgba(253, 180, 141, 0.09)',
    border: '1px solid rgba(253, 180, 141, 0.24)',
    fontWeight: 600
};

export const resourceMetaFooterStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    paddingTop: '8px',
    borderTop: '1px solid rgba(255, 255, 255, 0.055)'
};

export const resourceMetaRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    minWidth: 0,
    fontSize: '10.5px',
    lineHeight: 1.4
};

export const resourceMetaKeyStyle: React.CSSProperties = {
    color: '#64748b',
    fontWeight: 600,
    fontSize: '10px',
    minWidth: '38px',
    flexShrink: 0,
    letterSpacing: '0.02em'
};

export const resourceMetaValueStyle: React.CSSProperties = {
    color: '#94a3b8',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    minWidth: 0,
    flex: 1
};

export const resourceEmptyStyle: React.CSSProperties = {
    padding: '10px 14px',
    fontSize: '11px',
    color: THEME.colors.mutedValue,
    fontStyle: 'italic'
};
