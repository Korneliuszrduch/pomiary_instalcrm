import { describe, expect, it } from "vitest";
import { canonicalSegments, roleForSegment, evidenceIndexes, analysisSummary } from "./v3.js";

describe("centralka v3 model", () => {
  it("uses canonicalSegments indexes 1-based", () => {
    const item = {
      transcription: {
        canonicalSegments: [
          { index: 1, text: "Dzień dobry" },
          { index: 2, text: "Tak" },
        ],
      },
    };
    expect(canonicalSegments(item).map((s) => s.index)).toEqual([1, 2]);
  });

  it("prefers manualRoleOverrides over segmentRoles", () => {
    const item = {
      transcription: { manualRoleOverrides: { 1: "customer" } },
      analysis: {
        result: {
          segmentRoles: [{ segmentIndex: 1, role: "seller", confidence: 0.9 }],
        },
      },
    };
    expect(roleForSegment(item, 1)).toBe("customer");
  });

  it("collects evidence indexes without copying quotes", () => {
    expect(evidenceIndexes({ customerEvidenceIndexes: [36], sellerEvidenceIndexes: [35] }, "sellerEvidenceIndexes", "customerEvidenceIndexes")).toEqual([
      35, 36,
    ]);
  });

  it("reads summary not conversationSummary first", () => {
    expect(analysisSummary({ summary: "A", conversationSummary: "B" })).toBe("A");
  });

  it("resolves quote text from canonicalSegments by index", async () => {
    const { quotesForIndexes } = await import("./v3.js");
    const item = {
      transcription: {
        canonicalSegments: [
          { index: 3, text: "Ma pan fotowoltaikę?" },
          { index: 4, text: "Tak." },
        ],
      },
    };
    const q = quotesForIndexes(item, [3, 4], "seller", []);
    expect(q.map((e) => e.text)).toEqual(["Ma pan fotowoltaikę?", "Tak."]);
  });
});
