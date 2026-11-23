import { describe, expect, it } from "vitest";
import {
  buildSummaryFromCentralkaJson,
  countCentralkaCallsFromJson,
  formFieldsFromCentralkaV2,
  getCallConversationSummaryText,
  getLatestCallSummariesFromJson,
  getLatestCallSummaryFromJson,
} from "../api/leads.js";

describe("Leads centralka summary (conversationSummary V2)", () => {
  it("picks newest conversationSummary for the lead card", () => {
    const latest = getLatestCallSummaryFromJson({
      schemaVersion: "2.0",
      items: [
        {
          timestamp: "2026-09-01T10:00:00",
          analysis: { result: { conversationSummary: "Stara." } },
        },
        {
          timestamp: "2026-09-11T18:00:00",
          direction: "MO",
          analysis: { result: { conversationSummary: "Klient potwierdził przegląd." } },
        },
      ],
    });
    expect(latest?.text).toContain("potwierdził przegląd");
    expect(latest?.timestamp).toContain("2026-09-11");
    const three = getLatestCallSummariesFromJson({
      schemaVersion: "2.0",
      items: [
        { timestamp: "2026-09-01", analysis: { result: { conversationSummary: "A" } } },
        { timestamp: "2026-09-08", analysis: { result: { conversationSummary: "B" } } },
        { timestamp: "2026-09-11", analysis: { result: { conversationSummary: "C" } } },
        { timestamp: "2026-08-01", analysis: { result: { conversationSummary: "D" } } },
      ],
    }, 3);
    expect(three.map((x) => x.text)).toEqual(["C", "B", "A"]);
    const all = getLatestCallSummariesFromJson({
      schemaVersion: "2.0",
      items: [
        { timestamp: "2026-09-01", analysis: { result: { conversationSummary: "A" } } },
        { timestamp: "2026-09-08", analysis: { result: { conversationSummary: "B" } } },
        { timestamp: "2026-09-11", analysis: { result: { conversationSummary: "C" } } },
        { timestamp: "2026-08-01", analysis: { result: { conversationSummary: "D" } } },
      ],
    });
    expect(all.map((x) => x.text)).toEqual(["C", "B", "A", "D"]);
  });

  it("prefers analysis.result.conversationSummary over missing legacy summary", () => {
    const text = getCallConversationSummaryText({
      analysis: { result: { conversationSummary: "Klient chce przegląd. Wizyta jutro." } },
    });
    expect(text).toContain("Klient chce przegląd");
  });

  it("picks V3 analysis.result.summary as newest card summary", () => {
    const latest = getLatestCallSummaryFromJson({
      schemaVersion: "2.0",
      items: [
        {
          timestamp: "2026-07-03T14:03:00",
          analysis: {
            result: {
              conversationSummary:
                "Transkrypcja niewiarygodna (śmieć Whisper / brak rozmowy) — brak podsumowania.",
            },
          },
        },
        {
          timestamp: "2026-09-21T17:54:00",
          analysis: {
            result: {
              summary:
                "Rozmowa dotyczyła przeglądów elektrycznych, które były omawiane rok temu.\nKlient potwierdził, że temat jest rozwiązany i nie ma dalszych potrzeb.",
            },
          },
        },
      ],
    });
    expect(latest?.text).toContain("przeglądów elektrycznych");
    expect(latest?.timestamp).toContain("2026-09-21");
  });

  it("prefers V3 summary over V2 conversationSummary on the same item", () => {
    const text = getCallConversationSummaryText({
      analysis: { result: { summary: "Nowe V3", conversationSummary: "Stare V2" } },
    });
    expect(text).toBe("Nowe V3");
  });

  it("orders newest call first", () => {
    const out = buildSummaryFromCentralkaJson({
      schemaVersion: "2.0",
      items: [
        {
          timestamp: "2026-09-01T10:00:00+00:00",
          direction: "MO",
          recordingId: "old",
          analysis: { result: { conversationSummary: "Stara rozmowa." } },
        },
        {
          timestamp: "2026-09-08T12:00:00+00:00",
          direction: "MT",
          recordingId: "new",
          analysis: { result: { conversationSummary: "Nowa rozmowa — przegląd 180 m2." } },
        },
      ],
    });
    const idxNew = out.indexOf("Nowa rozmowa");
    const idxOld = out.indexOf("Stara rozmowa");
    expect(idxNew).toBeGreaterThan(-1);
    expect(idxOld).toBeGreaterThan(-1);
    expect(idxNew).toBeLessThan(idxOld);
    expect(out).not.toMatch(/PEŁNY JSON/);
    expect(out).toContain("DODATKOWE (Centralka V2)");
  });

  it("shows empty hint when V2 items have no conversationSummary yet", () => {
    const out = buildSummaryFromCentralkaJson({
      schemaVersion: "2.0",
      items: [
        {
          timestamp: "2026-09-08T12:00:00+00:00",
          analysis: { result: { classification: { outcome: "BOOKED" } } },
        },
      ],
    });
    expect(out).toContain("Brak podsumowania V2");
  });

  it("maps crmProposal.fieldChanges to form fields for Leads prefill", () => {
    const fields = formFieldsFromCentralkaV2({
      schemaVersion: "2.0",
      items: [
        {
          timestamp: "2026-09-08T12:00:00+00:00",
          crmProposal: {
            fieldChanges: [
              { field: "city", proposedValue: "Cieszyn" },
              { field: "priceForElectricalInspection", proposedValue: "897 zł" },
            ],
          },
        },
      ],
    });
    expect(fields.city).toBe("Cieszyn");
    expect(fields.priceForElectricalInspection).toBe("897 zł");
  });
});

describe("countCentralkaCallsFromJson (V2 transcription)", () => {
  it("counts schema 2.0 items with transcription.text (no top-level text)", () => {
    const longText = Array(80).fill("słowo").join(" ");
    const n = countCentralkaCallsFromJson({
      schemaVersion: "2.0",
      items: [
        {
          recordingId: "r1",
          timestamp: "2026-09-07T16:19:00+00:00",
          transcription: { text: longText, dialogue: [{ text: longText }] },
        },
        {
          recordingId: "r2",
          timestamp: "2026-09-01T10:00:00+00:00",
          transcription: { text: "ok", dialogue: [] },
        },
      ],
    });
    expect(n).toBe(1);
  });

  it("counts via durationSeconds when transcription is present", () => {
    const n = countCentralkaCallsFromJson({
      schemaVersion: "2.0",
      items: [
        {
          recordingId: "r3",
          durationSeconds: 120,
          transcription: { text: "krótki tekst", dialogue: [] },
        },
      ],
    });
    expect(n).toBe(1);
  });

  it("still counts legacy top-level text", () => {
    const longText = Array(80).fill("słowo").join(" ");
    const n = countCentralkaCallsFromJson({
      items: [{ recordingId: "legacy", text: longText, dialogue: [] }],
    });
    expect(n).toBe(1);
  });
});
