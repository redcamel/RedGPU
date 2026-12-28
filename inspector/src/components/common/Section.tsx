import React, {memo} from 'react';
import {THEME} from './Theme';
import ToggleButton from "./ToggleButton";

/**
 * [KO] 인스펙터 내의 그룹화된 섹션을 표시하는 컴포넌트입니다.
 * 일반 섹션과 접고 펼칠 수 있는 폴더(아코디언) 섹션을 시각적으로 구분합니다.
 * [EN] Grouped section component with distinct styling for static vs. collapsible folder sections.
 */
const Section = memo(({title, subTitle, children, isExpanded, onToggle}: {
    title: React.ReactNode,
    subTitle?: React.ReactNode,
    children: React.ReactNode,
    isExpanded?: boolean,
    onToggle?: () => void
}) => {
    const isCollapsible = Boolean(onToggle);
    const expanded = !isCollapsible || Boolean(isExpanded);

    if (isCollapsible) {
        return (
            <div style={collapsibleCardStyle}>
                <div
                    className="rg-folder-header"
                    onClick={onToggle}
                    style={{
                        ...collapsibleHeaderStyle,
                        background: expanded ? 'rgba(253, 180, 141, 0.08)' : 'rgba(255, 255, 255, 0.035)',
                        borderLeft: expanded
                            ? `3px solid ${THEME.colors.primary}`
                            : '3px solid rgba(255, 255, 255, 0.22)',
                        borderBottom: expanded ? `1px solid ${THEME.colors.border}` : 'none'
                    }}
                >
                    <div style={titleLeftWrapperStyle}>
                        <ToggleButton isExpanded={expanded}/>
                        <div style={{
                            ...collapsibleTitleStyle,
                            color: expanded ? THEME.colors.value : THEME.colors.secondaryValue
                        }}>
                            {title}
                        </div>
                    </div>
                    {subTitle && <span style={subTitlePillStyle}>{subTitle}</span>}
                </div>
                {expanded && (
                    <div style={collapsibleBodyStyle}>
                        {children}
                    </div>
                )}
            </div>
        );
    }

    return (
        <div style={sectionStyle}>
            <div style={sectionTitleContainerStyle}>
                <div style={titleLeftWrapperStyle}>
                    <div style={sectionTitleStyle}>{title}</div>
                </div>
                {subTitle && <div style={sectionSubTitleStyle}>{subTitle}</div>}
            </div>
            <div style={contentAreaStyle}>
                {children}
            </div>
        </div>
    );
});

const sectionStyle: React.CSSProperties = {
    marginBottom: '12px',
    background: THEME.colors.surfaceCard,
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: '8px',
    padding: '12px'
};

const sectionTitleContainerStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: `1px solid ${THEME.colors.border}`,
    marginBottom: '10px',
    padding: '0 0 8px 0',
    userSelect: 'none',
    gap: '8px'
};

const collapsibleCardStyle: React.CSSProperties = {
    marginBottom: '10px',
    background: THEME.colors.surfaceCard,
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: '8px',
    overflow: 'hidden'
};

const collapsibleHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '9px 12px',
    cursor: 'pointer',
    userSelect: 'none',
    gap: '8px',
    transition: 'background-color 0.15s ease, border-color 0.15s ease'
};

const collapsibleTitleStyle: React.CSSProperties = {
    flex: 1,
    minWidth: 0,
    fontSize: THEME.fontSize.title,
    fontWeight: 600,
    letterSpacing: '0.01em',
    fontFamily: THEME.fontFamily,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
};

const subTitlePillStyle: React.CSSProperties = {
    fontSize: '10.5px',
    color: THEME.colors.label,
    background: 'rgba(255, 255, 255, 0.06)',
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: '999px',
    padding: '2px 7px',
    fontFamily: THEME.monoFontFamily,
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
    flexShrink: 0
};

const collapsibleBodyStyle: React.CSSProperties = {
    padding: '6px 10px 8px 10px'
};

const titleLeftWrapperStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    minWidth: 0,
    flex: 1
};

const sectionTitleStyle: React.CSSProperties = {
    flex: 1,
    minWidth: 0,
    fontSize: THEME.fontSize.title,
    color: THEME.colors.primary,
    fontWeight: 600,
    letterSpacing: '0.01em',
    fontFamily: THEME.fontFamily,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
};

const sectionSubTitleStyle: React.CSSProperties = {
    fontSize: '11px',
    color: THEME.colors.label,
    fontFamily: THEME.monoFontFamily,
    fontWeight: 400,
    marginLeft: '4px',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    flexShrink: 0
};

const contentAreaStyle: React.CSSProperties = {
    padding: '0'
};

export default Section;
