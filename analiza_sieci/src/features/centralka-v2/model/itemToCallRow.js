import { customerPriorityLabels } from "./customerPriorityLabels.js";

/**
 * Map a schema 2.0 / projected item into a Centralka list row.
 */
export function itemToCallRow(msisdn, item, extras = {}) {
  if (!item || typeof item !== "object") return null;
  const recordingId = String(item.recordingId || "");
  if (!recordingId) return null;
  const hasTranscript = !!(
    item?.transcription?.text ||
    (Array.isArray(item?.transcription?.dialogue) && item.transcription.dialogue.length)
  );
  const analysisResult = item?.analysis?.result || null;
  const proposal = item?.crmProposal || null;
  const changes = Array.isArray(proposal?.fieldChanges) ? proposal.fieldChanges : [];
  let crmStatus = "none";
  if (proposal?.lastApplyResult) {
    crmStatus = String(proposal.lastApplyResult.status || "applied");
  } else if (changes.length) {
    crmStatus = changes.some((c) => c?.decision === "accepted")
      ? "ready"
      : changes.some((c) => (c?.decision || "pending") === "pending")
        ? "pending"
        : "none";
  }
  return {
    msisdn,
    legacy: !!item.legacy || !!extras.legacy,
    schemaVersion: extras.schemaVersion || (item.legacy ? null : "2.0"),
    recordingId,
    latestRecordingId: recordingId,
    timestamp: item.timestamp || null,
    latestTimestamp: item.timestamp || null,
    direction: item.direction || "",
    durationSeconds: item.durationSeconds ?? null,
    callingNumber: item.callingNumber || "",
    calledNumber: item.calledNumber || "",
    recordingApiUrl: item.sourceUrl || item.recordingApiUrl || "",
    encryptionKeyName: item.encryptionKeyName || "",
    hasTranscript,
    hasAnalysis: !!analysisResult,
    transcriptStatus: item?.transcription?.status || (hasTranscript ? "completed" : "pending"),
    analysisStatus: item?.analysis?.status || (analysisResult ? "completed" : "pending"),
    crmStatus,
    outcome:
      analysisResult?.classification?.outcome ||
      analysisResult?.classification?.legacyOutcome ||
      analysisResult?.outcome ||
      "",
    crmName: extras.crmName || "",
    fromPlay: !!extras.fromPlay,
    ...extras,
    customerPriorityLabels:
      Array.isArray(extras.customerPriorityLabels) && extras.customerPriorityLabels.length
        ? extras.customerPriorityLabels
        : customerPriorityLabels(analysisResult),
    clientColor:
      extras.clientColor ||
      extras.client_color ||
      (item.client_color && item.client_color.color ? item.client_color : null),
  };
}

/** Merge call rows by recordingId (later/richer wins; keep non-null duration). */
export function mergeCallRows(...lists) {
  const by = new Map();
  const pickDuration = (a, b) => {
    const nb = b != null && b !== "" && Number.isFinite(Number(b)) ? Number(b) : null;
    const na = a != null && a !== "" && Number.isFinite(Number(a)) ? Number(a) : null;
    if (nb != null && nb > 0) return nb;
    if (na != null && na > 0) return na;
    return nb ?? na ?? null;
  };
  for (const list of lists) {
    for (const row of list || []) {
      if (!row?.recordingId) continue;
      const key = `${row.msisdn}:${row.recordingId}`;
      const prev = by.get(key);
      if (!prev) {
        by.set(key, { ...row });
        continue;
      }
      const merged = { ...prev, ...row };
      merged.durationSeconds = pickDuration(prev.durationSeconds, row.durationSeconds);
      if (prev.hasTranscript && !row.hasTranscript) merged.hasTranscript = true;
      if (prev.hasAnalysis && !row.hasAnalysis) merged.hasAnalysis = true;
      if (
        Array.isArray(prev.customerPriorityLabels) &&
        prev.customerPriorityLabels.length &&
        !(Array.isArray(row.customerPriorityLabels) && row.customerPriorityLabels.length)
      ) {
        merged.customerPriorityLabels = prev.customerPriorityLabels;
      }
      if (prev.clientColor?.color && !row.clientColor?.color) {
        merged.clientColor = prev.clientColor;
      }
      by.set(key, merged);
    }
  }
  return Array.from(by.values()).sort((a, b) =>
    String(b.timestamp || b.latestTimestamp || "").localeCompare(
      String(a.timestamp || a.latestTimestamp || "")
    )
  );
}
