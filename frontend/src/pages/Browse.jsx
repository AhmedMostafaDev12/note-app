import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../api.js";
import { FilterIcon, HelpIcon, SearchIcon, SortIcon } from "../components/Icons.jsx";
import NoteCard, { EmptyState, MiniNoteCard } from "../components/NoteCard.jsx";

const SORT_LABELS = { newest: "newest first", popular: "most downloaded", top_rated: "top rated", title: "A → Z" };
const PAGE = 10;

export default function Browse() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const course = params.get("course") || "";
  const sort = params.get("sort") || "newest";

  const [search, setSearch] = useState(q);
  const [notes, setNotes] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [courses, setCourses] = useState([]);
  const [stats, setStats] = useState(null);
  const [latest, setLatest] = useState([]);
  const [sortOpen, setSortOpen] = useState(false);
  const [filterOpen, setFilterOpen] = useState(!!course);

  useEffect(() => {
    api.courses().then(setCourses).catch(() => {});
    api.stats().then(setStats).catch(() => {});
    api.notes({ sort: "newest", limit: 4 }).then((r) => setLatest(r.items)).catch(() => {});
  }, []);

  useEffect(() => setSearch(q), [q]);

  // debounce typing into the URL
  useEffect(() => {
    const t = setTimeout(() => {
      if (search !== q) update({ q: search });
    }, 350);
    return () => clearTimeout(t);
  }, [search]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .notes({ q, course, sort, limit: PAGE, offset: 0 })
      .then((r) => {
        setNotes(r.items);
        setTotal(r.total);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [q, course, sort]);

  function update(patch) {
    const next = new URLSearchParams(params);
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    setParams(next, { replace: true });
  }

  async function loadMore() {
    const r = await api.notes({ q, course, sort, limit: PAGE, offset: notes.length });
    setNotes((n) => [...n, ...r.items]);
  }

  const replaceNote = (updated) => setNotes((list) => list.map((n) => (n.note_id === updated.note_id ? { ...n, ...updated } : n)));

  return (
    <div className="two-col">
      <section className="col-main">
        <h1 className="hand hand-xl">
          find notes shared by classmates{" "}
          <span className="help-dot" title="Search by title or topic, filter by course, then download and rate.">
            <HelpIcon size={26} />
          </span>
        </h1>

        {stats && (
          <div className="stats">
            {[
              ["Notes", stats.notes, "stat-yellow"],
              ["Courses", stats.courses, "stat-pink"],
              ["Downloads", stats.downloads, "stat-blue"],
            ].map(([label, value, color]) => (
              <div key={label} className={`stat ${color}`}>
                <span className="tape" aria-hidden="true" />
                <span className="stat-label">{label}</span>
                <strong>{value.toLocaleString()}</strong>
              </div>
            ))}
          </div>
        )}

        <div className="search-row">
          <label className="search-box">
            <SearchIcon />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title or topic"
              aria-label="Search notes"
            />
          </label>
          <div className="dropdown">
            <button className={`icon-btn square ${sortOpen ? "active" : ""}`} onClick={() => setSortOpen((o) => !o)} aria-label="Sort">
              <SortIcon size={22} />
            </button>
            {sortOpen && (
              <div className="menu card">
                {Object.entries(SORT_LABELS).map(([key, label]) => (
                  <button
                    key={key}
                    className={key === sort ? "active" : ""}
                    onClick={() => {
                      update({ sort: key === "newest" ? "" : key });
                      setSortOpen(false);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button className={`icon-btn square ${filterOpen ? "active" : ""}`} onClick={() => setFilterOpen((o) => !o)} aria-label="Filter by course">
            <FilterIcon size={22} />
          </button>
        </div>

        {filterOpen && (
          <div className="chips">
            <button className={`chip ${!course ? "active" : ""}`} onClick={() => update({ course: "" })}>
              All courses
            </button>
            {courses.map((c) => (
              <button
                key={c.course}
                className={`chip ${course.toLowerCase() === c.course.toLowerCase() ? "active" : ""}`}
                onClick={() => update({ course: c.course })}
              >
                {c.course} <span className="chip-count">{c.note_count}</span>
              </button>
            ))}
          </div>
        )}

        <div className="result-line">
          <span className="muted">
            {loading ? "Loading…" : `${total} note${total === 1 ? "" : "s"}`}
            {course && <> in <strong>{course}</strong></>}
            {q && <> matching “{q}”</>}
          </span>
          <span className="hand hand-sm">{SORT_LABELS[sort]}</span>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="list">
          {!loading && !error && notes.length === 0 && (
            <EmptyState>no notes here yet — be the first to share one!</EmptyState>
          )}
          {notes.map((n) => (
            <NoteCard key={n.note_id} note={n} onChange={replaceNote} />
          ))}
        </div>

        {notes.length < total && (
          <div className="center">
            <button className="btn btn-outline" onClick={loadMore}>Load more notes</button>
          </div>
        )}
      </section>

      <aside className="col-side">
        <div className="side-head">
          <h2>Just posted</h2>
          <span className="hand hand-sm">newest first</span>
        </div>
        {latest.map((n, i) => (
          <MiniNoteCard key={n.note_id} note={n} index={i} />
        ))}
        {latest.length === 0 && <p className="muted">Nothing posted yet.</p>}
      </aside>
    </div>
  );
}
