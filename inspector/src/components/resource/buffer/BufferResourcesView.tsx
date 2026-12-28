import React, {useState} from 'react';
import {useInspectorStore} from '../../../store';
import Section from '../../common/Section';
import Badge from '../../common/Badge';
import formatBytes from '@redgpu/src/utils/formatBytes';
import {formatBufferUsage, formatNumber} from '../../../utils/format';
import {THEME} from '../../common/Theme';
import {getVramWarningLevel, sortByMemoryDesc} from '../../../utils/inspectorUtils';
import {BufferResourceItem} from '../../../types/resourceTypes';
import {
    resourceCardRightMetaStyle,
    resourceCardStyle,
    resourceCardTitleGroupStyle,
    resourceCardTitleLineStyle,
    resourceCardTitleStyle,
    resourceCardTopRowStyle,
    resourceEmptyStyle,
    resourceFilterBarStyle,
    resourceFilterCountStyle,
    resourceListContainerStyle,
    resourceMemoryStyle,
    resourceMetaFooterStyle,
    resourceMetaKeyStyle,
    resourceMetaRowStyle,
    resourceMetaValueStyle,
    resourceSortBtnStyle,
    resourceToggleActiveBtnStyle,
    resourceToggleBtnStyle
} from '../common/resourceListStyles';
import {VramLegend, VramStatusDot} from '../common/VramLegend';

type BufferGroupType = 'uniformBuffer' | 'vertexBuffer' | 'indexBuffer' | 'storageBuffer' | 'gpuBuffer';
type BufferFilterKey = 'all' | BufferGroupType;

interface UnifiedBufferEntry {
    item: BufferResourceItem;
    groupType: BufferGroupType;
    kind: string;
    memBytes: number;
}

const BUFFER_FILTER_META: { key: BufferGroupType; label: string; kind: string }[] = [
    {key: 'uniformBuffer', label: 'Uniform', kind: 'Uniform'},
    {key: 'vertexBuffer', label: 'Vertex', kind: 'Vertex'},
    {key: 'indexBuffer', label: 'Index', kind: 'Index'},
    {key: 'storageBuffer', label: 'Storage', kind: 'Storage'},
    {key: 'gpuBuffer', label: 'Raw GPU', kind: 'Raw'},
];

/**
 * [KO] 버퍼 리소스 목록을 필터 칩 + 통합 VRAM 정렬 리스트로 표시하는 컴포넌트입니다.
 */
