import { Link } from "react-router-dom";
import { api, formatDate, formatSize, timeAgo } from "../api.js";
import { CalendarIcon, DownloadIcon, ShieldIcon, TrashIcon } from "./Icons.jsx";
import { RateStars, RatingBadge } from "./Stars.jsx";

export function initials(name = "") {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function shortName(name = "") {
  const [first, ...rest] = name.trim().split(/\s+/);
  return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first;
}

export default function NoteCard({ note, onChange, onDelete }) {
  function handleDownload() {
    // the backend counts the download; reflect it immediately in the UI
    onChange?.({ ...note, downloads: note.downloads + 1 });
  }

  return (
    <article className="card note-card">
      <div className="note-top">
        <Link to={`/?course=${encodeURIComponent(note.course)}`} className="note-course">
          {note.course} · {note.topic}
        </Link>
        <span className="muted">{timeAgo(note.created_at)}</span>
      </div>

      <h3 className="note-title">
        <Link to={`/notes/${note.note_id}`}>{note.title}</Link>
      </h3>
      {note.description && <p className="note-desc">{note.description}</p>}

      <div className="tags">
        <span className="tag">{note.file_type.toUpperCase()}</span>
        <span className="tag">{formatSize(note.file_size)}</span>
        <span className="tag">{note.topic}</span>
      </div>

      <div className="note-meta">
        <span>
          <CalendarIcon size={18} /> Posted {formatDate(note.created_at)}
        </span>
        <span>
          <DownloadIcon size={18} /> {note.downloads} download{note.downloads === 1 ? "" : "s"}
        </span>
        <RatingBadge avg={note.avg_rating} count={note.rating_count} />
      </div>

      <div className="note-footer">
        <div className="uploader">
          <span className="avatar">{initials(note.uploader)}</span>
          <div>
            <div className="uploader-name">{shortName(note.uploader)}, a student in {note.course}</div>
            <div className="uploader-sub">
              <ShieldIcon size={14} /> uploader confirmed sharing rights
            </div>
          </div>
        </div>
        <div className="note-actions">
          {onDelete ? (
            <button className="btn btn-danger" onClick={() => onDelete(note)}>
              <TrashIcon size={18} /> Remove note
            </button>
          ) : (
            <>
              <RateStars noteId={note.note_id} onRated={onChange} size="sm" />
              <a className="btn btn-outline" href={api.downloadUrl(note.note_id)} onClick={handleDownload}>
                Download this note
              </a>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

const STICKY_COLORS = ["sticky-yellow", "sticky-pink", "sticky-green", "sticky-blue"];

export function MiniNoteCard({ note, index = 0 }) {
  return (
    <article className={`sticky ${STICKY_COLORS[index % STICKY_COLORS.length]}`}>
      <span className="pin" aria-hidden="true" />
      <div className="note-top">
        <span className="ellipsis muted">{note.course}</span>
        <span className="pill-new">New · {timeAgo(note.created_at)}</span>
      </div>
      <h4 className="mini-title">{note.title}</h4>
      <span className="tag">{note.topic}</span>
      <div className="mini-meta muted">
        {note.downloads} downloads · ★ {note.rating_count ? Number(note.avg_rating).toFixed(1) : "–"}
      </div>
      <div className="mini-actions">
        <Link to={`/notes/${note.note_id}`} className="btn btn-outline btn-sm">
          Open
        </Link>
      </div>
    </article>
  );
}

export function EmptyState({ children }) {
  return (
    <div className="card empty">
      <p className="hand hand-md">{children}</p>
    </div>
  );
}
