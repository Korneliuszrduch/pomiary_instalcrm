import { crmWriteLabel, fieldLabel } from "../model/labels.js";
import { applyResultLabel } from "../model/approvalUi.js";

export function CrmApplyResult({ result }) {
  if (!result) return null;
  return (
    <section className="cv2-card cv2-apply-result" aria-live="polite">
      <h3>Wynik zapisu CRM</h3>
      <p>
        Status operacji: <strong>{crmWriteLabel(result.status)}</strong>
      </p>
      <ul>
        {(result.results || []).map((r, i) => {
          const special = applyResultLabel(r);
          return (
            <li key={i}>
              <strong>{fieldLabel(r.field)}</strong>: {special || crmWriteLabel(r.status)}
              {r.appliedToCrm ? " ✓" : ""}
              {r.error ? ` (${r.error})` : ""}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
