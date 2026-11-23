import { CLIENT_COLOR_LABELS } from "../../../api/leads.js";

export function clientColorCssMod(color) {
  const c = String(color || "");
  if (c === "żółty") return "zolty";
  if (c === "czerwony" || c === "niebieski" || c === "zielony") return c;
  return "";
}

/** Compact color marker for call badges (list + header). */
export function ClientColorBadge({ color }) {
  const c = color && typeof color === "object" ? color : null;
  const name = String(c?.color || "").trim();
  if (!name) return null;
  const label = c.label || CLIENT_COLOR_LABELS[name] || "";
  const mod = clientColorCssMod(name);
  const text = label ? `${name} (${label})` : name;
  return (
    <span
      className={`cv2-color-pill${mod ? ` cv2-color-pill--${mod}` : ""}`}
      title={c.why ? `${text} — ${c.why}` : `Kolor klienta: ${text}`}
    >
      {text}
    </span>
  );
}

export function ClientColorCard({ color, onDiagnose, busy }) {
  const c = color && typeof color === "object" ? color : null;
  const name = c?.color || "";
  const label = c?.label || CLIENT_COLOR_LABELS[name] || "";

  return (
    <section className="cv2-card cv2-client-color" aria-label="Kolor klienta">
      <h3>Kolor klienta (kod sprzedaży)</h3>
      <p className="cv2-muted">Diagnoza z wypowiedzi klienta — nie zapisuje pól CRM.</p>
      {name ? (
        <dl className="cv2-dl">
          <div>
            <dt>Kolor</dt>
            <dd>
              <span className={`cv2-color-pill cv2-color-pill--${name === "żółty" ? "zolty" : name}`}>
                {name}
                {label ? ` (${label})` : ""}
              </span>
            </dd>
          </div>
          {c.second ? (
            <div>
              <dt>Drugi typ</dt>
              <dd>
                {c.second}
                {c.second_label ? ` (${c.second_label})` : ""}
              </dd>
            </div>
          ) : null}
          <div>
            <dt>Pewność</dt>
            <dd>{c.confidence || "—"}</dd>
          </div>
          {c.why ? (
            <div className="cv2-client-color__why">
              <dt>Dlaczego</dt>
              <dd>{c.why}</dd>
            </div>
          ) : null}
          {c.how_to_speak ? (
            <div className="cv2-client-color__why">
              <dt>Jak mówić</dt>
              <dd>{c.how_to_speak}</dd>
            </div>
          ) : null}
        </dl>
      ) : (
        <p className="cv2-muted">
          {c?.why || "Brak diagnozy — uruchom analizę lub kliknij poniżej."}
        </p>
      )}
      {typeof onDiagnose === "function" ? (
        <button type="button" className="cv2-btn cv2-btn--ghost cv2-btn--sm" disabled={busy} onClick={onDiagnose}>
          {busy ? "Diagnozuję…" : name ? "Diagnozuj ponownie" : "Diagnozuj kolor"}
        </button>
      ) : null}
    </section>
  );
}
