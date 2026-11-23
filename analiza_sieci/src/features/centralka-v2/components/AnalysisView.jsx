import { outcomeLabel } from "../model/labels.js";
import { EvidenceIndexLinks } from "./EvidenceIndexLinks.jsx";
import { AGREEMENT_LABELS, evidenceIndexes } from "../model/v3.js";

export function AnalysisView({ analysis, analysisStatus, onJumpToSegment }) {
  if (!analysis) {
    return <p className="cv2-muted">Brak analizy — uruchom analizę rozmowy.</p>;
  }

  const outcome = analysis.outcome || {};
  const commercial = analysis.commercialData || {};
  const price = commercial.offeredPrice;
  const appt = commercial.appointment;
  const needs = Array.isArray(analysis.customerNeeds) ? analysis.customerNeeds : [];
  const agreements = Array.isArray(analysis.agreements) ? analysis.agreements : [];
  const jump = onJumpToSegment;

  return (
    <div className="cv2-analysis-grid">
      <section className="cv2-card">
        <h3>Podsumowanie</h3>
        <p>{analysis.summary || "—"}</p>
        {analysisStatus === "failed" ? (
          <p className="cv2-muted">Analiza nieudana — zobacz zakładkę Techniczne.</p>
        ) : null}
      </section>

      <section className="cv2-card">
        <h3>Wynik rozmowy</h3>
        <dl className="cv2-dl">
          <div>
            <dt>Rezultat</dt>
            <dd>{outcomeLabel(outcome.value) || "—"}</dd>
          </div>
          <div>
            <dt>Konwersja</dt>
            <dd>{outcome.conversionSuccess ? "tak (BOOKED)" : "nie"}</dd>
          </div>
          <div>
            <dt>Dowody</dt>
            <dd>
              <EvidenceIndexLinks
                indexes={[
                  ...evidenceIndexes(outcome, "sellerEvidenceIndexes"),
                  ...evidenceIndexes(outcome, "customerEvidenceIndexes"),
                ]}
                onJump={jump}
              />
            </dd>
          </div>
        </dl>
      </section>

      <section className="cv2-card">
        <h3>Potrzeby klienta</h3>
        {needs.length === 0 ? (
          <p className="cv2-muted">Brak potrzeb z dowodem.</p>
        ) : (
          <ul className="cv2-facts">
            {needs.map((n, i) => (
              <li key={i} className="cv2-fact">
                <div className="cv2-fact__main">
                  <span className="cv2-fact__label">{n.label || "Potrzeba"}</span>
                  <span className="cv2-fact__value">{n.summary || "—"}</span>
                  <EvidenceIndexLinks indexes={evidenceIndexes(n, "customerEvidenceIndexes")} onJump={jump} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="cv2-card">
        <h3>Dane handlowe</h3>
        <dl className="cv2-dl">
          <div>
            <dt>Cena</dt>
            <dd>
              {price && price.value != null ? `${price.value} ${price.currency || "PLN"}` : "—"}{" "}
              <EvidenceIndexLinks indexes={evidenceIndexes(price || {}, "sellerEvidenceIndexes")} onJump={jump} />
            </dd>
          </div>
          <div>
            <dt>Termin</dt>
            <dd>
              {appt && (appt.date || appt.time) ? `${appt.date || "—"} ${appt.time || ""}`.trim() : "—"}{" "}
              <EvidenceIndexLinks
                indexes={[
                  ...evidenceIndexes(appt || {}, "sellerEvidenceIndexes"),
                  ...evidenceIndexes(appt || {}, "customerEvidenceIndexes"),
                ]}
                onJump={jump}
              />
            </dd>
          </div>
        </dl>
      </section>

      <section className="cv2-card">
        <h3>Ustalenia</h3>
        {agreements.length === 0 ? (
          <p className="cv2-muted">Brak ustaleń.</p>
        ) : (
          <ul className="cv2-facts">
            {agreements.map((a, i) => (
              <li key={i} className="cv2-fact">
                <div className="cv2-fact__main">
                  <span className="cv2-fact__label">{AGREEMENT_LABELS[a.type] || a.type}</span>
                  <span className="cv2-fact__value">{a.summary || "—"}</span>
                  <EvidenceIndexLinks
                    indexes={[
                      ...evidenceIndexes(a, "sellerEvidenceIndexes"),
                      ...evidenceIndexes(a, "customerEvidenceIndexes"),
                    ]}
                    onJump={jump}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
