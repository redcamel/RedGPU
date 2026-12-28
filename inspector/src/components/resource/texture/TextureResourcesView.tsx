import React, {useState} from 'react';
import {ResourceStatusSummary, useInspectorStore} from '../../../store';
import Section from '../../common/Section';
import formatBytes from '@redgpu/src/utils/formatBytes';
import {formatNumber, formatTextureUsage} from '../../../utils/format';
import type RedGPUContext from '@redgpu/src/context/RedGPUContext';
import {ResourceSummary} from '../common/ResourceSummary';
import {getVramWarningLevel, sortByMemoryDesc} from '../../../utils/inspectorUtils';
import {TextureResourceItem} from '../../../types/resourceTypes';
import {
    resourceCardRightMetaStyle,
    resourceCardStyle,
    resourceCardSubtitleStyle,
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
    resourceSpecAccentChipStyle,
    resourceSpecChipStyle,
    resourceSpecRowStyle,
    resourceToggleActiveBtnStyle,
    resourceToggleBtnStyle,
    resourceUseActivePillStyle,
    resourceUsePillStyle
} from '../common/resourceListStyles';
import {VramLegend, VramStatusDot} from '../common/VramLegend';
import {THEME} from '../../common/Theme';

/**
 * [KO] 텍스처 리소스 목록을 표시하는 컴포넌트입니다.
 */
const TextureResourcesView = ({onPreview}: { onPreview: (item: TextureResourceItem, type: string) => void }) => {
    const resourceStats = useInspectorStore(state => state.resourceStats);
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});
    const [sortByVram, setSortByVram] = useState(true);
    const [showUuid, setShowUuid] = useState(false);

    const toggleExpanded = (key: string) => {
        setExpanded(prev => ({...prev, [key]: !prev[key]}));
    };

    if (!redGPUContext) return null;

    const totalMemory = (resourceStats.bitmapTexture?.videoMemory || 0) +
        (resourceStats.textureArray?.videoMemory || 0) +
        (resourceStats.cubeTexture?.videoMemory || 0) +
        (resourceStats.hdrTexture?.videoMemory || 0);

    const renderTextureSection = (type: string, label: string, stats: ResourceStatusSummary) => (
        <React.Fragment key={type}>
            <ResourceSummary
                label={label}
                stats={stats}
                isExpanded={!!expanded[type]}
                onToggle={() => toggleExpanded(type)}
            />
            {expanded[type] && (
                <TextureDetailList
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
                <span>Texture Resources</span>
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
                {renderTextureSection('bitmapTexture', 'Bitmap Textures', resourceStats.bitmapTexture)}
                {renderTextureSection('textureArray', 'Texture Arrays', resourceStats.textureArray)}
                {renderTextureSection('cubeTexture', 'Cube Textures', resourceStats.cubeTexture)}
                {renderTextureSection('hdrTexture', 'HDR Textures', resourceStats.hdrTexture)}
            </div>
        </Section>
    );
};

const TextureDetailList = ({type, redGPUContext, onPreview, sortByVram, showUuid}: {
    type: string,
    redGPUContext: RedGPUContext,
    onPreview: (item: TextureResourceItem, type: string) => void,
    sortByVram: boolean,
    showUuid: boolean
}) => {
    const rm = redGPUContext.resourceManager;
    let items: TextureResourceItem[] = [];

    switch (type) {
        case 'bitmapTexture':
            items = Array.from(rm.managedBitmapTextureState.table.values()) as TextureResourceItem[];
            break;
        case 'textureArray':
            items = Array.from(rm.managedTextureArrayState.table.values()) as TextureResourceItem[];
            break;
        case 'cubeTexture':
            items = Array.from(rm.managedCubeTextureState.table.values()) as TextureResourceItem[];
            break;
        case 'hdrTexture':
            items = Array.from(rm.managedHDRTextureState.table.values()) as TextureResourceItem[];
            break;
    }

    if (items.length === 0) return <div style={resourceEmptyStyle}>No textures found.</div>;
    const displayItems = sortByVram
        ? sortByMemoryDesc(items, (entry) => entry.texture?.videoMemorySize || 0)
        : items;

    return (
        <div style={resourceListContainerStyle}>
            {displayItems.map((item, idx) => {
                const tex = item.texture;
                const memBytes = tex?.videoMemorySize || 0;
                const warnLevel = getVramWarningLevel(memBytes);
                const gpuTex = tex?.gpuTexture;
                const isBlob = (item.src && item.src.startsWith('blob:')) || (item.srcList && item.srcList[0]?.startsWith('blob:'));
                const fileName = isBlob ? 'BLOB' : (item.src ? item.src.split('/').pop() : (item.srcList?.[0]?.split('/').pop() || null));
                const originalPath = item.src || (item.srcList?.[0] ? item.srcList[0] + '...' : item.cacheKey);
                const displayTitle = fileName || originalPath || 'Unnamed Texture';
                const usageText = gpuTex?.usage !== undefined ? formatTextureUsage(gpuTex.usage) : '';

                return (
                    <div
                        key={item.uuid || idx}
                        className="rg-resource-card"
                        style={resourceCardStyle}
                        onClick={() => onPreview(item, type)}
                    >
                        <div style={resourceCardTopRowStyle}>
                            <div style={resourceCardTitleGroupStyle}>
                                <span style={resourceCardTitleStyle} title={displayTitle}>{displayTitle}</span>
                                {originalPath && originalPath !== displayTitle && (
                                    <span style={resourceCardSubtitleStyle} title={originalPath}>{originalPath}</span>
                                )}
                            </div>
                            <div style={resourceCardRightMetaStyle}>
                                <VramStatusDot level={warnLevel}/>
                                <span style={resourceMemoryStyle}>{formatBytes(memBytes)}</span>
                                <span
                                    style={(item.useNum || 0) > 0 ? resourceUseActivePillStyle : resourceUsePillStyle}>
                                    Use {formatNumber(item.useNum, 0)}
                                </span>
                            </div>
                        </div>

                        {gpuTex && (
                            <div style={resourceSpecRowStyle}>
                                <span style={resourceSpecAccentChipStyle}>{gpuTex.format}</span>
                                <span style={resourceSpecChipStyle}>
                                    {formatNumber(gpuTex.width, 0)}×{formatNumber(gpuTex.height, 0)}
                                </span>
                                <span style={resourceSpecChipStyle}>{gpuTex.dimension}</span>
                                <span
                                    style={resourceSpecChipStyle}>Mipmap {formatNumber(gpuTex.mipLevelCount, 0)}</span>
                                {gpuTex.depthOrArrayLayers > 1 && (
                                    <span
                                        style={resourceSpecChipStyle}>Layers {formatNumber(gpuTex.depthOrArrayLayers, 0)}</span>
                                )}
                                <span
                                    style={gpuTex.sampleCount > 1 ? resourceSpecAccentChipStyle : resourceSpecChipStyle}>
                                    {gpuTex.sampleCount > 1 ? `Sample ${gpuTex.sampleCount} (MSAA)` : `Sample ${gpuTex.sampleCount}`}
                                </span>
                            </div>
                        )}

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

export default TextureResourcesView;
