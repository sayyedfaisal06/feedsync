import { useEffect, useState } from "react";
import { Topbar } from "../components/Topbar";
import { client } from "../useGlobalFeed";
import { FeedEvent } from "@feedsync/sdk";

function groupByHour(events: FeedEvent[]) {
  const map = new Map<string, number>();
  for (const e of events) {
    const hour = new Date(e.created_at).toISOString().slice(0, 13) + ":00";
    map.set(hour, (map.get(hour) ?? 0) + 1);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .slice(-24);
}

function groupByType(events: FeedEvent[]) {
  const map = new Map<string, number>();
  for (const e of events) {
    map.set(e.type, (map.get(e.type) ?? 0) + 1);
  }
  return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
}

const TYPE_COLORS = [
  "#0069A9",
  "#22c55e",
  "#f59e0b",
  "#8b5cf6",
  "#ef4444",
  "#06b6d4",
];

export function AnalyticsPage() {
  const [events, setEvents] = useState<FeedEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    client.getEvents({ limit: 200 }).then((data) => {
      setEvents(data);
      setLoading(false);
    });
  }, []);

  const byHour = groupByHour(events);
  const byType = groupByType(events);
  const maxHourCount = Math.max(...byHour.map(([, c]) => c), 1);
  const maxTypeCount = Math.max(...byType.map(([, c]) => c), 1);

  return (
    <>
      <Topbar
        title="Analytics"
        sub="Event trends and breakdowns"
        userId="u1"
      />
      <div
        style={{
          flex: 1,
          padding: "24px",
          maxWidth: 960,
          width: "100%",
          margin: "0 auto",
        }}
      >
        {/* events over time */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #ebebeb",
            borderRadius: 12,
            padding: "20px",
            marginBottom: 16,
          }}
        >
          <div
            style={{
              fontSize: 13,
              fontWeight: 600,
              color: "#111",
              marginBottom: 4,
            }}
          >
            Events over time
          </div>
          <div style={{ fontSize: 11, color: "#bbb", marginBottom: 20 }}>
            Last 24 hours by hour
          </div>
          {loading ? (
            <div
              style={{
                height: 120,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#bbb",
                fontSize: 13,
              }}
            >
              Loading...
            </div>
          ) : byHour.length === 0 ? (
            <div
              style={{
                height: 120,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#bbb",
                fontSize: 13,
              }}
            >
              No data yet
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: 4,
                height: 120,
              }}
            >
              {byHour.map(([hour, count]) => (
                <div
                  key={hour}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <div style={{ fontSize: 9, color: "#bbb" }}>{count}</div>
                  <div
                    title={`${hour}: ${count} events`}
                    style={{
                      width: "100%",
                      height: Math.max(4, (count / maxHourCount) * 90),
                      background: "#0069A9",
                      borderRadius: "3px 3px 0 0",
                      opacity: 0.8,
                      transition: "opacity 0.1s",
                      cursor: "pointer",
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.opacity = "1")}
                    onMouseLeave={(e) =>
                      (e.currentTarget.style.opacity = "0.8")
                    }
                  />
                  <div
                    style={{
                      fontSize: 8,
                      color: "#ddd",
                      transform: "rotate(-45deg)",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {new Date(hour).getHours()}h
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
        >
          {/* event types breakdown */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #ebebeb",
              borderRadius: 12,
              padding: "20px",
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#111",
                marginBottom: 4,
              }}
            >
              Event types
            </div>
            <div style={{ fontSize: 11, color: "#bbb", marginBottom: 20 }}>
              By volume
            </div>
            {loading ? (
              <div style={{ color: "#bbb", fontSize: 13 }}>Loading...</div>
            ) : byType.length === 0 ? (
              <div style={{ color: "#bbb", fontSize: 13 }}>No data yet</div>
            ) : (
              <div
                style={{ display: "flex", flexDirection: "column", gap: 12 }}
              >
                {byType.map(([type, count], i) => (
                  <div key={type}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        marginBottom: 5,
                      }}
                    >
                      <span
                        style={{ fontSize: 12, fontWeight: 500, color: "#333" }}
                      >
                        {type.replace(/_/g, " ")}
                      </span>
                      <span style={{ fontSize: 12, color: "#aaa" }}>
                        {count}
                      </span>
                    </div>
                    <div
                      style={{
                        height: 6,
                        background: "#f0f0f0",
                        borderRadius: 99,
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${(count / maxTypeCount) * 100}%`,
                          background: TYPE_COLORS[i % TYPE_COLORS.length],
                          borderRadius: 99,
                          transition: "width 0.3s",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* summary stats */}
          <div
            style={{
              background: "#fff",
              border: "1px solid #ebebeb",
              borderRadius: 12,
              padding: "20px",
            }}
          >
            <div
              style={{
                fontSize: 13,
                fontWeight: 600,
                color: "#111",
                marginBottom: 4,
              }}
            >
              Summary
            </div>
            <div style={{ fontSize: 11, color: "#bbb", marginBottom: 20 }}>
              Key metrics
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {[
                {
                  label: "Total events",
                  value: events.length.toLocaleString(),
                },
                {
                  label: "Unique users",
                  value: new Set(events.map((e) => e.user_id)).size.toString(),
                },
                { label: "Event types", value: byType.length.toString() },
                {
                  label: "Avg events/user",
                  value: events.length
                    ? (
                        events.length /
                        Math.max(new Set(events.map((e) => e.user_id)).size, 1)
                      ).toFixed(1)
                    : "0",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    paddingBottom: 14,
                    borderBottom: "1px solid #f5f5f5",
                  }}
                >
                  <span style={{ fontSize: 13, color: "#555" }}>
                    {item.label}
                  </span>
                  <span
                    style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: "#111",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
