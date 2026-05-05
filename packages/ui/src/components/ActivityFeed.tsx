import { useEffect, useRef, useState } from 'react';
import { FeedSync, FeedEvent } from '@feedsync/sdk';

interface ActivityFeedProps {
    userId: string;
    apiUrl: string;
    apiKey: string;
    limit?: number;
}

const TYPE_COLORS: Record<string, { bg: string; color: string }> = {
    order_created: { bg: '#eff6ff', color: '#1d4ed8' },
    payment_received: { bg: '#f0fdf4', color: '#15803d' },
    comment_added: { bg: '#fdf4ff', color: '#7e22ce' },
    user_signed_up: { bg: '#fff7ed', color: '#c2410c' },
};

const DEFAULT_COLOR = { bg: '#f8fafc', color: '#475569' };

function getColor(type: string) {
    return TYPE_COLORS[type] ?? DEFAULT_COLOR;
}

function timeAgo(dateStr: string): string {
    const diff = Date.now() - new Date(dateStr).getTime();
    const s = Math.floor(diff / 1000);
    if (s < 60) return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
}

function EventRow({ event }: { event: FeedEvent }) {
    const { bg, color } = getColor(event.type);
    return (
        <div style={{
            display: 'flex',
            gap: 12,
            padding: '14px 20px',
            borderBottom: '1px solid #f1f5f9',
            alignItems: 'flex-start',
            transition: 'background 0.15s',
        }}>
            <span style={{
                background: bg,
                color,
                borderRadius: 6,
                padding: '3px 10px',
                fontSize: 11,
                fontWeight: 600,
                letterSpacing: '0.03em',
                whiteSpace: 'nowrap',
                marginTop: 1,
                textTransform: 'uppercase',
            }}>
                {event.type.replace(/_/g, ' ')}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 6 }}>
                    {event.user_id}
                </div>
                <pre style={{
                    margin: 0,
                    fontSize: 12,
                    fontFamily: 'ui-monospace, monospace',
                    background: '#f8fafc',
                    border: '1px solid #f1f5f9',
                    padding: '8px 12px',
                    borderRadius: 6,
                    overflow: 'auto',
                    color: '#334155',
                    lineHeight: 1.6,
                }}>
                    {JSON.stringify(event.data, null, 2)}
                </pre>
            </div>
            <div style={{ fontSize: 11, color: '#cbd5e1', whiteSpace: 'nowrap', marginTop: 2 }}>
                {timeAgo(event.created_at)}
            </div>
        </div>
    );
}

export function ActivityFeed({ userId, apiUrl, apiKey, limit = 20 }: ActivityFeedProps) {
    const [events, setEvents] = useState<FeedEvent[]>([]);
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<string>('all');
    const clientRef = useRef<FeedSync | null>(null);

    if (!clientRef.current) {
        clientRef.current = new FeedSync({ apiUrl, apiKey });
    }

    useEffect(() => {
        clientRef.current = new FeedSync({ apiUrl, apiKey });
    }, [apiUrl, apiKey]);


    useEffect(() => {
        let active = true;
        clientRef.current!.getFeed(userId, limit).then((data) => {
            if (!active) return;
            setEvents(data);
            setLoading(false);
        });
        return () => { active = false; };
    }, [userId, limit]);

    useEffect(() => {
        let active = true;
        let unsub: (() => void) | null = null;

        const timer = setTimeout(() => {
            if (!active) return;
            unsub = clientRef.current!.subscribe(userId, (event) => {
                if (!active) return;
                setEvents((prev) => [event, ...prev]);
            });
            if (active) setConnected(true);
        }, 50);

        return () => {
            active = false;
            clearTimeout(timer);
            unsub?.();
            setConnected(false);
        };
    }, [userId]);

    const types = ['all', ...Array.from(new Set(events.map(e => e.type)))];
    const filtered = filter === 'all' ? events : events.filter(e => e.type === filter);

    return (
        <div style={{
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            border: '1px solid #e2e8f0',
            borderRadius: 12,
            overflow: 'hidden',
            background: '#fff',
        }}>
            {/* header */}
            <div style={{
                padding: '16px 20px',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                        width: 7, height: 7, borderRadius: '50%',
                        background: connected ? '#22c55e' : '#e2e8f0',
                        boxShadow: connected ? '0 0 0 3px #dcfce7' : 'none',
                        transition: 'all 0.3s',
                    }} />
                    <span style={{ fontSize: 13, fontWeight: 500, color: '#0f172a' }}>
                        Activity Feed
                    </span>
                    <span style={{ fontSize: 12, color: '#94a3b8' }}>· {userId}</span>
                </div>
                <span style={{ fontSize: 12, color: '#94a3b8' }}>{filtered.length} events</span>
            </div>

            {/* filters */}
            <div style={{
                padding: '10px 20px',
                borderBottom: '1px solid #f1f5f9',
                display: 'flex',
                gap: 6,
                flexWrap: 'wrap',
            }}>
                {types.map(t => (
                    <button
                        key={t}
                        onClick={() => setFilter(t)}
                        style={{
                            padding: '3px 10px',
                            borderRadius: 20,
                            border: '1px solid',
                            borderColor: filter === t ? '#6366f1' : '#e2e8f0',
                            background: filter === t ? '#6366f1' : '#fff',
                            color: filter === t ? '#fff' : '#64748b',
                            fontSize: 12,
                            cursor: 'pointer',
                            fontWeight: filter === t ? 500 : 400,
                            transition: 'all 0.15s',
                        }}
                    >
                        {t === 'all' ? 'All' : t.replace(/_/g, ' ')}
                    </button>
                ))}
            </div>

            {/* events */}
            <div>
                {loading && (
                    <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>
                        Loading...
                    </div>
                )}
                {!loading && filtered.length === 0 && (
                    <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8', fontSize: 14 }}>
                        No events yet
                    </div>
                )}
                {filtered.map(e => <EventRow key={e.id} event={e} />)}
            </div>
        </div>
    );
}