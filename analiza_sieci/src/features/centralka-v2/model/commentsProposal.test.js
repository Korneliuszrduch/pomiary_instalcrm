import { describe, expect, it } from "vitest";
import {
  appendCommentLine,
  ensureCommentsInProposal,
  splitSummaryIntoPoints,
} from "./commentsProposal.js";

describe("commentsProposal", () => {
  it("splits summary into points", () => {
    const points = splitSummaryIntoPoints(
      "Klient chce przegląd.\nOferta 1500 zł; opcja 350 zł.\nObietnica: kontakt za 5 lat."
    );
    expect(points.length).toBeGreaterThanOrEqual(3);
    expect(points.some((p) => /przegląd/i.test(p))).toBe(true);
  });

  it("appends lines without wiping existing comment", () => {
    expect(appendCommentLine("", "A")).toBe("A");
    expect(appendCommentLine("stary", "nowy")).toBe("stary\nnowy");
    expect(appendCommentLine("stary\nnowy", "nowy")).toBe("stary\nnowy");
  });

  it("prepends current date stamp before point when withDate", () => {
    const fixed = new Date(2026, 8, 9, 7, 51); // 9.09.2026 07:51 local
    const out = appendCommentLine("stary", "Punkt z rozmowy", { withDate: true, now: fixed });
    expect(out).toContain("[zapis: 9.9.2026, 07:51]");
    expect(out.endsWith("Punkt z rozmowy")).toBe(true);
    expect(out.indexOf("[zapis:")).toBeLessThan(out.indexOf("Punkt z rozmowy"));
  });

  it("adds date stamp only when withDate true (caller gates once)", () => {
    const fixed = new Date(2026, 8, 9, 7, 51);
    let text = appendCommentLine("", "Pierwszy", { withDate: true, now: fixed });
    text = appendCommentLine(text, "Drugi", { withDate: false, now: fixed });
    expect((text.match(/\[zapis:/g) || []).length).toBe(1);
    expect(text).toContain("Pierwszy");
    expect(text).toContain("Drugi");
  });

  it("ensures empty comments row (no auto-fill from summary)", () => {
    const withSummary = ensureCommentsInProposal({ fieldChanges: [] }, "Podsumowanie X");
    expect(withSummary.fieldChanges).toHaveLength(1);
    expect(withSummary.fieldChanges[0].field).toBe("comments");
    expect(withSummary.fieldChanges[0].proposedValue).toBe("");

    const locked = ensureCommentsInProposal(
      {
        fieldChanges: [
          {
            field: "comments",
            proposedValue: "operator",
            decision: "accepted",
            source: "manual_operator",
          },
        ],
      },
      "inne"
    );
    expect(locked.fieldChanges[0].proposedValue).toBe("operator");
  });
});
