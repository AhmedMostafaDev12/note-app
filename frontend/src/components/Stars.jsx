import { useState } from "react";
import { api, myRating, saveMyRating } from "../api.js";

/** Read-only average display */
export function RatingBadge({ avg, count }) {
  return (
    <span className="rating-badge" title={`${count} rating${count === 1 ? "" : "s"}`}>
      <span className="star-on">★</span> {count ? Number(avg).toFixed(1) : "–"}
      <span className="muted"> ({count})</span>
    </span>
  );
}

/** Interactive 1–5 rating; calls onRated(updatedNote) */
export function RateStars({ noteId, onRated, size = "md" }) {
  const [mine, setMine] = useState(() => myRating(noteId));
  const [hover, setHover] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function rate(score) {
    setBusy(true);
    setError("");
    try {
      const note = await api.rate(noteId, score);
      saveMyRating(noteId, score);
      setMine(score);
      onRated?.(note);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const shown = hover || mine;
  return (
    <span className={`rate-stars rate-${size}`} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={busy}
          className={n <= shown ? "star-on" : "star-off"}
          onMouseEnter={() => setHover(n)}
          onClick={() => rate(n)}
          aria-label={`Rate ${n} out of 5`}
        >
          ★
        </button>
      ))}
      <span className="rate-label">{error ? <span className="error-text">{error}</span> : mine ? "your rating" : "rate it"}</span>
    </span>
  );
}
