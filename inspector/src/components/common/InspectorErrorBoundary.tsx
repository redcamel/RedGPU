import React from 'react';
import {THEME} from './Theme';

interface InspectorErrorBoundaryProps {
    children: React.ReactNode;
}

interface InspectorErrorBoundaryState {
    hasError: boolean;
    errorMessage: string;
}

/**
 * [KO] Inspector 내부 렌더링 예외가 호스트 애플리케이션을 중단시키지 않도록 격리하는 ErrorBoundary입니다.
 * [EN] ErrorBoundary that isolates internal Inspector rendering errors from the host application.
 */
class InspectorErrorBoundary extends React.Component<
    InspectorErrorBoundaryProps,
    InspectorErrorBoundaryState
> {
    constructor(props: InspectorErrorBoundaryProps) {
        super(props);
        this.state = {
            hasError: false,
            errorMessage: ''
        };
    }

    static getDerivedStateFromError(error: unknown): InspectorErrorBoundaryState {
        const message = error instanceof Error ? error.message : String(error);
        return {
            hasError: true,
            errorMessage: message
        };
    }

    override componentDidCatch(error: Error): void {
        console.warn('RedGPUInspector UI error isolated:', error);
    }

    override render(): React.ReactNode {
        if (this.state.hasError) {
            return (
                <div style={fallbackContainerStyle}>
                    <div style={fallbackTitleStyle}>Inspector UI Error</div>
                    <div style={fallbackMsgStyle}>{this.state.errorMessage || 'Unexpected rendering error'}</div>
                    <button type="button" onClick={this.#handleRetry} style={retryBtnStyle}>
                        Retry
                    </button>
                </div>
            );
        }
        return this.props.children;
    }

    #handleRetry = () => {
        this.setState({hasError: false, errorMessage: ''});
    };
}

const fallbackContainerStyle: React.CSSProperties = {
    position: 'fixed',
    left: 0,
    top: 0,
    width: '340px',
    maxWidth: '100vw',
    padding: THEME.spacing.xl,
    backgroundColor: THEME.colors.surface,
    color: THEME.colors.value,
    fontFamily: THEME.fontFamily,
    zIndex: 100000,
    borderBottomRightRadius: THEME.radius.lg,
    border: `1px solid ${THEME.colors.dangerBorder}`,
    boxShadow: '0 12px 32px rgba(0, 0, 0, 0.55)'
};

const fallbackTitleStyle: React.CSSProperties = {
    color: THEME.colors.danger,
    fontWeight: 700,
    fontSize: THEME.fontSize.title,
    marginBottom: THEME.spacing.sm
};

const fallbackMsgStyle: React.CSSProperties = {
    color: THEME.colors.label,
    fontSize: THEME.fontSize.small,
    lineHeight: 1.45,
    marginBottom: THEME.spacing.lg,
    wordBreak: 'break-word'
};

const retryBtnStyle: React.CSSProperties = {
    backgroundColor: THEME.colors.surfaceElevated,
    color: THEME.colors.value,
    border: `1px solid ${THEME.colors.borderStrong}`,
    padding: '6px 12px',
    borderRadius: THEME.radius.sm,
    cursor: 'pointer',
    fontSize: THEME.fontSize.small,
    fontWeight: 600,
    fontFamily: THEME.fontFamily
};

export default InspectorErrorBoundary;
