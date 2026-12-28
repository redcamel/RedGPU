import React, {useState} from 'react';
import {useInspectorStore} from '../../../store';
import Section from '../../common/Section';
import Badge, {getResourceKindBadgeVariant} from '../../common/Badge';
import formatBytes from '@redgpu/src/utils/formatBytes';
import calculateTextureByteSize from '@redgpu/src/utils/texture/calculateTextureByteSize';
import {formatNumber, formatTextureUsage} from '../../../utils/format';
import {
    getVramWarningLevel,
    resolveTextureKind,
    sortByMemoryDesc,
    TextureGroupType
} from '../../../utils/inspectorUtils';
import {TextureResourceItem} from '../../../types/resourceTypes';
import {
    resourceCardRightMetaStyle,
    resourceCardStyle,
    resourceCardSubtitleStyle,
    resourceCardTitleGroupStyle,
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
    resourceSpecRowStyle,
    resourceToggleActiveBtnStyle,
    resourceToggleBtnStyle
} from '../common/resourceListStyles';
import {VramLegend, VramStatusDot} from '../common/VramLegend';
import {THEME} from '../../common/Theme';

type TextureFilterKey = 'all' | TextureGroupType;

interface UnifiedTextureEntry {
    item: TextureResourceItem;
    groupType: TextureGroupType;
    kind: string;
    memBytes: number;
}

const TEXTURE_FILTER_META: { key: TextureGroupType; label: string }[] = [
    {key: 'bitmapTexture', label: '2D'},
    {key: 'textureArray', label: 'Array'},
    {key: 'cubeTexture', label: 'Cube'},
    {key: 'hdrTexture', label: 'HDR'},
    {key: 'packedTexture', label: 'Packed'},
];

/**
 * [KO] 텍스처 리소스 목록을 필터 칩 + 통합 VRAM 정렬 리스트로 표시하는 컴포넌트입니다.
 */
