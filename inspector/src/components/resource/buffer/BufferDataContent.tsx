import React from 'react';
import {formatNumber} from '../../../utils/format';
import {InterleavedStructInfo} from '../../../types/resourceTypes';
import {THEME} from '../../common/Theme';

export type BufferDataTab = 'dataViewF32' | 'dataViewU32' | 'data';

interface BufferDataContentProps {
    type: string;
    tab: BufferDataTab;
    f32: Float32Array | null;
    u32: Uint32Array | null;
    raw: ArrayBuffer | null;
    stride?: number;
    interleavedStruct?: InterleavedStructInfo;
}

const ELEMENT_DISPLAY_LIMIT = 300;
const WORD_DISPLAY_LIMIT = 100;

/**
 * [KO] 버퍼의 Float32 / Uint32 / Raw 워드 데이터를 렌더링하는 뷰어 컴포넌트입니다.
 * [EN] Viewer component rendering Float32 / Uint32 / Raw word views of buffer contents.
 */
const BufferDataContent = ({
                               type,
                               tab,
                               f32,
                               u32,
                               raw,
                               stride,
                               interleavedStruct
                           }: BufferDataContentProps) => {
    if (tab === 'dataViewF32') {
        if (!f32) return <div style={noDataStyle}>dataViewF32 not available</div>;
        const items = Array.from(f32.subarray(0, ELEMENT_DISPLAY_LIMIT));

        if (type === 'vertexBuffer' && stride) {
            const attrInfo = interleavedStruct
                ? interleavedStruct.attributes.map((attr, idx, arr) => {
                    const nextOffset = arr[idx + 1] ? arr[idx + 1].offset : interleavedStruct.arrayStride;
                    return {
                        name: attr.attributeName.replace('vertex', ''),
                        count: (nextOffset - attr.offset) / 4,
                        offset: attr.offset / 4
                    };
                })
                : null;

            const groups: number[][] = [];
            for (let i = 0; i < items.length; i += stride) {
                groups.push(items.slice(i, i + stride));
            }

            return (
                <div style={{display: 'flex', flexDirection: 'column', gap: '6px', width: '100%', overflowX: 'hidden'}}>
                    <div style={{display: 'grid', gridTemplateColumns: '1fr', gap: '2px', width: '100%'}}>
                        {groups.map((group, groupIdx) => (
                            <div key={groupIdx} style={{
                                ...triangleGroupStyle,
                                background: groupIdx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.07)',
                                marginBottom: 0,
                                padding: '6px 8px',
                                alignItems: 'flex-start'
                            }}>
                                <div style={{
                                    ...triangleLabelStyle,
                                    color: '#10b981',
                                    minWidth: '35px',
                                    marginTop: '14px'
                                }}>V{formatNumber(groupIdx, 0)}</div>
                                <div style={{display: 'flex', gap: '12px', flex: 1, flexWrap: 'wrap'}}>
                                    {attrInfo ? attrInfo.map((info) => (
                                        <div key={info.name} style={attrBlockStyle}>
                                            <div style={attrBlockLabelStyle}>{info.name}</div>
                                            <div style={{display: 'flex', gap: '6px'}}>
                                                {group.slice(info.offset, info.offset + info.count).map((v, i) => (
                                                    <div key={i} style={{minWidth: '55px', textAlign: 'right'}}>
                                                        <span style={{...valueLabelStyle, fontSize: '10px'}}>
                                                            {formatNumber(v)}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )) : (
                                        <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap'}}>
                                            {group.map((v, i) => (
                                                <div key={i} style={{minWidth: '60px', textAlign: 'right'}}>
                                                    <span style={{...valueLabelStyle, fontSize: '10px'}}>
                                                        {formatNumber(v)}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                    {f32.length > ELEMENT_DISPLAY_LIMIT && (
                        <div style={moreStyle}>
                            ... and {formatNumber(f32.length - ELEMENT_DISPLAY_LIMIT, 0)} more
                        </div>
                    )}
                </div>
            );
        }

        return (
            <div style={dataGridStyle}>
                {items.map((v, i) => (
                    <div key={i} style={dataItemStyle}>
                        <span style={indexLabelStyle}>{formatNumber(i, 0)}</span>
                        <span style={valueLabelStyle}>{formatNumber(v)}</span>
                    </div>
                ))}
                {f32.length > ELEMENT_DISPLAY_LIMIT && (
                    <div style={moreStyle}>
                        ... and {formatNumber(f32.length - ELEMENT_DISPLAY_LIMIT, 0)} more
                    </div>
                )}
            </div>
        );
    }

    if (tab === 'dataViewU32') {
        if (!u32) return <div style={noDataStyle}>dataViewU32 not available</div>;
        const items = Array.from(u32.subarray(0, ELEMENT_DISPLAY_LIMIT));

        if (type === 'indexBuffer') {
            const groups: number[][] = [];
            for (let i = 0; i < items.length; i += 3) {
                groups.push(items.slice(i, i + 3));
            }

            return (
                <div
                    style={{display: 'flex', flexDirection: 'column', gap: '10px', width: '100%', overflowX: 'hidden'}}>
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                        gap: '4px',
                        width: '100%'
                    }}>
                        {groups.map((group, groupIdx) => (
                            <div key={groupIdx} style={{
                                ...triangleGroupStyle,
                                background: groupIdx % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.07)',
                                marginBottom: 0
                            }}>
                                <div style={triangleLabelStyle}>T{formatNumber(groupIdx, 0)}</div>
                                <div style={{display: 'flex', gap: '4px', flex: 1, justifyContent: 'space-around'}}>
                                    {group.map((v, i) => (
                                        <div key={i} style={triangleItemStyle}>
                                            <span style={valueLabelStyle}>{formatNumber(v, 0)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    {u32.length > ELEMENT_DISPLAY_LIMIT && (
                        <div style={moreStyle}>
                            ... and {formatNumber(u32.length - ELEMENT_DISPLAY_LIMIT, 0)} more
                        </div>
                    )}
                </div>
            );
        }

        return (
            <div style={dataGridStyle}>
                {items.map((v, i) => (
                    <div key={i} style={dataItemStyle}>
                        <span style={indexLabelStyle}>{formatNumber(i, 0)}</span>
                        <span style={valueLabelStyle}>{formatNumber(v, 0)}</span>
                    </div>
                ))}
                {u32.length > ELEMENT_DISPLAY_LIMIT && (
                    <div style={moreStyle}>
                        ... and {formatNumber(u32.length - ELEMENT_DISPLAY_LIMIT, 0)} more
                    </div>
                )}
            </div>
        );
    }

    if (tab === 'data') {
        if (!raw) return <div style={noDataStyle}>ArrayBuffer not available</div>;
        const f32View = f32 ?? new Float32Array(raw);
        const u32View = u32 ?? new Uint32Array(raw);
        const count = Math.min(f32View.length, WORD_DISPLAY_LIMIT);

        return (
            <div style={{display: 'flex', flexDirection: 'column', gap: '2px', width: '100%'}}>
                <div style={wordHeaderStyle}>
                    <span style={{width: '50px'}}>Offset</span>
                    <span style={{flex: 1}}>Float32</span>
                    <span style={{flex: 1}}>Uint32</span>
                </div>
                {Array.from({length: count}).map((_, i) => (
                    <div key={i} style={{
                        ...wordRowStyle,
                        background: i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.06)'
                    }}>
                        <span style={wordOffsetStyle}>+{formatNumber(i * 4, 0)}</span>
                        <span style={wordValueStyle}>{formatNumber(f32View[i])}</span>
                        <span
                            style={{...wordValueStyle, color: THEME.colors.label}}>{formatNumber(u32View[i], 0)}</span>
                    </div>
                ))}
                {f32View.length > WORD_DISPLAY_LIMIT && (
                    <div style={moreStyle}>
                        ... and {formatNumber(f32View.length - WORD_DISPLAY_LIMIT, 0)} words more
                    </div>
                )}
            </div>
        );
    }

    return null;
};

const noDataStyle: React.CSSProperties = {
    padding: '20px',
    textAlign: 'center',
    color: THEME.colors.mutedValue,
    fontSize: THEME.fontSize.small,
    fontStyle: 'italic'
};

const dataGridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))',
    gap: THEME.spacing.xs,
    width: '100%'
};

const dataItemStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    background: 'rgba(255, 255, 255, 0.035)',
    padding: '4px 7px',
    borderRadius: THEME.radius.sm,
    fontSize: THEME.fontSize.xs
};

const indexLabelStyle: React.CSSProperties = {
    color: THEME.colors.mutedValue,
    fontSize: THEME.fontSize.xs
};

const valueLabelStyle: React.CSSProperties = {
    color: THEME.colors.value,
    fontFamily: THEME.fontFamily,
    fontVariantNumeric: 'tabular-nums'
};

const moreStyle: React.CSSProperties = {
    gridColumn: '1 / -1',
    textAlign: 'center',
    color: THEME.colors.mutedValue,
    fontSize: THEME.fontSize.xs,
    padding: '8px 0'
};

const triangleGroupStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: THEME.spacing.sm,
    padding: '4px 7px',
    borderRadius: THEME.radius.sm,
    fontSize: THEME.fontSize.xs
};

const triangleLabelStyle: React.CSSProperties = {
    color: THEME.colors.primary,
    fontWeight: 600,
    fontSize: THEME.fontSize.xs,
    minWidth: '24px'
};

const triangleItemStyle: React.CSSProperties = {
    textAlign: 'right',
    minWidth: '24px'
};

const attrBlockStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    background: 'rgba(255, 255, 255, 0.03)',
    padding: '4px 7px',
    borderRadius: THEME.radius.sm
};

const attrBlockLabelStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.xs,
    color: THEME.colors.mutedValue,
    letterSpacing: THEME.letterSpacing.wide,
    textTransform: 'uppercase'
};

const wordHeaderStyle: React.CSSProperties = {
    display: 'flex',
    padding: '5px 8px',
    fontSize: THEME.fontSize.xs,
    color: THEME.colors.label,
    fontWeight: 600,
    letterSpacing: THEME.letterSpacing.wide,
    borderBottom: `1px solid ${THEME.colors.border}`
};

const wordRowStyle: React.CSSProperties = {
    display: 'flex',
    padding: '4px 8px',
    fontSize: THEME.fontSize.xs,
    borderRadius: '3px',
    fontVariantNumeric: 'tabular-nums'
};

const wordOffsetStyle: React.CSSProperties = {
    width: '52px',
    color: THEME.colors.mutedValue
};

const wordValueStyle: React.CSSProperties = {
    flex: 1,
    color: THEME.colors.value
};

export default BufferDataContent;
