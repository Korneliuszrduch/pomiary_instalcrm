import { describe, expect, it } from "vitest";
import {
  approvalBadge,
  canApproveManual,
  canApproveTranscript,
  isReadyForCrmApply,
  needsManualResolve,
} from "./approvalUi.js";

describe("approvalUi", () => {
  it("labels transcript vs manual", () => {
    expect(
      approvalBadge({
        status: "confirmed",
        evidence: [{ dialogueIndex: 1, text: "Gliwice" }],
      }).label
    ).toBe("Potwierdzone w rozmowie");
    expect(approvalBadge({ status: "unknown", evidence: [] }).label).toBe(
      "Brak potwierdzenia w rozmowie"
    );
    expect(approvalBadge({ humanEdited: true, proposedValue: "X" }).label).toBe(
      "Wartość wprowadzona ręcznie"
    );
  });

  it("gates transcript vs manual approve", () => {
    const ok = {
      status: "confirmed",
      proposedValue: "Gliwice",
      evidence: [{ dialogueIndex: 1, text: "Gliwice" }],
    };
    expect(canApproveTranscript(ok)).toBe(true);
    expect(canApproveManual(ok)).toBe(false);
    expect(canApproveTranscript({ ...ok, evidence: [] })).toBe(false);
    expect(canApproveManual({ status: "unknown", proposedValue: "Gliwice", evidence: [] })).toBe(
      true
    );
  });

  it("conflict fields need Rozwiąż ręcznie, not ordinary approve", () => {
    const conflict = {
      status: "conflicting",
      requiresHumanDecision: true,
      proposedValue: "Fotowoltaika",
      decision: "pending",
    };
    expect(needsManualResolve(conflict)).toBe(true);
    expect(canApproveManual(conflict)).toBe(false);
    expect(canApproveTranscript(conflict)).toBe(false);
  });

  it("ready for CRM requires approvalMode", () => {
    expect(
      isReadyForCrmApply({
        decision: "accepted",
        humanApproved: true,
        proposedValue: "Gliwice",
      })
    ).toBe(false);
    expect(
      isReadyForCrmApply({
        decision: "accepted",
        humanApproved: true,
        approvalMode: "transcript_evidence",
        source: "transcript",
        status: "confirmed",
        proposedValue: "Gliwice",
      })
    ).toBe(true);
  });
});
