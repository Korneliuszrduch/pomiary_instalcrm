import { uiRoleToSpeaker } from "../model/v3.js";

export function EvidenceIndexLinks({ indexes, onJump, prefix = "" }) {
  const list = Array.isArray(indexes) ? indexes.filter((n) => Number(n) >= 1) : [];
  if (!list.length) return <span className="cv2-muted">—</span>;
  return (
    <span className="cv2-ev-indexes">
      {prefix ? <span className="cv2-muted">{prefix} </span> : null}
      {list.map((n) => (
        <button
          key={n}
          type="button"
          className="cv2-ev-link"
          onClick={() => onJump?.(Number(n))}
        >
          #{n}
        </button>
      ))}
    </span>
  );
}

export function EvidenceQuotes({ evidence, value, onJump }) {
  const list = Array.isArray(evidence) ? evidence : [];
  if (list.length === 0) return <p className="cv2-muted">Brak dowodu.</p>;
  return (
    <ul className="cv2-evidence-list">
      {list.map((e, i) => {
        const idx = e.segmentIndex ?? (e.dialogueIndex != null ? Number(e.dialogueIndex) + 1 : null);
        const speaker = e.role ? uiRoleToSpeaker(e.role) : e.speaker;
        const who = speaker === "ja" ? "JA" : speaker === "klient" ? "KLIENT" : speaker || "?";
        return (
          <li key={i}>
            <div>
              <strong>{who}</strong>
              {idx ? (
                <>
                  {" · "}
                  <button type="button" className="cv2-ev-link" onClick={() => onJump?.(idx)}>
                    #{idx}
                  </button>
                </>
              ) : null}
            </div>
            <blockquote>„{e.text}”</blockquote>
            {value != null && value !== "" ? (
              <p className="cv2-muted">Potwierdza wartość: {String(value)}</p>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

/** @deprecated alias — V3 uses EvidenceQuotes */
export function EvidenceBlock(props) {
  return <EvidenceQuotes {...props} />;
}
