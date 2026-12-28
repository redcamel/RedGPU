import React from 'react';
import {THEME} from '../../common/Theme';

const CUBE_FACE_LABELS = [
    'Right (+X)',
    'Left (-X)',
    'Top (+Y)',
    'Bottom (-Y)',
    'Front (+Z)',
    'Back (-Z)'
] as const;

const CUBE_FACE_INDICES = [2, 1, 4, 0, 3, 5] as const;

const CUBE_GRID_POSITIONS = [
    {col: 2, row: 1}, // Top (idx 2)
    {col: 1, row: 2}, // Left (idx 1)
    {col: 2, row: 2}, // Front (idx 4)
    {col: 3, row: 2}, // Right (idx 0)
    {col: 2, row: 3}, // Bottom (idx 3)
    {col: 2, row: 4}, // Back (idx 5)
] as const;

interface CubeMapPreviewGridProps {
    srcList?: string[];
    isHDR: boolean;
    activeMipLevel: number;
    canvasRefs: React.MutableRefObject<(HTMLCanvasElement | null)[]>;
    onCopyPath: (text: string, label: string) => void;
}

/**
 * [KO] 큐브맵 텍스처 6면을 십자 레이아웃으로 표시하는 프리뷰 그리드 컴포넌트입니다.
 * [EN] Preview grid component rendering all 6 cubemap faces in a cross layout.
 */
const CubeMapPreviewGrid = ({
                                srcList,
                                isHDR,
                                activeMipLevel,
                                canvasRefs,
                                onCopyPath
                            }: CubeMapPreviewGridProps) => {
    const hasSrcList = Array.isArray(srcList) && srcList.length >= 6;

    return (
        <div style={cubePreviewGridStyle}>
            {CUBE_GRID_POSITIONS.map((pos, i) => {
                const faceIdx = CUBE_FACE_INDICES[i];
                const faceLabel = CUBE_FACE_LABELS[faceIdx];
                return (
                    <div
                        key={faceIdx}
                        style={{
                            gridColumn: pos.col,
                            gridRow: pos.row,
                            position: 'relative',
                            overflow: 'hidden',
                            border: '1px solid rgba(255,255,255,0.1)'
                        }}
                    >
                        <div style={faceLabelStyle}>{faceLabel}</div>
                        {hasSrcList && !isHDR && activeMipLevel === 0 ? (
                            <img
                                src={srcList[faceIdx]}
                                style={cubePreviewImageStyle}
                                title={faceLabel}
                                alt={faceLabel}
                            />
                        ) : (
                            <canvas
                                ref={(el) => {
                                    canvasRefs.current[faceIdx] = el;
                                }}
                                style={cubePreviewImageStyle}
                            />
                        )}
                        {hasSrcList && (
                            <button
                                type="button"
                                style={faceCopyButtonStyle}
                                onClick={() => onCopyPath(srcList[faceIdx], faceLabel)}
                                title="Copy path"
                            >
                                📋
                            </button>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

const cubePreviewGridStyle: React.CSSProperties = {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 120px)',
    gridTemplateRows: 'repeat(4, 120px)',
    gap: '4px',
    justifyContent: 'center',
    position: 'relative'
};

const cubePreviewImageStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    objectFit: 'contain',
    display: 'block',
    backgroundColor: '#0b0e14'
};

const faceLabelStyle: React.CSSProperties = {
    position: 'absolute',
    top: '4px',
    left: '4px',
    fontSize: '10px',
    fontWeight: 600,
    color: THEME.colors.value,
    backgroundColor: 'rgba(15, 19, 26, 0.78)',
    padding: '1px 5px',
    borderRadius: '4px',
    zIndex: 1,
    pointerEvents: 'none'
};

const faceCopyButtonStyle: React.CSSProperties = {
    position: 'absolute',
    bottom: '4px',
    right: '4px',
    background: 'rgba(15, 19, 26, 0.78)',
    border: '1px solid rgba(255, 255, 255, 0.18)',
    borderRadius: '4px',
    color: THEME.colors.value,
    cursor: 'pointer',
    fontSize: '10px',
    padding: '2px 5px'
};

export default CubeMapPreviewGrid;