const TextureResourcesView = ({onPreview}: { onPreview: (item: TextureResourceItem, type: string) => void }) => {
    const resourceStats = useInspectorStore(state => state.resourceStats);
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const [activeFilter, setActiveFilter] = useState<TextureFilterKey>('all');
    const [sortByVram, setSortByVram] = useState(true);
    const [showUuid, setShowUuid] = useState(false);

    if (!redGPUContext) return null;

    const rm = redGPUContext.resourceManager;
    const totalMemory = (resourceStats.bitmapTexture?.videoMemory || 0) +
        (resourceStats.textureArray?.videoMemory || 0) +
        (resourceStats.cubeTexture?.videoMemory || 0) +
        (resourceStats.hdrTexture?.videoMemory || 0) +
        (resourceStats.packedTexture?.videoMemory || 0);

    const allEntries: UnifiedTextureEntry[] = [];
    const countsByGroup: Record<TextureGroupType, number> = {
        bitmapTexture: 0,
        textureArray: 0,
        cubeTexture: 0,
        hdrTexture: 0,
        packedTexture: 0,
    };

    const pushGroup = (rawItems: TextureResourceItem[], groupType: TextureGroupType) => {
        countsByGroup[groupType] = rawItems.length;
        for (let i = 0; i < rawItems.length; i++) {
            const item = rawItems[i];
            allEntries.push({
                item,
                groupType,
                kind: resolveTextureKind(item.texture, groupType),
                memBytes: item.texture?.videoMemorySize || 0,
            });
        }
    };

    pushGroup(Array.from(rm.managedBitmapTextureState.table.values()) as TextureResourceItem[], 'bitmapTexture');
    pushGroup(Array.from(rm.managedTextureArrayState.table.values()) as TextureResourceItem[], 'textureArray');
    pushGroup(Array.from(rm.managedCubeTextureState.table.values()) as TextureResourceItem[], 'cubeTexture');
    pushGroup(Array.from(rm.managedHDRTextureState.table.values()) as TextureResourceItem[], 'hdrTexture');

    try {
        const packedItems: TextureResourceItem[] = Array.from(rm.packedTextureManager.cacheMap.values()).map((entry) => ({
            uuid: entry.uuid,
            label: entry.gpuTexture?.label || 'PackedTexture',
            cacheKey: entry.mappingKey,
            useNum: entry.useNum,
            texture: {
                gpuTexture: entry.gpuTexture,
                videoMemorySize: entry.gpuTexture ? calculateTextureByteSize(entry.gpuTexture) : 0
            }
        }));
        pushGroup(packedItems, 'packedTexture');
    } catch {
    }

    const effectiveFilter: TextureFilterKey =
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
                    {TEXTURE_FILTER_META.map(({key, label}) => {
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
                <div style={resourceEmptyStyle}>No textures found.</div>
            ) : (
                <div style={resourceListContainerStyle}>
                    {displayEntries.map((entry, idx) => {
                        const {item, groupType, kind, memBytes} = entry;
                        const tex = item.texture;
                        const warnLevel = getVramWarningLevel(memBytes);
                        const gpuTex = tex?.gpuTexture;
                        const isBlob = (item.src && item.src.startsWith('blob:')) || (item.srcList && item.srcList[0]?.startsWith('blob:'));
                        const fileName = isBlob ? 'BLOB' : (item.src ? item.src.split('/').pop() : (item.srcList?.[0]?.split('/').pop() || null));
                        const originalPath = item.src || (item.srcList?.[0] ? item.srcList[0] + '...' : item.cacheKey);
                        const displayTitle = fileName || (item.label !== undefined ? String(item.label) : null) || originalPath || 'Unnamed Texture';
                        const usageText = gpuTex?.usage !== undefined ? formatTextureUsage(gpuTex.usage) : '';

                        return (
                            <div
                                key={`${groupType}_${item.uuid ?? idx}`}
                                className="rg-resource-card"
                                style={resourceCardStyle}
                                onClick={() => onPreview(item, groupType)}
                            >
                                <div style={resourceCardTopRowStyle}>
                                    <div style={resourceCardTitleGroupStyle}>
                                        <span style={resourceCardTitleStyle}
                                              title={displayTitle}>{displayTitle}</span>
                                        {originalPath && originalPath !== displayTitle && (
                                            <span style={resourceCardSubtitleStyle}
                                                  title={originalPath}>{originalPath}</span>
                                        )}
                                    </div>
                                    <div style={resourceCardRightMetaStyle}>
                                        <VramStatusDot level={warnLevel}/>
                                        <span style={resourceMemoryStyle}>{formatBytes(memBytes)}</span>
                                        <Badge size="xs" shape="pill"
                                               variant={(item.useNum || 0) > 0 ? 'success' : 'muted'}>
                                            Use {formatNumber(item.useNum, 0)}
                                        </Badge>
                                    </div>
                                </div>

                                <div style={resourceSpecRowStyle}>
                                    <Badge size="sm" shape="tag"
                                           variant={getResourceKindBadgeVariant(kind)}>{kind}</Badge>
                                    {gpuTex && (
                                        <>
                                            <Badge size="sm" shape="tag" variant="neutral">{gpuTex.format}</Badge>
                                            <Badge size="sm" shape="tag" variant="neutral">
                                                {formatNumber(gpuTex.width, 0)}×{formatNumber(gpuTex.height, 0)}
                                            </Badge>
                                            <Badge size="sm" shape="tag" variant="neutral">{gpuTex.dimension}</Badge>
                                            <Badge size="sm" shape="tag"
                                                   variant="neutral">Mipmap {formatNumber(gpuTex.mipLevelCount, 0)}</Badge>
                                            {gpuTex.depthOrArrayLayers > 1 && (
                                                <Badge size="sm" shape="tag"
                                                       variant="neutral">Layers {formatNumber(gpuTex.depthOrArrayLayers, 0)}</Badge>
                                            )}
                                            <Badge size="sm" shape="tag"
                                                   variant={gpuTex.sampleCount > 1 ? 'accent' : 'neutral'}>
                                                {gpuTex.sampleCount > 1 ? `Sample ${gpuTex.sampleCount} (MSAA)` : `Sample ${gpuTex.sampleCount}`}
                                            </Badge>
                                        </>
                                    )}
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

export default TextureResourcesView;
