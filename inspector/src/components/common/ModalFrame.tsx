import React, {useEffect} from 'react';
import {THEME} from './Theme';

interface ModalFrameProps {
    onClose: () => void;
    width?: string;
    maxWidth?: string;
    maxHeight?: string;
    children: React.ReactNode;
}

const MODAL_KEYFRAMES = `
@keyframes redgpuInspectorFadeIn { from { opacity: 0; } to { opacity: 1; } }
@keyframes redgpuInspectorScaleUp { from { opacity: 0; transform: scale(0.95) translateY(10px); } to { opacity: 1; transform: scale(1) translateY(0); } }
@keyframes redgpuInspectorSlideUp { from { transform: translateY(100%); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
.redgpu-inspector-modal, .redgpu-inspector-modal * { box-sizing: border-box; }
`;

/**
 * [KO] 호스트 앱 전역 CSS를 오염시키지 않는 Inspector 공용 모달 프레임입니다. ESC 키 닫기를 지원합니다.
 * [EN] Shared Inspector modal frame with scoped CSS (no global wildcard leak) and Escape key close support.
 */
const ModalFrame = ({
                        onClose,
                        width = '900px',
                        maxWidth = '92vw',
                        maxHeight = '85vh',
                        children
                    }: ModalFrameProps) => {
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div style={overlayStyle} onClick={onClose}>
            <style>{MODAL_KEYFRAMES}</style>
            <div
                className="redgpu-inspector-modal"
                style={{...modalStyle, width, maxWidth, maxHeight}}
                onClick={(e) => e.stopPropagation()}
            >
                {children}
            </div>
        </div>
    );
};

const overlayStyle: React.CSSProperties = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    backdropFilter: 'blur(4px)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 200000,
    padding: '20px',
    animation: 'redgpuInspectorFadeIn 0.2s ease-out'
};

const modalStyle: React.CSSProperties = {
    backgroundColor: THEME.colors.background,
    border: `1px solid ${THEME.colors.borderStrong}`,
    borderRadius: THEME.radius.xl,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    boxShadow: '0 24px 60px rgba(0, 0, 0, 0.72)',
    fontFamily: THEME.fontFamily,
    color: THEME.colors.value,
    animation: 'redgpuInspectorScaleUp 0.2s ease-out'
};

export default ModalFrame;
