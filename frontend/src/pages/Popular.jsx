import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import NoteCard, { EmptyState } from "../components/NoteCard.jsx";

const TABS = [
  ["popular", "most downloaded"],
  ["top_rated", "top rated"],
];

export default function Popular() {
  const [tab, setTab] = useState("popular");
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.notes({ sort: tab, limit: 10 }).then((r) => setNotes(r.items)).finally(() => setLoading(false));
  }, [tab]);

  const replaceNote = (u) => setNotes((l) => l.map((n) => (n.note_id === u.note_id ? { ...n, ...u } : n)));

  return (
    <div className="narrow wide">
      <h1 className="hand hand-xl">what everyone is reading</h1>
      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={`tab ${tab === key ? "active" : ""}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      <div className="list">
        {loading && <p className="muted">Loading…</p>}
        {!loading && notes.length === 0 && <EmptyState>nothing popular yet — <Link to="/upload">share a note</Link></EmptyState>}
        {notes.map((n, i) => (
          <div key={n.note_id} className="ranked">
            <span className="rank hand">#{i + 1}</span>
            <NoteCard note={n} onChange={replaceNote} />
          </div>
        ))}
      </div>
    </div>
  );
}
