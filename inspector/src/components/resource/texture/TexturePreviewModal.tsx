import React, {useEffect, useRef, useState} from 'react';
import formatBytes from '@redgpu/src/utils/formatBytes';
import {formatNumber, formatTextureUsage} from '../../../utils/format';
import {useInspectorStore} from '../../../store';
import {readGPUTextureToCanvas} from '../../../utils/textureReadback';
import {TextureResourceItem} from '../../../types/resourceTypes';
import ModalFrame from '../../common/ModalFrame';
import CubeMapPreviewGrid from './CubeMapPreviewGrid';
import {THEME} from '../../common/Theme';

/**
 * [KO] 텍스처 리소스의 미리보기를 표시하는 모달 컴포넌트입니다.
 */
const TexturePreviewModal = ({item, onClose}: { item: TextureResourceItem, onClose: () => void }) => {
    const redGPUContext = useInspectorStore(state => state.redGPUContext);
    const [copyFeedback, setCopyFeedback] = useState<string | null>(null);
    const [activeMipLevel, setActiveMipLevel] = useState(0);
    const canvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);
    const copyTimerRef = useRef<number | null>(null);

    const tex = item.texture;
    const isTexture = Boolean(tex);
    const gpuTex = tex?.gpuTexture;
    const isBlob =
        (Boolean(item.src) && item.src!.startsWith('blob:')) ||
        (Boolean(item.srcList) && Boolean(item.srcList![0]?.startsWith('blob:')));
    const fileName = isBlob
        ? 'BLOB'
        : (item.src
            ? item.src.split('/').pop()
            : (item.srcList?.[0] ? item.srcList[0].split('/').pop() : null));
    const originalPath = item.src || (item.srcList?.[0] ? `${item.srcList[0]}...` : item.cacheKey);

    const isCube = gpuTex?.dimension === '2d' && gpuTex?.depthOrArrayLayers === 6;
    const isHDR =
        Boolean(item.src?.toLowerCase().endsWith('.hdr')) ||
        Boolean(item.srcList?.[0]?.toLowerCase().endsWith('.hdr')) ||
        gpuTex?.format === 'rgba16float';
    const hasSrcList = Array.isArray(item.srcList) && item.srcList.length > 0;

    const showMipTabs = (gpuTex?.mipLevelCount ?? 0) > 1;
    const useCanvasForCube = isCube && (!hasSrcList || isHDR || activeMipLevel > 0);
    const useCanvasForSingle = !isCube && (!item.src || isHDR || activeMipLevel > 0);

    // [KO] React Rules of Hooks 준수: 모든 Hook을 조건부 return 상단에 배치
    useEffect(() => {
        if (!isTexture || !redGPUContext || !gpuTex) return;
        let isMounted = true;

        const updatePreviews = async () => {
            try {
                if (useCanvasForCube) {
                    for (let i = 0; i < 6; i++) {
                        if (!isMounted) return;
                        const canvas = canvasRefs.current[i];
                        if (canvas) {
                            await readGPUTextureToCanvas(redGPUContext.gpuDevice, gpuTex, canvas, i, activeMipLevel);
                        }
                    }
                } else if (useCanvasForSingle) {
                    if (!isMounted) return;
                    const canvas = canvasRefs.current[0];
                    if (canvas) {
                        await readGPUTextureToCanvas(redGPUContext.gpuDevice, gpuTex, canvas, 0, activeMipLevel);
                    }
                }
            } catch (e) {
                if (isMounted) console.error('Failed to read GPU texture:', e);
            }
        };

        updatePreviews();
        return () => {
            isMounted = false;
        };
    }, [isTexture, gpuTex, redGPUContext, item.src, item.srcList, hasSrcList, isCube, isHDR, useCanvasForCube, useCanvasForSingle, activeMipLevel]);

    useEffect(() => {
        return () => {
            if (copyTimerRef.current !== null) {
                window.clearTimeout(copyTimerRef.current);
                copyTimerRef.current = null;
            }
        };
    }, []);

    if (!isTexture) return null;

    const handleCopy = (text: string, label: string) => {
        if (navigator.clipboard?.writeText) {
            navigator.clipboard.writeText(text).catch(() => {
                // Ignore clipboard permission errors in restricted contexts
            });
        }
        setCopyFeedback(`Copied ${label} path!`);
        if (copyTimerRef.current !== null) {
            window.clearTimeout(copyTimerRef.current);
        }
        copyTimerRef.current = window.setTimeout(() => {
            setCopyFeedback(null);
            copyTimerRef.current = null;
        }, 2000);
    };

    return (
        <ModalFrame onClose={onClose} width="720px" maxWidth="92vw" maxHeight="88vh">
            <div style={headerStyle}>
                <div style={{display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0}}>
                    <span style={titleStyle}>{fileName || item.label || 'Texture Preview'}</span>
                    <span style={pathStyle}>{originalPath}</span>
                </div>
                <button type="button" style={closeButtonStyle} onClick={onClose}>×</button>
            </div>

            {showMipTabs && gpuTex && (
                <div style={mipTabContainerStyle}>
                    <span style={{
                        fontSize: THEME.fontSize.xs,
                        color: THEME.colors.mutedValue,
                        fontWeight: 600,
                        letterSpacing: THEME.letterSpacing.wide,
                        marginRight: THEME.spacing.md
                    }}>
                        MIP LEVEL
                    </span>
                    <div style={{
                        display: 'flex',
                        gap: THEME.spacing.sm,
                        overflowX: 'auto',
                        flex: 1,
                        paddingBottom: '2px'
                    }}>
                        {Array.from({length: gpuTex.mipLevelCount}).map((_, i) => {
                            const mipW = Math.max(1, gpuTex.width >> i);
                            const mipH = Math.max(1, gpuTex.height >> i);
                            const isSelected = activeMipLevel === i;
                            return (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => setActiveMipLevel(i)}
                                    style={{
                                        ...mipTabButtonStyle,
                                        background: isSelected ? THEME.colors.primary : THEME.colors.surfaceElevated,
                                        borderColor: isSelected ? THEME.colors.primary : THEME.colors.border,
                                        color: isSelected ? THEME.colors.surface : THEME.colors.label
                                    }}
                                >
                                    <span style={{fontSize: THEME.fontSize.xs, fontWeight: 600}}>L{i}</span>
                                    <span style={{fontSize: THEME.fontSize.xs, opacity: isSelected ? 0.85 : 0.75}}>
                                        {formatNumber(mipW, 0)}×{formatNumber(mipH, 0)}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            )}

            <div style={contentStyle}>
                {item.src && !isHDR && !isCube && activeMipLevel === 0 && (
                    <img src={item.src} style={previewImageStyle} alt="preview"/>
                )}

                {isCube && (
                    <CubeMapPreviewGrid
                        srcList={item.srcList}
                        isHDR={isHDR}
                        activeMipLevel={activeMipLevel}
                        canvasRefs={canvasRefs}
                        onCopyPath={handleCopy}
                    />
                )}

                {useCanvasForSingle && (
                    <div style={singleCanvasWrapperStyle}>
                        <canvas
                            ref={(el) => {
                                canvasRefs.current[0] = el;
                            }}
                            style={{maxWidth: '100%', maxHeight: '500px', display: 'block'}}
                        />
                        {!redGPUContext && (
                            <div style={noPreviewStyle}>
                                <div style={{textAlign: 'center'}}>
                                    <div style={{fontSize: '40px', marginBottom: '10px'}}>🖼️</div>
                                    No direct image preview available.<br/>
                                    <span style={{color: THEME.colors.mutedValue, fontSize: THEME.fontSize.small}}>
                                        (Generated or Direct Texture)
                                    </span>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {copyFeedback && (
                <div style={toastStyle}>{copyFeedback}</div>
            )}

            <div style={footerStyle}>
                <div style={infoRowStyle}>
                    <span>Format: <b style={{color: THEME.colors.primary}}>{gpuTex?.format}</b></span>
                    <span>Size: <b style={{color: THEME.colors.value}}>
                        {formatNumber(gpuTex?.width, 0)}×{formatNumber(gpuTex?.height, 0)}
                    </b></span>
                </div>
                <div style={infoRowStyle}>
                    <div style={{display: 'flex', gap: THEME.spacing.lg}}>
                        <span>Dim: <b style={{color: THEME.colors.value}}>{gpuTex?.dimension}</b></span>
                        <span>Layers: <b
                            style={{color: THEME.colors.value}}>{formatNumber(gpuTex?.depthOrArrayLayers, 0)}</b></span>
                        <span>Mipmaps: <b
                            style={{color: THEME.colors.value}}>{formatNumber(gpuTex?.mipLevelCount, 0)}</b></span>
                        <span>Samples: <b style={{color: THEME.colors.value}}>{formatNumber(gpuTex?.sampleCount, 0)}</b></span>
                    </div>
                </div>
                {gpuTex?.usage !== undefined && (
                    <div style={{...infoRowStyle, fontSize: THEME.fontSize.xs}}>
                        <span>Usage: <b
                            style={{color: THEME.colors.value}}>{formatTextureUsage(gpuTex.usage)}</b></span>
                    </div>
                )}
                <div style={infoRowStyle}>
                    <span>Memory: <b style={{color: THEME.colors.primary}}>{formatBytes(tex?.videoMemorySize || 0)}</b></span>
                    <span>UUID: <small style={{color: THEME.colors.mutedValue}}>{item.uuid}</small></span>
                </div>
            </div>
        </ModalFrame>
    );
};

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

const pathStyle: React.CSSProperties = {
    fontSize: THEME.fontSize.xs,
    color: THEME.colors.mutedValue,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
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

const mipTabContainerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    padding: '8px 16px',
    background: 'rgba(0, 0, 0, 0.25)',
    borderBottom: `1px solid ${THEME.colors.border}`
};

const mipTabButtonStyle: React.CSSProperties = {
    border: `1px solid ${THEME.colors.border}`,
    borderRadius: THEME.radius.sm,
    padding: '4px 8px',
    cursor: 'pointer',
    fontFamily: THEME.fontFamily,
    fontVariantNumeric: 'tabular-nums',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    minWidth: '64px'
};

const contentStyle: React.CSSProperties = {
    padding: THEME.spacing.xl,
    overflow: 'auto',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    backgroundColor: '#0b0e14',
    minHeight: '220px'
};

const previewImageStyle: React.CSSProperties = {
    maxWidth: '100%',
    maxHeight: '500px',
    objectFit: 'contain',
    display: 'block'
};

const singleCanvasWrapperStyle: React.CSSProperties = {
    ...previewImageStyle,
    position: 'relative'
};

const noPreviewStyle: React.CSSProperties = {
    padding: '30px',
    color: THEME.colors.label,
    fontSize: THEME.fontSize.content
};

const toastStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: THEME.colors.primary,
    color: THEME.colors.surface,
    padding: '6px 14px',
    borderRadius: THEME.radius.sm,
    fontSize: THEME.fontSize.small,
    fontWeight: 700,
    animation: 'redgpuInspectorSlideUp 0.2s ease-out',
    zIndex: 200001
};

const footerStyle: React.CSSProperties = {
    padding: '12px 16px',
    borderTop: `1px solid ${THEME.colors.border}`,
    backgroundColor: THEME.colors.surface,
    display: 'flex',
    flexDirection: 'column',
    gap: THEME.spacing.xs,
    fontSize: THEME.fontSize.small,
    color: THEME.colors.label
};

const infoRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px'
};

export default TexturePreviewModal;
