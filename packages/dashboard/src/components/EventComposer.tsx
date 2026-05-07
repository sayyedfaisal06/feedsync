import { useState } from 'react';
import { client } from '../useGlobalFeed';
import { useConfig } from '../FeedSyncContext';

export function EventComposer() {
    const { apiUrl, apiKey } = useConfig();
    const [userId, setUserId] = useState('u1');
    const [type, setType] = useState('order_created');
    const [data, setData] = useState('{"amount": 99}');
    const [error, setError] = useState('');
    const [status, setStatus] = useState<'idle' | 'firing' | 'fired'>('idle');
    async function fire() {
        try { JSON.parse(data); } catch { setError('data must be valid JSON'); return; }
        setError('');
        setStatus('firing');
        try {
            const res = await fetch(`${apiUrl}/proxy/events`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-dashboard-secret': apiKey,
                },
                body: JSON.stringify({ userId, type, data: JSON.parse(data) }),
            });
            if (!res.ok) throw new Error('Failed');
            setStatus('fired');
            setTimeout(() => setStatus('idle'), 1500);
        } catch {
            setError('Failed to fire event');
            setStatus('idle');
        }
    }

    const inputStyle: React.CSSProperties = {
        background: '#f7f7f7',
        border: '1px solid #e2e2e2',
        borderRadius: 7,
        padding: '7px 10px',
        fontSize: 12,
        color: '#333',
        fontFamily: 'inherit',
        width: '100%',
        transition: 'border-color 0.15s, box-shadow 0.15s',
    };

    const btnBg = status === 'fired' ? '#22c55e' : status === 'firing' ? '#7fb8d4' : '#0069A9';

    return (
        <div style={{ background: '#fff', border: '1px solid #ebebeb', borderRadius: 12, padding: '14px 18px', marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: status === 'fired' ? '#22c55e' : status === 'firing' ? '#0069A9' : '#e2e2e2', transition: 'background 0.3s', flexShrink: 0 }} />
                <span style={{ fontSize: 12, fontWeight: 600, color: '#111' }}>Event composer</span>
                <span style={{ fontSize: 11, color: '#bbb' }}>· fire a test event</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                    <div style={{ fontSize: 10, fontWeight: 600, color: '#bbb', letterSpacing: '0.06em', textTransform: 'uppercase' }}>User ID</div>
                    <input value={userId} onChange={e => setUserId(e.target.value)} style={inputStyle} placeholder="u1" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1 }}>
                    <div style={{ fontSize: 10, fontWeight: 600, color: '#bbb', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Type</div>
                    <input value={type} onChange={e => setType(e.target.value)} style={inputStyle} placeholder="order_created" />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 2 }}>
                    <div style={{ fontSize: 10, fontWeight: 600, color: '#bbb', letterSpacing: '0.06em', textTransform: 'uppercase' }}>Data (JSON)</div>
                    <input value={data} onChange={e => setData(e.target.value)} style={inputStyle} placeholder='{"key": "value"}' />
                </div>
                <button
                    onClick={fire}
                    disabled={status !== 'idle'}
                    style={{
                        padding: '0 20px',
                        borderRadius: 8,
                        background: btnBg,
                        color: '#fff',
                        border: 'none',
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: status !== 'idle' ? 'not-allowed' : 'pointer',
                        height: 34,
                        whiteSpace: 'nowrap',
                        fontFamily: 'inherit',
                        flexShrink: 0,
                        transition: 'background 0.2s',
                    }}
                >
                    {status === 'fired' ? '✓ Fired' : status === 'firing' ? 'Firing...' : 'Fire event'}
                </button>
            </div>
            {error && <div style={{ fontSize: 12, color: '#ef4444', marginTop: 8 }}>{error}</div>}
        </div>
    );
}