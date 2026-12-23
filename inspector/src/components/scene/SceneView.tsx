import React, {useCallback, useMemo, useState} from 'react';
import {useInspectorStore} from '../../store';
import Section from '../common/Section';
import {TabBar, TabItem} from '../common/Tabs';
import HierarchyItem from './HierarchyItem';
import SceneInfoView from './SceneInfoView';
import type View3D from "@redgpu/src/display/view/View3D";
import {THEME} from '../common/Theme';
import {filterHierarchyTree} from '../../utils/inspectorWave2Utils';

const NODE_TYPE_FILTERS = ['ALL', 'Mesh', 'Group', 'TextField', 'SpriteSheet'] as const;

interface MutableSceneNode {
    visible?: boolean;
    children?: MutableSceneNode[];
}

const resolveSceneNodeByPath = (
    root: MutableSceneNode | undefined,
    pathIndices: number[]
): MutableSceneNode | null => {
    let current: MutableSceneNode | undefined = root;
    for (let i = 0; i < pathIndices.length; i++) {
        if (!current || !Array.isArray(current.children)) return null;
        current = current.children[pathIndices[i]];
    }
    return current ?? null;
};

/**
 * [KO] Scene의 정보와 계층 구조를 통합하여 표시하는 컴포넌트입니다.
 * [EN] Component that displays integrated Scene information and hierarchy.
 */
const SceneView = () => {
    const hierarchy = useInspectorStore(state => state.hierarchy);
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    useInspectorStore(state => state.lastUpdateTime);
    const viewNames = Object.keys(hierarchy);
    const [activeViewName, setActiveViewName] = useState(viewNames[0] || '');
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('ALL');
    const [, setToggleRevision] = useState(0);

    const effectiveViewName = activeViewName && hierarchy[activeViewName] ? activeViewName : (viewNames[0] || '');
    const activeHierarchy = hierarchy[effectiveViewName];

    // Find the actual View3D instance for the active view name
    const activeViewInstance = redGPUContext
        ? (redGPUContext.viewList as View3D[]).find((v, idx) => {
            const name = v.name || `View ${idx}`;
            return name === effectiveViewName;
        })
        : undefined;

    const filteredHierarchy = useMemo(() => {
        if (!activeHierarchy) return null;
        return filterHierarchyTree(activeHierarchy, searchQuery, typeFilter);
    }, [activeHierarchy, searchQuery, typeFilter]);

    const handleToggleVisibility = useCallback((pathIndices: number[]) => {
        const sceneRoot = activeViewInstance?.scene as unknown as MutableSceneNode | undefined;
        const targetNode = resolveSceneNodeByPath(sceneRoot, pathIndices);
        if (targetNode && typeof targetNode.visible === 'boolean') {
            targetNode.visible = !targetNode.visible;
            setToggleRevision((v) => v + 1);
        }
    }, [activeViewInstance]);

    if (viewNames.length === 0 || !redGPUContext) {
        return <div style={placeholderStyle}>No scene data available.</div>;
    }

    const tabs: TabItem[] = viewNames.map(name => ({id: name, label: name}));
    const isFiltering = searchQuery.trim().length > 0 || typeFilter !== 'ALL';

    return (
        <div style={containerStyle}>
            {viewNames.length > 1 && (
                <div style={tabWrapperStyle}>
                    <TabBar
                        tabs={tabs}
                        activeTab={effectiveViewName}
                        onTabChange={setActiveViewName}
                        isSticky={false}
                        variant="segmented"
                    />
                </div>
            )}
            <div style={contentStyle}>
                {activeViewInstance?.scene && (
                    <SceneInfoView scene={activeViewInstance.scene}/>
                )}

                {activeHierarchy && (
                    <Section title="Scene Tree">
                        <div style={filterBarStyle}>
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search nodes..."
                                aria-label="Search scene nodes"
                                style={searchInputStyle}
                            />
                            <select
                                value={typeFilter}
                                onChange={(e) => setTypeFilter(e.target.value)}
                                aria-label="Filter node type"
                                style={typeSelectStyle}
                            >
                                {NODE_TYPE_FILTERS.map((type) => (
                                    <option key={type} value={type}>{type}</option>
                                ))}
                            </select>
                        </div>
                        {filteredHierarchy ? (
                            <HierarchyItem
                                node={filteredHierarchy}
                                forceExpand={isFiltering}
                                onToggleVisibility={handleToggleVisibility}
                            />
                        ) : (
                            <div style={emptyFilterStyle}>No matching nodes.</div>
                        )}
                    </Section>
                )}
            </div>
        </div>
    );
};

// Styles
const containerStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
};

const tabWrapperStyle: React.CSSProperties = {
    background: 'rgba(255,255,255,0.03)'
};

const contentStyle: React.CSSProperties = {
    padding: '12px',
};

const filterBarStyle: React.CSSProperties = {
    display: 'flex',
    gap: '6px',
    marginBottom: '8px'
};

const searchInputStyle: React.CSSProperties = {
    flex: 1,
    minWidth: 0,
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: '4px',
    color: '#eee',
    padding: '4px 8px',
    fontSize: '11px',
    fontFamily: THEME.fontFamily,
    outline: 'none'
};

const typeSelectStyle: React.CSSProperties = {
    background: '#1a1a1a',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: '4px',
    color: '#ddd',
    padding: '4px 6px',
    fontSize: '11px',
    fontFamily: THEME.fontFamily,
    outline: 'none'
};

const emptyFilterStyle: React.CSSProperties = {
    padding: '10px 4px',
    color: '#666',
    fontSize: '11px',
    fontStyle: 'italic'
};

const placeholderStyle: React.CSSProperties = {
    padding: '20px',
    textAlign: 'center',
    color: '#666',
    fontSize: '12px',
    fontStyle: 'italic'
};

export default SceneView;
