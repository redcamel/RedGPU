import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {HierarchyNode, useInspectorStore, useInspectorStoreApi} from '../../store';
import Section from '../common/Section';
import {TabBar, TabItem} from '../common/Tabs';
import HierarchyItem, {HIERARCHY_ROW_HEIGHT} from './HierarchyItem';
import SceneInfoView from './SceneInfoView';
import SceneLightShadowView from './SceneLightShadowView';
import type View3D from "@redgpu/src/display/view/View3D";
import {THEME} from '../common/Theme';
import {filterHierarchyTree} from '../../utils/inspectorUtils';

const NODE_TYPE_FILTERS = ['ALL', 'Mesh', 'Group', 'TextField', 'SpriteSheet'] as const;
const MIN_TREE_VIEWPORT_HEIGHT = 180;
const BOTTOM_PADDING_PX = 28;
const VIRTUAL_OVERSCAN = 6;

interface MutableSceneNode {
    visible?: boolean;
    children?: MutableSceneNode[];
}

interface FlatHierarchyRow {
    node: HierarchyNode;
    depth: number;
    hasChildren: boolean;
    isExpanded: boolean;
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

const updateHierarchyNodeVisibility = (
    node: HierarchyNode,
    pathIndices: number[],
    nextVisible: boolean,
    depth: number = 0
): HierarchyNode => {
    if (depth === pathIndices.length) {
        return {...node, visible: nextVisible};
    }
    const targetIdx = pathIndices[depth];
    if (!node.children[targetIdx]) return node;
    const nextChildren = node.children.slice();
    nextChildren[targetIdx] = updateHierarchyNodeVisibility(
        node.children[targetIdx],
        pathIndices,
        nextVisible,
        depth + 1
    );
    return {...node, children: nextChildren};
};

const flattenHierarchy = (
    root: HierarchyNode,
    toggledIds: Set<string>,
    forceExpand: boolean
): FlatHierarchyRow[] => {
    const rows: FlatHierarchyRow[] = [];
    const stack: { node: HierarchyNode; depth: number }[] = [{node: root, depth: 0}];

    while (stack.length > 0) {
        const current = stack.pop()!;
        const {node, depth} = current;
        const hasChildren = node.children.length > 0;
        const defaultExpanded = depth < 2;
        const isExpanded = forceExpand
            ? true
            : (toggledIds.has(node.id) ? !defaultExpanded : defaultExpanded);

        rows.push({node, depth, hasChildren, isExpanded});

        if (hasChildren && isExpanded) {
            for (let i = node.children.length - 1; i >= 0; i--) {
                stack.push({node: node.children[i], depth: depth + 1});
            }
        }
    }
    return rows;
};

/**
 * [KO] Scene의 정보와 가상 스크롤 계층 구조를 통합하여 표시하는 컴포넌트입니다.
 * [EN] Component that displays integrated Scene information and a virtualized hierarchy tree.
 */
const SceneView = () => {
    const storeApi = useInspectorStoreApi();
    const hierarchy = useInspectorStore(state => state.hierarchy);
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    useInspectorStore(state => state.lastUpdateTime);

    const viewNames = Object.keys(hierarchy);
    const [activeViewName, setActiveViewName] = useState(viewNames[0] || '');
    const [searchQuery, setSearchQuery] = useState('');
    const [typeFilter, setTypeFilter] = useState<string>('ALL');
    const [toggledIds, setToggledIds] = useState<Set<string>>(() => new Set());
    const [scrollTop, setScrollTop] = useState(0);
    const [maxTreeHeight, setMaxTreeHeight] = useState(320);
    const headerSectionsRef = useRef<HTMLDivElement | null>(null);
    const scrollContainerRef = useRef<HTMLDivElement | null>(null);

    const effectiveViewName = activeViewName && hierarchy[activeViewName] ? activeViewName : (viewNames[0] || '');
    const activeHierarchy = hierarchy[effectiveViewName];
    const hasHierarchy = Boolean(activeHierarchy);
    const isFiltering = searchQuery.trim().length > 0 || typeFilter !== 'ALL';

    useEffect(() => {
        const updateHeight = () => {
            const el = scrollContainerRef.current;
            if (!el) return;
            const top = el.getBoundingClientRect().top;
            const available = Math.max(
                MIN_TREE_VIEWPORT_HEIGHT,
                Math.floor(window.innerHeight - top - BOTTOM_PADDING_PX)
            );
            setMaxTreeHeight((prev) => (prev === available ? prev : available));
        };
        updateHeight();
        window.addEventListener('resize', updateHeight);
        let observer: ResizeObserver | null = null;
        if (typeof ResizeObserver !== 'undefined' && headerSectionsRef.current) {
            observer = new ResizeObserver(updateHeight);
            observer.observe(headerSectionsRef.current);
        }
        return () => {
            window.removeEventListener('resize', updateHeight);
            if (observer) observer.disconnect();
        };
    }, [effectiveViewName, hasHierarchy]);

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

    const flatRows = useMemo(() => {
        if (!filteredHierarchy) return [];
        return flattenHierarchy(filteredHierarchy, toggledIds, isFiltering);
    }, [filteredHierarchy, toggledIds, isFiltering]);

    // 필터/뷰 변경 시 스크롤 위치 초기화
    useEffect(() => {
        setScrollTop(0);
        if (scrollContainerRef.current) {
            scrollContainerRef.current.scrollTop = 0;
        }
    }, [effectiveViewName, searchQuery, typeFilter]);

    const handleToggleExpand = useCallback((nodeId: string) => {
        setToggledIds((prev) => {
            const next = new Set(prev);
            if (next.has(nodeId)) {
                next.delete(nodeId);
            } else {
                next.add(nodeId);
            }
            return next;
        });
    }, []);

    const handleToggleVisibility = useCallback((pathIndices: number[]) => {
        const sceneRoot = activeViewInstance?.scene as unknown as MutableSceneNode | undefined;
        const targetNode = resolveSceneNodeByPath(sceneRoot, pathIndices);
        if (targetNode && typeof targetNode.visible === 'boolean') {
            const nextVisible = !targetNode.visible;
            targetNode.visible = nextVisible;
            const currentHierarchy = storeApi.getState().hierarchy;
            const currentRoot = currentHierarchy[effectiveViewName];
            if (currentRoot) {
                storeApi.getState().setStats({
                    hierarchy: {
                        ...currentHierarchy,
                        [effectiveViewName]: updateHierarchyNodeVisibility(currentRoot, pathIndices, nextVisible)
                    }
                });
            }
        }
    }, [activeViewInstance, effectiveViewName, storeApi]);

    const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
        setScrollTop(e.currentTarget.scrollTop);
    }, []);

    if (viewNames.length === 0 || !redGPUContext) {
        return <div style={placeholderStyle}>No scene data available.</div>;
    }

    const tabs: TabItem[] = viewNames.map(name => ({id: name, label: name}));
    const totalRows = flatRows.length;
    const totalHeight = totalRows * HIERARCHY_ROW_HEIGHT;
    const viewportHeight = Math.min(maxTreeHeight, Math.max(HIERARCHY_ROW_HEIGHT, totalHeight));
    const startIndex = Math.max(0, Math.floor(scrollTop / HIERARCHY_ROW_HEIGHT) - VIRTUAL_OVERSCAN);
    const endIndex = Math.min(
        totalRows,
        Math.ceil((scrollTop + viewportHeight) / HIERARCHY_ROW_HEIGHT) + VIRTUAL_OVERSCAN
    );
    const visibleRows = flatRows.slice(startIndex, endIndex);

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
                    <div ref={headerSectionsRef}>
                        <SceneInfoView scene={activeViewInstance.scene}/>
                        <SceneLightShadowView scene={activeViewInstance.scene}/>
                    </div>
                )}

                {activeHierarchy && (
                    <Section
                        title="Scene Tree"
                        subTitle={`${totalRows.toLocaleString()} Nodes`}
                    >
                        <div style={filterBarStyle}>
                            <input
                                type="text"
                                className="rg-input"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search nodes..."
                                aria-label="Search scene nodes"
                                style={searchInputStyle}
                            />
                            <select
                                className="rg-input"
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
                        {totalRows > 0 ? (
                            <div
                                ref={scrollContainerRef}
                                onScroll={handleScroll}
                                style={{
                                    ...virtualListStyle,
                                    height: `${viewportHeight}px`
                                }}
                            >
                                <div style={{height: `${totalHeight}px`, position: 'relative'}}>
                                    <div
                                        style={{
                                            position: 'absolute',
                                            top: 0,
                                            left: 0,
                                            right: 0,
                                            transform: `translateY(${startIndex * HIERARCHY_ROW_HEIGHT}px)`
                                        }}
                                    >
                                        {visibleRows.map((row) => (
                                            <HierarchyItem
                                                key={row.node.id}
                                                node={row.node}
                                                depth={row.depth}
                                                hasChildren={row.hasChildren}
                                                isExpanded={row.isExpanded}
                                                onToggleExpand={handleToggleExpand}
                                                onToggleVisibility={handleToggleVisibility}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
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
    background: THEME.colors.surfaceElevated,
    border: `1px solid ${THEME.colors.borderStrong}`,
    borderRadius: THEME.radius.sm,
    color: THEME.colors.value,
    padding: '6px 10px',
    fontSize: THEME.fontSize.small,
    fontFamily: THEME.fontFamily,
    outline: 'none'
};

const typeSelectStyle: React.CSSProperties = {
    background: THEME.colors.surfaceElevated,
    border: `1px solid ${THEME.colors.borderStrong}`,
    borderRadius: THEME.radius.sm,
    color: THEME.colors.value,
    padding: '6px 8px',
    fontSize: THEME.fontSize.small,
    fontFamily: THEME.fontFamily,
    outline: 'none'
};

const virtualListStyle: React.CSSProperties = {
    overflowY: 'auto',
    overflowX: 'hidden',
    contain: 'strict'
};

const emptyFilterStyle: React.CSSProperties = {
    padding: '10px 4px',
    color: THEME.colors.mutedValue,
    fontSize: THEME.fontSize.small,
    fontStyle: 'italic'
};

const placeholderStyle: React.CSSProperties = {
    padding: '20px',
    textAlign: 'center',
    color: THEME.colors.mutedValue,
    fontSize: THEME.fontSize.content,
    fontStyle: 'italic'
};

export default SceneView;
