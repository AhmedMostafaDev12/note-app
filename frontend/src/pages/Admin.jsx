import { useEffect, useState } from "react";
import { api } from "../api.js";
import { SearchIcon } from "../components/Icons.jsx";
import NoteCard, { EmptyState } from "../components/NoteCard.jsx";

function loadToken() {
  try {
    const raw = JSON.parse(sessionStorage.getItem("snh_admin") || "null");
    return raw && raw.expires * 1000 > Date.now() ? raw.token : "";
  } catch {
    return "";
  }
}

export default function Admin() {
  const [token, setToken] = useState(loadToken);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [notes, setNotes] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!token) return;
    const t = setTimeout(() => {
      api.notes({ q, limit: 50 }).then((r) => setNotes(r.items)).catch((e) => setError(e.message));
    }, 300);
    return () => clearTimeout(t);
  }, [token, q]);

  async function login(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await api.login(password);
      try {
        sessionStorage.setItem("snh_admin", JSON.stringify(res));
      } catch { /* ignore */ }
      setToken(res.token);
      setPassword("");
    } catch (err) {
      setError(err.message);
    }
  }

  function logout() {
    try {
      sessionStorage.removeItem("snh_admin");
    } catch { /* ignore */ }
    setToken("");
  }

  async function remove(note) {
    if (!window.confirm(`Remove “${note.title}”? This deletes the file and its ratings.`)) return;
    try {
      await api.remove(note.note_id, token);
      setNotes((l) => l.filter((n) => n.note_id !== note.note_id));
      setMessage(`Removed “${note.title}”.`);
    } catch (err) {
      if (err.message.toLowerCase().includes("token") || err.message.toLowerCase().includes("login")) logout();
      setError(err.message);
    }
  }

  if (!token) {
    return (
      <div className="narrow small-box">
        <h1 className="hand hand-xl">admin corner</h1>
        <form className="card form" onSubmit={login}>
          <label className="field">
            <span className="field-label">Admin password</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoFocus />
          </label>
          {error && <div className="alert alert-error">{error}</div>}
          <button className="btn btn-primary">Sign in</button>
        </form>
      </div>
    );
  }

  return (
    <div className="narrow wide">
      <div className="row-between">
        <h1 className="hand hand-xl">moderate notes</h1>
        <button className="btn btn-outline btn-sm" onClick={logout}>Sign out</button>
      </div>
      <label className="search-box">
        <SearchIcon />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a note by title or topic" />
      </label>
      {message && <div className="alert alert-success">{message}</div>}
      {error && <div className="alert alert-error">{error}</div>}
      <div className="list">
        {notes.length === 0 && <EmptyState>nothing to moderate</EmptyState>}
        {notes.map((n) => (
          <NoteCard key={n.note_id} note={n} onDelete={remove} />
        ))}
      </div>
    </div>
  );
}
