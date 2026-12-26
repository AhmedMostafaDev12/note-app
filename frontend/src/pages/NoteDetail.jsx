import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, formatDate, formatSize } from "../api.js";
import { CalendarIcon, DownloadIcon, FileIcon, ShieldIcon } from "../components/Icons.jsx";
import { initials, MiniNoteCard } from "../components/NoteCard.jsx";
import { RateStars, RatingBadge } from "../components/Stars.jsx";

export default function NoteDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [note, setNote] = useState(null);
  const [related, setRelated] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    setNote(null);
    api
      .note(id)
      .then((n) => {
        setNote(n);
        return api.notes({ course: n.course, sort: "popular", limit: 4 });
      })
      .then((r) => setRelated(r.items.filter((x) => x.note_id !== id).slice(0, 3)))
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="narrow"><div className="alert alert-error">{error}</div><Link to="/">← Back to notes</Link></div>;
  if (!note) return <div className="narrow muted">Loading…</div>;

  return (
    <div className="two-col">
      <section className="col-main">
        <Link to="/" className="back-link">← all notes</Link>
        {params.get("uploaded") && <div className="alert alert-success">Your note is live! Thanks for sharing.</div>}

        <article className="card detail">
          <Link to={`/?course=${encodeURIComponent(note.course)}`} className="note-course">
            {note.course} · {note.topic}
          </Link>
          <h1 className="detail-title">{note.title}</h1>
          {note.description && <p className="note-desc full">{note.description}</p>}

          <div className="tags">
            <span className="tag">{note.course}</span>
            <span className="tag">{note.topic}</span>
          </div>

          <div className="file-box">
            <FileIcon size={28} />
            <div>
              <strong>{note.file_name}</strong>
              <div className="muted small">{note.file_type.toUpperCase()} · {formatSize(note.file_size)}</div>
            </div>
            <a
              className="btn btn-primary"
              href={api.downloadUrl(note.note_id)}
              onClick={() => setNote((n) => ({ ...n, downloads: n.downloads + 1 }))}
            >
              <DownloadIcon size={18} /> Download
            </a>
          </div>

          <div className="note-meta">
            <span><CalendarIcon size={18} /> Posted {formatDate(note.created_at)}</span>
            <span><DownloadIcon size={18} /> {note.downloads} downloads</span>
            <RatingBadge avg={note.avg_rating} count={note.rating_count} />
          </div>

          <div className="note-footer">
            <div className="uploader">
              <span className="avatar">{initials(note.uploader)}</span>
              <div>
                <div className="uploader-name">Shared by {note.uploader}</div>
                <div className="uploader-sub"><ShieldIcon size={14} /> uploader confirmed sharing rights</div>
              </div>
            </div>
            <div className="rate-box">
              <span className="hand hand-sm">how useful was it?</span>
              <RateStars noteId={note.note_id} onRated={(n) => setNote((o) => ({ ...o, ...n }))} size="lg" />
            </div>
          </div>
        </article>
      </section>

      <aside className="col-side">
        <div className="side-head">
          <h2>More in {note.course}</h2>
          <span className="hand hand-sm">most downloaded</span>
        </div>
        {related.map((n, i) => <MiniNoteCard key={n.note_id} note={n} index={i} />)}
        {related.length === 0 && <p className="muted">No other notes in this course yet.</p>}
      </aside>
    </div>
  );
}
