import { useEffect, useState } from "react";
import { Topbar } from "../components/Topbar";
import { useConfig } from "../FeedSyncContext";

const MASTER_KEY = import.meta.env.VITE_MASTER_KEY ?? "";
const CONFIGURED_PROJECT_ID = import.meta.env.VITE_PROJECT_ID ?? "";

interface Project {
  id: string;
  name: string;
  created_at: string;
  key_count: number;
}

interface ApiKey {
  id: string;
  name: string;
  project_id: string;
  last_used_at: string | null;
  created_at: string;
}

function timeAgo(dateStr: string | null): string {
  if (!dateStr) return "Never";
  const diff = Date.now() - new Date(dateStr).getTime();
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export function ApiKeysPage() {
  const { apiUrl } = useConfig();

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState(CONFIGURED_PROJECT_ID);
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [loadingKeys, setLoadingKeys] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [creating, setCreating] = useState(false);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [deletingProject, setDeletingProject] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);

  async function loadProjects() {
    setLoadingProjects(true);
    const res = await fetch(`${apiUrl}/auth/projects`, {
      headers: { Authorization: `Bearer ${MASTER_KEY}` },
    });
    if (res.ok) {
      const data: Project[] = await res.json();
      setProjects(data);
      if (!selectedProjectId && data.length > 0) {
        setSelectedProjectId(data[0].id);
      }
    }
    setLoadingProjects(false);
  }

  async function loadKeys(projectId: string) {
    if (!projectId) return;
    setLoadingKeys(true);
    const res = await fetch(`${apiUrl}/auth/keys?projectId=${projectId}`, {
      headers: { Authorization: `Bearer ${MASTER_KEY}` },
    });
    if (res.ok) setKeys(await res.json());
    else setKeys([]);
    setLoadingKeys(false);
  }

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (selectedProjectId) loadKeys(selectedProjectId);
    else setKeys([]);
  }, [selectedProjectId]);

  async function createProject() {
    if (!newProjectName.trim()) return;
    setCreatingProject(true);
    const res = await fetch(`${apiUrl}/auth/projects`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${MASTER_KEY}` },
      body: JSON.stringify({ name: newProjectName }),
    });
    if (res.ok) {
      const data = await res.json();
      setNewProjectName("");
      setNewKey(data.api_key.key);
      await loadProjects();
      setSelectedProjectId(data.project.id);
    }
    setCreatingProject(false);
  }

  async function deleteProject(id: string) {
    setDeletingProject(id);
    const res = await fetch(`${apiUrl}/auth/projects/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${MASTER_KEY}` },
    });
    if (res.ok) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      if (selectedProjectId === id) {
        const remaining = projects.filter((p) => p.id !== id);
        setSelectedProjectId(remaining[0]?.id ?? "");
      }
    }
    setDeletingProject(null);
  }

  async function createKey() {
    if (!newKeyName.trim() || !selectedProjectId) return;
    setCreating(true);
    const res = await fetch(`${apiUrl}/auth/keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${MASTER_KEY}` },
      body: JSON.stringify({ projectId: selectedProjectId, name: newKeyName }),
    });
    if (res.ok) {
      const data = await res.json();
      setNewKey(data.key);
      setNewKeyName("");
      loadKeys(selectedProjectId);
    }
    setCreating(false);
  }

  async function revokeKey(id: string) {
    setRevoking(id);
    const res = await fetch(`${apiUrl}/auth/keys/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${MASTER_KEY}` },
    });
    if (res.ok) setKeys((prev) => prev.filter((k) => k.id !== id));
    setRevoking(null);
  }

  const selectedProject = projects.find((p) => p.id === selectedProjectId);
  const isConfiguredProject = selectedProjectId === CONFIGURED_PROJECT_ID;

  const rowStyle: React.CSSProperties = {
    display: "grid",
    gridTemplateColumns: "1fr 80px 140px 80px",
    gap: 12,
    padding: "12px 18px",
    borderBottom: "1px solid #f5f5f5",
    alignItems: "center",
  };

  return (
    <>
      <Topbar title="API Keys" sub="Manage your project's API keys" userId="u1" />
      <div style={{ flex: 1, padding: "24px", maxWidth: 960, width: "100%", margin: "0 auto" }}>

        {/* new key revealed */}
        {newKey && (
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: "16px 20px", marginBottom: 20 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: "#15803d", marginBottom: 8 }}>
              ✓ New API key created — copy it now, it won't be shown again
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <code style={{ flex: 1, background: "#fff", border: "1px solid #bbf7d0", borderRadius: 6, padding: "8px 12px", fontSize: 12, fontFamily: "ui-monospace, monospace", color: "#111" }}>
                {newKey}
              </code>
              <button onClick={() => navigator.clipboard.writeText(newKey)} style={{ padding: "7px 14px", borderRadius: 7, background: "#15803d", color: "#fff", border: "none", fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                Copy
              </button>
              <button onClick={() => setNewKey(null)} style={{ padding: "7px 14px", borderRadius: 7, background: "#fff", color: "#555", border: "1px solid #e2e2e2", fontSize: 12, cursor: "pointer", fontFamily: "inherit" }}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* projects panel */}
        <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 16, alignItems: "start" }}>

          {/* left: project list */}
          <div>
            <div style={{ background: "#fff", border: "1px solid #ebebeb", borderRadius: 12, overflow: "hidden", marginBottom: 12 }}>
              <div style={{ padding: "12px 16px", borderBottom: "1px solid #f5f5f5", fontSize: 12, fontWeight: 600, color: "#111" }}>
                Projects
              </div>
              {loadingProjects ? (
                <div style={{ padding: 24, textAlign: "center", color: "#bbb", fontSize: 12 }}>Loading...</div>
              ) : projects.length === 0 ? (
                <div style={{ padding: 24, textAlign: "center", color: "#bbb", fontSize: 12 }}>No projects yet</div>
              ) : (
                projects.map((p) => (
                  <div
                    key={p.id}
                    onClick={() => setSelectedProjectId(p.id)}
                    style={{
                      padding: "10px 16px",
                      borderBottom: "1px solid #f5f5f5",
                      cursor: "pointer",
                      background: p.id === selectedProjectId ? "#f0f7ff" : "#fff",
                      borderLeft: p.id === selectedProjectId ? "3px solid #0069A9" : "3px solid transparent",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, color: "#111", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {p.name}
                      </div>
                      <div style={{ fontSize: 10, color: "#bbb", marginTop: 2, fontFamily: "ui-monospace, monospace" }}>
                        {p.id.slice(0, 8)}…
                      </div>
                      {p.id === CONFIGURED_PROJECT_ID && (
                        <span style={{ fontSize: 9, fontWeight: 700, background: "#e8f4fb", color: "#0069A9", padding: "1px 6px", borderRadius: 10, display: "inline-block", marginTop: 3 }}>
                          .env
                        </span>
                      )}
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteProject(p.id); }}
                      disabled={deletingProject === p.id}
                      style={{ flexShrink: 0, padding: "3px 8px", borderRadius: 5, background: "#fff", color: "#ef4444", border: "1px solid #fecaca", fontSize: 10, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}
                    >
                      {deletingProject === p.id ? "…" : "Delete"}
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* create project */}
            <div style={{ background: "#fff", border: "1px solid #ebebeb", borderRadius: 12, padding: "14px 16px" }}>
              <div style={{ fontSize: 12, fontWeight: 600, color: "#111", marginBottom: 10 }}>New project</div>
              <input
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && createProject()}
                placeholder="Project name"
                style={{ width: "100%", background: "#f7f7f7", border: "1px solid #e2e2e2", borderRadius: 7, padding: "6px 10px", fontSize: 12, color: "#333", fontFamily: "inherit", boxSizing: "border-box", marginBottom: 8 }}
              />
              <button
                onClick={createProject}
                disabled={creatingProject || !newProjectName.trim()}
                style={{ width: "100%", padding: "7px", borderRadius: 7, background: creatingProject ? "#7fb8d4" : "#0069A9", color: "#fff", border: "none", fontSize: 12, fontWeight: 600, cursor: creatingProject ? "not-allowed" : "pointer", fontFamily: "inherit" }}
              >
                {creatingProject ? "Creating..." : "Create project"}
              </button>
            </div>
          </div>

          {/* right: keys for selected project */}
          <div>
            {!selectedProject ? (
              <div style={{ background: "#fff", border: "1px solid #ebebeb", borderRadius: 12, padding: 40, textAlign: "center", color: "#bbb", fontSize: 13 }}>
                Select a project to manage its API keys
              </div>
            ) : (
              <>
                {/* project header */}
                <div style={{ background: "#fff", border: "1px solid #ebebeb", borderRadius: 12, padding: "14px 18px", marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 600, color: "#111" }}>{selectedProject.name}</div>
                      <div style={{ fontSize: 11, color: "#bbb", fontFamily: "ui-monospace, monospace", marginTop: 2 }}>{selectedProject.id}</div>
                    </div>
                    {!isConfiguredProject && CONFIGURED_PROJECT_ID && (
                      <span style={{ fontSize: 11, color: "#f59e0b", background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 6, padding: "3px 8px" }}>
                        Not in .env
                      </span>
                    )}
                  </div>
                </div>

                {/* create key */}
                <div style={{ background: "#fff", border: "1px solid #ebebeb", borderRadius: 12, padding: "14px 18px", marginBottom: 12 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#111", marginBottom: 10 }}>Add API key</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && createKey()}
                      placeholder="Key name (e.g. Production)"
                      style={{ flex: 1, background: "#f7f7f7", border: "1px solid #e2e2e2", borderRadius: 8, padding: "8px 12px", fontSize: 13, color: "#333", fontFamily: "inherit" }}
                    />
                    <button
                      onClick={createKey}
                      disabled={creating || !newKeyName.trim()}
                      style={{ padding: "8px 18px", borderRadius: 8, background: creating ? "#7fb8d4" : "#0069A9", color: "#fff", border: "none", fontSize: 13, fontWeight: 600, cursor: creating ? "not-allowed" : "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}
                    >
                      {creating ? "Creating..." : "Create key"}
                    </button>
                  </div>
                </div>

                {/* keys list */}
                <div style={{ background: "#fff", border: "1px solid #ebebeb", borderRadius: 12, overflow: "hidden" }}>
                  <div style={{ padding: "12px 18px", borderBottom: "1px solid #f5f5f5" }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: "#111" }}>
                      {keys.length} {keys.length === 1 ? "key" : "keys"}
                    </span>
                  </div>
                  <div style={{ ...rowStyle, padding: "8px 18px", background: "#fafafa", borderBottom: "1px solid #f0f0f0" }}>
                    {["Name", "Keys", "Created", "Last used", ""].map((h, i) => (
                      <div key={i} style={{ fontSize: 10, fontWeight: 700, color: "#ccc", letterSpacing: "0.07em", textTransform: "uppercase" as const }}>{h}</div>
                    ))}
                  </div>
                  {loadingKeys && (
                    <div style={{ padding: 32, textAlign: "center", color: "#bbb", fontSize: 13 }}>Loading keys...</div>
                  )}
                  {!loadingKeys && keys.length === 0 && (
                    <div style={{ padding: 32, textAlign: "center", color: "#bbb", fontSize: 13 }}>No keys yet</div>
                  )}
                  {keys.map((key) => (
                    <div key={key.id} style={rowStyle}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 500, color: "#111" }}>{key.name}</div>
                        <div style={{ fontSize: 11, color: "#bbb", marginTop: 2 }}>fs_live_••••••••</div>
                      </div>
                      <div style={{ fontSize: 12, color: "#aaa" }}>{timeAgo(key.created_at)}</div>
                      <div style={{ fontSize: 12, color: "#aaa" }}>{timeAgo(key.last_used_at)}</div>
                      <div style={{ textAlign: "right" as const }}>
                        <button
                          onClick={() => revokeKey(key.id)}
                          disabled={revoking === key.id}
                          style={{ padding: "5px 12px", borderRadius: 6, background: "#fff", color: "#ef4444", border: "1px solid #fecaca", fontSize: 11, fontWeight: 600, cursor: revoking === key.id ? "not-allowed" : "pointer", fontFamily: "inherit" }}
                        >
                          {revoking === key.id ? "..." : "Revoke"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
