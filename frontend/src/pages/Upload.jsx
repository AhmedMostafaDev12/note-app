import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, formatSize } from "../api.js";
import { FileIcon, UploadIcon } from "../components/Icons.jsx";

const FALLBACK = { allowed_types: [".docx", ".jpeg", ".jpg", ".md", ".pdf", ".png", ".pptx", ".txt"], max_file_mb: 10 };

export default function Upload() {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [config, setConfig] = useState(FALLBACK);
  const [courses, setCourses] = useState([]);
  const [form, setForm] = useState({ title: "", course: "", topic: "", uploader: "", description: "" });
  const [file, setFile] = useState(null);
  const [rights, setRights] = useState(false);
  const [drag, setDrag] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.config().then(setConfig).catch(() => {});
    api.courses().then(setCourses).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function pick(f) {
    setError("");
    if (!f) return;
    const ext = "." + f.name.split(".").pop().toLowerCase();
    if (!config.allowed_types.includes(ext)) {
      setError(`“${ext}” files are not allowed. Use: ${config.allowed_types.join(", ")}`);
      return;
    }
    if (f.size > config.max_file_mb * 1024 * 1024) {
      setError(`File is ${formatSize(f.size)} — the limit is ${config.max_file_mb} MB.`);
      return;
    }
    setFile(f);
  }

  async function submit(e) {
    e.preventDefault();
    if (!file) return setError("Please choose a file.");
    if (!rights) return setError("Please confirm you have the right to share this material.");
    setBusy(true);
    setError("");
    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, v));
    data.append("rights_confirmed", "true");
    data.append("file", file);
    try {
      const note = await api.upload(data);
      navigate(`/notes/${note.note_id}?uploaded=1`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="narrow">
      <h1 className="hand hand-xl">share a note with your class</h1>
      <p className="muted lead">Upload your lecture notes once — classmates can find, download and rate them anytime.</p>

      <form className="card form" onSubmit={submit}>
        <div className="grid-2">
          <Field label="Title" hint="e.g. IaaS vs PaaS — summary">
            <input required minLength={3} maxLength={120} value={form.title} onChange={set("title")} placeholder="IaaS vs PaaS" />
          </Field>
          <Field label="Your name">
            <input required minLength={2} maxLength={60} value={form.uploader} onChange={set("uploader")} placeholder="Ahmed Mostafa" />
          </Field>
          <Field label="Course">
            <input required minLength={2} maxLength={80} list="course-list" value={form.course} onChange={set("course")} placeholder="Cloud Computing" />
            <datalist id="course-list">
              {courses.map((c) => <option key={c.course} value={c.course} />)}
            </datalist>
          </Field>
          <Field label="Topic">
            <input required minLength={2} maxLength={80} value={form.topic} onChange={set("topic")} placeholder="Virtualization" />
          </Field>
        </div>

        <Field label="Short description (optional)">
          <textarea maxLength={500} rows={3} value={form.description} onChange={set("description")} placeholder="What does this note cover?" />
        </Field>

        <div
          className={`dropzone ${drag ? "drag" : ""} ${file ? "has-file" : ""}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
        >
          <input ref={inputRef} type="file" hidden accept={config.allowed_types.join(",")} onChange={(e) => pick(e.target.files[0])} />
          {file ? (
            <>
              <FileIcon size={30} />
              <strong>{file.name}</strong>
              <span className="muted">{formatSize(file.size)} · click to change</span>
            </>
          ) : (
            <>
              <UploadIcon size={30} />
              <strong>Drop your file here or click to browse</strong>
              <span className="muted">
                {config.allowed_types.map((t) => t.slice(1).toUpperCase()).join(", ")} · max {config.max_file_mb} MB
              </span>
            </>
          )}
        </div>

        <label className="check">
          <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} />
          <span>I created this material myself or have permission to share it.</span>
        </label>

        {error && <div className="alert alert-error">{error}</div>}

        <button className="btn btn-primary btn-lg" disabled={busy}>
          {busy ? "Uploading…" : "Upload note"}
        </button>
      </form>
    </div>
  );
}

function Field({ label, hint, children }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}
