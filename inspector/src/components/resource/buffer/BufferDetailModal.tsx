import React, {useEffect, useMemo, useState} from 'react';
import formatBytes from '@redgpu/src/utils/formatBytes';
import {formatBufferUsage, formatNumber} from '../../../utils/format';
import {useInspectorStore} from '../../../store';
import {readGPUBufferToCPU} from '../../../utils/bufferReadback';
import {BufferResourceItem, InterleavedAttributeInfo} from '../../../types/resourceTypes';
import ModalFrame from '../../common/ModalFrame';
import BufferDataContent, {BufferDataTab} from './BufferDataContent';
import {THEME} from '../../common/Theme';

const getDataObjectType = (data: ArrayBuffer | ArrayBufferView | undefined): string => {
    if (data == null) return 'Unknown';
    return Object.prototype.toString.call(data).slice(8, -1) || 'Unknown';
};

/**
 * [KO] 버퍼 리소스의 상세 정보를 표시하는 모달 컴포넌트입니다.
 */
const BufferDetailModal = ({item, type, onClose}: {
    item: BufferResourceItem,
    type: string,
    onClose: () => void
}) => {
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const [liveData, setLiveData] = useState<ArrayBuffer | null>(null);
    const [isLive, setIsLive] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const buf = item.buffer || item;
    const isRaw = Boolean(item.isRaw);
    const gpuBuffer = buf?.gpuBuffer;

    const availableTabs = useMemo<BufferDataTab[]>(() => {
        if (type === 'indexBuffer') return ['dataViewU32'];
        if (type === 'vertexBuffer') return ['dataViewF32'];
        if (type === 'uniformBuffer' || type === 'storageBuffer' || type === 'gpuBuffer') {
            return ['data'];
        }
        return ['data', 'dataViewF32', 'dataViewU32'];
    }, [type]);

    const [activeTab, setActiveTab] = useState<BufferDataTab>(availableTabs[0]);

    useEffect(() => {
        if (!availableTabs.includes(activeTab)) {
            setActiveTab(availableTabs[0]);
        }
    }, [availableTabs, activeTab]);

    useEffect(() => {
        let isCancelled = false;
        setIsLoading(true);

        const fetchBufferData = async () => {
            if (redGPUContext && gpuBuffer) {
                const canRead = Boolean(gpuBuffer.usage & GPUBufferUsage.COPY_SRC);
                if (canRead) {
                    const data = await readGPUBufferToCPU(redGPUContext.gpuDevice, gpuBuffer);
                    if (isCancelled) return;
                    if (data) {
                        setLiveData(data);
                        setIsLive(true);
                        setIsLoading(false);
                        return;
                    }
                }
            }

            if (isCancelled) return;
            const localData = buf?.data instanceof ArrayBuffer
                ? buf.data
                : (buf?.data?.buffer instanceof ArrayBuffer ? buf.data.buffer : null);
            setLiveData(localData ? localData.slice(0) : null);
            setIsLive(false);
            setIsLoading(false);
        };

        fetchBufferData();
        return () => {
            isCancelled = true;
        };
    }, [redGPUContext, gpuBuffer, buf?.data]);

    const label = isRaw ? item.label : (item.label || buf?.label || buf?.name || 'Unnamed Buffer');
    const uuid = item.uuid;
    const size = isRaw ? (item.size || 0) : (buf?.size || 0);
    const usage = isRaw ? item.usage : buf?.usage;

    const vertexCount = buf?.vertexCount;
    const stride = buf?.stride;
    const triangleCount = buf?.triangleCount;
    const interleavedStruct = buf?.interleavedStruct;
    const dataObjectType = isRaw ? 'GPUBuffer' : getDataObjectType(buf?.data);

    const dataViewF32 = useMemo(() => (liveData ? new Float32Array(liveData) : null), [liveData]);
    const dataViewU32 = useMemo(() => (liveData ? new Uint32Array(liveData) : null), [liveData]);

    return (
        <ModalFrame onClose={onClose} width="760px" maxWidth="92vw" maxHeight="85vh">
            <div style={headerStyle}>
                <div style={{display: 'flex', flexDirection: 'column', minWidth: 0, flex: 1}}>
                    <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
                        <span style={titleStyle}>{label}</span>
                        <div style={{
                            ...statusBadgeStyle,
                            background: isLive ? '#10b981' : '#666'
                        }}>
                            {isLive ? 'LIVE GPU' : 'LOCAL CACHE'}
                        </div>
                    </div>
                    <span style={typeStyle}>{type.toUpperCase()}</span>
                </div>
                <button type="button" style={closeButtonStyle} onClick={onClose}>×</button>
            </div>

            <div style={contentStyle}>
                <div style={sectionStyle}>
                    <div style={sectionTitleStyle}>Properties</div>
                    <div style={propertyGridStyle}>
                        <PropertyItem label="UUID" value={uuid}/>
                        <PropertyItem label="Size" value={formatBytes(size)} highlight/>
                        <PropertyItem label="Data Object" value={dataObjectType}/>
                        <PropertyItem label="Usage" value={usage !== undefined ? formatBufferUsage(usage) : 'N/A'}/>
                        {vertexCount !== undefined && (
                            <PropertyItem label="Vertex Count" value={formatNumber(vertexCount, 0)}/>
                        )}
                        {stride !== undefined && (
                            <PropertyItem label="Stride" value={`${formatNumber(stride, 0)} elements`}/>
                        )}
                        {triangleCount !== undefined && (
                            <PropertyItem label="Triangle Count" value={formatNumber(triangleCount, 0)}/>
                        )}
                    </div>
                </div>

                {type === 'vertexBuffer' && interleavedStruct && (
                    <div style={sectionStyle}>
                        <div style={sectionTitleStyle}>Interleaved Structure</div>
                        <div style={{display: 'flex', flexDirection: 'column', gap: '4px'}}>
                            {interleavedStruct.attributes.map((attr: InterleavedAttributeInfo, i: number) => (
                                <div key={i} style={structRowStyle}>
                                    <span style={structNameStyle}>{attr.attributeName}</span>
                                    <div style={{display: 'flex', gap: '10px', fontSize: '9px', color: '#888'}}>
                                        <span>Loc: <b style={{color: '#eee'}}>{formatNumber(attr.shaderLocation, 0)}</b></span>
                                        <span>Offset: <b
                                            style={{color: '#eee'}}>{formatNumber(attr.offset, 0)}</b></span>
                                        <span>Format: <b style={{color: THEME.colors.primary}}>{attr.format}</b></span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div style={sectionStyle}>
                    <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '8px'
                    }}>
                        <div style={{...sectionTitleStyle, marginBottom: 0}}>Data View</div>
                        {availableTabs.length > 1 && (
                            <div style={{display: 'flex', gap: '4px'}}>
                                {availableTabs.map((tab) => (
                                    <TabButton
                                        key={tab}
                                        label={tab}
                                        active={activeTab === tab}
                                        onClick={() => setActiveTab(tab)}
                                    />
                                ))}
                            </div>
                        )}
                    </div>

                    <div style={dataContainerStyle}>
                        {isLoading ? (
                            <div style={loadingStyle}>Loading buffer data...</div>
                        ) : (
                            <BufferDataContent
                                type={type}
                                tab={activeTab}
                                f32={dataViewF32}
                                u32={dataViewU32}
                                raw={liveData}
                                stride={stride}
                                interleavedStruct={interleavedStruct}
                            />
                        )}
                    </div>
                </div>
            </div>
        </ModalFrame>
    );
};

const TabButton = ({label, active, onClick}: { label: string, active: boolean, onClick: () => void }) => (
    <button
        type="button"
        style={{
            border: '1px solid rgba(255,255,255,0.15)',
            borderRadius: '3px',
            padding: '2px 6px',
            cursor: 'pointer',
            fontFamily: THEME.fontFamily,
            background: active ? THEME.colors.primary : 'transparent',
            color: active ? '#000' : '#888',
            fontSize: '9px'
        }}
        onClick={onClick}
    >
        {label}
    </button>
);

const PropertyItem = ({label, value, highlight}: {
    label: string,
    value: React.ReactNode,
    highlight?: boolean
}) => (
    <div style={propertyItemStyle}>
        <span style={propertyLabelStyle}>{label}</span>
        <span style={{...propertyValueStyle, color: highlight ? THEME.colors.primary : '#eee'}}>
            {value}
        </span>
    </div>
);

const headerStyle: React.CSSProperties = {
    padding: '12px 16px',
    borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    gap: '12px'
};

const titleStyle: React.CSSProperties = {
    fontSize: '13px',
    fontWeight: 'bold',
    color: THEME.colors.primary,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
};

const statusBadgeStyle: React.CSSProperties = {
    fontSize: '8px',
    fontWeight: 'bold',
    color: '#fff',
    padding: '2px 5px',
    borderRadius: '3px',
    flexShrink: 0
};

const typeStyle: React.CSSProperties = {
    fontSize: '10px',
    color: '#888',
    marginTop: '2px'
};

const closeButtonStyle: React.CSSProperties = {
    background: 'none',
    border: 'none',
    color: '#888',
    fontSize: '20px',
    cursor: 'pointer',
    padding: '0 4px',
    lineHeight: 1
};

const contentStyle: React.CSSProperties = {
    padding: '16px',
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    flex: 1
};

const sectionStyle: React.CSSProperties = {
    background: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.06)',
    borderRadius: '6px',
    padding: '10px 12px'
};

const sectionTitleStyle: React.CSSProperties = {
    fontSize: '10px',
    fontWeight: 'bold',
    color: '#888',
    textTransform: 'uppercase',
    marginBottom: '8px'
};

const propertyGridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: '8px'
};

const propertyItemStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    background: 'rgba(0, 0, 0, 0.25)',
    padding: '6px 8px',
    borderRadius: '4px'
};

const propertyLabelStyle: React.CSSProperties = {
    fontSize: '9px',
    color: '#777'
};

const propertyValueStyle: React.CSSProperties = {
    fontSize: '11px',
    fontWeight: 'bold',
    wordBreak: 'break-all'
};

const structRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: 'rgba(0, 0, 0, 0.2)',
    padding: '4px 8px',
    borderRadius: '4px'
};

const structNameStyle: React.CSSProperties = {
    fontSize: '10px',
    color: '#ddd',
    fontWeight: 'bold'
};

const dataContainerStyle: React.CSSProperties = {
    maxHeight: '300px',
    overflow: 'auto',
    background: 'rgba(0, 0, 0, 0.3)',
    borderRadius: '4px',
    padding: '8px'
};

const loadingStyle: React.CSSProperties = {
    padding: '20px',
    textAlign: 'center',
    color: '#888',
    fontSize: '11px'
};

export default BufferDetailModal;
