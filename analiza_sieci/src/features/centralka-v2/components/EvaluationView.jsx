import { CRITERIA_LABELS, evidenceIndexes, quotesForIndexes } from "../model/v3.js";
import { EvidenceIndexLinks, EvidenceQuotes } from "./EvidenceIndexLinks.jsx";

function scoreStatus(c) {
  if (!c?.applicable) return "not_applicable";
  const v = Number(c.score);
  if (Number.isNaN(v) || c.score == null) return "needs_work";
  if (v >= 4) return "ok";
  if (v >= 3) return "partial";
  return "needs_work";
}

function statusClass(status) {
  if (status === "ok") return "is-ok";
  if (status === "partial") return "is-partial";
  if (status === "not_applicable") return "is-na";
  return "is-bad";
}

const STATUS_LABEL = {
  ok: "OK",
  partial: "CZĘŚCIOWO",
  needs_work: "DO POPRAWY",
  not_applicable: "N/D",
};

function CriterionCard({ criterion, item, onJump }) {
  const status = scoreStatus(criterion);
  const pts = criterion?.applicable ? `${criterion.score ?? "—"} / 5` : "N/D";
  const sellerIdx = evidenceIndexes(criterion, "sellerEvidenceIndexes");
  const customerIdx = evidenceIndexes(criterion, "customerEvidenceIndexes");
  const sellerQuotes = quotesForIndexes(item, sellerIdx, "seller", criterion.sellerEvidence);
  const customerQuotes = quotesForIndexes(item, customerIdx, "customer", criterion.customerEvidence);

  return (
    <section className={`cv2-eval-step ${statusClass(status)}`}>
      <div className="cv2-eval-step__head">
        <span className="cv2-eval-step__title">{CRITERIA_LABELS[criterion.id] || criterion.id}</span>
        <span className="cv2-eval-step__pts">{pts}</span>
        <span className={`cv2-eval-pill ${statusClass(status)}`}>{STATUS_LABEL[status]}</span>
      </div>
      <div className="cv2-eval-step__body">
        {criterion.reason ? (
          <div>
            <h4>Uzasadnienie</h4>
            <p>{criterion.reason}</p>
          </div>
        ) : null}
        <div>
          <h4>Dowody sprzedawcy</h4>
          <EvidenceIndexLinks indexes={sellerIdx} onJump={onJump} />
          {sellerQuotes.length ? <EvidenceQuotes evidence={sellerQuotes} onJump={onJump} /> : null}
        </div>
        <div>
          <h4>Dowody klienta</h4>
          <EvidenceIndexLinks indexes={customerIdx} onJump={onJump} />
          {customerQuotes.length ? <EvidenceQuotes evidence={customerQuotes} onJump={onJump} /> : null}
        </div>
        {criterion.applicable && criterion.improvement ? (
          <div>
            <h4>Sugestia poprawy</h4>
            <p>{criterion.improvement}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function evaluationScorePercent(ev) {
  if (ev?.qualityScorePercent != null && ev.qualityScorePercent !== "") {
    return Number(ev.qualityScorePercent);
  }
  if (ev?.percent != null && ev.percent !== "") return Number(ev.percent);
  return null;
}

export function EvaluationView({ analysis, item, onJumpToSegment }) {
  const evaluation = analysis?.evaluation || null;
  const criteria = Array.isArray(evaluation?.criteria) ? evaluation.criteria : [];
  const score = evaluationScorePercent(evaluation);

  if (!analysis) {
    return <p className="cv2-muted">Brak oceny — uruchom analizę rozmowy.</p>;
  }

  return (
    <div className="cv2-eval">
      <section className="cv2-card">
        <h3>Ocena jakości</h3>
        <p className="cv2-eval-score">{score != null ? `${score}%` : "—"}</p>
        <p className="cv2-muted">Średnia kryteriów mających zastosowanie (liczona w backendzie). Nie mylić z wynikiem rozmowy (BOOKED / follow-up).</p>
      </section>
      {criteria.length === 0 ? (
        <p className="cv2-muted">Brak kryteriów — uruchom „Analizuj ponownie”.</p>
      ) : (
        criteria.map((c) => (
          <CriterionCard key={c.id} criterion={c} item={item} onJump={onJumpToSegment} />
        ))
      )}
    </div>
  );
}
