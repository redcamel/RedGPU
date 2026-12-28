import React, {useState} from 'react';
import {useInspectorStore} from '../../../store';
import Section from '../../common/Section';
import Badge, {getTextureFormatBadgeVariant} from '../../common/Badge';
import {formatTextureUsage} from '../../../utils/format';
import formatBytes from '@redgpu/src/utils/formatBytes';
import type View3D from '@redgpu/src/display/view/View3D';
import {THEME} from "../../common/Theme";
import calculateTextureByteSize from "@redgpu/src/utils/texture/calculateTextureByteSize";
import {GBufferEntryInfo, TextureResourceItem} from '../../../types/resourceTypes';
import {getVramWarningLevel} from '../../../utils/inspectorUtils';
import {ResourceSummary} from '../common/ResourceSummary';
import {VramLegend, VramStatusDot} from '../common/VramLegend';
import {
    resourceCardRightMetaStyle,
    resourceCardStyle,
    resourceCardTitleGroupStyle,
    resourceCardTitleStyle,
    resourceCardTopRowStyle,
    resourceGroupStackStyle,
    resourceListContainerStyle,
    resourceMemoryStyle,
    resourceMetaFooterStyle,
    resourceMetaKeyStyle,
    resourceMetaRowStyle,
    resourceMetaValueStyle,
    resourceSpecRowStyle
} from '../common/resourceListStyles';

/**
 * [KO] G-Buffer 리소스 목록을 표시하는 컴포넌트입니다.
 * [EN] Component that displays the list of G-Buffer resources.
 */
const GBufferResourcesView = ({onPreview}: { onPreview: (item: TextureResourceItem, type: string) => void }) => {
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const [expanded, setExpanded] = useState<Record<string, boolean>>({});

    if (!redGPUContext) return null;

    const views = redGPUContext.viewList as View3D[];
    const defaultSingleViewExpanded = views.length === 1;

    const isViewExpanded = (key: string) => {
        if (expanded[key] !== undefined) return expanded[key];
        return defaultSingleViewExpanded;
    };

    const toggleExpanded = (key: string) => {
        setExpanded(prev => ({
            ...prev,
            [key]: !(prev[key] !== undefined ? prev[key] : defaultSingleViewExpanded)
        }));
    };

    const totalMemory = views.reduce((acc, view) => acc + (view.viewRenderTextureManager?.videoMemorySize || 0), 0);

    return (
        <Section title={
            <div style={{display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center'}}>
                <span>G-Buffer Resources</span>
                <span style={{fontSize: '11px', color: THEME.colors.primary}}>{formatBytes(totalMemory)}</span>
            </div>
        }>
            <VramLegend/>
            <div style={resourceGroupStackStyle}>
                {views.map((view, idx) => (
                    <ViewGBufferList
                        key={idx}
                        view={view}
                        isExpanded={isViewExpanded(idx.toString())}
                        onToggle={() => toggleExpanded(idx.toString())}
                        onPreview={onPreview}
                    />
                ))}
            </div>
        </Section>
    );
};

const ViewGBufferList = ({view, isExpanded, onToggle, onPreview}: {
    view: View3D,
    isExpanded: boolean,
    onToggle: () => void,
    onPreview: (item: TextureResourceItem, type: string) => void
}) => {
    const vrm = view.viewRenderTextureManager;
    const gBuffers = vrm.gBuffers;
    const items = Array.from(gBuffers.entries());
    const viewMemory = vrm.videoMemorySize;

    return (
        <div>
            <ResourceSummary
                label={view.name || 'Unnamed View'}
                stats={{count: items.length, videoMemory: viewMemory}}
                isExpanded={isExpanded}
                onToggle={onToggle}
            />
            {isExpanded && (
                <div style={resourceListContainerStyle}>
                    {items.map(([key, info]) => (
                        <GBufferItem
                            key={key}
                            name={key}
                            info={info}
                            onPreview={onPreview}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

const GBufferItem = ({name, info, onPreview}: {
    name: string,
    info: GBufferEntryInfo,
    onPreview: (item: TextureResourceItem, type: string) => void
}) => {
    const gpuTex = info.texture;
    if (!gpuTex) return null;

    const isMSAA = gpuTex.sampleCount > 1;
    const previewTex = (isMSAA && info.resolveTexture) ? info.resolveTexture : gpuTex;

    // Calculate memory for item (including resolve target)
    let itemMemory = calculateTextureByteSize(gpuTex);
    if (info.resolveTexture) {
        itemMemory += calculateTextureByteSize(info.resolveTexture);
    }
    const warnLevel = getVramWarningLevel(itemMemory);
    const usageText = gpuTex.usage !== undefined ? formatTextureUsage(gpuTex.usage) : '';
    const canPreview = !isMSAA || Boolean(info.resolveTexture);

    return (
        <div
            className="rg-resource-card"
            style={{
                ...resourceCardStyle,
                cursor: canPreview ? 'pointer' : 'default'
            }}
            onClick={() => canPreview ? onPreview({
                texture: {gpuTexture: previewTex},
                label: name
            }, 'bitmapTexture') : undefined}
        >
            <div style={resourceCardTopRowStyle}>
                <div style={resourceCardTitleGroupStyle}>
                    <span style={resourceCardTitleStyle} title={name}>{name}</span>
                </div>
                <div style={resourceCardRightMetaStyle}>
                    <VramStatusDot level={warnLevel}/>
                    <span style={resourceMemoryStyle}>{formatBytes(itemMemory)}</span>
                </div>
            </div>

            <div style={resourceSpecRowStyle}>
                <Badge size="sm" shape="tag"
                       variant={getTextureFormatBadgeVariant(gpuTex.format)}>{gpuTex.format}</Badge>
                <Badge size="sm" shape="tag" variant="neutral">{gpuTex.width}×{gpuTex.height}</Badge>
                <Badge size="sm" shape="tag" variant="neutral">Mipmap {gpuTex.mipLevelCount}</Badge>
                <Badge size="sm" shape="tag" variant={isMSAA ? 'accent' : 'neutral'}>
                    {isMSAA ? `Sample ${gpuTex.sampleCount} (MSAA)` : `Sample ${gpuTex.sampleCount}`}
                </Badge>
            </div>

            {(usageText || (isMSAA && !info.resolveTexture)) && (
                <div style={resourceMetaFooterStyle}>
                    {usageText && (
                        <div style={resourceMetaRowStyle}>
                            <span style={resourceMetaKeyStyle}>Usage</span>
                            <span style={resourceMetaValueStyle} title={usageText}>{usageText}</span>
                        </div>
                    )}
                    {isMSAA && !info.resolveTexture && (
                        <div style={msaaWarningStyle}>
                            Multisampled texture without resolve target cannot be previewed.
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

const msaaWarningStyle: React.CSSProperties = {
    fontSize: '10px',
    color: THEME.colors.danger,
    lineHeight: 1.35
};

export default GBufferResourcesView;
