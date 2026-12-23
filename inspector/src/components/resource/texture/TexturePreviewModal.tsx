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
                    <span style={{fontSize: '9px', color: '#666', fontWeight: 'bold', marginRight: '8px'}}>
                        MIP LEVEL:
                    </span>
                    <div style={{display: 'flex', gap: '4px', overflowX: 'auto', flex: 1, paddingBottom: '4px'}}>
                        {Array.from({length: gpuTex.mipLevelCount}).map((_, i) => {
                            const mipW = Math.max(1, gpuTex.width >> i);
                            const mipH = Math.max(1, gpuTex.height >> i);
                            return (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => setActiveMipLevel(i)}
                                    style={{
                                        ...mipTabButtonStyle,
                                        background: activeMipLevel === i ? THEME.colors.primary : 'rgba(255,255,255,0.05)',
                                        color: activeMipLevel === i ? '#000' : '#888'
                                    }}
                                >
                                    <span style={{fontSize: '9px'}}>Level {i}</span>
                                    <span style={{fontSize: '8px', opacity: 0.8}}>
                                        {formatNumber(mipW, 0)}x{formatNumber(mipH, 0)}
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
                                    <span style={{opacity: 0.5, fontSize: '10px'}}>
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
                    <span>Size: <b style={{color: '#eee'}}>
                        {formatNumber(gpuTex?.width, 0)}x{formatNumber(gpuTex?.height, 0)}
                    </b></span>
                </div>
                <div style={infoRowStyle}>
                    <div style={{display: 'flex', gap: '12px'}}>
                        <span>Dim: <b style={{color: '#eee'}}>{gpuTex?.dimension}</b></span>
                        <span>Layers: <b
                            style={{color: '#eee'}}>{formatNumber(gpuTex?.depthOrArrayLayers, 0)}</b></span>
                        <span>Mipmaps: <b style={{color: '#eee'}}>{formatNumber(gpuTex?.mipLevelCount, 0)}</b></span>
                        <span>Samples: <b style={{color: '#eee'}}>{formatNumber(gpuTex?.sampleCount, 0)}</b></span>
                    </div>
                </div>
                {gpuTex?.usage !== undefined && (
                    <div style={{...infoRowStyle, fontSize: '10px', opacity: 0.8}}>
                        <span>Usage: <b style={{color: '#eee'}}>{formatTextureUsage(gpuTex.usage)}</b></span>
                    </div>
                )}
                <div style={infoRowStyle}>
                    <span>Memory: <b style={{color: THEME.colors.primary}}>{formatBytes(tex?.videoMemorySize || 0)}</b></span>
                    <span>UUID: <small style={{opacity: 0.5}}>{item.uuid}</small></span>
                </div>
            </div>
        </ModalFrame>
    );
};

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

const pathStyle: React.CSSProperties = {
    fontSize: '10px',
    color: '#888',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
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

const mipTabContainerStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    padding: '8px 16px',
    background: 'rgba(0, 0, 0, 0.25)',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)'
};

const mipTabButtonStyle: React.CSSProperties = {
    border: 'none',
    borderRadius: '4px',
    padding: '4px 8px',
    cursor: 'pointer',
    fontFamily: THEME.fontFamily,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    minWidth: '60px'
};

const contentStyle: React.CSSProperties = {
    padding: '16px',
    overflow: 'auto',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    backgroundColor: '#111',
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
    color: '#888',
    fontSize: '12px'
};

const toastStyle: React.CSSProperties = {
    position: 'fixed',
    bottom: '24px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: THEME.colors.primary,
    color: '#000',
    padding: '6px 14px',
    borderRadius: '4px',
    fontSize: '11px',
    fontWeight: 'bold',
    animation: 'redgpuInspectorSlideUp 0.2s ease-out',
    zIndex: 200001
};

const footerStyle: React.CSSProperties = {
    padding: '10px 16px',
    borderTop: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '11px',
    color: '#aaa'
};

const infoRowStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '12px'
};

export default TexturePreviewModal;
