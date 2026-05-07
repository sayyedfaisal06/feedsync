import { useState } from "react";
import { Topbar } from "../components/Topbar";
import { useConfig } from "../FeedSyncContext";

const MASTER_KEY = import.meta.env.VITE_MASTER_KEY ?? "";

export function SettingsPage() {
  const { apiUrl } = useConfig();
  const [retention, setRetention] = useState("30");
  const [saved, setSaved] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [cleared, setCleared] = useState(false);

  function save() {
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  async function clearEvents() {
    if (!confirm("Delete all events? This cannot be undone.")) return;
    setClearing(true);
    const res = await fetch(`${apiUrl}/events`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${MASTER_KEY}` },
    });
    if (res.ok) {
      setCleared(true);
      setTimeout(() => setCleared(false), 2000);
    }
    setClearing(false);
  }

  const inputStyle: React.CSSProperties = {
    background: "#f7f7f7",
    border: "1px solid #e2e2e2",
    borderRadius: 8,
    padding: "8px 12px",
    fontSize: 13,
    color: "#333",
    fontFamily: "inherit",
    width: "100%",
  };

  return (
    <>
      <Topbar title="Settings" sub="Project configuration" userId="u1" />
      <div
        style={{
          flex: 1,
          padding: "24px",
          maxWidth: 720,
          width: "100%",
          margin: "0 auto",
        }}
      >
        {/* project info */}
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
              fontSize: 14,
              fontWeight: 600,
              color: "#111",
              marginBottom: 16,
            }}
          >
            Project
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: "#bbb",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                Project name
              </div>
              <input defaultValue="My App" style={inputStyle} />
            </div>
            <div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 600,
                  color: "#bbb",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  marginBottom: 6,
                }}
              >
                API URL
              </div>
              <input
                defaultValue={apiUrl}
                style={{ ...inputStyle, color: "#888" }}
                readOnly
              />
            </div>
          </div>
        </div>

        {/* data retention */}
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
              fontSize: 14,
              fontWeight: 600,
              color: "#111",
              marginBottom: 4,
            }}
          >
            Data retention
          </div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
            Events older than this will be automatically deleted
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="number"
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
              style={{ ...inputStyle, width: 100 }}
              min="1"
              max="365"
            />
            <span style={{ fontSize: 13, color: "#555" }}>days</span>
          </div>
          <div style={{ fontSize: 12, color: "#bbb", marginTop: 8 }}>
            Currently keeping events for{" "}
            <strong style={{ color: "#555" }}>{retention} days</strong>
          </div>
        </div>

        {/* danger zone */}
        <div
          style={{
            background: "#fff",
            border: "1px solid #fecaca",
            borderRadius: 12,
            padding: "20px",
            marginBottom: 20,
          }}
        >
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "#dc2626",
              marginBottom: 4,
            }}
          >
            Danger zone
          </div>
          <div style={{ fontSize: 13, color: "#888", marginBottom: 16 }}>
            These actions are irreversible
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "14px 0",
              borderBottom: "1px solid #fef2f2",
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 500, color: "#111" }}>
                Clear all events
              </div>
              <div style={{ fontSize: 12, color: "#bbb", marginTop: 2 }}>
                Delete all events from the database
              </div>
            </div>
            <button
              onClick={clearEvents}
              disabled={clearing}
              style={{
                padding: "7px 16px",
                borderRadius: 7,
                background: cleared ? "#22c55e" : "#fff",
                color: cleared ? "#fff" : "#dc2626",
                border: `1px solid ${cleared ? "#22c55e" : "#fecaca"}`,
                fontSize: 12,
                fontWeight: 600,
                cursor: clearing ? "not-allowed" : "pointer",
                fontFamily: "inherit",
                transition: "all 0.2s",
              }}
            >
              {cleared ? "✓ Cleared" : clearing ? "Clearing..." : "Clear events"}
            </button>
          </div>
        </div>

        {/* save */}
        <button
          onClick={save}
          style={{
            padding: "9px 24px",
            borderRadius: 8,
            background: saved ? "#22c55e" : "#0069A9",
            color: "#fff",
            border: "none",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "inherit",
            transition: "background 0.2s",
          }}
        >
          {saved ? "✓ Saved" : "Save changes"}
        </button>
      </div>
    </>
  );
}
