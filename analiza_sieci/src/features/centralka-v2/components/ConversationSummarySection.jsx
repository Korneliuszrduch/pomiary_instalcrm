import { splitSummaryIntoPoints } from "../model/commentsProposal.js";

/**
 * Operator-facing conversation summary (presentation only — not CRM evidence).
 * Points + arrow to append selected sentence into CRM comment draft.
 */
export function ConversationSummarySection({
  summary,
  missingHint = true,
  onAppendPoint,
  matchBusy = false,
  matchDisabled = false,
}) {
  const text = typeof summary === "string" ? summary.trim() : "";
  const points = splitSummaryIntoPoints(text);
  const canAppend = typeof onAppendPoint === "function" && points.length > 0;

  if (!text) {
    if (!missingHint) return null;
    return (
      <section className="cv2-card cv2-conversation-summary" aria-label="Podsumowanie rozmowy">
        <h3>Podsumowanie rozmowy</h3>
        <p className="cv2-muted">Brak podsumowania — uruchom analizę ponownie.</p>
      </section>
    );
  }

  return (
    <section className="cv2-card cv2-conversation-summary" aria-label="Podsumowanie rozmowy">
      <h3>Podsumowanie rozmowy</h3>
      <p className="cv2-muted cv2-conversation-summary__hint">
        Strzałka dopisuje punkt do komentarza CRM (nie nadpisuje całego tekstu).
      </p>
      <ul className="cv2-conversation-summary__points">
        {points.map((point, i) => (
          <li key={`${i}-${point.slice(0, 24)}`} className="cv2-conversation-summary__point">
            <span className="cv2-conversation-summary__point-text">{point}</span>
            {canAppend ? (
              <button
                type="button"
                className="cv2-btn cv2-btn--primary cv2-btn--sm cv2-conversation-summary__arrow"
                data-testid={`append-summary-point-${i}`}
                disabled={matchBusy || matchDisabled}
                title="Dopisz ten punkt do komentarza"
                aria-label={`Dopisz do komentarza: ${point.slice(0, 80)}`}
                onClick={() => void onAppendPoint(point)}
              >
                →
              </button>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
