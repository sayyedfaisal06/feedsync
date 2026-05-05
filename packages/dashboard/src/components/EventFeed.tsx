import { useState } from 'react';
import { FeedEvent } from '@feedsync/sdk';

const TYPE_COLORS: Record<string, { bg: string; color: string }> = {
    order_created: { bg: '#e8f4fb', color: '#0069A9' },
    payment_received: { bg: '#f0fdf4', color: '#16a34a' },
    comment_added: { bg: '#f5f3ff', color: '#7c3aed' },
    user_signed_up: { bg: '#fff7ed', color: '#ea580c' },
};
const DEFAULT_COLOR = { bg: '#f5f5f5', color: '#555' };
function getColor(type: string) { return TYPE_COLORS[type] ?? DEFAULT_COLOR; }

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

function getInitials(userId: string) {
    return userId.slice(0, 2).toUpperCase();
}

function EventRow({
    event, isNew, onUserClick,
}: {
    event: FeedEvent;
    isNew: boolean;
    onUserClick: (uid: string) => void;
}) {
    const { bg, color } = getColor(event.type);
    const [expanded, setExpanded] = useState(false);
    const [userHover, setUserHover] = useState(false);

    return (
        <div
            className={isNew ? 'event-row-new' : ''}
            onClick={() => setExpanded(e => !e)}
            style={{
                display: 'grid',
                gridTemplateColumns: '148px 110px 1fr 64px',
                gap: 12,
                padding: '10px 18px',
                borderBottom: '1px solid #f5f5f5',
                alignItems: 'center',
                cursor: 'pointer',
                background: '#fff',
                transition: 'background 0.1s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#fafafa')}
            onMouseLeave={e => (e.currentTarget.style.background = '#fff')}
        >
            <span style={{
                background: bg, color,
                borderRadius: 5, padding: '3px 8px',
                fontSize: 10, fontWeight: 700,
                letterSpacing: '0.04em', textTransform: 'uppercase',
                whiteSpace: 'nowrap', display: 'inline-block',
                overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '100%',
            }}>
                {event.type.replace(/_/g, ' ')}
            </span>

            <div
                onClick={e => { e.stopPropagation(); onUserClick(event.user_id); }}
                onMouseEnter={() => setUserHover(true)}
                onMouseLeave={() => setUserHover(false)}
                title="Filter by this user"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
            >
                <div style={{
                    width: 22, height: 22, borderRadius: '50%',
                    background: '#e8f4fb', border: '1px solid #c8e4f5',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 8, fontWeight: 700, color: '#0069A9', flexShrink: 0,
                }}>
                    {getInitials(event.user_id)}
                </div>
                <span style={{
                    fontSize: 12, fontWeight: 500,
                    color: userHover ? '#0069A9' : '#555',
                    textDecoration: userHover ? 'underline' : 'none',
                    transition: 'color 0.1s',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>
                    {event.user_id}
                </span>
            </div>

            <div style={{ minWidth: 0 }}>
                {expanded ? (
                    <pre style={{
                        margin: 0, fontSize: 11,
                        fontFamily: 'ui-monospace, "SF Mono", monospace',
                        background: '#f7f7f7', border: '1px solid #ebebeb',
                        padding: '8px 12px', borderRadius: 6,
                        overflow: 'auto', color: '#333', lineHeight: 1.6,
                    }}>
                        {JSON.stringify(event.data, null, 2)}
                    </pre>
                ) : (
                    <span style={{
                        fontSize: 11, color: '#ccc',
                        fontFamily: 'ui-monospace, "SF Mono", monospace',
                        overflow: 'hidden', textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap', display: 'block',
                    }}>
                        {JSON.stringify(event.data)}
                    </span>
                )}
            </div>

            <div style={{ fontSize: 11, color: '#ccc', textAlign: 'right', whiteSpace: 'nowrap' }}>
                {timeAgo(event.created_at)}
            </div>
        </div>
    );
}

interface EventFeedProps {
    events: FeedEvent[];
    allTypes: string[];
    connected: boolean;
    loading: boolean;
    loadingMore: boolean;
    hasMore: boolean;
    newIdsRef: React.MutableRefObject<Set<string>>;
    userFilter: string;
    typeFilter: string;
    onUserFilterChange: (v: string) => void;
    onTypeFilterChange: (v: string) => void;
    onLoadMore: () => void;
}

export function EventFeed({
    events, allTypes, connected, loading, loadingMore, hasMore, newIdsRef,
    userFilter, typeFilter, onUserFilterChange, onTypeFilterChange, onLoadMore,
}: EventFeedProps) {
    const filterPillStyle: React.CSSProperties = {
        display: 'flex', alignItems: 'center', gap: 5,
        background: '#f7f7f7', border: '1px solid #e2e2e2',
        borderRadius: 7, padding: '5px 10px',
        fontSize: 11, color: '#888',
        cursor: 'pointer', fontFamily: 'inherit',
    };

    return (
        <div style={{ background: '#fff', border: '1px solid #ebebeb', borderRadius: 12, overflow: 'hidden' }}>

            {/* toolbar */}
            <div style={{ padding: '11px 18px', borderBottom: '1px solid #f5f5f5', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                        width: 7, height: 7, borderRadius: '50%',
                        background: connected ? '#22c55e' : '#e2e2e2',
                        boxShadow: connected ? '0 0 0 3px rgba(34,197,94,0.15)' : 'none',
                        transition: 'all 0.3s', flexShrink: 0,
                    }} />
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#111' }}>
                        {connected ? 'Live' : 'Connecting...'}
                    </span>
                    <span style={{ fontSize: 12, color: '#ccc' }}>· {events.length} events</span>
                    {(userFilter || typeFilter) && (
                        <span style={{ fontSize: 10, fontWeight: 700, background: '#e8f4fb', color: '#0069A9', padding: '2px 8px', borderRadius: 20 }}>
                            filtered
                        </span>
                    )}
                </div>

                <div style={{ display: 'flex', gap: 7, alignItems: 'center' }}>
                    <input
                        value={userFilter}
                        onChange={e => onUserFilterChange(e.target.value)}
                        placeholder="Filter by user..."
                        style={{
                            background: '#f7f7f7', border: '1px solid #e2e2e2',
                            borderRadius: 7, padding: '5px 10px',
                            fontSize: 11, color: '#333', width: 150,
                            fontFamily: 'inherit',
                        }}
                    />
                    <select
                        value={typeFilter}
                        onChange={e => onTypeFilterChange(e.target.value)}
                        style={{ ...filterPillStyle, color: typeFilter ? '#333' : '#888' }}
                    >
                        <option value="">All types</option>
                        {allTypes.map(t => (
                            <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                        ))}
                    </select>
                    {(userFilter || typeFilter) && (
                        <button
                            onClick={() => { onUserFilterChange(''); onTypeFilterChange(''); }}
                            style={{ ...filterPillStyle }}
                        >
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {/* table head */}
            <div style={{
                display: 'grid', gridTemplateColumns: '148px 110px 1fr 64px',
                gap: 12, padding: '8px 18px',
                background: '#fafafa', borderBottom: '1px solid #f0f0f0',
            }}>
                {['Type', 'User', 'Data', 'Time'].map((h, i) => (
                    <div key={h} style={{ fontSize: 10, fontWeight: 700, color: '#ccc', letterSpacing: '0.07em', textTransform: 'uppercase', textAlign: i === 3 ? 'right' : 'left' }}>
                        {h}
                    </div>
                ))}
            </div>

            {/* rows */}
            {loading && (
                <div style={{ padding: 48, textAlign: 'center', color: '#bbb', fontSize: 13 }}>Loading events...</div>
            )}
            {!loading && events.length === 0 && (
                <div style={{ padding: 48, textAlign: 'center' }}>
                    <div style={{ fontSize: 13, color: '#bbb', marginBottom: 4 }}>No events found</div>
                    <div style={{ fontSize: 12, color: '#ddd' }}>
                        {userFilter || typeFilter ? 'Try clearing your filters' : 'Fire an event above to get started'}
                    </div>
                </div>
            )}
            {events.map(e => (
                <EventRow
                    key={e.id}
                    event={e}
                    isNew={newIdsRef.current.has(e.id)}
                    onUserClick={onUserFilterChange}
                />
            ))}

            {/* load more */}
            {hasMore && !loading && (
                <div style={{ padding: '12px 18px', borderTop: '1px solid #f5f5f5', textAlign: 'center' }}>
                    <button
                        onClick={onLoadMore}
                        disabled={loadingMore}
                        style={{
                            padding: '7px 20px',
                            borderRadius: 7,
                            border: '1px solid #e2e2e2',
                            background: '#fff',
                            fontSize: 12, fontWeight: 500,
                            color: loadingMore ? '#bbb' : '#555',
                            cursor: loadingMore ? 'not-allowed' : 'pointer',
                            fontFamily: 'inherit',
                        }}
                    >
                        {loadingMore ? 'Loading...' : 'Load more'}
                    </button>
                </div>
            )}
        </div>
    );
}