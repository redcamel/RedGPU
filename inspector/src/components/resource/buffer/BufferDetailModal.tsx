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
                            background: isLive ? THEME.colors.successSolid : 'rgba(255,255,255,0.06)',
                            borderColor: isLive ? THEME.colors.successSolidBorder : THEME.colors.borderStrong,
                            color: isLive ? THEME.colors.successSolidText : THEME.colors.label,
                            fontWeight: isLive ? 700 : 600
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
                                    <div style={{
                                        display: 'flex',
                                        gap: '10px',
                                        fontSize: THEME.fontSize.xs,
                                        color: THEME.colors.label
                                    }}>
                                        <span>Loc: <b
                                            style={{color: THEME.colors.value}}>{formatNumber(attr.shaderLocation, 0)}</b></span>
                                        <span>Offset: <b
                                            style={{color: THEME.colors.value}}>{formatNumber(attr.offset, 0)}</b></span>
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
            border: `1px solid ${active ? THEME.colors.primary : THEME.colors.borderStrong}`,
            borderRadius: THEME.radius.sm,
            padding: '3px 8px',
            cursor: 'pointer',
            fontFamily: THEME.fontFamily,
            fontWeight: 600,
            background: active ? THEME.colors.primary : THEME.colors.surfaceElevated,
            color: active ? THEME.colors.surface : THEME.colors.label,
            fontSize: THEME.fontSize.xs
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
        <span style={{...propertyValueStyle, color: highlight ? THEME.colors.primary : THEME.colors.value}}>
            {value}
        </span>
    </div>
);

const headerStyle: React.CSSProperties = {
    padding: '12px 16px',
    borderBottom: `1px solid ${THEME.colors.border}`,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: THEME.colors.surface,
    gap: THEME.spacing.lg
};

const titleStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.title,
    fontWeight: 700,
    color: THEME.colors.primary,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
};

const statusBadgeStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '18px',
    fontSize: THEME.fontSize.xs,
    fontWeight: 600,
    lineHeight: 1,
    letterSpacing: THEME.letterSpacing.wide,
    padding: '0 7px',
    borderRadius: THEME.radius.pill,
    border: '1px solid transparent',
    flexShrink: 0,
    boxSizing: 'border-box'
};

const typeStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.xs,
    color: THEME.colors.mutedValue,
    marginTop: '2px',
    letterSpacing: THEME.letterSpacing.wide
};

const closeButtonStyle: React.CSSProperties = {
    background: 'none',
    border: 'none',
    color: THEME.colors.label,
    fontSize: '20px',
    cursor: 'pointer',
    padding: '0 4px',
    lineHeight: 1
};

const contentStyle: React.CSSProperties = {
    padding: THEME.spacing.xl,
    overflow: 'auto',
    display: 'flex',
    flexDirection: 'column',
    gap: THEME.spacing.lg,
    flex: 1
};

const sectionStyle: React.CSSProperties = {
    background: THEME.colors.surfaceCard,
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: THEME.radius.lg,
    padding: THEME.spacing.lg
};

const sectionTitleStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.xs,
    fontWeight: 700,
    letterSpacing: THEME.letterSpacing.wide,
    color: THEME.colors.label,
    textTransform: 'uppercase',
    marginBottom: THEME.spacing.md
};

const propertyGridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: THEME.spacing.md
};

const propertyItemStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '3px',
    background: THEME.colors.surfaceElevated,
    border: `1px solid ${THEME.colors.border}`,
    padding: '8px 10px',
    borderRadius: THEME.radius.sm
};

const propertyLabelStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.xs,
    color: THEME.colors.mutedValue
};

const propertyValueStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.small,
    fontWeight: 600,
    wordBreak: 'break-all'
};

const structRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    background: THEME.colors.surfaceElevated,
    border: `1px solid ${THEME.colors.border}`,
    padding: '6px 10px',
    borderRadius: THEME.radius.sm
};

const structNameStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.small,
    color: THEME.colors.value,
    fontWeight: 600
};

const dataContainerStyle: React.CSSProperties = {
    maxHeight: '300px',
    overflow: 'auto',
    background: '#0b0e14',
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: THEME.radius.sm,
    padding: THEME.spacing.md
};

const loadingStyle: React.CSSProperties = {
    padding: '20px',
    textAlign: 'center',
    color: THEME.colors.mutedValue,
    fontSize: THEME.fontSize.small
};

export default BufferDetailModal;
