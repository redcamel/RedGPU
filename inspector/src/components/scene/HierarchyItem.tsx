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
                        onClick={() => onToggleVisibility?.(node.pathIndices)}
                        title={node.visible ? 'Hide node' : 'Show node'}
                        aria-label={`Toggle visibility of ${node.name}`}
                        style={{
                            ...visibilityBtnStyle,
                            color: node.visible ? '#a3e635' : '#666',
                            borderColor: node.visible ? 'rgba(163, 230, 53, 0.35)' : 'rgba(255,255,255,0.12)'
                        }}
                    >
                        {node.visible ? 'VIS' : 'HID'}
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
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: '3px',
    fontSize: '9px',
    fontFamily: THEME.fontFamily,
    padding: '1px 5px',
    cursor: 'pointer',
    marginLeft: '6px',
    flexShrink: 0
};

const childrenContainerStyle: React.CSSProperties = {
    borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
    marginLeft: '6px'
};

export default HierarchyItem;
