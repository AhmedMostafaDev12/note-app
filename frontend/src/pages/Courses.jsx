import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";
import { EmptyState } from "../components/NoteCard.jsx";

export default function Courses() {
  const [courses, setCourses] = useState(null);

  useEffect(() => {
    api.courses().then(setCourses).catch(() => setCourses([]));
  }, []);

  return (
    <div className="narrow wide">
      <h1 className="hand hand-xl">browse by course</h1>
      {courses === null && <p className="muted">Loading…</p>}
      {courses?.length === 0 && <EmptyState>no courses yet</EmptyState>}
      <div className="course-grid">
        {courses?.map((c) => (
          <Link key={c.course} to={`/?course=${encodeURIComponent(c.course)}`} className="card course-card">
            <h3>{c.course}</h3>
            <div className="muted">
              {c.note_count} note{c.note_count === 1 ? "" : "s"} · {c.downloads} downloads
            </div>
            <span className="hand hand-sm">open notes →</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
