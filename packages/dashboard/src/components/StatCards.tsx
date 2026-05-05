import { Stats } from '@feedsync/sdk';

export function StatCards({ stats }: { stats: Stats }) {
    const cards = [
        { label: 'Total events', value: stats.total_events.toLocaleString(), sub: null, delta: null },
        { label: 'Unique users', value: stats.unique_users.toLocaleString(), sub: 'active', delta: null },
        { label: 'Events / min', value: stats.events_per_minute.toString(), sub: 'last 60s', delta: null },
        { label: 'Event types', value: stats.by_type.length.toString(), sub: 'distinct', delta: null },
    ];

    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 }}>
            {cards.map(card => (
                <div key={card.label} style={{
                    background: '#fff',
                    border: '1px solid #ebebeb',
                    borderRadius: 12,
                    padding: '16px 18px',
                }}>
                    <div style={{ fontSize: 10, fontWeight: 600, color: '#bbb', letterSpacing: '0.06em', textTransform: 'uppercase', marginBottom: 8 }}>
                        {card.label}
                    </div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: '#111', letterSpacing: '-0.03em', lineHeight: 1 }}>
                        {card.value}
                    </div>
                    {card.sub && (
                        <div style={{ fontSize: 11, color: '#ccc', marginTop: 5 }}>{card.sub}</div>
                    )}
                </div>
            ))}
        </div>
    );
}