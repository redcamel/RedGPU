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
    padding: '14px',
    backgroundColor: 'rgba(15, 15, 15, 0.95)',
    color: '#eee',
    fontFamily: THEME.fontFamily,
    zIndex: 100000,
    borderBottomRightRadius: '8px',
    border: '1px solid rgba(239, 68, 68, 0.5)'
};

const fallbackTitleStyle: React.CSSProperties = {
    color: '#ef4444',
    fontWeight: 'bold',
    fontSize: '12px',
    marginBottom: '6px'
};

const fallbackMsgStyle: React.CSSProperties = {
    color: '#bbb',
    fontSize: '11px',
    marginBottom: '10px',
    wordBreak: 'break-word'
};

const retryBtnStyle: React.CSSProperties = {
    backgroundColor: '#333',
    color: '#fff',
    border: '1px solid rgba(255,255,255,0.2)',
    padding: '4px 10px',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '11px',
    fontFamily: THEME.fontFamily
};

export default InspectorErrorBoundary;
