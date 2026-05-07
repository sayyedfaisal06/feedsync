import { useLocation, useNavigate } from "react-router-dom";

const NAV = [
  {
    section: "Overview",
    items: [
      {
        label: "Activity",
        path: "/activity",
        icon: (
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <rect x="14" y="14" width="7" height="7" />
          </svg>
        ),
      },
      {
        label: "Users",
        path: "/users",
        icon: (
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
          </svg>
        ),
      },
      {
        label: "Analytics",
        path: "/analytics",
        icon: (
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
          </svg>
        ),
      },
    ],
  },
  {
    section: "Developer",
    items: [
      {
        label: "SDK Docs",
        path: "/sdk-docs",
        icon: (
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <polyline points="16 18 22 12 16 6" />
            <polyline points="8 6 2 12 8 18" />
          </svg>
        ),
      },
      {
        label: "API Keys",
        path: "/api-keys",
        icon: (
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
        ),
      },
      {
        label: "Settings",
        path: "/settings",
        icon: (
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="12" cy="12" r="3" />
            <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
          </svg>
        ),
      },
    ],
  },
];

export function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div
      style={{
        width: 220,
        background: "#fff",
        borderRight: "1px solid #ebebeb",
        display: "flex",
        flexDirection: "column",
        flexShrink: 0,
        height: "100vh",
        position: "sticky",
        top: 0,
      }}
    >
      {/* logo */}
      <div
        style={{
          padding: "18px 16px 14px",
          display: "flex",
          alignItems: "center",
          gap: 9,
          borderBottom: "1px solid #f5f5f5",
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            background: "#0069A9",
            borderRadius: 8,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <svg
            width="13"
            height="13"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="2.5"
            strokeLinecap="round"
          >
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" />
          </svg>
        </div>
        <span
          style={{
            fontSize: 14,
            fontWeight: 700,
            color: "#111",
            letterSpacing: "-0.02em",
          }}
        >
          FeedSync
        </span>
      </div>

      {/* nav */}
      {NAV.map((group) => (
        <div key={group.section} style={{ padding: "14px 10px 6px" }}>
          <div
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: "#bbb",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              padding: "0 8px",
              marginBottom: 4,
            }}
          >
            {group.section}
          </div>
          {group.items.map((item) => {
            const active = location.pathname === item.path;
            return (
              <div
                key={item.label}
                onClick={() => navigate(item.path)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 9,
                  padding: "7px 8px",
                  borderRadius: 7,
                  cursor: "pointer",
                  color: active ? "#0069A9" : "#888",
                  background: active ? "#e8f4fb" : "transparent",
                  fontSize: 13,
                  fontWeight: 500,
                  marginBottom: 1,
                  transition: "all 0.1s",
                }}
                onMouseEnter={(e) => {
                  if (!active) e.currentTarget.style.background = "#f7f7f7";
                }}
                onMouseLeave={(e) => {
                  if (!active) e.currentTarget.style.background = "transparent";
                }}
              >
                {item.icon}
                {item.label}
              </div>
            );
          })}
        </div>
      ))}

      {/* upgrade */}
      <div
        style={{
          marginTop: "auto",
          padding: 12,
          borderTop: "1px solid #f5f5f5",
        }}
      >
        <div
          style={{
            background: "#0069A9",
            borderRadius: 10,
            padding: 14,
            color: "#fff",
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 2 }}>
            Upgrade to Pro
          </div>
          <div style={{ fontSize: 11, opacity: 0.85, marginBottom: 10 }}>
            Unlimited events & users
          </div>
          <button
            style={{
              background: "rgba(255,255,255,0.2)",
              border: "1px solid rgba(255,255,255,0.3)",
              color: "#fff",
              fontSize: 11,
              fontWeight: 600,
              padding: "5px 12px",
              borderRadius: 6,
              cursor: "pointer",
              fontFamily: "inherit",
              width: "100%",
            }}
          >
            Upgrade now
          </button>
        </div>
      </div>
    </div>
  );
}
