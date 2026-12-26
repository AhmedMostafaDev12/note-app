export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

async function request(path, { method = "GET", body, token, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body && !form) headers["Content-Type"] = "application/json";

  const res = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: form ? form : body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail = Array.isArray(data.detail)
      ? data.detail.map((d) => `${d.loc?.slice(-1)[0]}: ${d.msg}`).join(", ")
      : data.detail;
    throw new Error(detail || `Request failed (${res.status})`);
  }
  return data;
}

export const api = {
  config: () => request("/api/config"),
  stats: () => request("/api/stats"),
  courses: () => request("/api/courses"),
  notes: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== "" && v != null));
    return request(`/api/notes?${qs}`);
  },
  note: (id) => request(`/api/notes/${id}`),
  upload: (formData) => request("/api/notes", { method: "POST", form: formData }),
  rate: (id, score) => request(`/api/notes/${id}/ratings`, { method: "POST", body: { score, rater_id: raterId() } }),
  downloadUrl: (id) => `${API_URL}/api/notes/${id}/download`,
  login: (password) => request("/api/admin/login", { method: "POST", body: { password } }),
  remove: (id, token) => request(`/api/admin/notes/${id}`, { method: "DELETE", token }),
};

// ---- small browser-side helpers (all wrapped: storage can be unavailable) ----
function store() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function raterId() {
  const s = store();
  let id = s?.getItem("snh_rater");
  if (!id) {
    id = (crypto.randomUUID?.() || Math.random().toString(36).slice(2) + Date.now().toString(36)).replace(/-/g, "");
    s?.setItem("snh_rater", id);
  }
  return id;
}

export function myRating(noteId) {
  try {
    return JSON.parse(store()?.getItem("snh_ratings") || "{}")[noteId] || 0;
  } catch {
    return 0;
  }
}

export function saveMyRating(noteId, score) {
  try {
    const all = JSON.parse(store()?.getItem("snh_ratings") || "{}");
    all[noteId] = score;
    store()?.setItem("snh_ratings", JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
}

export function timeAgo(iso) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 172800) return "yesterday";
  return `${Math.floor(s / 86400)}d ago`;
}

export function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
