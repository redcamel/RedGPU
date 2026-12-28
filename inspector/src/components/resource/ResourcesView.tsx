import React, {useState} from 'react';
import TexturePreviewModal from './texture/TexturePreviewModal';
import BufferDetailModal from './buffer/BufferDetailModal';
import {TabBar, TabItem} from '../common/Tabs';
import {THEME} from '../common/Theme';
import TextureResourcesView from './texture/TextureResourcesView';
import BufferResourcesView from './buffer/BufferResourcesView';
import GBufferResourcesView from './gbuffer/GBufferResourcesView';
import {BufferResourceItem, ResourcePreviewItem, TextureResourceItem} from '../../types/resourceTypes';

const RESOURCE_SUB_TABS: TabItem[] = [
    {id: 'GBUFFER', label: 'G-Buffer'},
    {id: 'TEXTURES', label: 'Textures'},
    {id: 'BUFFERS', label: 'Buffers'}
];

/**
 * [KO] 엔진에서 관리하는 리소스 현황을 표시하는 메인 컴포넌트입니다.
 * [EN] Main component that displays the status of resources managed by the engine.
 */
const ResourcesView = () => {
    const [activeSubTab, setActiveSubTab] = useState('GBUFFER');
    const [previewData, setPreviewData] = useState<{ item: ResourcePreviewItem, type: string } | null>(null);

    const handlePreview = (item: ResourcePreviewItem, type: string) => {
        setPreviewData({item, type});
    };

    const isTextureType = previewData && [
        'bitmapTexture',
        'textureArray',
        'cubeTexture',
        'hdrTexture',
        'packedTexture'
    ].includes(previewData.type);

    return (
        <div style={{display: 'flex', flexDirection: 'column'}}>
            <div style={stickyHeaderStyle}>
                <TabBar
                    tabs={RESOURCE_SUB_TABS}
                    activeTab={activeSubTab}
                    onTabChange={setActiveSubTab}
                    isSticky={false}
                    variant="segmented"
                />
            </div>

            <div style={{padding: '6px 12px 12px 12px'}}>
                {activeSubTab === 'GBUFFER' && (
                    <GBufferResourcesView onPreview={handlePreview}/>
                )}

                {activeSubTab === 'TEXTURES' && (
                    <TextureResourcesView onPreview={handlePreview}/>
                )}

                {activeSubTab === 'BUFFERS' && (
                    <BufferResourcesView onPreview={handlePreview}/>
                )}
            </div>

            {previewData && isTextureType && (
                <TexturePreviewModal
                    item={previewData.item as TextureResourceItem}
                    onClose={() => setPreviewData(null)}
                />
            )}

            {previewData && !isTextureType && (
                <BufferDetailModal
                    item={previewData.item as BufferResourceItem}
                    type={previewData.type}
                    onClose={() => setPreviewData(null)}
                />
            )}
        </div>
    );
};

const stickyHeaderStyle: React.CSSProperties = {
    position: 'sticky',
    top: 0,
    zIndex: 10,
    background: THEME.colors.background,
};

export default ResourcesView;
