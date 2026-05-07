import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { FeedSync } from "@feedsync/sdk";
const TYPE_COLORS = {
    order_created: { bg: "#eff6ff", color: "#1d4ed8" },
    payment_received: { bg: "#f0fdf4", color: "#15803d" },
    comment_added: { bg: "#fdf4ff", color: "#7e22ce" },
    user_signed_up: { bg: "#fff7ed", color: "#c2410c" },
};
const DEFAULT_COLOR = { bg: "#f8fafc", color: "#475569" };
function getColor(type) {
    return TYPE_COLORS[type] ?? DEFAULT_COLOR;
}
function timeAgo(dateStr) {
    const diff = Date.now() - new Date(dateStr).getTime();
    const s = Math.floor(diff / 1000);
    if (s < 60)
        return `${s}s ago`;
    const m = Math.floor(s / 60);
    if (m < 60)
        return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24)
        return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
}
function EventRow({ event }) {
    const { bg, color } = getColor(event.type);
    return (_jsxs("div", { style: {
            display: "flex",
            gap: 12,
            padding: "14px 20px",
            borderBottom: "1px solid #f1f5f9",
            alignItems: "flex-start",
        }, children: [_jsx("span", { style: {
                    background: bg,
                    color,
                    borderRadius: 6,
                    padding: "3px 10px",
                    fontSize: 11,
                    fontWeight: 600,
                    letterSpacing: "0.03em",
                    whiteSpace: "nowrap",
                    marginTop: 1,
                    textTransform: "uppercase",
                }, children: event.type.replace(/_/g, " ") }), _jsxs("div", { style: { flex: 1, minWidth: 0 }, children: [_jsx("div", { style: { fontSize: 12, color: "#94a3b8", marginBottom: 6 }, children: event.user_id }), _jsx("pre", { style: {
                            margin: 0,
                            fontSize: 12,
                            fontFamily: "ui-monospace, monospace",
                            background: "#f8fafc",
                            border: "1px solid #f1f5f9",
                            padding: "8px 12px",
                            borderRadius: 6,
                            overflow: "auto",
                            color: "#334155",
                            lineHeight: 1.6,
                        }, children: JSON.stringify(event.data, null, 2) })] }), _jsx("div", { style: {
                    fontSize: 11,
                    color: "#cbd5e1",
                    whiteSpace: "nowrap",
                    marginTop: 2,
                }, children: timeAgo(event.created_at) })] }));
}
export function ActivityFeed({ userId, apiUrl, apiKey, limit = 20, }) {
    const [events, setEvents] = useState([]);
    const [connected, setConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState("all");
    const clientRef = useRef(null);
    // recreate client when connection params change
    useEffect(() => {
        clientRef.current = new FeedSync({ apiUrl, apiKey });
    }, [apiUrl, apiKey]);
    useEffect(() => {
        setLoading(true);
        clientRef
            .current.getFeed(userId, limit)
            .then((data) => {
            setEvents(data);
            setLoading(false);
        })
            .catch(() => setLoading(false));
    }, [userId, limit, apiUrl, apiKey]);
    useEffect(() => {
        let active = true;
        let unsub = null;
        const timer = setTimeout(() => {
            if (!active)
                return;
            unsub = clientRef.current.subscribe(userId, (event) => {
                if (!active)
                    return;
                setConnected(true);
                // cap at limit to prevent unbounded growth
                setEvents((prev) => [event, ...prev].slice(0, limit));
            });
        }, 50);
        return () => {
            active = false;
            clearTimeout(timer);
            unsub?.();
        };
    }, [userId, limit, apiUrl, apiKey]);
    const types = ["all", ...Array.from(new Set(events.map((e) => e.type)))];
    const filtered = filter === "all" ? events : events.filter((e) => e.type === filter);
    return (_jsxs("div", { style: {
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            border: "1px solid #e2e8f0",
            borderRadius: 12,
            overflow: "hidden",
            background: "#fff",
        }, children: [_jsxs("div", { style: {
                    padding: "16px 20px",
                    borderBottom: "1px solid #f1f5f9",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                }, children: [_jsxs("div", { style: { display: "flex", alignItems: "center", gap: 8 }, children: [_jsx("div", { style: {
                                    width: 7,
                                    height: 7,
                                    borderRadius: "50%",
                                    background: connected ? "#22c55e" : "#e2e8f0",
                                    boxShadow: connected ? "0 0 0 3px #dcfce7" : "none",
                                    transition: "all 0.3s",
                                } }), _jsx("span", { style: { fontSize: 13, fontWeight: 500, color: "#0f172a" }, children: "Activity Feed" }), _jsxs("span", { style: { fontSize: 12, color: "#94a3b8" }, children: ["\u00B7 ", userId] })] }), _jsxs("span", { style: { fontSize: 12, color: "#94a3b8" }, children: [filtered.length, " events"] })] }), _jsx("div", { style: {
                    padding: "10px 20px",
                    borderBottom: "1px solid #f1f5f9",
                    display: "flex",
                    gap: 6,
                    flexWrap: "wrap",
                }, children: types.map((t) => (_jsx("button", { onClick: () => setFilter(t), style: {
                        padding: "3px 10px",
                        borderRadius: 20,
                        border: "1px solid",
                        borderColor: filter === t ? "#6366f1" : "#e2e8f0",
                        background: filter === t ? "#6366f1" : "#fff",
                        color: filter === t ? "#fff" : "#64748b",
                        fontSize: 12,
                        cursor: "pointer",
                        fontWeight: filter === t ? 500 : 400,
                    }, children: t === "all" ? "All" : t.replace(/_/g, " ") }, t))) }), _jsxs("div", { children: [loading && (_jsx("div", { style: {
                            padding: 40,
                            textAlign: "center",
                            color: "#94a3b8",
                            fontSize: 14,
                        }, children: "Loading..." })), !loading && filtered.length === 0 && (_jsx("div", { style: {
                            padding: 40,
                            textAlign: "center",
                            color: "#94a3b8",
                            fontSize: 14,
                        }, children: "No events yet" })), filtered.map((e) => (_jsx(EventRow, { event: e }, e.id)))] })] }));
}
