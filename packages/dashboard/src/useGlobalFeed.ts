import { useEffect, useRef, useState } from "react";
import { FeedSync, FeedEvent, Stats } from "@feedsync/sdk";

const PAGE_SIZE = 20;

export const client = new FeedSync({
  apiUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3001",
  apiKey: import.meta.env.VITE_DASHBOARD_SECRET,
});

export function useGlobalFeed(filters: { userId?: string; type?: string }) {
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [allTypes, setAllTypes] = useState<string[]>([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const offsetRef = useRef(0);
  const newIdsRef = useRef<Set<string>>(new Set());

  // load initial page whenever filters change
  useEffect(() => {
    setLoading(true);
    offsetRef.current = 0;
    client
      .getEvents({ ...filters, limit: PAGE_SIZE, offset: 0 })
      .then((data) => {
        setEvents(data);
        setHasMore(data.length === PAGE_SIZE);
        offsetRef.current = data.length;
        setLoading(false);
      });
  }, [filters.userId, filters.type]);

  // always load all types unfiltered
  useEffect(() => {
    client
      .getEvents({ limit: 200 })
      .then((data) => {
        const types = Array.from(new Set(data.map((e) => e.type)));
        setAllTypes(types);
      })
      .catch(() => {});
  }, []);

  // load more
  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    const data = await client.getEvents({
      ...filters,
      limit: PAGE_SIZE,
      offset: offsetRef.current,
    });
    setEvents((prev) => [...prev, ...data]);
    setHasMore(data.length === PAGE_SIZE);
    offsetRef.current += data.length;
    setLoadingMore(false);
  }

  // subscribe to global feed

  useEffect(() => {
    let active = true;
    let unsub: (() => void) | null = null;

    const timer = setTimeout(() => {
      if (!active) return;

      unsub = client.subscribe(null, (event) => {
        if (!active) return;
        // ❌ removed: setConnected(true) — don't rely on first event to flip this
        setAllTypes((prev) =>
          prev.includes(event.type) ? prev : [...prev, event.type],
        );
        if (filters.userId && event.user_id !== filters.userId) return;
        if (filters.type && event.type !== filters.type) return;
        newIdsRef.current.add(event.id);
        setTimeout(() => newIdsRef.current.delete(event.id), 600);
        setEvents((prev) => [event, ...prev.slice(0, 99)]);
      });

      // ✅ mark connected as soon as the subscription is established
      if (active) setConnected(true);
    }, 50);

    return () => {
      active = false;
      clearTimeout(timer);
      unsub?.();
      // ✅ reset so a re-subscribe cycle doesn't show stale "connected" state
      setConnected(false);
    };
  }, [filters.userId, filters.type]);

  return {
    events,
    allTypes,
    connected,
    loading,
    loadingMore,
    hasMore,
    newIdsRef,
    loadMore,
  };
}

export function useStats() {
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    client
      .getStats()
      .then(setStats)
      .catch(() => {});
    const interval = setInterval(() => {
      client
        .getStats()
        .then(setStats)
        .catch(() => {});
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  return stats;
}
