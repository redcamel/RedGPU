import React, {useState} from 'react';
import {ResourceStatusSummary, useInspectorStore} from '../../../store';
import Section from '../../common/Section';
import formatBytes from '@redgpu/src/utils/formatBytes';
import {formatBufferUsage, formatNumber} from '../../../utils/format';
import type RedGPUContext from '@redgpu/src/context/RedGPUContext';
import {ResourceSummary} from '../common/ResourceSummary';
import {THEME} from "../../common/Theme";
import {getVramWarningLevel, sortByMemoryDesc} from '../../../utils/inspectorUtils';
import {BufferResourceItem} from '../../../types/resourceTypes';
import {
    resourceCardRightMetaStyle,
    resourceCardStyle,
    resourceCardTitleGroupStyle,
    resourceCardTitleStyle,
    resourceCardTopRowStyle,
    resourceEmptyStyle,
    resourceGroupStackStyle,
    resourceListContainerStyle,
    resourceMemoryStyle,
    resourceMetaFooterStyle,
    resourceMetaKeyStyle,
    resourceMetaRowStyle,
    resourceMetaValueStyle,
    resourceSortBtnStyle,
    resourceToggleActiveBtnStyle,
    resourceToggleBtnStyle,
    resourceUseActivePillStyle,
    resourceUsePillStyle
} from '../common/resourceListStyles';
import {VramLegend, VramStatusDot} from '../common/VramLegend';

/**
 * [KO] 버퍼 리소스 목록을 표시하는 컴포넌트입니다.
 */
const BufferResourcesView = ({onPreview}: { onPreview: (item: BufferResourceItem, type: string) => void }) => {
    const resourceStats = useInspectorStore(state => state.resourceStats);
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [sortByVram, setSortByVram] = useState(true);
    const [showUuid, setShowUuid] = useState(false);

    const toggleExpanded = (key: string) => {
        setExpanded(prev => ({...prev, [key]: !prev[key]}));
    };

    if (!redGPUContext) return null;

    const totalMemory = (resourceStats.uniformBuffer?.videoMemory || 0) +
        (resourceStats.vertexBuffer?.videoMemory || 0) +
        (resourceStats.indexBuffer?.videoMemory || 0) +
        (resourceStats.storageBuffer?.videoMemory || 0) +
        (resourceStats.gpuBuffer?.videoMemory || 0);

    const renderBufferSection = (type: string, label: string, stats: ResourceStatusSummary) => (
        <React.Fragment key={type}>
            <ResourceSummary
                label={label}
                stats={stats}
                isExpanded={!!expanded[type]}
                onToggle={() => toggleExpanded(type)}
            />
            {expanded[type] && (
                <BufferDetailList
                    type={type}
                    redGPUContext={redGPUContext}
                    onPreview={onPreview}
                    sortByVram={sortByVram}
                    showUuid={showUuid}
                />
            )}
        </React.Fragment>
    );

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
            <div style={resourceGroupStackStyle}>
                {renderBufferSection('uniformBuffer', 'Uniform Buffers', resourceStats.uniformBuffer)}
                {renderBufferSection('vertexBuffer', 'Vertex Buffers', resourceStats.vertexBuffer)}
                {renderBufferSection('indexBuffer', 'Index Buffers', resourceStats.indexBuffer)}
                {renderBufferSection('storageBuffer', 'Storage Buffers', resourceStats.storageBuffer)}
                {renderBufferSection('gpuBuffer', 'Raw GPU Buffers', resourceStats.gpuBuffer)}
            </div>
        </Section>
    );
};

