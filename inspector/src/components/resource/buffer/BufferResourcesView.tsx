import React, {useState} from 'react';
import {ResourceStatusSummary, useInspectorStore} from '../../../store';
import Section from '../../common/Section';
import formatBytes from '@redgpu/src/utils/formatBytes';
import {formatBufferUsage, formatNumber} from '../../../utils/format';
import type RedGPUContext from '@redgpu/src/context/RedGPUContext';
import {ResourceSummary} from '../common/ResourceSummary';
import {THEME} from "../../common/Theme";
import {getVramWarningLevel, sortByMemoryDesc} from '../../../utils/inspectorWave2Utils';

/**
 * [KO] 버퍼 리소스 목록을 표시하는 컴포넌트입니다.
 */
const BufferResourcesView = ({onPreview}: { onPreview: (item: any, type: string) => void }) => {
    const resourceStats = useInspectorStore(state => state.resourceStats);
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [sortByVram, setSortByVram] = useState(true);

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
                                 onClick={(e) => {
                                     e.stopPropagation();
                                     setSortByVram((prev) => !prev);
                                 }}
                                 style={sortBtnStyle}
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
            {renderBufferSection('uniformBuffer', 'Uniform Buffers', resourceStats.uniformBuffer)}
            {renderBufferSection('vertexBuffer', 'Vertex Buffers', resourceStats.vertexBuffer)}
            {renderBufferSection('indexBuffer', 'Index Buffers', resourceStats.indexBuffer)}
            {renderBufferSection('storageBuffer', 'Storage Buffers', resourceStats.storageBuffer)}
            {renderBufferSection('gpuBuffer', 'Raw GPU Buffers', resourceStats.gpuBuffer)}
        </Section>
    );
};

