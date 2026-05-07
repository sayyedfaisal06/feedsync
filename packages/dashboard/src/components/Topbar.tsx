import { NotificationBell } from "@feedsync/ui";
import { useConfig } from "../FeedSyncContext";

interface TopbarProps {
  title: string;
  sub: string;
  userId: string;
}

export function Topbar({ title, sub, userId }: TopbarProps) {
  const { apiUrl, apiKey } = useConfig();
  return (
    <div
      style={{
        background: "#fff",
        borderBottom: "1px solid #ebebeb",
        height: 56,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        position: "sticky",
        top: 0,
        zIndex: 10,
        flexShrink: 0,
      }}
    >
      <div>
        <div
          style={{
            fontSize: 15,
            fontWeight: 700,
            color: "#111",
            letterSpacing: "-0.02em",
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 11, color: "#bbb" }}>{sub}</div>
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            background: "#f7f7f7",
            border: "1px solid #ebebeb",
            borderRadius: 8,
            padding: "6px 12px",
            fontSize: 12,
            color: "#bbb",
            width: 190,
          }}
        >
          <svg
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ccc"
            strokeWidth="2.5"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          Search events...
        </div>
        <NotificationBell userId={userId} apiUrl={apiUrl} apiKey={apiKey} />
        <div
          style={{
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "#0069A9",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 11,
            fontWeight: 700,
            color: "#fff",
            flexShrink: 0,
          }}
        >
          FS
        </div>
      </div>
    </div>
  );
}
