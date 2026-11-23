import { describe, expect, it } from "vitest";
import {
  filterCalls,
  syntheticPlayItem,
  threeMonthDateRange,
  withDefaultDates,
  listLimitForDays,
  EMPTY_FILTERS,
} from "./model/filterCalls.js";
import { groupCallsByClient } from "./model/groupClients.js";
import { itemToCallRow, mergeCallRows } from "./model/itemToCallRow.js";

describe("Play discovery helpers", () => {
  it("raises Play list limit for 90-day window", () => {
    expect(listLimitForDays(7)).toBe(300);
    expect(listLimitForDays(90)).toBe(2500);
  });

  it("fills default date range", () => {
    const d = withDefaultDates(EMPTY_FILTERS);
    expect(d.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(d.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("threeMonthDateRange spans ~3 months ending today", () => {
    const d = threeMonthDateRange();
    const from = new Date(d.from);
    const to = new Date(d.to);
    const today = new Date();
    expect(d.to).toBe(
      `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`
    );
    const days = (to - from) / (1000 * 60 * 60 * 24);
    expect(days).toBeGreaterThan(85);
    expect(days).toBeLessThan(100);
  });

  it("builds synthetic play item without transcript", () => {
    const item = syntheticPlayItem({
      msisdn: "48600100200",
      recordingId: "rec-1",
      direction: "MO",
      timestamp: "2026-09-06T10:00:00Z",
      recordingApiUrl: "https://play.example/rec-1",
      encryptionKeyName: "k1",
      hasTranscript: false,
    });
    expect(item.transcription.status).toBe("pending");
    expect(item.fromPlay).toBe(true);
  });

  it("keeps no_transcript play rows when filtered", () => {
    const calls = [
      { msisdn: "481", recordingId: "a", hasTranscript: false, fromPlay: true, timestamp: "2026-09-06" },
      { msisdn: "482", recordingId: "b", hasTranscript: true, timestamp: "2026-09-06" },
    ];
    expect(filterCalls(calls, { ...EMPTY_FILTERS, transcriptStatus: "no_transcript" })).toHaveLength(1);
  });

  it("msisdnFromSearchQuery normalizes 9-digit PL numbers", async () => {
    const { msisdnFromSearchQuery, threeMonthDateRange } = await import("./model/filterCalls.js");
    expect(msisdnFromSearchQuery("785201265")).toBe("48785201265");
    expect(msisdnFromSearchQuery("48 785 201 265")).toBe("48785201265");
    expect(msisdnFromSearchQuery("Anna")).toBe("");
    const d = threeMonthDateRange();
    expect(d.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(d.to).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("groups multiple recordings under one client", () => {
    const clients = groupCallsByClient([
      { msisdn: "48606306677", recordingId: "1", timestamp: "2026-09-03", crmName: "Ewa" },
      { msisdn: "48606306677", recordingId: "2", timestamp: "2026-08-22", crmName: "Ewa" },
    ]);
    expect(clients).toHaveLength(1);
    expect(clients[0].callCount).toBe(2);
  });

  it("maps JSON items to call rows and merges by recordingId", () => {
    const row = itemToCallRow("48606306677", {
      recordingId: "1322007691",
      timestamp: "2026-08-22 13:47:43",
      direction: "MO",
      transcription: { status: "completed", text: "x", dialogue: [{ text: "x" }] },
      analysis: { status: "partial", result: { outcome: "BOOKED" } },
      crmProposal: { fieldChanges: [] },
    });
    expect(row.hasTranscript).toBe(true);
    expect(row.outcome).toBe("BOOKED");
    expect(row.customerPriorityLabels).toEqual([]);
    const merged = mergeCallRows(
      [row],
      [{ msisdn: "48606306677", recordingId: "1331452501", timestamp: "2026-09-03", hasTranscript: true }]
    );
    expect(merged).toHaveLength(2);
  });

  it("maps customerPriorityLabels from needs stage", async () => {
    const { customerPriorityLabels } = await import("./model/customerPriorityLabels.js");
    expect(
      customerPriorityLabels({
        customerNeeds: [
          { label: "bezpieczeństwo", summary: "x", customerEvidenceIndexes: [8] },
          { label: "", summary: "Klientce zależy na cenie", customerEvidenceIndexes: [10] },
        ],
      })
    ).toEqual(["bezpieczeństwo", "cena"]);
    const row = itemToCallRow("48600100200", {
      recordingId: "r1",
      timestamp: "2026-09-10",
      direction: "MO",
      transcription: { status: "completed", text: "x", dialogue: [{ text: "x" }] },
      analysis: {
        status: "completed",
        result: {
          customerNeeds: [{ label: "bezpieczeństwo", summary: "Chce być bezpieczna", customerEvidenceIndexes: [1] }],
        },
      },
    });
    expect(row.customerPriorityLabels).toEqual(["bezpieczeństwo"]);
  });
});
