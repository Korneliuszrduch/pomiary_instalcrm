import { useState } from "react";
import { fieldLabel } from "../model/labels.js";
import { EvidenceQuotes as EvidenceBlock } from "./EvidenceIndexLinks.jsx";

export function ConflictResolver({ conflicts, onResolve, onRejectConflict, busy }) {
  const list = (Array.isArray(conflicts) ? conflicts : []).filter(
    (c) => !c.resolvedByHuman && c.decision !== "rejected" && !c.dismissed
  );
  const [pending, setPending] = useState(null);
  if (list.length === 0) return null;

  return (
    <section className="cv2-card" aria-label="Konflikty">
      <h3>Konflikty</h3>
      {list.map((c, i) => (
        <div key={i} className="cv2-conflict">
          <div className="cv2-conflict__title">
            <strong>{fieldLabel(c.field)}</strong>
            <span className="cv2-badge cv2-badge--warn">Wymaga wyboru wartości</span>
          </div>
          {(c.sources || []).length > 0 ? (
            <p className="cv2-muted">Źródła: {(c.sources || []).join(", ")}</p>
          ) : null}
          <EvidenceBlock evidence={c.evidence} />
          <div className="cv2-row">
            {(Array.isArray(c.values) ? c.values : []).map((v, j) => {
              const val = typeof v === "object" && v !== null ? v.value ?? JSON.stringify(v) : v;
              return (
                <button
                  key={j}
                  type="button"
                  className="cv2-btn cv2-btn--primary"
                  disabled={busy}
                  onClick={() => setPending({ field: c.field, value: val })}
                >
                  Rozwiąż ręcznie: {String(val)}
                </button>
              );
            })}
            <button
              type="button"
              className="cv2-btn cv2-btn--ghost"
              disabled={busy || !onRejectConflict}
              onClick={() => onRejectConflict?.(c.field)}
            >
              Odrzuć konflikt
            </button>
          </div>
        </div>
      ))}
      {pending ? (
        <div className="cv2-confirm" role="dialog" aria-labelledby="cv2-cr-title">
          <h4 id="cv2-cr-title">Rozwiąż ręcznie</h4>
          <p>
            Wybrana wartość zostanie potraktowana jako ręczna decyzja operatora. Czy chcesz
            kontynuować?
          </p>
          <div className="cv2-row">
            <button
              type="button"
              className="cv2-btn cv2-btn--primary"
              disabled={busy}
              onClick={async () => {
                const { field, value } = pending;
                setPending(null);
                await onResolve?.(field, value, {
                  manualReason: "ręczne rozwiązanie konfliktu",
                });
              }}
            >
              Rozwiąż ręcznie
            </button>
            <button type="button" className="cv2-btn cv2-btn--ghost" onClick={() => setPending(null)}>
              Anuluj
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
