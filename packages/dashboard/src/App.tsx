import { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Topbar } from './components/Topbar';
import { StatCards } from './components/StatCards';
import { EventComposer } from './components/EventComposer';
import { EventFeed } from './components/EventFeed';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ConnectionBanner } from './components/ConnectionBanner';
import { StatCardSkeleton, EventRowSkeleton } from './components/Skeleton';
import { useGlobalFeed, useStats } from './useGlobalFeed';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3001';
const API_KEY = import.meta.env.VITE_API_KEY ?? 'testkey';

export default function App() {
    const [userFilter, setUserFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('');

    const { events, allTypes, connected, loading, loadingMore, hasMore, newIdsRef, loadMore } = useGlobalFeed({
        userId: userFilter || undefined,
        type: typeFilter || undefined,
    });

    const stats = useStats();

    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: '#f0f2f5' }}>
            <Sidebar />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
                <Topbar userId={userFilter || 'u1'} apiUrl={API_URL} apiKey={API_KEY} />
                <div style={{ flex: 1, padding: '24px', maxWidth: 960, width: '100%', margin: '0 auto' }}>

                    <ConnectionBanner connected={connected} loading={loading} />

                    <ErrorBoundary>
                        {stats
                            ? <StatCards stats={stats} />
                            : (
                                <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                                    {[0, 1, 2, 3].map(i => <StatCardSkeleton key={i} />)}
                                </div>
                            )
                        }
                    </ErrorBoundary>

                    <ErrorBoundary>
                        <EventComposer />
                    </ErrorBoundary>

                    <ErrorBoundary>
                        {loading
                            ? (
                                <div style={{ background: '#fff', border: '1px solid #ebebeb', borderRadius: 12, overflow: 'hidden' }}>
                                    {[0, 1, 2, 3, 4].map(i => <EventRowSkeleton key={i} />)}
                                </div>
                            )
                            : (
                                <EventFeed
                                    events={events}
                                    allTypes={allTypes}
                                    connected={connected}
                                    loading={loading}
                                    loadingMore={loadingMore}
                                    hasMore={hasMore}
                                    newIdsRef={newIdsRef}
                                    userFilter={userFilter}
                                    typeFilter={typeFilter}
                                    onUserFilterChange={setUserFilter}
                                    onTypeFilterChange={setTypeFilter}
                                    onLoadMore={loadMore}
                                />
                            )
                        }
                    </ErrorBoundary>

                </div>
            </div>
        </div>
    );
}