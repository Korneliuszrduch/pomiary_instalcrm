import { useEffect, useMemo, useState } from "react";
import { canonicalSegments, roleForSegment, uiRoleToSpeaker, speakerToRole } from "../model/v3.js";
import { transcriptionLoopNotice } from "../model/labels.js";

export function TranscriptEditor({
  item,
  onSaveSpeakers,
  onResplitDialogue,
  busy,
  highlightSegment = null,
}) {
  const tx = item?.transcription || {};
  const segments = useMemo(() => canonicalSegments(item), [item]);
  const [draft, setDraft] = useState({});

  useEffect(() => {
    setDraft({});
  }, [item?.recordingId, segments.length]);

  useEffect(() => {
    if (highlightSegment == null) return;
    const el = document.getElementById(`segment-${highlightSegment}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [highlightSegment, segments.length]);

  const dirty = useMemo(() => Object.keys(draft).length > 0, [draft]);
  const unknownCount = useMemo(
    () =>
      segments.filter((s) => {
        const role = draft[s.index] ?? roleForSegment(item, s.index);
        return role !== "seller" && role !== "customer";
      }).length,
    [segments, draft, item]
  );
  const needsResplit =
    !!String(tx.text || tx.rawText || "").trim() &&
    (segments.length === 0 ||
      (segments.length === 1 && unknownCount === 1) ||
      (segments.length > 0 && unknownCount / segments.length >= 0.5));

  const loopNotice = transcriptionLoopNotice(item);

  if (!tx.text && !tx.rawText && segments.length === 0) {
    return <p className="cv2-muted">Brak transkrypcji — uruchom „Transkrybuj i przeanalizuj”.</p>;
  }

  return (
    <div className="cv2-transcript">
      {loopNotice ? (
        <p className="cv2-notice" role="status">
          {loopNotice}
        </p>
      ) : null}
      {needsResplit ? (
        <div className="cv2-transcript__resplit">
          <p className="cv2-muted">
            {segments.length <= 1
              ? "Brak podziału na wypowiedzi (całość w jednym segmencie). Możesz podzielić ponownie bez ponownej transkrypcji."
              : "Dużo segmentów bez roli — warto ponowić podział tekstu."}
          </p>
          {typeof onResplitDialogue === "function" ? (
            <button
              type="button"
              className="cv2-btn cv2-btn--secondary"
              disabled={busy}
              onClick={() => onResplitDialogue()}
            >
              Podziel wypowiedzi ponownie
            </button>
          ) : null}
        </div>
      ) : null}
      {segments.length === 0 && (tx.text || tx.rawText) ? (
        <pre className="cv2-transcript__raw">{tx.rawText || tx.text}</pre>
      ) : (
        <ol className="cv2-turns">
          {segments.map((s) => {
            const role = draft[s.index] ?? roleForSegment(item, s.index);
            const sp = uiRoleToSpeaker(role);
            const tone = sp === "ja" ? "seller" : sp === "klient" ? "client" : "unknown";
            const overridden = !!(item?.transcription?.manualRoleOverrides?.[s.index]
              || item?.transcription?.manualRoleOverrides?.[String(s.index)]
              || draft[s.index]);
            return (
              <li
                key={s.index}
                id={`segment-${s.index}`}
                className={`cv2-turn cv2-turn--${tone}${Number(highlightSegment) === s.index ? " is-highlight" : ""}`}
              >
                <div className="cv2-turn__head">
                  <span className="cv2-turn__idx">#{s.index}</span>
                  <label className="cv2-turn__speaker">
                    <span className="cv2-sr-only">Mówca wypowiedzi {s.index}</span>
                    <select
                      value={sp}
                      disabled={busy}
                      onChange={(e) =>
                        setDraft((d) => ({ ...d, [s.index]: speakerToRole(e.target.value) }))
                      }
                    >
                      <option value="ja">JA</option>
                      <option value="klient">KLIENT</option>
                      <option value="unknown">?</option>
                    </select>
                  </label>
                  {overridden ? <span className="cv2-turn__manual">Zmieniono ręcznie</span> : null}
                </div>
                <p className="cv2-turn__text">{s.text}</p>
              </li>
            );
          })}
        </ol>
      )}
      <button
        type="button"
        className="cv2-btn cv2-btn--primary"
        disabled={busy || !dirty || segments.length === 0}
        onClick={() => {
          const speakers = Object.entries(draft).map(([index, role]) => ({
            index: Number(index) - 1,
            segmentIndex: Number(index),
            speaker: uiRoleToSpeaker(role),
          }));
          onSaveSpeakers(speakers);
          setDraft({});
        }}
      >
        Zapisz korekty mówców
      </button>
    </div>
  );
}
