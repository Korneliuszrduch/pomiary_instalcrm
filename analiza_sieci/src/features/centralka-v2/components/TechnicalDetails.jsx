export function TechnicalDetails({ item, callMeta, legacySkipped }) {
  const result = item?.analysis?.result || {};
  const meta = result.processingMetadata || {};
  const validation = item?.validation || {};
  const txSeg = item?.transcription?.segmentation || {};
  const segments = item?.transcription?.canonicalSegments;
  const payload = {
    recordingId: item?.recordingId || callMeta?.recordingId,
    directionRaw: item?.direction || callMeta?.direction,
    schemaVersion: item?.analysis?.schemaVersion || meta.schemaVersion || "3.0",
    promptVersion: meta.promptVersion,
    processingStatus: item?.analysis?.status || item?.transcription?.status,
    openaiModel: meta.model,
    openaiCallCount: meta.openaiCallCount,
    promptTokens: meta.promptTokens,
    completionTokens: meta.completionTokens,
    totalTokens: meta.totalTokens,
    latencyMs: meta.latencyMs,
    schemaMode: meta.schemaMode,
    segmentCount: meta.segmentCount ?? txSeg.segmentCount ?? (Array.isArray(segments) ? segments.length : null),
    averageSegmentLength: meta.averageSegmentLength ?? txSeg.averageSegmentLength ?? null,
    maxSegmentLength: meta.maxSegmentLength ?? txSeg.maxSegmentLength ?? null,
    segmentationMethod: meta.segmentationMethod ?? txSeg.segmentationMethod ?? null,
    segmentationWarnings: meta.segmentationWarnings ?? txSeg.segmentationWarnings ?? [],
    crmFactsCount: meta.crmFactsCount,
    outcome: meta.outcome ?? result.outcome?.value,
    qualityScorePercent: meta.qualityScorePercent ?? result.evaluation?.qualityScorePercent,
    validationValid: validation.valid ?? meta.validationValid,
    validationWarnings: validation.warnings ?? meta.validationWarnings,
    analysisError: item?.analysis?.error || null,
    legacySkipped,
    legacyDisplay: !!item?.v3LegacyDisplay,
  };

  return (
    <section className="cv2-tech" aria-label="Szczegóły techniczne">
      <h3>Szczegóły techniczne</h3>
      <dl className="cv2-dl">
        <div>
          <dt>schemaVersion</dt>
          <dd>{payload.schemaVersion || "—"}</dd>
        </div>
        <div>
          <dt>promptVersion</dt>
          <dd>
            <code>{payload.promptVersion || "—"}</code>
          </dd>
        </div>
        <div>
          <dt>Model</dt>
          <dd>{payload.openaiModel || "—"}</dd>
        </div>
        <div>
          <dt>Wywołania LLM analizy</dt>
          <dd>{payload.openaiCallCount ?? "—"}</dd>
        </div>
        <div>
          <dt>Tokeny</dt>
          <dd>
            prompt {payload.promptTokens ?? "—"} / completion {payload.completionTokens ?? "—"} / total{" "}
            {payload.totalTokens ?? "—"}
          </dd>
        </div>
        <div>
          <dt>Czas</dt>
          <dd>{payload.latencyMs != null ? `${payload.latencyMs} ms` : "—"}</dd>
        </div>
        <div>
          <dt>Segmenty</dt>
          <dd>{payload.segmentCount ?? "—"}</dd>
        </div>
        <div>
          <dt>Metoda segmentacji</dt>
          <dd>
            <code>{payload.segmentationMethod || "—"}</code>
          </dd>
        </div>
        <div>
          <dt>Długość segmentu</dt>
          <dd>
            śr. {payload.averageSegmentLength ?? "—"} / max {payload.maxSegmentLength ?? "—"}
          </dd>
        </div>
        {Array.isArray(payload.segmentationWarnings) && payload.segmentationWarnings.length ? (
          <div>
            <dt>Ostrzeżenia transkrypcji</dt>
            <dd>{payload.segmentationWarnings.join(", ")}</dd>
          </div>
        ) : null}
        <div>
          <dt>Walidacja</dt>
          <dd>
            {payload.validationValid === false ? "ostrzeżenia" : payload.validationValid ? "OK" : "—"}
            {Array.isArray(payload.validationWarnings) && payload.validationWarnings.length
              ? `: ${payload.validationWarnings.join(", ")}`
              : ""}
          </dd>
        </div>
        <div>
          <dt>processingStatus</dt>
          <dd>{payload.processingStatus || "—"}</dd>
        </div>
        {payload.analysisError ? (
          <div>
            <dt>Błąd analizy</dt>
            <dd>
              <code>{payload.analysisError}</code>
            </dd>
          </div>
        ) : null}
      </dl>
      <pre className="cv2-codeblock">{JSON.stringify(payload, null, 2)}</pre>
    </section>
  );
}
