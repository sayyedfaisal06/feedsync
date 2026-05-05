import { Component, ReactNode } from 'react';

interface Props { children: ReactNode; fallback?: ReactNode; }
interface State { hasError: boolean; error?: Error; }

export class ErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false };

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, info: { componentStack: string }) {
        console.error('FeedSync UI error:', error, info.componentStack);
    }

    render() {
        if (this.state.hasError) {
            return this.props.fallback ?? (
                <div style={{
                    background: '#fff',
                    border: '1px solid #fecaca',
                    borderRadius: 12,
                    padding: '24px 20px',
                    textAlign: 'center',
                }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#dc2626', marginBottom: 4 }}>
                        Something went wrong
                    </div>
                    <div style={{ fontSize: 12, color: '#bbb', marginBottom: 16 }}>
                        {this.state.error?.message ?? 'An unexpected error occurred'}
                    </div>
                    <button
                        onClick={() => this.setState({ hasError: false })}
                        style={{
                            padding: '6px 16px', borderRadius: 7,
                            background: '#0069A9', color: '#fff',
                            border: 'none', fontSize: 12, fontWeight: 600,
                            cursor: 'pointer', fontFamily: 'inherit',
                        }}
                    >
                        Try again
                    </button>
                </div>
            );
        }
        return this.props.children;
    }
}