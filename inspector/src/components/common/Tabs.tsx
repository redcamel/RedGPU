import React from 'react';
import {THEME} from './Theme';

export interface TabItem {
    id: string;
    label: string;
}

export type TabVariant = 'underline' | 'segmented';

/**
 * [KO] 탭 메뉴 바만 렌더링하는 컴포넌트입니다. (1차 Underline / 2차 Segmented Pill 지원)
 * [EN] Component that renders only the tab menu bar (supports primary underline & secondary segmented pill).
 */
export const TabBar: React.FC<{
    tabs: TabItem[],
    activeTab: string,
    onTabChange: (id: string) => void,
    isSticky?: boolean,
    variant?: TabVariant,
    style?: React.CSSProperties
}> = ({tabs, activeTab, onTabChange, isSticky = true, variant = 'underline', style}) => {
    if (variant === 'segmented') {
        return (
            <div style={{
                ...segmentedOuterStyle,
                position: isSticky ? 'sticky' : 'relative',
                top: isSticky ? 0 : 'auto',
                ...style
            }}>
                <div style={segmentedTrackStyle}>
                    {tabs.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <div
                                key={tab.id}
                                className="rg-tab-item"
                                onClick={() => onTabChange(tab.id)}
                                style={{
                                    ...segmentedItemStyle,
                                    color: isActive ? THEME.colors.primary : THEME.colors.label,
                                    backgroundColor: isActive ? THEME.colors.surfaceElevated : 'transparent',
                                    boxShadow: isActive ? '0 1px 3px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(253,180,141,0.22)' : 'none'
                                }}
                            >
                                {tab.label}
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    }

    return (
        <div style={{
            ...tabBarStyle,
            position: isSticky ? 'sticky' : 'relative',
            top: isSticky ? 0 : 'auto',
            ...style
        }}>
            {tabs.map(tab => {
                const isActive = activeTab === tab.id;
                return (
                    <div
                        key={tab.id}
                        className="rg-tab-item"
                        onClick={() => onTabChange(tab.id)}
                        style={{
                            ...tabItemStyle,
                            borderBottom: isActive ? `2px solid ${THEME.colors.primary}` : '2px solid transparent',
                            color: isActive ? THEME.colors.primary : THEME.colors.label,
                            backgroundColor: isActive ? THEME.colors.activeBg : 'transparent'
                        }}
                    >
                        {tab.label}
                    </div>
                );
            })}
        </div>
    );
};

/**
 * [KO] 인스펙터의 탭 메뉴와 컨텐츠 영역을 포함하는 컨테이너 컴포넌트입니다.
 * [EN] Container component that includes the inspector's tab menu and content area.
 */
const Tabs: React.FC<{
    tabs: TabItem[],
    activeTab: string,
    onTabChange: (id: string) => void,
    children: React.ReactNode,
    scrollable?: boolean
}> = ({tabs, activeTab, onTabChange, children, scrollable = true}) => {
    return (
        <div style={{
            ...tabsContainerStyle,
            overflow: scrollable ? 'hidden' : 'visible'
        }}>
            <TabBar tabs={tabs} activeTab={activeTab} onTabChange={onTabChange}/>
            <div style={{
                ...contentAreaStyle,
                overflowY: scrollable ? 'auto' : 'visible'
            }}>
                {children}
            </div>
        </div>
    );
};

const tabsContainerStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    flex: 1,
    minHeight: 0
};

const tabBarStyle: React.CSSProperties = {
    display: 'flex',
    background: THEME.colors.background,
    borderTop: `1px solid ${THEME.colors.border}`,
    borderBottom: `1px solid ${THEME.colors.border}`,
    position: 'sticky',
    top: 0,
    zIndex: 10
};

const tabItemStyle: React.CSSProperties = {
    padding: '8px 6px',
    fontSize: THEME.fontSize.small,
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'color 0.15s ease, background-color 0.15s ease',
    flex: 1,
    textAlign: 'center',
    whiteSpace: 'nowrap',
    fontFamily: THEME.fontFamily
};

const segmentedOuterStyle: React.CSSProperties = {
    padding: '8px 12px',
    background: THEME.colors.surface,
    borderBottom: `1px solid ${THEME.colors.border}`,
    zIndex: 10
};

const segmentedTrackStyle: React.CSSProperties = {
    display: 'flex',
    gap: '3px',
    padding: '3px',
    background: 'rgba(255, 255, 255, 0.04)',
    borderRadius: '6px',
    border: `1px solid ${THEME.colors.border}`
};

const segmentedItemStyle: React.CSSProperties = {
    flex: 1,
    textAlign: 'center',
    padding: '6px 8px',
    fontSize: '11.5px',
    fontWeight: 600,
    borderRadius: '4px',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    fontFamily: THEME.fontFamily,
    transition: 'all 0.15s ease'
};

const contentAreaStyle: React.CSSProperties = {
    flex: 1,
    overflowY: 'auto',
    background: 'transparent'
};

export default Tabs;
