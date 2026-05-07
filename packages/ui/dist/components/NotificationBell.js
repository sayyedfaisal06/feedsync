import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from "react";
import { FeedSync } from "@feedsync/sdk";
export function NotificationBell({ userId, apiUrl, apiKey, limit = 10, zIndex = 9999, }) {
    const [events, setEvents] = useState([]);
    const [unread, setUnread] = useState(0);
    const [open, setOpen] = useState(false);
    const clientRef = useRef(null);
    const ref = useRef(null);
    useEffect(() => {
        clientRef.current = new FeedSync({ apiUrl, ...(apiKey ? { apiKey } : {}) });
    }, [apiUrl, apiKey]);
    if (!clientRef.current) {
        clientRef.current = new FeedSync({ apiUrl, ...(apiKey ? { apiKey } : {}) });
    }
    useEffect(() => {
        let active = true;
        clientRef
            .current.getFeed(userId, limit)
            .then((data) => {
            if (active)
                setEvents(data);
        })
            .catch(() => { }); // silently fail — bell still works for live events
        return () => {
            active = false;
        };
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
                // cap at limit
                setEvents((prev) => [event, ...prev].slice(0, limit));
                setUnread((n) => n + 1);
            });
        }, 50);
        return () => {
            active = false;
            clearTimeout(timer);
            unsub?.();
        };
    }, [userId, limit, apiUrl, apiKey]);
    // close on outside click
    useEffect(() => {
        function handle(e) {
            if (ref.current && !ref.current.contains(e.target)) {
                setOpen(false);
            }
        }
        document.addEventListener("mousedown", handle);
        return () => document.removeEventListener("mousedown", handle);
    }, []);
    function handleOpen() {
        setOpen((o) => !o);
        setUnread(0);
    }
    return (_jsxs("div", { ref: ref, style: {
            position: "relative",
            display: "inline-block",
            fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }, children: [_jsxs("button", { onClick: handleOpen, style: {
                    position: "relative",
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    border: "1px solid #e2e8f0",
                    background: open ? "#f8fafc" : "#fff",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    transition: "all 0.15s",
                }, children: [_jsxs("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "#64748b", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", children: [_jsx("path", { d: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" }), _jsx("path", { d: "M13.73 21a2 2 0 0 1-3.46 0" })] }), unread > 0 && (_jsx("span", { style: {
                            position: "absolute",
                            top: -4,
                            right: -4,
                            background: "#ef4444",
                            color: "#fff",
                            borderRadius: 10,
                            fontSize: 10,
                            fontWeight: 600,
                            minWidth: 16,
                            height: 16,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            padding: "0 4px",
                            border: "2px solid #fff",
                        }, children: unread > 9 ? "9+" : unread }))] }), open && (_jsxs("div", { style: {
                    position: "absolute",
                    top: 44,
                    right: 0,
                    width: 320,
                    maxHeight: 400,
                    background: "#fff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
                    overflow: "hidden",
                    zIndex,
                }, children: [_jsx("div", { style: {
                            padding: "12px 16px",
                            borderBottom: "1px solid #f1f5f9",
                            fontSize: 13,
                            fontWeight: 600,
                            color: "#0f172a",
                        }, children: "Notifications" }), _jsx("div", { style: { overflowY: "auto", maxHeight: 340 }, children: events.length === 0 ? (_jsx("div", { style: {
                                padding: 32,
                                textAlign: "center",
                                color: "#94a3b8",
                                fontSize: 13,
                            }, children: "No notifications" })) : (events.map((e) => (_jsxs("div", { style: {
                                padding: "12px 16px",
                                borderBottom: "1px solid #f8fafc",
                                display: "flex",
                                gap: 10,
                                alignItems: "flex-start",
                            }, children: [_jsx("div", { style: {
                                        width: 8,
                                        height: 8,
                                        borderRadius: "50%",
                                        background: "#6366f1",
                                        marginTop: 4,
                                        flexShrink: 0,
                                    } }), _jsxs("div", { style: { flex: 1, minWidth: 0 }, children: [_jsx("div", { style: {
                                                fontSize: 13,
                                                color: "#0f172a",
                                                fontWeight: 500,
                                                marginBottom: 2,
                                            }, children: e.type.replace(/_/g, " ") }), _jsx("div", { style: {
                                                fontSize: 12,
                                                color: "#94a3b8",
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                            }, children: JSON.stringify(e.data) })] }), _jsx("div", { style: {
                                        fontSize: 11,
                                        color: "#cbd5e1",
                                        whiteSpace: "nowrap",
                                    }, children: new Date(e.created_at).toLocaleTimeString([], {
                                        hour: "2-digit",
                                        minute: "2-digit",
                                    }) })] }, e.id)))) })] }))] }));
}