const BufferResourcesView = ({onPreview}: { onPreview: (item: BufferResourceItem, type: string) => void }) => {
    const resourceStats = useInspectorStore(state => state.resourceStats);
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const [activeFilter, setActiveFilter] = useState<BufferFilterKey>('all');
    const [sortByVram, setSortByVram] = useState(true);
    const [showUuid, setShowUuid] = useState(false);

    if (!redGPUContext) return null;

    const rm = redGPUContext.resourceManager;
    const totalMemory = (resourceStats.uniformBuffer?.videoMemory || 0) +
        (resourceStats.vertexBuffer?.videoMemory || 0) +
        (resourceStats.indexBuffer?.videoMemory || 0) +
        (resourceStats.storageBuffer?.videoMemory || 0) +
        (resourceStats.gpuBuffer?.videoMemory || 0);

    const allEntries: UnifiedBufferEntry[] = [];
    const countsByGroup: Record<BufferGroupType, number> = {
        uniformBuffer: 0,
        vertexBuffer: 0,
        indexBuffer: 0,
        storageBuffer: 0,
        gpuBuffer: 0,
    };

    const pushGroup = (rawItems: BufferResourceItem[], groupType: BufferGroupType, kind: string) => {
        countsByGroup[groupType] = rawItems.length;
        for (let i = 0; i < rawItems.length; i++) {
            const item = rawItems[i];
            allEntries.push({
                item,
                groupType,
                kind,
                memBytes: item.isRaw ? (item.size || 0) : (item.buffer?.size || 0),
            });
        }
    };

    pushGroup(Array.from(rm.managedUniformBufferState.table.values()) as BufferResourceItem[], 'uniformBuffer', 'Uniform');
    pushGroup(Array.from(rm.managedVertexBufferState.table.values()) as BufferResourceItem[], 'vertexBuffer', 'Vertex');
    pushGroup(Array.from(rm.managedIndexBufferState.table.values()) as BufferResourceItem[], 'indexBuffer', 'Index');
    pushGroup(Array.from(rm.managedStorageBufferState.table.values()) as BufferResourceItem[], 'storageBuffer', 'Storage');

    const gpuBufferMap = rm.resources.get('GPUBuffer') as Map<string, GPUBuffer> | undefined;
    if (gpuBufferMap) {
        const rawItems: BufferResourceItem[] = Array.from(gpuBufferMap.entries()).map(([key, buffer]) => ({
            uuid: key,
            label: buffer.label || key,
            size: buffer.size,
            usage: buffer.usage,
            isRaw: true,
            gpuBuffer: buffer
        }));
        pushGroup(rawItems, 'gpuBuffer', 'Raw');
    }

    const effectiveFilter: BufferFilterKey =
        activeFilter !== 'all' && countsByGroup[activeFilter] === 0 ? 'all' : activeFilter;

    const filteredEntries = effectiveFilter === 'all'
        ? allEntries
        : allEntries.filter((entry) => entry.groupType === effectiveFilter);

    const displayEntries = sortByVram
        ? sortByMemoryDesc(filteredEntries, (entry) => entry.memBytes)
        : filteredEntries;

    return (
        <Section title={
                     <div style={{
                         display: 'flex',
                         justifyContent: 'space-between',
                         width: '100%',
                         alignItems: 'center',
                         gap: '8px'
                     }}>
                <span>Buffer Resources</span>
                         <div style={{display: 'flex', alignItems: 'center', gap: '6px'}}>
                             <button
                                 type="button"
                                 className="rg-btn"
                                 onClick={(e) => {
                                     e.stopPropagation();
                                     setShowUuid((prev) => !prev);
                                 }}
                                 style={showUuid ? resourceToggleActiveBtnStyle : resourceToggleBtnStyle}
                                 title="Toggle UUID display on cards"
                             >
                                 UUID
                             </button>
                             <button
                                 type="button"
                                 className="rg-btn"
                                 onClick={(e) => {
                                     e.stopPropagation();
                                     setSortByVram((prev) => !prev);
                                 }}
                                 style={resourceSortBtnStyle}
                             >
                                 {sortByVram ? 'VRAM ↓' : 'Default'}
                             </button>
                             <span style={{
                                 fontSize: '11px',
                                 color: THEME.colors.primary
                             }}>{formatBytes(totalMemory)}</span>
                         </div>
            </div>
        }>
            <VramLegend/>

            {allEntries.length > 0 && (
                <div style={resourceFilterBarStyle}>
                    <Badge
                        size="md"
                        shape="pill"
                        variant={effectiveFilter === 'all' ? 'accentActive' : 'neutral'}
                        onClick={() => setActiveFilter('all')}
                    >
                        <span>All</span>
                        <span style={resourceFilterCountStyle}>{allEntries.length}</span>
                    </Badge>
                    {BUFFER_FILTER_META.map(({key, label}) => {
                        const count = countsByGroup[key];
                        if (count === 0) return null;
                        const isActive = effectiveFilter === key;
                        return (
                            <Badge
                                key={key}
                                size="md"
                                shape="pill"
                                variant={isActive ? 'accentActive' : 'neutral'}
                                onClick={() => setActiveFilter(key)}
                            >
                                <span>{label}</span>
                                <span style={resourceFilterCountStyle}>{count}</span>
                            </Badge>
                        );
                    })}
                </div>
            )}

            {displayEntries.length === 0 ? (
                <div style={resourceEmptyStyle}>No buffers found.</div>
            ) : (
                <div style={resourceListContainerStyle}>
                    {displayEntries.map((entry, idx) => {
                        const {item, groupType, kind, memBytes} = entry;
                        const warnLevel = getVramWarningLevel(memBytes);
                        const buf = item.isRaw ? undefined : item.buffer;
                        const displayTitle = item.isRaw
                            ? (item.label || item.uuid || 'Raw GPUBuffer')
                            : (item.label || buf?.label || buf?.name || 'Unnamed');
                        const rawUsage = item.isRaw ? item.usage : buf?.usage;
                        const usageText = rawUsage !== undefined ? formatBufferUsage(rawUsage) : '';

                        return (
                            <div
                                key={`${groupType}_${item.uuid ?? idx}`}
                                className="rg-resource-card"
                                style={{
                                    ...resourceCardStyle,
                                    borderLeft: !item.isRaw && groupType === 'uniformBuffer'
                                        ? `3px solid ${THEME.colors.primary}`
                                        : resourceCardStyle.border
                                }}
                                onClick={() => onPreview(item, groupType)}
                            >
                                <div style={resourceCardTopRowStyle}>
                                    <div style={resourceCardTitleGroupStyle}>
                                        <div style={resourceCardTitleLineStyle}>
                                            <Badge size="xs" shape="tag" variant="accent">{kind}</Badge>
                                            <span style={resourceCardTitleStyle}
                                                  title={String(displayTitle)}>{displayTitle}</span>
                                        </div>
                                    </div>
                                    <div style={resourceCardRightMetaStyle}>
                                        <VramStatusDot level={warnLevel}/>
                                        <span style={resourceMemoryStyle}>{formatBytes(memBytes)}</span>
                                        {(groupType === 'vertexBuffer' || groupType === 'indexBuffer') && (
                                            <Badge size="xs" shape="pill"
                                                   variant={(item.useNum || 0) > 0 ? 'success' : 'muted'}>
                                                Use {formatNumber(item.useNum, 0)}
                                            </Badge>
                                        )}
                                    </div>
                                </div>

                                {(showUuid || usageText) && (
                                    <div style={resourceMetaFooterStyle}>
                                        {showUuid && (
                                            <div style={resourceMetaRowStyle}>
                                                <span style={resourceMetaKeyStyle}>UUID</span>
                                                <span style={resourceMetaValueStyle}
                                                      title={item.uuid !== undefined ? String(item.uuid) : undefined}>{item.uuid}</span>
                                            </div>
                                        )}
                                        {usageText && (
                                            <div style={resourceMetaRowStyle}>
                                                <span style={resourceMetaKeyStyle}>Usage</span>
                                                <span style={resourceMetaValueStyle}
                                                      title={usageText}>{usageText}</span>
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </Section>
    );
};

export default BufferResourcesView;
