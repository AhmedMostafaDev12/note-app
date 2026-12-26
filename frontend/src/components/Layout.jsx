import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { CloseIcon, HeartIcon, PencilIcon, StarIcon } from "./Icons.jsx";

const NAV = [
  ["/", "Browse"],
  ["/upload", "Upload"],
  ["/popular", "Popular"],
  ["/courses", "Courses"],
  ["/admin", "Admin"],
];

export default function Layout() {
  const [rulesOpen, setRulesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Link to="/" className="logo">
            <span className="logo-mark">N</span>otesHub
          </Link>
          <button className="menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Menu">
            ☰
          </button>
          <nav className={`nav ${menuOpen ? "open" : ""}`} onClick={() => setMenuOpen(false)}>
            {NAV.map(([to, label]) => (
              <NavLink key={to} to={to} end={to === "/"} className="nav-link">
                {label}
              </NavLink>
            ))}
            <button className="nav-link nav-plain" onClick={() => setRulesOpen(true)}>
              Rules
            </button>
            <Link to="/upload" className="btn btn-primary nav-cta">
              Share a note
            </Link>
          </nav>
        </div>
      </header>

      <main className="page">
        <Outlet />
      </main>

      <footer className="footer">
        <span className="hand">made by students, for students</span>
        <span>Student Notes Hub · Cloud Computing Project 08</span>
      </footer>

      <aside className="side-tabs">
        <Link to="/upload" className="side-tab tab-yellow">
          <PencilIcon size={18} />
          <span>upload</span>
        </Link>
        <Link to="/popular" className="side-tab tab-green">
          <HeartIcon size={18} />
          <span>popular</span>
        </Link>
        <button className="side-tab tab-pink" onClick={() => setRulesOpen(true)}>
          <StarIcon size={18} />
          <span>rules</span>
        </button>
      </aside>

      {rulesOpen && <RulesModal onClose={() => setRulesOpen(false)} />}
    </>
  );
}

export function RulesModal({ onClose }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal card" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="icon-btn modal-close" onClick={onClose} aria-label="Close">
          <CloseIcon />
        </button>
        <h2 className="hand hand-lg">house rules</h2>
        <ul className="rules">
          <li>Share only material you created yourself or have permission to share.</li>
          <li>Allowed files: PDF, DOCX, PPTX, PNG, JPG, TXT, MD — up to 10 MB.</li>
          <li>Give your note a clear title, the right course and a topic so others can find it.</li>
          <li>Rate notes honestly from 1 to 5 — it helps everyone find the good ones.</li>
          <li>Admins remove notes that break these rules.</li>
        </ul>
        <p className="muted small">No chat, video, payments or in-browser editing — just notes.</p>
      </div>
    </div>
  );
}
