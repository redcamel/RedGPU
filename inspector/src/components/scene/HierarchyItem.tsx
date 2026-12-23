import React, {useState} from 'react';
import {HierarchyNode} from '../../store';
import {THEME} from '../common/Theme';
import ToggleButton from '../common/ToggleButton';

/**
 * [KO] 계층 구조의 개별 항목을 렌더링하는 컴포넌트입니다.
 */
const HierarchyItem = ({
                           node,
                           depth = 0,
                           forceExpand = false,
                           onToggleVisibility
                       }: {
    node: HierarchyNode,
    depth?: number,
    forceExpand?: boolean,
    onToggleVisibility?: (pathIndices: number[]) => void
}) => {
    const [isExpanded, setIsExpanded] = useState(depth < 2);
    const hasChildren = node.children && node.children.length > 0;
    const expanded = forceExpand || isExpanded;
    const canToggleVisibility = depth > 0 && Boolean(onToggleVisibility);

    return (
        <div style={{marginLeft: depth > 0 ? '12px' : '0'}}>
            <div style={{...itemHeaderStyle, opacity: node.visible ? 1 : 0.45}}>
                <ToggleButton
                    isExpanded={expanded}
                    onClick={() => hasChildren && setIsExpanded(!isExpanded)}
                    visible={hasChildren}
                    style={{marginRight: '6px'}}
                />
                <div style={contentStyle}>
                    <span style={nameStyle}>{node.name}</span>
                    <span style={typeStyle}>{node.type}</span>
                </div>
                {canToggleVisibility && (
                    <button
                        type="button"
                        className="rg-btn"
                        onClick={() => onToggleVisibility?.(node.pathIndices)}
                        title={node.visible ? 'Hide node' : 'Show node'}
                        aria-label={`Toggle visibility of ${node.name}`}
                        style={{
                            ...visibilityBtnStyle,
                            color: node.visible ? '#94a3b8' : '#525b68',
                            background: node.visible ? 'transparent' : 'rgba(255, 255, 255, 0.04)'
                        }}
                    >
                        {node.visible ? (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/>
                                <circle cx="12" cy="12" r="3"/>
                            </svg>
                        ) : (
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                                 strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/>
                                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/>
                                <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/>
                                <line x1="2" x2="22" y1="2" y2="22"/>
                            </svg>
                        )}
                    </button>
                )}
            </div>
            {expanded && hasChildren && (
                <div style={childrenContainerStyle}>
                    {node.children.map(child => (
                        <HierarchyItem
                            key={child.id}
                            node={child}
                            depth={depth + 1}
                            forceExpand={forceExpand}
                            onToggleVisibility={onToggleVisibility}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

// Styles
const itemHeaderStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    padding: '4px 0',
    cursor: 'default',
    fontSize: '12px',
    fontFamily: THEME.fontFamily
};

const contentStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'baseline',
    gap: '8px',
    flex: 1,
    minWidth: 0
};

const nameStyle: React.CSSProperties = {
    color: '#eee',
    fontWeight: 'bold',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
};

const typeStyle: React.CSSProperties = {
    color: '#666',
    fontSize: '10px',
    fontStyle: 'italic'
};

const visibilityBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '22px',
    height: '22px',
    border: 'none',
    borderRadius: '4px',
    padding: 0,
    cursor: 'pointer',
    marginLeft: '6px',
    flexShrink: 0,
    outline: 'none',
    transition: 'color 0.15s ease, background-color 0.15s ease'
};

const childrenContainerStyle: React.CSSProperties = {
    borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
    marginLeft: '6px'
};

export default HierarchyItem;