const BufferDetailList = ({type, redGPUContext, onPreview, sortByVram, showUuid}: {
    type: string,
    redGPUContext: RedGPUContext,
    onPreview: (item: BufferResourceItem, type: string) => void,
    sortByVram: boolean,
    showUuid: boolean
}) => {
    const rm = redGPUContext.resourceManager;
    let items: BufferResourceItem[] = [];

    switch (type) {
        case 'uniformBuffer':
            items = Array.from(rm.managedUniformBufferState.table.values()) as BufferResourceItem[];
            break;
        case 'vertexBuffer':
            items = Array.from(rm.managedVertexBufferState.table.values()) as BufferResourceItem[];
            break;
        case 'indexBuffer':
            items = Array.from(rm.managedIndexBufferState.table.values()) as BufferResourceItem[];
            break;
        case 'storageBuffer':
            items = Array.from(rm.managedStorageBufferState.table.values()) as BufferResourceItem[];
            break;
        case 'gpuBuffer': {
            const gpuBufferMap = rm.resources.get('GPUBuffer') as Map<string, GPUBuffer> | undefined;
            if (gpuBufferMap) {
                items = Array.from(gpuBufferMap.entries()).map(([key, buffer]) => ({
                    uuid: key,
                    label: buffer.label || key,
                    size: buffer.size,
                    usage: buffer.usage,
                    isRaw: true,
                    gpuBuffer: buffer
                }));
            }
            break;
        }
    }

    if (items.length === 0) return <div style={resourceEmptyStyle}>No buffers found.</div>;
    const displayItems = sortByVram
        ? sortByMemoryDesc(items, (entry) => (entry.isRaw ? (entry.size || 0) : (entry.buffer?.size || 0)))
        : items;

    return (
        <div style={resourceListContainerStyle}>
            {displayItems.map((item, idx) => {
                const memBytes = item.isRaw ? (item.size || 0) : (item.buffer?.size || 0);
                const warnLevel = getVramWarningLevel(memBytes);
                const buf = item.isRaw ? undefined : item.buffer;
                const displayTitle = item.isRaw
                    ? (item.label || item.uuid || 'Raw GPUBuffer')
                    : (item.label || buf?.label || buf?.name || 'Unnamed');
                const rawUsage = item.isRaw ? item.usage : buf?.usage;
                const usageText = rawUsage !== undefined ? formatBufferUsage(rawUsage) : '';

                return (
                    <div
                        key={item.uuid || idx}
                        className="rg-resource-card"
                        style={{
                            ...resourceCardStyle,
                            borderLeft: !item.isRaw && type === 'uniformBuffer'
                                ? `3px solid ${THEME.colors.primary}`
                                : resourceCardStyle.border
                        }}
                        onClick={() => onPreview(item, type)}
                    >
                        <div style={resourceCardTopRowStyle}>
                            <div style={resourceCardTitleGroupStyle}>
                                <span style={resourceCardTitleStyle} title={String(displayTitle)}>{displayTitle}</span>
                            </div>
                            <div style={resourceCardRightMetaStyle}>
                                <VramStatusDot level={warnLevel}/>
                                <span style={resourceMemoryStyle}>{formatBytes(memBytes)}</span>
                                {(type === 'vertexBuffer' || type === 'indexBuffer') && (
                                    <span
                                        style={(item.useNum || 0) > 0 ? resourceUseActivePillStyle : resourceUsePillStyle}>
                                        Use {formatNumber(item.useNum, 0)}
                                    </span>
                                )}
                            </div>
                        </div>
                        {(showUuid || usageText) && (
                            <div style={resourceMetaFooterStyle}>
                                {showUuid && (
                                    <div style={resourceMetaRowStyle}>
                                        <span style={resourceMetaKeyStyle}>UUID</span>
                                        <span style={resourceMetaValueStyle} title={item.uuid !== undefined ? String(item.uuid) : undefined}>{item.uuid}</span>
                                    </div>
                                )}
                                {usageText && (
                                    <div style={resourceMetaRowStyle}>
                                        <span style={resourceMetaKeyStyle}>Usage</span>
                                        <span style={resourceMetaValueStyle} title={usageText}>{usageText}</span>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default BufferResourcesView;
