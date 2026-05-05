export function ConnectionBanner({ connected, loading }: { connected: boolean; loading: boolean }) {
    if (connected || loading) return null;

    return (
        <div style={{
            background: '#fef3c7',
            border: '1px solid #fde68a',
            borderRadius: 8,
            padding: '10px 16px',
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
        }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            <span style={{ fontSize: 13, color: '#92400e', fontWeight: 500 }}>
                Disconnected from server — reconnecting...
            </span>
        </div>
    );
}