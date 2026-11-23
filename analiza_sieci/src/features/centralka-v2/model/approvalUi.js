/** Approval / CRM write UI helpers for Centralka V2. */

export const APPROVAL_TRANSCRIPT = "transcript_evidence";
export const APPROVAL_MANUAL = "manual_override";

export function hasIndexedEvidence(change) {
  if (!change || !Array.isArray(change.evidence)) return false;
  return change.evidence.some(
    (e) =>
      e &&
      e.dialogueIndex != null &&
      e.dialogueIndex !== "" &&
      String(e.text || "").trim() !== ""
  );
}

export function isEmptyCrmValue(value) {
  if (value == null) return true;
  const s = String(value).trim();
  if (s === "") return true;
  const low = s.toLowerCase();
  return low === "brak" || low === "null" || low === "none" || low === "n/a";
}

/**
 * Approval badge for a proposal field (not CRM-match "Potwierdzone").
 */
export function approvalBadge(change) {
  if (!change || typeof change !== "object") {
    return { key: "none", label: "Brak potwierdzenia w rozmowie", tone: "muted" };
  }
  if (change.decision === "accepted" && change.approvalMode === APPROVAL_MANUAL) {
    return { key: "manual_accepted", label: "Potwierdzono ręcznie", tone: "ok" };
  }
  if (change.decision === "accepted" && change.approvalMode === APPROVAL_TRANSCRIPT) {
    return { key: "transcript_accepted", label: "Potwierdzone w rozmowie", tone: "ok" };
  }
  if (
    (change.status === "conflicting" || change.requiresHumanDecision) &&
    change.decision !== "accepted" &&
    change.decision !== "rejected"
  ) {
    return { key: "conflict", label: "Wymaga wyboru wartości", tone: "danger" };
  }
  if (change.humanEdited || change.source === "manual_operator") {
    if (change.humanEdited) {
      return { key: "manual_edit", label: "Wartość wprowadzona ręcznie", tone: "warn" };
    }
  }
  if (change.status === "confirmed" && hasIndexedEvidence(change) && !change.manualOverride) {
    return { key: "transcript", label: "Potwierdzone w rozmowie", tone: "ok" };
  }
  return { key: "no_evidence", label: "Brak potwierdzenia w rozmowie", tone: "warn" };
}

export function canApproveTranscript(change) {
  if (!change) return false;
  if (change.decision === "accepted" && change.approvalMode === APPROVAL_TRANSCRIPT) return false;
  if (change.status === "conflicting" || change.requiresHumanDecision) return false;
  if (change.blockedByDiarization) return false;
  if (change.status !== "confirmed") return false;
  if (!hasIndexedEvidence(change)) return false;
  if (change.humanEdited) return false;
  const v = change.proposedValue;
  return v != null && String(v).trim() !== "";
}

export function canApproveManual(change) {
  if (!change) return false;
  if (change.decision === "accepted" && change.approvalMode === APPROVAL_MANUAL) return false;
  if (change.status === "conflicting" || change.requiresHumanDecision) return false;
  const v = change.proposedValue;
  if (v == null || String(v).trim() === "") return false;
  if (change.humanEdited) return true;
  if (change.blockedByDiarization) return true;
  if (change.status !== "confirmed" || !hasIndexedEvidence(change)) return true;
  return !canApproveTranscript(change);
}

/** Field needs operator resolve (conflict / human decision) — show Rozwiąż ręcznie. */
export function needsManualResolve(change) {
  if (!change) return false;
  if (change.decision === "accepted" || change.decision === "rejected") return false;
  return change.status === "conflicting" || !!change.requiresHumanDecision;
}

export function isReadyForCrmApply(change) {
  if (!change || change.appliedToCrm) return false;
  if (change.decision !== "accepted") return false;
  if (!change.humanApproved) return false;
  if (!change.approvalMode) return false;
  if (change.approvalMode === APPROVAL_TRANSCRIPT) {
    return change.source === "transcript" && change.status === "confirmed";
  }
  if (change.approvalMode === APPROVAL_MANUAL) {
    return (
      !!change.manualOverride &&
      change.source === "manual_operator" &&
      String(change.manualReason || "").trim() !== ""
    );
  }
  return false;
}

export function applyResultLabel(row) {
  if (!row) return "";
  if (row.status === "applied_manual_override") {
    return "Zapisano na podstawie ręcznej decyzji operatora";
  }
  if (row.status === "applied" && row.approvalMode === APPROVAL_MANUAL) {
    return "Zapisano na podstawie ręcznej decyzji operatora";
  }
  if (row.status === "applied") {
    return "Zapisano na podstawie rozmowy";
  }
  return null;
}
