function formatCallWhen(whenRaw) {
  const s = String(whenRaw || "").trim();
  if (!s) return "";
  const d = new Date(s.includes("T") ? s : s.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return s.slice(0, 16);
  return d.toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
}

function summaryPoints(text) {
  return String(text || "")
    .split(/\n+/)
    .map((l) => l.replace(/^[\s•\-–—*]+/, "").trim())
    .filter(Boolean);
}

/**
 * All Centralka summaries on a Leads card: newest open, older collapsed.
 */
export default function ContactCardLastCalls({ items }) {
  const list = (Array.isArray(items) ? items : []).filter((x) => String(x?.text || "").trim());
  if (!list.length) return null;

  return (
    <div className="contact-card-last-call" onClick={(e) => e.stopPropagation()}>
      <div className="contact-card-last-call__label">
        Rozmowy{list.length > 1 ? ` (${list.length})` : ""}
      </div>
      {list.map((call, i) => {
        const text = String(call.text || "").trim();
        const points = summaryPoints(text);
        const when = formatCallWhen(call.timestamp);
        const title = i === 0 ? "Ostatnia rozmowa" : `Wcześniejsza rozmowa`;
        return (
          <details
            key={`${call.timestamp || "x"}-${i}`}
            className="contact-card-last-call__item"
            open={i === 0}
          >
            <summary>
              {title}
              {when ? ` · ${when}` : ""}
            </summary>
            {points.length > 1 ? (
              <ul className="contact-card-last-call__points">
                {points.map((p, j) => (
                  <li key={j}>{p}</li>
                ))}
              </ul>
            ) : (
              <p className="contact-card-last-call__text">{text}</p>
            )}
          </details>
        );
      })}
    </div>
  );
}