const BufferDetailList = ({type, redGPUContext, onPreview, sortByVram}: {
    type: string,
    redGPUContext: RedGPUContext,
    onPreview: (item: any, type: string) => void,
    sortByVram: boolean
}) => {
    const rm = redGPUContext.resourceManager;
    let items: any[] = [];

    switch (type) {
        case 'uniformBuffer':
            items = Array.from(rm.managedUniformBufferState.table.values());
            break;
        case 'vertexBuffer':
            items = Array.from(rm.managedVertexBufferState.table.values());
            break;
        case 'indexBuffer':
            items = Array.from(rm.managedIndexBufferState.table.values());
            break;
        case 'storageBuffer':
            items = Array.from(rm.managedStorageBufferState.table.values());
            break;
        case 'gpuBuffer': {
            const gpuBufferMap = rm.resources.get('GPUBuffer') as Map<string, GPUBuffer>;
            if (gpuBufferMap) {
                items = Array.from(gpuBufferMap.entries()).map(([key, buffer]) => ({
                    uuid: key,
                    label: buffer.label || key,
                    size: buffer.size,
                    usage: (buffer as any).usage,
                    isRaw: true,
                    gpuBuffer: buffer // Pass the instance for readback
                }));
            }
            break;
        }
    }

    if (items.length === 0) return <div style={noItemStyle}>No buffers found.</div>;
    const displayItems = sortByVram
        ? sortByMemoryDesc(items, (entry) => (entry.isRaw ? (entry.size || 0) : (entry.buffer?.size || 0)))
        : items;

    return (
        <div style={detailListStyle}>
            {displayItems.map((item, idx) => {
                const memBytes = item.isRaw ? (item.size || 0) : (item.buffer?.size || 0);
                const warnLevel = getVramWarningLevel(memBytes);
                if (item.isRaw) {
                    return (
                        <div
                            key={item.uuid || idx}
                            style={detailItemStyle}
                            onClick={() => onPreview(item, type)}
                        >
                            <div style={detailHeaderStyle}>
                                <div style={detailLeftContainerStyle}>
                                    <span style={detailNameStyle}>{item.label}</span>
                                    <div style={detailInfoStyle}>
                                        <span>UUID: {item.uuid}</span>
                                    </div>
                                    {item.usage !== undefined && (
                                        <div style={{...detailInfoStyle, marginTop: '2px', opacity: 0.7}}>
                                            <span>Usage: <b style={{color: '#eee'}}>{formatBufferUsage(item.usage)}</b></span>
                                        </div>
                                    )}
                                </div>
                                <div style={detailRightContainerStyle}>
                                    <div style={{display: 'flex', gap: '4px', alignItems: 'center'}}>
                                        {warnLevel !== 'normal' && (
                                            <span style={{
                                                ...vramWarnBadgeStyle,
                                                background: warnLevel === 'critical' ? '#ef4444' : '#f59e0b'
                                            }}>
                                                {warnLevel === 'critical' ? 'HIGH' : 'WARN'}
                                            </span>
                                        )}
                                        <span style={detailMemoryStyle}>{formatBytes(memBytes)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                } else {
                    const buf = item.buffer;
                    return (
                        <div
                            key={item.uuid || idx}
                            style={{
                                ...detailItemStyle,
                                borderLeft: type === 'uniformBuffer' ? `2px solid ${THEME.colors.primary}` : 'none',
                                cursor: 'pointer'
                            }}
                            onClick={() => onPreview(item, type)}
                        >
                            <div style={detailHeaderStyle}>
                                <div style={detailLeftContainerStyle}>
                                    <span
                                        style={detailNameStyle}>{item.label || buf?.label || buf?.name || 'Unnamed'}</span>
                                    <div style={detailInfoStyle}>
                                        <span>UUID: {item.uuid}</span>
                                    </div>
                                    {buf?.usage !== undefined && (
                                        <div style={{...detailInfoStyle, marginTop: '2px', opacity: 0.7}}>
                                            <span>Usage: <b
                                                style={{color: '#eee'}}>{formatBufferUsage(buf.usage)}</b></span>
                                        </div>
                                    )}
                                </div>
                                <div style={detailRightContainerStyle}>
                                    <div style={{
                                        display: 'flex',
                                        gap: '4px',
                                        alignItems: 'center',
                                        marginBottom: '2px'
                                    }}>
                                        {warnLevel !== 'normal' && (
                                            <span style={{
                                                ...vramWarnBadgeStyle,
                                                background: warnLevel === 'critical' ? '#ef4444' : '#f59e0b'
                                            }}>
                                                {warnLevel === 'critical' ? 'HIGH' : 'WARN'}
                                            </span>
                                        )}
                                        <span style={useNumStyle}>Use: {formatNumber(item.useNum, 0)}</span>
                                        <span style={detailMemoryStyle}>{formatBytes(memBytes)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                }
            })}
        </div>
    );
};

// Styles (unified with G-Buffer Resources)
const sortBtnStyle: React.CSSProperties = {
    background: 'rgba(255,255,255,0.08)',
    border: '1px solid rgba(255,255,255,0.18)',
    color: '#ddd',
    fontSize: '9px',
    fontFamily: 'monospace',
    padding: '1px 5px',
    borderRadius: '3px',
    cursor: 'pointer'
};

const vramWarnBadgeStyle: React.CSSProperties = {
    color: '#000',
    fontSize: '8px',
    fontWeight: 'bold',
    padding: '1px 4px',
    borderRadius: '3px',
    lineHeight: '1.2'
};

const detailListStyle: React.CSSProperties = {
    padding: '4px 0 4px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    borderLeft: '1px solid #333',
    marginLeft: '6px',
    marginBottom: '8px'
};

const detailItemStyle: React.CSSProperties = {
    fontSize: '11px',
    color: '#888',
    background: '#1a1a1a',
    padding: '8px 12px',
    borderRadius: '2px',
    lineHeight: '1.4',
    borderBottom: '1px solid #222',
};

const detailHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: '8px'
};

const detailLeftContainerStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    flex: 1,
    minWidth: 0
};

const detailNameStyle: React.CSSProperties = {
    color: '#ddd',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    fontWeight: '600',
    fontSize: '12px',
    marginBottom: '2px'
};

const detailInfoStyle: React.CSSProperties = {
    display: 'flex', gap: '12px', opacity: 0.6, fontSize: '9px'
};

const detailRightContainerStyle: React.CSSProperties = {
    display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px', minWidth: '90px', flexShrink: 0
};

const detailMemoryStyle: React.CSSProperties = {
    color: THEME.colors.primary, fontWeight: 'bold', whiteSpace: 'nowrap', fontSize: '12px'
};

const useNumStyle: React.CSSProperties = {
    fontSize: '10px',
    opacity: 0.8,
    color: THEME.colors.primary,
    background: 'rgba(255,255,255,0.1)',
    padding: '2px 6px',
    borderRadius: '3px',
    whiteSpace: 'nowrap',
    fontWeight: 'bold'
};

const noItemStyle: React.CSSProperties = {
    padding: '8px 16px', fontSize: '10px', color: '#666', fontStyle: 'italic'
};

export default BufferResourcesView;
