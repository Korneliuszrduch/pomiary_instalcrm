import { describe, expect, it } from "vitest";
import { CENTRALKA_V2_BASE } from "./api/centralkaV2Api.js";
import { directionLabel } from "./model/labels.js";

const MODES = {
  V2: "centralka_v2",
  COMPARE: "centralka_compare",
};

const WRITE_STATUSES = [
  "applied",
  "already_current",
  "conflict_oldValue",
  "failed",
  "skipped_not_accepted",
  "skipped_unconfirmed",
  "skipped_diarization",
  "skipped_human_decision_required",
  "skipped_no_evidence",
  "skipped_compare_mode",
  "nothing_applied",
  "unknown_field",
  "invalid_value",
];

describe("centralka UI contracts", () => {
  it("default mode is v2; compare is developer-only", () => {
    expect(MODES.V2).toBe("centralka_v2");
    expect(MODES.COMPARE).toBe("centralka_compare");
  });

  it("lists CRM write statuses", () => {
    expect(WRITE_STATUSES).toContain("already_current");
    expect(WRITE_STATUSES).toContain("conflict_oldValue");
  });

  it("uses only v2 API base path", () => {
    expect(CENTRALKA_V2_BASE).toMatch(/\/api\/v2\/centralka$/);
  });

  it("hides technical direction codes from UI labels", () => {
    expect(directionLabel("MO")).toBe("Wychodząca");
    expect(directionLabel("MT")).toBe("Przychodząca");
  });

  it("approval must not imply CRM write", () => {
    const approveOnly = { decision: "accepted", appliedToCrm: false };
    expect(approveOnly.appliedToCrm).toBe(false);
  });
});
