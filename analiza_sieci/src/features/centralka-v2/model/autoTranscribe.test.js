import { describe, expect, it } from "vitest";
import {
  collectPendingAutoTargets,
  isLegacyReadonlyFailure,
  isOpenAiQuotaError,
  isSoftTranscribeError,
  normalizeAutoTxDays,
  responseHasOpenAiQuotaError,
  seedRecordingsFromCalls,
  transcribeErrorDetail,
} from "./autoTranscribe.js";

describe("collectPendingAutoTargets", () => {
  it("groups pending non-excluded calls and caps msisdns", () => {
    const calls = [
      { msisdn: "48111111111", recordingId: "a1", hasTranscript: false },
      { msisdn: "48111111111", recordingId: "a2", hasTranscript: false },
      { msisdn: "48222222222", recordingId: "b1", hasTranscript: true },
      { msisdn: "48333333333", recordingId: "c1", hasTranscript: false, txExcluded: true },
      { msisdn: "48444444444", recordingId: "d1", hasTranscript: false, legacy: true },
      { msisdn: "48555555555", recordingId: "e1", hasTranscript: false },
    ];
    const r = collectPendingAutoTargets(calls, { maxMsisdns: 1 });
    expect(r.pendingCount).toBe(3);
    expect(r.totalMsisdns).toBe(2);
    expect(r.msisdns).toEqual(["48111111111"]);
    expect(r.byMsisdn.get("48111111111")).toHaveLength(2);
  });

  it("queues pending Play rows even when MSISDN also has legacy JSON", () => {
    const calls = [
      { msisdn: "48600080122", recordingId: "new1", hasTranscript: false },
      { msisdn: "48600080122", recordingId: "old1", hasTranscript: true, legacy: true },
      { msisdn: "48600257556", recordingId: "ok1", hasTranscript: false },
    ];
    const r = collectPendingAutoTargets(calls, { maxMsisdns: 8 });
    expect(r.msisdns).toContain("48600080122");
    expect(r.msisdns).toContain("48600257556");
    expect(r.needsReplaceLegacy.has("48600080122")).toBe(true);
    expect(r.needsReplaceLegacy.has("48600257556")).toBe(false);
    expect(r.byMsisdn.get("48600080122")).toHaveLength(1);
    expect(r.byMsisdn.get("48600080122")[0].recordingId).toBe("new1");
  });
});

describe("isSoftTranscribeError", () => {
  it("treats legacy/lock as soft", () => {
    expect(isSoftTranscribeError("legacy_json_readonly")).toBe(true);
    expect(isSoftTranscribeError({ message: "Transcribe failed: lock_acquire_failed" })).toBe(true);
    expect(isSoftTranscribeError("whisper_http_500")).toBe(false);
  });

  it("reads nested transcription.legacy from 422 payload", () => {
    expect(
      isSoftTranscribeError({
        message: "transcribe_failed",
        payload: {
          error: "transcribe_failed",
          data: { transcription: { legacy: true, errors: ["legacy_json_readonly"] } },
        },
      })
    ).toBe(true);
  });
});

describe("isLegacyReadonlyFailure", () => {
  it("detects nested legacy_json_readonly when top error is transcribe_failed", () => {
    expect(
      isLegacyReadonlyFailure({
        message: "transcribe_failed",
        payload: {
          error: "transcribe_failed",
          data: {
            transcription: { status: "failed", legacy: true, errors: ["legacy_json_readonly"] },
          },
        },
      })
    ).toBe(true);
    expect(isLegacyReadonlyFailure({ message: "whisper_http_500" })).toBe(false);
  });
});

describe("transcribeErrorDetail", () => {
  it("prefers transcription.errors over generic API error", () => {
    expect(
      transcribeErrorDetail({
        message: "transcribe_failed",
        payload: {
          error: "transcribe_failed",
          data: { transcription: { errors: ["legacy_backup_failed"] } },
        },
      })
    ).toBe("legacy_backup_failed");
  });
});

describe("isOpenAiQuotaError", () => {
  it("detects quota-like messages", () => {
    expect(isOpenAiQuotaError("HTTP 429 insufficient_quota")).toBe(true);
    expect(isOpenAiQuotaError("billing hard limit")).toBe(true);
    expect(isOpenAiQuotaError("recording_not_found")).toBe(false);
  });
});

describe("responseHasOpenAiQuotaError", () => {
  it("reads has_quota_error like old Centralka", () => {
    expect(responseHasOpenAiQuotaError({ has_quota_error: true }, null)).toBe(true);
    expect(
      responseHasOpenAiQuotaError(
        {
          has_quota_error: false,
          results: [{ errors: ["whisper_http_429:insufficient_quota"] }],
        },
        null
      )
    ).toBe(true);
    expect(responseHasOpenAiQuotaError({ transcribed: 1 }, null)).toBe(false);
  });
});

describe("seedRecordingsFromCalls", () => {
  it("maps list rows to transcribe seed", () => {
    const seed = seedRecordingsFromCalls([
      { recordingId: "r1", recordingApiUrl: "https://x/r1", callingNumber: "48a" },
    ]);
    expect(seed).toEqual([
      expect.objectContaining({ recordingId: "r1", recordingApiUrl: "https://x/r1" }),
    ]);
  });
});

describe("normalizeAutoTxDays", () => {
  it("allows whitelist and falls back to 7", () => {
    expect(normalizeAutoTxDays(31)).toBe(31);
    expect(normalizeAutoTxDays("90")).toBe(90);
    expect(normalizeAutoTxDays(8)).toBe(7);
    expect(normalizeAutoTxDays("x")).toBe(7);
  });
});
