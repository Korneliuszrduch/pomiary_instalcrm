/** Model TX selector + A/B variants (Centralka V2). */
import { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "./StatusBadge.jsx";

const FALLBACK_MODELS = [
  { id: "whisper-1", label: "whisper-1", diarization: false },
  { id: "gpt-4o-transcribe", label: "gpt-4o-transcribe", diarization: false },
  { id: "gpt-4o-mini-transcribe", label: "gpt-4o-mini-transcribe", diarization: false },
  { id: "gpt-4o-transcribe-diarize", label: "gpt-4o-transcribe-diarize", diarization: true },
];

function variantEntries(item) {
  const raw = item?.transcriptionVariants;
  if (!raw || typeof raw !== "object") return [];
  return Object.keys(raw)
    .map((k) => ({ key: k, ...(raw[k] || {}) }))
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")));
}

export function TranscriptionModelPanel({
  item,
  modelsConfig,
  busy,
  disabled,
  onTranscribeModel,
  onCompareModels,
  onActivateVariant,
  onAnalyzeVariant,
  lastComparison,
}) {
  const models = modelsConfig?.models?.length ? modelsConfig.models : FALLBACK_MODELS;
  const defaultModel = modelsConfig?.default || "whisper-1";
  const [model, setModel] = useState(defaultModel);
  const [compareOpen, setCompareOpen] = useState(false);
  const [modelA, setModelA] = useState("whisper-1");
  const [modelB, setModelB] = useState("gpt-4o-transcribe-diarize");

  useEffect(() => {
    if (models.some((m) => m.id === defaultModel)) setModel(defaultModel);
  }, [defaultModel, models]);

  const variants = useMemo(() => variantEntries(item), [item]);
  const activeModel =
    item?.activeTranscriptionModel ||
    item?.transcription?.model ||
    variants.find((v) => v.isActive)?.model ||
    null;

  const comparison = lastComparison?.comparison || lastComparison || null;
  const table = comparison?.table || null;

  return (
    <section className="cv2-tx-models" aria-label="Modele transkrypcji">
      <div className="cv2-tx-models__row">
        <label className="cv2-tx-models__label" htmlFor="cv2-tx-model">
          Model transkrypcji
        </label>
        <select
          id="cv2-tx-model"
          className="cv2-select"
          value={model}
          disabled={busy || disabled}
          onChange={(e) => setModel(e.target.value)}
        >
          {models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
              {m.diarization ? " (diarize)" : ""}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="cv2-btn cv2-btn--primary cv2-btn--sm"
          disabled={busy || disabled}
          onClick={() => onTranscribeModel?.(model)}
        >
          Transkrybuj
        </button>
        <button
          type="button"
          className="cv2-btn cv2-btn--ghost cv2-btn--sm"
          disabled={busy || disabled}
          onClick={() => setCompareOpen((v) => !v)}
        >
          Porównaj
        </button>
      </div>

      {compareOpen ? (
        <div className="cv2-tx-models__compare">
          <label>
            Model A
            <select
              className="cv2-select"
              value={modelA}
              disabled={busy || disabled}
              onChange={(e) => setModelA(e.target.value)}
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id}
                </option>
              ))}
            </select>
          </label>
          <label>
            Model B
            <select
              className="cv2-select"
              value={modelB}
              disabled={busy || disabled}
              onChange={(e) => setModelB(e.target.value)}
            >
              {models.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="cv2-btn cv2-btn--primary cv2-btn--sm"
            disabled={busy || disabled || modelA === modelB}
            onClick={() => onCompareModels?.(modelA, modelB, { storedOnly: false })}
          >
            Uruchom A/B (OpenAI)
          </button>
          <button
            type="button"
            className="cv2-btn cv2-btn--ghost cv2-btn--sm"
            disabled={busy || disabled || modelA === modelB}
            title="Porównaj już zapisane warianty — bez ponownej płatności OpenAI"
            onClick={() => onCompareModels?.(modelA, modelB, { storedOnly: true })}
          >
            Porównaj zapisane
          </button>
        </div>
      ) : null}

      <p className="cv2-muted cv2-tx-models__active">
        Aktywna transkrypcja: <strong>{activeModel || "—"}</strong>
        <span className="cv2-muted"> · default ENV: {defaultModel}</span>
      </p>

      {variants.length > 0 ? (
        <ul className="cv2-tx-models__list">
          {variants.map((v) => (
            <li key={v.key} className={v.isActive ? "is-active" : ""}>
              <div>
                {v.isActive ? "✓ " : ""}
                <strong>{v.model || v.key}</strong>
                {v.isActive ? (
                  <StatusBadge tone="ok">aktywna</StatusBadge>
                ) : (
                  <StatusBadge tone="muted">test</StatusBadge>
                )}
                {v.diarizationAvailable ? <StatusBadge tone="info">diarize</StatusBadge> : null}
                {v.fallbackUsed ? <StatusBadge tone="warn">fallback</StatusBadge> : null}
                <span className="cv2-muted">
                  {" "}
                  · {v.turnCount ?? v.dialogue?.length ?? "?"} tur ·{" "}
                  {v.timings?.totalMs != null
                    ? `${v.timings.totalMs} ms`
                    : `${v.processingTimeMs ?? "?"} ms`}
                  {v.timings?.downloadAudioMs != null
                    ? ` (↓${v.timings.downloadAudioMs} ↑${v.timings.uploadToOpenAiMs ?? "?"} API${v.timings.apiWaitMs ?? "?"} parse${v.timings.parseResponseMs ?? "?"})`
                    : ""}
                </span>
              </div>
              <div className="cv2-tx-models__actions">
                {!v.isActive ? (
                  <button
                    type="button"
                    className="cv2-btn cv2-btn--ghost cv2-btn--sm"
                    disabled={busy || disabled}
                    onClick={() => onActivateVariant?.(v.model || v.key)}
                  >
                    Ustaw aktywną
                  </button>
                ) : null}
                <button
                  type="button"
                  className="cv2-btn cv2-btn--ghost cv2-btn--sm"
                  disabled={busy || disabled}
                  onClick={() => onAnalyzeVariant?.(v.model || v.key, !!v.isActive)}
                  title={
                    v.isActive
                      ? "Analizuj aktywną wersję"
                      : "Najpierw ustaw jako aktywną, potem analizuj"
                  }
                >
                  Analizuj
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="cv2-muted">Brak zapisanych wariantów TX — uruchom Transkrybuj / Porównaj.</p>
      )}

      {table ? (
        <div className="cv2-tx-models__table-wrap">
          <h4>Porównanie A/B</h4>
          {comparison?.note ? <p className="cv2-muted">{comparison.note}</p> : null}
          {comparison?.summary?.verdict ? (
            <p className="cv2-tx-models__verdict">
              <strong>Werdykt:</strong> {comparison.summary.verdict}
            </p>
          ) : null}
          <table className="cv2-tx-models__table">
            <thead>
              <tr>
                <th>Parametr</th>
                <th>Model A</th>
                <th>Model B</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Model", "model"],
                ["czas przetwarzania", "processingTimeMs"],
                ["download audio", "downloadAudioMs"],
                ["upload do OpenAI", "uploadToOpenAiMs"],
                ["oczekiwanie API", "apiWaitMs"],
                ["parsowanie odpowiedzi", "parseResponseMs"],
                ["podział JA/KLIENT", "dialogueSplitMs"],
                ["całkowity czas", "totalMs"],
                ["liczba turnów", "turnCount"],
                ["dopasowane tury", "matchedTurns"],
                ["zgodność ról (dopasowane)", "speakerAgreePct"],
                ["zamiany JA/KLIENT", "speakerFlipsOnMatch"],
                ["liczba speakerów", "speakerCount"],
                ["ambiguous turns", "ambiguousTurns"],
                ["diarization", "diarization"],
                ["speaker labels", "speakerLabels"],
                ["fallback", "fallback"],
                ["koszt", "cost"],
              ].map(([label, key]) => (
                <tr key={key}>
                  <td>{label}</td>
                  <td>{String(table[key]?.[0] ?? "—")}</td>
                  <td>{String(table[key]?.[1] ?? "—")}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {(comparison.keyPhrases || []).length > 0 ? (
            <div className="cv2-tx-models__diffs">
              <h5>Kotwice (te same frazy)</h5>
              <ul>
                {comparison.keyPhrases.map((kp) => {
                  const aOk = kp.aMatchesExpect === true ? "✓" : kp.aMatchesExpect === false ? "✗" : "—";
                  const bOk = kp.bMatchesExpect === true ? "✓" : kp.bMatchesExpect === false ? "✗" : "—";
                  return (
                    <li key={kp.id}>
                      <strong>{kp.label}</strong> [{kp.status}] expect=<code>{kp.expectSpeaker}</code>
                      <br />
                      A {aOk} <code>{kp.modelA?.speaker || "brak"}</code> „
                      {String(kp.modelA?.text || "").slice(0, 90)}”
                      <br />
                      B {bOk} <code>{kp.modelB?.speaker || "brak"}</code> „
                      {String(kp.modelB?.text || "").slice(0, 90)}”
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}

          {(comparison.speakerDiffs || []).length > 0 ? (
            <div className="cv2-tx-models__diffs">
              <h5>
                Zamiany JA/KLIENT na podobnych turach ({comparison.speakerDiffCount || comparison.speakerDiffs.length}
                )
              </h5>
              <ul>
                {(comparison.speakerDiffs || []).slice(0, 12).map((d, i) => (
                  <li key={`${d.modelA?.index}-${d.modelB?.index}-${i}`}>
                    sim={(Number(d.similarity || 0) * 100).toFixed(0)}%: A#
                    {d.modelA?.index}=<code>{d.modelA?.speaker}</code> „
                    {String(d.modelA?.text || "").slice(0, 90)}” → B#{d.modelB?.index}=
                    <code>{d.modelB?.speaker}</code> „{String(d.modelB?.text || "").slice(0, 90)}”
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {(comparison.textDiffs || []).length > 0 ? (
            <div className="cv2-tx-models__diffs">
              <h5>Różnice brzmienia (ta sama treść, inny zapis)</h5>
              <ul>
                {(comparison.textDiffs || []).slice(0, 8).map((d, i) => (
                  <li key={i}>
                    sim={(Number(d.similarity || 0) * 100).toFixed(0)}%: „{String(d.modelA || "").slice(0, 100)}” vs „
                    {String(d.modelB || "").slice(0, 100)}”
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {(comparison.onlyInA || []).length > 0 || (comparison.onlyInB || []).length > 0 ? (
            <div className="cv2-tx-models__diffs">
              <h5>Tylko w jednym modelu (niedopasowane)</h5>
              <p className="cv2-muted">
                A-only: {comparison.summary?.onlyInA ?? comparison.onlyInA?.length ?? 0} · B-only:{" "}
                {comparison.summary?.onlyInB ?? comparison.onlyInB?.length ?? 0}
              </p>
              <ul>
                {(comparison.onlyInA || []).slice(0, 4).map((t, i) => (
                  <li key={`a-${i}`}>
                    tylko A #{t.index} <code>{t.speaker}</code> „{String(t.text || "").slice(0, 90)}”
                  </li>
                ))}
                {(comparison.onlyInB || []).slice(0, 4).map((t, i) => (
                  <li key={`b-${i}`}>
                    tylko B #{t.index} <code>{t.speaker}</code> „{String(t.text || "").slice(0, 90)}”
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
