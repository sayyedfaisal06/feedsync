import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Topbar } from "../components/Topbar";
import { client } from "../useGlobalFeed";

interface UserStat {
  user_id: string;
  event_count: number;
  last_seen: string;
  top_type: string;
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

function getInitials(userId: string) {
  return userId.slice(0, 2).toUpperCase();
}

export function UsersPage() {
  const [users, setUsers] = useState<UserStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      const events = await client.getEvents({ limit: 200 });
      const map = new Map<string, UserStat>();

      for (const e of events) {
        if (!map.has(e.user_id)) {
          map.set(e.user_id, {
            user_id: e.user_id,
            event_count: 0,
            last_seen: e.created_at,
            top_type: e.type,
          });
        }
        const u = map.get(e.user_id)!;
        u.event_count++;
        if (new Date(e.created_at) > new Date(u.last_seen)) {
          u.last_seen = e.created_at;
        }
      }

      setUsers(
        Array.from(map.values()).sort((a, b) => b.event_count - a.event_count),
      );
      setLoading(false);
    }
    load();
  }, []);

  const filtered = users.filter((u) =>
    u.user_id.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <>
      <Topbar
        title="Users"
        sub="All users with activity"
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
        {/* stats */}
        <div style={{ display: "flex", gap: 10, marginBottom: 20 }}>
          {[
            { label: "Total users", value: users.length },
            {
              label: "Total events",
              value: users
                .reduce((a, u) => a + u.event_count, 0)
                .toLocaleString(),
            },
          ].map((card) => (
            <div
              key={card.label}
              style={{
                background: "#fff",
                border: "1px solid #ebebeb",
                borderRadius: 12,
                padding: "16px 20px",
                flex: 1,
              }}
            >
              <div
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  color: "#bbb",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  marginBottom: 8,
                }}
              >
                {card.label}
              </div>
              <div
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: "#111",
                  letterSpacing: "-0.03em",
                }}
              >
                {card.value}
              </div>
            </div>
          ))}
        </div>

        {/* table */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #ebebeb",
            borderRadius: 12,
            overflow: "hidden",
          }}
        >
          {/* toolbar */}
          <div
            style={{
              padding: "12px 18px",
              borderBottom: "1px solid #f5f5f5",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <span style={{ fontSize: 13, fontWeight: 600, color: "#111" }}>
              All users
            </span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users..."
              style={{
                background: "#f7f7f7",
                border: "1px solid #e2e2e2",
                borderRadius: 7,
                padding: "5px 10px",
                fontSize: 12,
                color: "#333",
                width: 200,
                fontFamily: "inherit",
              }}
            />
          </div>

          {/* head */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 120px 140px 120px",
              gap: 12,
              padding: "8px 18px",
              background: "#fafafa",
              borderBottom: "1px solid #f0f0f0",
            }}
          >
            {["User", "Events", "Last seen", "Top type"].map((h, i) => (
              <div
                key={h}
                style={{
                  fontSize: 10,
                  fontWeight: 700,
                  color: "#ccc",
                  letterSpacing: "0.07em",
                  textTransform: "uppercase",
                  textAlign: i > 0 ? "right" : "left",
                }}
              >
                {h}
              </div>
            ))}
          </div>

          {/* rows */}
          {loading && (
            <div
              style={{
                padding: 48,
                textAlign: "center",
                color: "#bbb",
                fontSize: 13,
              }}
            >
              Loading users...
            </div>
          )}
          {!loading && filtered.length === 0 && (
            <div
              style={{
                padding: 48,
                textAlign: "center",
                color: "#bbb",
                fontSize: 13,
              }}
            >
              No users found
            </div>
          )}
          {filtered.map((u) => (
            <div
              key={u.user_id}
              onClick={() => navigate(`/activity?user=${u.user_id}`)}
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 120px 140px 120px",
                gap: 12,
                padding: "11px 18px",
                borderBottom: "1px solid #f5f5f5",
                alignItems: "center",
                cursor: "pointer",
                transition: "background 0.1s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "#fafafa")
              }
              onMouseLeave={(e) => (e.currentTarget.style.background = "#fff")}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <div
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    background: "#e8f4fb",
                    border: "1px solid #c8e4f5",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: 10,
                    fontWeight: 700,
                    color: "#0069A9",
                    flexShrink: 0,
                  }}
                >
                  {getInitials(u.user_id)}
                </div>
                <span style={{ fontSize: 13, fontWeight: 500, color: "#111" }}>
                  {u.user_id}
                </span>
              </div>
              <div
                style={{
                  fontSize: 13,
                  color: "#555",
                  textAlign: "right",
                  fontWeight: 500,
                }}
              >
                {u.event_count.toLocaleString()}
              </div>
              <div style={{ fontSize: 12, color: "#aaa", textAlign: "right" }}>
                {timeAgo(u.last_seen)}
              </div>
              <div style={{ textAlign: "right" }}>
                <span
                  style={{
                    background: "#e8f4fb",
                    color: "#0069A9",
                    borderRadius: 5,
                    padding: "2px 8px",
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.04em",
                    textTransform: "uppercase",
                  }}
                >
                  {u.top_type.replace(/_/g, " ")}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
