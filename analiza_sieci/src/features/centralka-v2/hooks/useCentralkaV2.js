import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as api from "../api/centralkaV2Api.js";
import {
  AUTO_TX_INTERVAL_MS,
  collectPendingAutoTargets,
  isLegacyReadonlyFailure,
  isOpenAiQuotaError,
  isSoftTranscribeError,
  normalizeAutoTxDays,
  OPENAI_QUOTA_USER_MSG,
  responseHasOpenAiQuotaError,
  seedRecordingsFromCalls,
  transcribeErrorDetail,
} from "../model/autoTranscribe.js";
import {
  dateRangeLastDays,
  filterCalls,
  listLimitForDateRange,
  listLimitForDays,
  msisdnFromSearchQuery,
  phoneDigits,
  syntheticPlayItem,
  threeMonthDateRange,
  withDefaultDates,
} from "../model/filterCalls.js";
import { itemToCallRow, mergeCallRows } from "../model/itemToCallRow.js";

function formatBulkTxWhen(raw) {
  if (!raw) return "—";
  try {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return String(raw);
    return d.toLocaleString("pl-PL", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return String(raw);
  }
}

function isCompareMode() {
  try {
    const q = new URLSearchParams(window.location.search);
    const m = (q.get("centralka_mode") || q.get("mode") || "").toLowerCase();
    return m === "compare" || m === "centralka_compare";
  } catch {
    return false;
  }
}

/** Deep-link from Leads: ?page=centralka&msisdn=48…&return_phone=&return_sid=&return_mail= */
export function readCentralkaDeepLink() {
  try {
    const sp = new URLSearchParams(window.location.search);
    const raw = sp.get("msisdn") || sp.get("phone") || sp.get("q") || "";
    const msisdn = msisdnFromSearchQuery(raw);
    if (!msisdn) return null;
    return {
      msisdn,
      returnPhone: String(sp.get("return_phone") || raw).trim(),
      returnSid: String(sp.get("return_sid") || sp.get("sid") || "").trim(),
      returnMail: String(sp.get("return_mail") || sp.get("mail") || sp.get("email") || "").trim(),
      returnName: String(sp.get("return_name") || "").trim(),
    };
  } catch {
    return null;
  }
}

export {
  leadsReturnHrefFromLocation,
  leadsReturnLabelFromLocation,
} from "../model/leadsBridge.js";

function confirmLegacyReplace(msisdn) {
  return window.confirm(
    `Numer ${msisdn || ""} ma stary format JSON.\n\n` +
      "Nowa transkrypcja zrobi kopię zapasową starego pliku (.bak) i utworzy nowy zapis (schema 2.0).\n\n" +
      "Na pewno chcesz zrobić nową transkrypcję?"
  );
}

export function useCentralkaV2(options = {}) {
  const deepLinkOverride = options.deepLink ?? null;
  const [calls, setCalls] = useState([]);
  const [legacySkipped, setLegacySkipped] = useState(0);
  const [playPending, setPlayPending] = useState(0);
  const [playError, setPlayError] = useState(null);
  const [filters, setFilters] = useState(() => {
    const dl = deepLinkOverride || readCentralkaDeepLink();
    if (!dl?.msisdn) return withDefaultDates();
    return {
      ...withDefaultDates(),
      ...threeMonthDateRange(),
      q: dl.msisdn,
    };
  });
  const [appliedFilters, setAppliedFilters] = useState(() => {
    const dl = deepLinkOverride || readCentralkaDeepLink();
    if (!dl?.msisdn) return withDefaultDates();
    return {
      ...withDefaultDates(),
      ...threeMonthDateRange(),
      q: dl.msisdn,
    };
  });
  const [selected, setSelected] = useState(null);
  const [focusClient, setFocusClient] = useState(null);
  const [clientCalls, setClientCalls] = useState([]);
  /** recordingId → conversationSummary for ClientOverview right panel */
  const [clientSummaries, setClientSummaries] = useState({});
  const [item, setItem] = useState(null);
  const [listLoading, setListLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busyStage, setBusyStage] = useState("");
  /** recordingId currently in bulk TX (progress UI on client overview rows). */
  const [busyRecordingId, setBusyRecordingId] = useState(null);
  const [error, setError] = useState(null);
  const [applyResult, setApplyResult] = useState(null);
  const [lastRefreshAt, setLastRefreshAt] = useState(null);
  const [mobileShowDetails, setMobileShowDetails] = useState(false);
  const [autoTxRunning, setAutoTxRunning] = useState(false);
  const [autoTxStatus, setAutoTxStatus] = useState("");
  const [autoTxDays, setAutoTxDaysState] = useState(7);
  const compareMode = isCompareMode();
  const urlDeepLink = useMemo(() => readCentralkaDeepLink(), []);
  const deepLink = deepLinkOverride?.msisdn ? deepLinkOverride : urlDeepLink;
  const busyRef = useRef(false);
  const autoTickBusyRef = useRef(false);
  const autoTxRunningRef = useRef(false);
  const autoTxDaysRef = useRef(7);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    autoTxRunningRef.current = autoTxRunning;
  }, [autoTxRunning]);

  const setAutoTxDays = useCallback((raw) => {
    const days = normalizeAutoTxDays(raw);
    autoTxDaysRef.current = days;
    setAutoTxDaysState(days);
  }, []);

  const filteredCalls = useMemo(() => filterCalls(calls, appliedFilters), [calls, appliedFilters]);

  const refreshList = useCallback(async (filterOverride) => {
    setListLoading(true);
    setError(null);
    try {
      const f = withDefaultDates(filterOverride || appliedFilters);
      const phoneMsisdn = msisdnFromSearchQuery(f.q);
      const res = await api.listCalls({
        limit: phoneMsisdn ? "200" : String(listLimitForDateRange(f.from, f.to)),
        includePlay: "1",
        from: f.from,
        to: f.to,
        ...(phoneMsisdn ? { msisdn: phoneMsisdn } : {}),
      });
      const raw = res.data?.calls || [];
      const prefer = {};
      const dl = readCentralkaDeepLink();
      if (dl?.msisdn) {
        const last9 = phoneDigits(dl.msisdn).slice(-9);
        if (last9) {
          prefer[last9] = {
            sid: dl.returnSid || undefined,
            email: dl.returnMail || undefined,
            name: dl.returnName || undefined,
          };
        }
      }
      const named = await api.attachSubscriberNames(
        raw,
        Object.keys(prefer).length ? prefer : null
      );
      setCalls(named);
      setLegacySkipped(Number(res.data?.legacyCount ?? res.data?.legacySkipped) || 0);
      setPlayPending(Number(res.data?.playPending) || 0);
      setPlayError(res.data?.playError || null);
      setLastRefreshAt(new Date());
      if (res.data?.playError) {
        setError(`Centrala (Play): ${res.data.playError}`);
      }
    } catch (e) {
      setError(e.message || "list_failed");
    } finally {
      setListLoading(false);
    }
  }, [appliedFilters]);

  const openClient = useCallback(
    async (client) => {
      if (!client?.msisdn) return;
      setFocusClient({
        msisdn: client.msisdn,
        crmName: client.crmName || "",
        crmSid: client.crmSid ?? null,
        crmEmail: client.crmEmail || "",
        hasLegacy: !!client.hasLegacy,
        txExcluded: !!client.txExcluded,
      });
      setSelected(null);
      setItem(null);
      setApplyResult(null);
      setError(null);
      setMobileShowDetails(true);
      setClientCalls([]);
      setClientSummaries({});
      setBusy(true);
      setBusyStage("Ładowanie rozmów klienta…");
      try {
        const range = threeMonthDateRange();
        let fromList = calls.filter((c) => c.msisdn === client.msisdn);
        // Full Play discovery for this number (3 months) — global list often misses older calls.
        try {
          const listed = await api.listCalls({
            msisdn: client.msisdn,
            from: range.from,
            to: range.to,
            includePlay: "1",
            limit: "100",
          });
          const playRows = Array.isArray(listed.data?.calls) ? listed.data.calls : [];
          if (playRows.length) {
            fromList = mergeCallRows(fromList, playRows);
            setCalls((prev) => mergeCallRows(Array.isArray(prev) ? prev : [], playRows));
          }
        } catch {
          /* keep rows already in list */
        }

        let fromFile = [];
        let fileTxExcluded = !!client.txExcluded;
        const summaries = {};
        try {
          const res = await api.getCall(client.msisdn, "", { sid: client.crmSid ?? null });
          const doc = res.data || {};
          if (typeof doc.txExcluded === "boolean") {
            fileTxExcluded = doc.txExcluded;
            setFocusClient((prev) =>
              prev?.msisdn === client.msisdn ? { ...prev, txExcluded: fileTxExcluded } : prev
            );
          }
          const items = Array.isArray(doc.items)
            ? doc.items
            : doc.item
              ? [doc.item]
              : [];
          fromFile = items
            .map((it) => {
              const rid = String(it?.recordingId || "");
              const sum = it?.analysis?.result?.summary || it?.analysis?.result?.conversationSummary;
              if (rid && typeof sum === "string" && sum.trim()) {
                summaries[rid] = sum.trim();
              }
              return itemToCallRow(client.msisdn, it, {
                crmName: client.crmName || "",
                crmSid: client.crmSid ?? null,
                legacy: !!doc.legacy,
                txExcluded: fileTxExcluded,
              });
            })
            .filter(Boolean);
        } catch {
          // Play-only client may 404 — keep list rows.
        }
        setClientSummaries(summaries);
        setClientCalls(
          mergeCallRows(fromFile, fromList).map((c) => ({
            ...c,
            crmName: client.crmName || c.crmName || "",
            crmSid: client.crmSid ?? c.crmSid ?? null,
            txExcluded: fileTxExcluded || !!c.txExcluded,
          }))
        );
      } finally {
        setBusy(false);
        setBusyStage("");
      }
    },
    [calls]
  );

  const closeCallToClient = useCallback(() => {
    const clientSnapshot = focusClient;
    setSelected(null);
    setItem(null);
    setApplyResult(null);
    setBusy(false);
    setBusyStage("");
    setMobileShowDetails(true);
    // Reload summaries/calls so TX+analiza from this session shows without F5.
    if (clientSnapshot?.msisdn) {
      void openClient(clientSnapshot);
    }
  }, [focusClient, openClient]);

  const patchClientOverviewFromItem = useCallback((it, extras = {}) => {
    if (!it || typeof it !== "object") return;
    const rid = String(it.recordingId || extras.recordingId || "");
    if (!rid) return;
    const sum = it?.analysis?.result?.summary || it?.analysis?.result?.conversationSummary;
    if (typeof sum === "string" && sum.trim()) {
      setClientSummaries((prev) => ({ ...prev, [rid]: sum.trim() }));
    }
    setClientCalls((prev) => {
      const rows = Array.isArray(prev) ? prev : [];
      const idx = rows.findIndex(
        (c) => String(c.recordingId || c.latestRecordingId || "") === rid
      );
      const mapped = itemToCallRow(
        String(it.msisdn || focusClient?.msisdn || extras.msisdn || ""),
        it,
        {
          crmName: focusClient?.crmName || extras.crmName || "",
          crmSid: focusClient?.crmSid ?? extras.crmSid ?? null,
        }
      );
      if (!mapped) return rows;
      if (idx < 0) return mergeCallRows(rows, [mapped]);
      const next = rows.slice();
      next[idx] = {
        ...rows[idx],
        ...mapped,
        durationSeconds:
          mapped.durationSeconds ?? rows[idx].durationSeconds ?? null,
      };
      return next;
    });
  }, [focusClient]);
  const focusClientView = useMemo(() => {
    if (!focusClient?.msisdn) return null;
    // All conversations for this number: file items + list (ignore date filter).
    const fromList = calls.filter((c) => c.msisdn === focusClient.msisdn);
    const rows = mergeCallRows(clientCalls, fromList);
    const pendingTx = rows.filter((c) => !c.hasTranscript && !c.legacy && !c.txExcluded).length;
    const hasLegacy = rows.some((c) => c.legacy) || !!focusClient.hasLegacy;
    const txExcluded =
      !!focusClient.txExcluded || rows.some((c) => c.txExcluded);
    const crmName =
      focusClient.crmName || rows.find((c) => c.crmName)?.crmName || "";
    return {
      msisdn: focusClient.msisdn,
      crmName,
      crmSid: focusClient.crmSid ?? rows.find((c) => c.crmSid != null)?.crmSid ?? null,
      crmEmail: focusClient.crmEmail || "",
      calls: rows,
      callCount: rows.length,
      pendingTx,
      hasLegacy,
      txExcluded,
      latestTimestamp: rows[0]?.timestamp || rows[0]?.latestTimestamp || "",
      latestCall: rows[0] || null,
    };
  }, [focusClient, clientCalls, calls]);

  const activeMsisdn = selected?.msisdn || focusClient?.msisdn || null;

  const openCall = useCallback(async (callOrMsisdn, recordingIdArg) => {
    const call = typeof callOrMsisdn === "object" ? callOrMsisdn : null;
    const msisdn = call?.msisdn || callOrMsisdn;
    const recordingId = call?.recordingId || call?.latestRecordingId || recordingIdArg || "";
    const resolvedSid =
      call?.crmSid ??
      (focusClient?.msisdn === msisdn ? focusClient.crmSid : null) ??
      (deepLink?.msisdn === msisdn ? deepLink.returnSid : null) ??
      null;
    const resolvedName =
      call?.crmName ||
      (focusClient?.msisdn === msisdn ? focusClient.crmName : "") ||
      (deepLink?.msisdn === msisdn ? deepLink.returnName : "") ||
      "";
    const resolvedEmail =
      call?.crmEmail ||
      (focusClient?.msisdn === msisdn ? focusClient.crmEmail : "") ||
      (deepLink?.msisdn === msisdn ? deepLink.returnMail : "") ||
      "";
    setFocusClient((prev) =>
      prev?.msisdn === msisdn
        ? {
            ...prev,
            crmSid: prev.crmSid ?? resolvedSid,
            crmName: prev.crmName || resolvedName,
            crmEmail: prev.crmEmail || resolvedEmail,
          }
        : {
            msisdn,
            crmName: resolvedName,
            crmSid: resolvedSid,
            crmEmail: resolvedEmail,
            hasLegacy: !!call?.legacy,
          }
    );
    setSelected({
      msisdn,
      recordingId: recordingId || null,
      crmName: resolvedName,
      crmSid: resolvedSid,
      crmEmail: resolvedEmail,
      legacy: !!call?.legacy,
      fromPlay: !!call?.fromPlay,
      ...call,
      crmSid: call?.crmSid ?? resolvedSid,
      crmName: call?.crmName || resolvedName,
      crmEmail: call?.crmEmail || resolvedEmail,
    });
    setMobileShowDetails(true);
    setBusy(true);
    setBusyStage("Ładowanie rozmowy…");
    setError(null);
    setApplyResult(null);

    const applyPlayFallback = () => {
      const synth = syntheticPlayItem(call);
      setItem(synth);
      setSelected((prev) => ({
        ...prev,
        msisdn,
        recordingId: recordingId || synth?.recordingId,
        crmSid: prev?.crmSid ?? resolvedSid,
        fromPlay: true,
        legacy: !!call?.legacy,
        readonly: !!call?.legacy,
      }));
    };

    try {
      const res = await api.getCall(msisdn, recordingId || "", {
        sid: resolvedSid,
      });
      const baseline = res.data?.crmBaseline || res.data?.item?.crmBaseline;
      // Only warn when backend explicitly reports DB down — empty CRM fields are normal for new contacts.
      if (baseline && baseline.error === "no_db" && Number(baseline.valueCount || 0) === 0) {
        setError(
          "Nie udało się odczytać aktualnych wartości CRM (brak połączenia z bazą). „Aktualnie: brak” może być mylące — sprawdź kontakt w Leadach."
        );
      }
      if (res.data?.item) {
        setItem(res.data.item);
        patchClientOverviewFromItem(res.data.item, {
          msisdn,
          crmName: resolvedName,
          crmSid: resolvedSid,
        });
        setSelected((prev) => ({
          ...prev,
          msisdn,
          recordingId: res.data.item.recordingId || recordingId,
          crmName: resolvedName || call?.crmName || prev?.crmName,
          crmSid: resolvedSid ?? prev?.crmSid ?? null,
          crmEmail: resolvedEmail || prev?.crmEmail,
          legacy: !!(res.data.legacy || res.data.item.legacy || call?.legacy),
          readonly: !!(res.data.readonly || res.data.legacy),
          txExcluded: !!(res.data.txExcluded ?? call?.txExcluded ?? prev?.txExcluded),
          fromPlay: !!call?.fromPlay,
          recordingApiUrl: call?.recordingApiUrl || prev?.recordingApiUrl,
          encryptionKeyName: call?.encryptionKeyName || prev?.encryptionKeyName,
          durationSeconds:
            res.data.item.durationSeconds ?? call?.durationSeconds ?? prev?.durationSeconds ?? null,
        }));
        if (res.data.legacy) {
          setError(
            "Stary format JSON. Możesz zrobić nową transkrypcję — system zapyta o potwierdzenie i zrobi kopię .bak."
          );
        }
      } else if (res.data?.legacy) {
        if (call?.fromPlay && !call?.hasTranscript) {
          applyPlayFallback();
          setError(
            "Numer ma stary JSON. Nowa transkrypcja dostępna po potwierdzeniu (kopia .bak + schema 2.0)."
          );
        } else {
          setItem(null);
          setError(
            "Stary format JSON. Uruchom nową transkrypcję z potwierdzeniem — stary plik trafi do .bak."
          );
        }
      } else if (res.data?.items?.length) {
        const last = res.data.items[res.data.items.length - 1];
        setItem(last);
        patchClientOverviewFromItem(last, {
          msisdn,
          crmName: resolvedName,
          crmSid: resolvedSid,
        });
        setSelected((prev) => ({
          ...prev,
          msisdn,
          recordingId: last.recordingId,
          crmName: call?.crmName || prev?.crmName,
          legacy: false,
          readonly: false,
          durationSeconds: last.durationSeconds ?? call?.durationSeconds ?? prev?.durationSeconds ?? null,
        }));
      } else if (call?.fromPlay) {
        applyPlayFallback();
      } else {
        setItem(null);
      }
    } catch (e) {
      // Play-only: no JSON file yet → 404 is expected
      if (call?.fromPlay || call?.recordingApiUrl) {
        applyPlayFallback();
      } else {
        setError(e.message || "load_failed");
      }
    } finally {
      setBusy(false);
      setBusyStage("");
    }
  }, [focusClient, deepLink, patchClientOverviewFromItem]);

  const runTranscribe = useCallback(async () => {
    if (!selected?.msisdn || !selected?.recordingId) return;
    if (selected.txExcluded || focusClientView?.txExcluded) {
      setError("Numer wykluczony z transkrypcji. Przywróć numer, aby kontynuować.");
      return;
    }
    const isLegacy = !!(selected.legacy || selected.readonly);
    let replaceLegacy = false;
    if (isLegacy) {
      if (!confirmLegacyReplace(selected.msisdn)) return;
      replaceLegacy = true;
    }
    setBusy(true);
    setBusyStage(
      replaceLegacy ? "Kopia legacy + transkrypcja i analiza…" : "Transkrypcja i analiza…"
    );
    setError(null);
    try {
      const f = withDefaultDates(appliedFilters);
      const recordingMeta =
        selected.recordingApiUrl || selected.encryptionKeyName
          ? {
              recordingId: selected.recordingId,
              recordingApiUrl: selected.recordingApiUrl || selected.recordingUrl || selected.sourceUrl,
              recordingUrl: selected.recordingApiUrl || selected.recordingUrl || selected.sourceUrl,
              encryptionKeyName: selected.encryptionKeyName || "",
              encryptionKey: selected.encryptionKeyName || "",
              timestamp: selected.timestamp || selected.latestTimestamp,
              direction: selected.direction,
              callingNumber: selected.callingNumber,
              calledNumber: selected.calledNumber,
              durationSeconds: selected.durationSeconds,
            }
          : null;
      const res = await api.transcribe({
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
        fromDate: f.from,
        toDate: f.to,
        analyze: true,
        recording: recordingMeta,
        replaceLegacy,
      });
      const bak = res.data?.transcription?.legacyBackup || res.data?.legacyBackup;
      const analyzed = !!res.data?.analysis;
      await openCall({
        ...selected,
        hasTranscript: true,
        fromPlay: true,
        legacy: false,
        readonly: false,
      });
      await refreshList(appliedFilters);
      const parts = ["Gotowe: transkrypcja zakończona"];
      if (analyzed) parts.push("analiza też");
      if (bak) parts.push(`kopia starego JSON: ${bak}`);
      setError(`${parts.join(" · ")}.`);
    } catch (e) {
      const msg = e.message || "transcribe_failed";
      if (responseHasOpenAiQuotaError(e.payload?.data, e)) {
        setError(OPENAI_QUOTA_USER_MSG);
      } else if (/msisdn_excluded/i.test(msg) || e.payload?.data?.txExcluded) {
        setError("Numer wykluczony z transkrypcji.");
      } else {
        setError(msg);
      }
    } finally {
      setBusy(false);
      setBusyStage("");
    }
  }, [selected, focusClientView, openCall, refreshList, appliedFilters]);

  const [txModelsConfig, setTxModelsConfig] = useState(null);
  const [lastTxComparison, setLastTxComparison] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.listTranscriptionModels();
        if (!cancelled) setTxModelsConfig(res.data || res);
      } catch {
        /* keep FE fallback catalog */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const recordingMetaForSelected = useCallback(() => {
    if (!selected) return null;
    if (!(selected.recordingApiUrl || selected.encryptionKeyName)) return null;
    return {
      recordingId: selected.recordingId,
      recordingApiUrl: selected.recordingApiUrl || selected.recordingUrl || selected.sourceUrl,
      recordingUrl: selected.recordingApiUrl || selected.recordingUrl || selected.sourceUrl,
      encryptionKeyName: selected.encryptionKeyName || "",
      encryptionKey: selected.encryptionKeyName || "",
      timestamp: selected.timestamp || selected.latestTimestamp,
      direction: selected.direction,
      callingNumber: selected.callingNumber,
      calledNumber: selected.calledNumber,
      durationSeconds: selected.durationSeconds,
    };
  }, [selected]);

  const runTranscribeWithModel = useCallback(
    async (model) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      if (selected.txExcluded || focusClientView?.txExcluded) {
        setError("Numer wykluczony z transkrypcji.");
        return;
      }
      const isLegacy = !!(selected.legacy || selected.readonly);
      let replaceLegacy = false;
      if (isLegacy) {
        if (!confirmLegacyReplace(selected.msisdn)) return;
        replaceLegacy = true;
      }
      setBusy(true);
      setBusyStage(`Transkrypcja modelem ${model}…`);
      setError(null);
      try {
        const f = withDefaultDates(appliedFilters);
        const res = await api.transcribe({
          msisdn: selected.msisdn,
          recordingId: selected.recordingId,
          fromDate: f.from,
          toDate: f.to,
          force: true,
          analyze: false,
          model,
          asVariant: true,
          activate: false,
          recording: recordingMetaForSelected(),
          replaceLegacy,
        });
        setLastTxComparison(null);
        const savedItem = res.data?.transcription?.item || res.data?.item || null;
        if (savedItem) setItem(savedItem);
        await openCall({ ...selected, hasTranscript: true, fromPlay: true, legacy: false, readonly: false });
        await refreshList(appliedFilters);
        const variants = savedItem?.transcriptionVariants || {};
        const variantKeys = Object.keys(variants);
        const activated = res.data?.transcription?.activated;
        if (variantKeys.length === 0) {
          setError(
            `Transkrypcja ${model} zakończona, ale wariant nie pojawił się w pliku — sprawdź zapis / wgraj poprawkę mergeItem.`
          );
        } else {
          setError(
            activated
              ? `Wariant ${model} zapisany i ustawiony jako aktywny (brak wcześniejszej TX). Warianty: ${variantKeys.join(", ")}.`
              : `Wariant ${model} zapisany — nie nadpisano aktywnej. Warianty: ${variantKeys.join(", ")}. Użyj „Ustaw aktywną”.`
          );
        }
      } catch (e) {
        const msg = e.message || "transcribe_failed";
        if (/invalid_transcription_model/i.test(msg)) setError("Niedozwolony model transkrypcji.");
        else if (responseHasOpenAiQuotaError(e.payload?.data, e)) setError(OPENAI_QUOTA_USER_MSG);
        else setError(msg);
      } finally {
        setBusy(false);
        setBusyStage("");
      }
    },
    [selected, focusClientView, openCall, refreshList, appliedFilters, recordingMetaForSelected]
  );

  const runCompareTranscriptionModels = useCallback(
    async (modelA, modelB, opts = {}) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      if (selected.txExcluded || focusClientView?.txExcluded) {
        setError("Numer wykluczony z transkrypcji.");
        return;
      }
      const storedOnly = !!opts.storedOnly;
      setBusy(true);
      setBusyStage(
        storedOnly
          ? `Porównanie zapisanych ${modelA} vs ${modelB}…`
          : `Porównanie ${modelA} vs ${modelB} (OpenAI)…`
      );
      setError(null);
      try {
        const f = withDefaultDates(appliedFilters);
        const res = await api.transcriptionVariantAction({
          action: storedOnly ? "compare_stored" : "compare",
          msisdn: selected.msisdn,
          recordingId: selected.recordingId,
          fromDate: f.from,
          toDate: f.to,
          modelA,
          modelB,
          recording: storedOnly ? undefined : recordingMetaForSelected(),
        });
        setLastTxComparison(res.data || res);
        if (!storedOnly) {
          await openCall({ ...selected, hasTranscript: true, fromPlay: true, legacy: false, readonly: false });
        }
        const verdict = res.data?.comparison?.summary?.verdict;
        setError(
          storedOnly
            ? `Porównanie zapisanych gotowe${verdict ? `: ${verdict}` : "."}`
            : `A/B gotowe: ${modelA} vs ${modelB}${verdict ? ` — ${verdict}` : ""}`
        );
      } catch (e) {
        const msg = e.message || "compare_failed";
        if (/invalid_transcription_model/i.test(msg)) setError("Niedozwolony model w porównaniu.");
        else if (/variant_not_found/i.test(msg)) {
          setError("Brak obu wariantów w pliku — najpierw Transkrybuj oboma modelami, potem „Porównaj zapisane”.");
        } else if (responseHasOpenAiQuotaError(e.payload?.data, e)) setError(OPENAI_QUOTA_USER_MSG);
        else setError(msg);
      } finally {
        setBusy(false);
        setBusyStage("");
      }
    },
    [selected, focusClientView, openCall, appliedFilters, recordingMetaForSelected]
  );

  const runActivateTranscriptionVariant = useCallback(
    async (model) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      setBusy(true);
      setBusyStage(`Ustawiam aktywną TX: ${model}…`);
      setError(null);
      try {
        await api.transcriptionVariantAction({
          action: "activate",
          msisdn: selected.msisdn,
          recordingId: selected.recordingId,
          model,
        });
        await openCall({ ...selected });
        setError(`Aktywna transkrypcja: ${model}. CRM nie zapisany.`);
      } catch (e) {
        setError(e.message || "activate_failed");
      } finally {
        setBusy(false);
        setBusyStage("");
      }
    },
    [selected, openCall]
  );

  const runAnalyzeTranscriptionVariant = useCallback(
    async (model, isActive) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      setBusy(true);
      setError(null);
      try {
        if (!isActive) {
          setBusyStage(`Aktywuję ${model}, potem analiza…`);
          await api.transcriptionVariantAction({
            action: "activate",
            msisdn: selected.msisdn,
            recordingId: selected.recordingId,
            model,
          });
        }
        setBusyStage("Analiza aktywnej transkrypcji…");
        await api.transcriptionVariantAction({
          action: "analyze",
          msisdn: selected.msisdn,
          recordingId: selected.recordingId,
          mode: compareMode ? "compare" : undefined,
        });
        await openCall({ ...selected });
        setError(`Analiza dla aktywnej wersji (${model}) zakończona. CRM nie zapisany automatycznie.`);
      } catch (e) {
        setError(e.message || "analyze_failed");
      } finally {
        setBusy(false);
        setBusyStage("");
      }
    },
    [selected, openCall, compareMode]
  );

  const runTranscribeAllForNumber = useCallback(async () => {
    const msisdn = activeMsisdn;
    if (!msisdn) return;
    if (selected?.txExcluded || focusClientView?.txExcluded) {
      setError("Numer wykluczony z transkrypcji. Przywróć numer, aby kontynuować.");
      return;
    }
    const isLegacy = !!(selected?.legacy || selected?.readonly || focusClientView?.hasLegacy);
    let replaceLegacy = false;
    if (isLegacy) {
      if (!confirmLegacyReplace(msisdn)) return;
      replaceLegacy = true;
    }
    const range = threeMonthDateRange();
    const nextFilters = {
      ...appliedFilters,
      ...range,
      q: appliedFilters.q || msisdn,
    };
    setFilters(nextFilters);
    setAppliedFilters(nextFilters);

    setBusy(true);
    setBusyStage("Szukam wszystkich nagrań numeru (3 mies.)…");
    setError(null);

    // Re-discover BEFORE queue — do not trust stale clientCalls / 7-day global list.
    let discovered = [];
    try {
      const listed = await api.listCalls({
        msisdn,
        from: range.from,
        to: range.to,
        includePlay: "1",
        limit: "100",
      });
      discovered = Array.isArray(listed.data?.calls) ? listed.data.calls : [];
      if (discovered.length) {
        setCalls((prev) => mergeCallRows(Array.isArray(prev) ? prev : [], discovered));
        setClientCalls((prev) =>
          mergeCallRows(Array.isArray(prev) ? prev : [], discovered).map((c) => ({
            ...c,
            crmName: focusClient?.crmName || focusClientView?.crmName || c.crmName || "",
            crmSid: focusClient?.crmSid ?? focusClientView?.crmSid ?? c.crmSid ?? null,
          }))
        );
      }
    } catch (e) {
      setBusy(false);
      setBusyStage("");
      setError(e.message || "list_failed");
      return;
    }

    const pending = mergeCallRows(
      discovered,
      mergeCallRows(clientCalls, calls.filter((c) => c.msisdn === msisdn))
    )
      .filter((c) => {
        const rid = c.recordingId || c.latestRecordingId;
        if (!rid || c.txExcluded) return false;
        if (replaceLegacy) return true;
        return !c.hasTranscript || !!c.legacy;
      })
      .slice(0, 25);

    if (!pending.length) {
      setBusy(false);
      setBusyStage("");
      setError("Brak nagrań do transkrypcji dla tego numeru (w zakresie 3 mies.).");
      return;
    }

    let transcribed = 0;
    let failed = 0;
    let skipped = 0;
    let bakNote = "";
    let quotaHit = false;

    try {
      for (let i = 0; i < pending.length; i++) {
        const c = pending[i];
        const rid = String(c.recordingId || c.latestRecordingId || "");
        if (!rid) continue;
        setBusyRecordingId(rid);
        setBusyStage(
          "Transkrypcja " +
            (i + 1) +
            "/" +
            pending.length +
            " · " +
            formatBulkTxWhen(c.timestamp || c.latestTimestamp) +
            " · " +
            rid +
            "…"
        );

        const recordingMeta = {
          recordingId: rid,
          recordingApiUrl: c.recordingApiUrl || c.recordingUrl || "",
          recordingUrl: c.recordingApiUrl || c.recordingUrl || "",
          encryptionKeyName: c.encryptionKeyName || c.encryptionKey || "",
          encryptionKey: c.encryptionKeyName || c.encryptionKey || "",
          timestamp: c.timestamp || c.latestTimestamp || "",
          direction: c.direction || "",
          callingNumber: c.callingNumber || "",
          calledNumber: c.calledNumber || "",
          durationSeconds: c.durationSeconds,
        };

        try {
          const res = await api.transcribe({
            msisdn,
            recordingId: rid,
            fromDate: range.from,
            toDate: range.to,
            analyze: true,
            recording: recordingMeta.recordingApiUrl ? recordingMeta : null,
            replaceLegacy: replaceLegacy && i === 0,
          });
          const d = res.data || {};
          if (d.legacyBackup) bakNote = " · kopia legacy: " + d.legacyBackup;
          if (responseHasOpenAiQuotaError(d, null)) {
            quotaHit = true;
            failed++;
            break;
          }

          let item = d.analysis?.item || d.transcription?.item || d.item || null;
          const skippedOne =
            d.transcription?.skipped === 1 ||
            d.transcription?.reason === "already_transcribed";

          // Always reload item after TX+analyze — analysis payload has no full item.
          try {
            const got = await api.getCall(msisdn, rid, {
              sid: focusClient?.crmSid ?? focusClientView?.crmSid ?? null,
            });
            if (got.data?.item) item = got.data.item;
          } catch {
            /* keep transcription item if any */
          }

          if (item) {
            patchClientOverviewFromItem(item, {
              msisdn,
              crmName: focusClient?.crmName || focusClientView?.crmName || "",
              crmSid: focusClient?.crmSid ?? focusClientView?.crmSid ?? null,
            });
          }

          setCalls((prev) =>
            (Array.isArray(prev) ? prev : []).map((row) => {
              if (row.msisdn !== msisdn) return row;
              if (String(row.recordingId || row.latestRecordingId || "") !== rid) return row;
              const hasTx = !!(item?.transcription?.text || item?.transcription?.dialogue?.length);
              const hasAn = !!item?.analysis?.result;
              return {
                ...row,
                hasTranscript: hasTx || row.hasTranscript || !skippedOne,
                hasAnalysis: hasAn || row.hasAnalysis,
                transcriptStatus: hasTx || !skippedOne ? "completed" : row.transcriptStatus,
                analysisStatus: hasAn ? "completed" : row.analysisStatus,
                durationSeconds: item?.durationSeconds ?? row.durationSeconds,
                legacy: false,
              };
            })
          );

          if (skippedOne) skipped++;
          else if (
            (d.transcription?.status || "") === "failed" ||
            (d.analysis?.status || "") === "failed"
          ) {
            failed++;
          } else {
            transcribed++;
          }
        } catch (e) {
          if (responseHasOpenAiQuotaError(e.payload?.data, e)) {
            quotaHit = true;
            failed++;
            break;
          }
          if (/msisdn_excluded/i.test(e.message || "") || e.payload?.data?.txExcluded) {
            setError("Numer wykluczony z transkrypcji.");
            failed++;
            break;
          }
          failed++;
        }
      }

      await refreshList(nextFilters);
      if (selected?.recordingId) {
        await openCall({ ...selected, legacy: false, readonly: false });
      } else if (focusClient?.msisdn) {
        await openClient({
          msisdn: focusClient.msisdn,
          crmName: focusClient.crmName || focusClientView?.crmName || "",
          crmSid: focusClient.crmSid ?? focusClientView?.crmSid ?? null,
          crmEmail: focusClient.crmEmail || focusClientView?.crmEmail || "",
          hasLegacy: false,
          txExcluded: !!(focusClient.txExcluded || focusClientView?.txExcluded),
        });
      }

      if (quotaHit) {
        setError(
          OPENAI_QUOTA_USER_MSG +
            " (postęp: TX " +
            transcribed +
            ", błędy " +
            failed +
            ", pominięte " +
            skipped +
            ")."
        );
      } else {
        setError(
          "Gotowe: kolejka numeru — nowe " +
            transcribed +
            ", pominięte " +
            skipped +
            ", błędy " +
            failed +
            " (zakres " +
            range.from +
            " – " +
            range.to +
            ")" +
            bakNote +
            "."
        );
      }
    } catch (e) {
      const msg = e.message || "transcribe_all_failed";
      if (responseHasOpenAiQuotaError(e.payload?.data, e)) {
        setError(OPENAI_QUOTA_USER_MSG);
      } else if (/msisdn_excluded/i.test(msg) || e.payload?.data?.txExcluded) {
        setError("Numer wykluczony z transkrypcji.");
      } else {
        setError(msg);
      }
    } finally {
      setBusyRecordingId(null);
      setBusy(false);
      setBusyStage("");
    }
  }, [
    activeMsisdn,
    selected,
    focusClient,
    focusClientView,
    calls,
    clientCalls,
    openCall,
    openClient,
    refreshList,
    appliedFilters,
    patchClientOverviewFromItem,
  ]);

  const toggleTxExcluded = useCallback(
    async (exclude) => {
      const msisdn = activeMsisdn;
      if (!msisdn) return;
      const wantExclude = !!exclude;
      const label = wantExclude
        ? `Wykluczyć ${msisdn} z transkrypcji? Numer firmowy / wewnętrzny nie będzie przetwarzany.`
        : `Przywrócić ${msisdn} do transkrypcji?`;
      if (!window.confirm(label)) return;
      setBusy(true);
      setBusyStage(wantExclude ? "Wykluczanie z TX…" : "Przywracanie do TX…");
      setError(null);
      try {
        await api.setExcludedNumber({ msisdn, exclude: wantExclude });
        setSelected((prev) => (prev?.msisdn === msisdn ? { ...prev, txExcluded: wantExclude } : prev));
        setFocusClient((prev) =>
          prev?.msisdn === msisdn ? { ...prev, txExcluded: wantExclude } : prev
        );
        setCalls((prev) =>
          (Array.isArray(prev) ? prev : []).map((c) =>
            c.msisdn === msisdn ? { ...c, txExcluded: wantExclude } : c
          )
        );
        setClientCalls((prev) =>
          (Array.isArray(prev) ? prev : []).map((c) =>
            c.msisdn === msisdn ? { ...c, txExcluded: wantExclude } : c
          )
        );
        setError(
          wantExclude
            ? `Gotowe: ${msisdn} wykluczony z transkrypcji.`
            : `Gotowe: ${msisdn} przywrócony do transkrypcji.`
        );
      } catch (e) {
        setError(e.message || "excluded_update_failed");
      } finally {
        setBusy(false);
        setBusyStage("");
      }
    },
    [activeMsisdn]
  );

  const pendingForSelectedNumber = useMemo(() => {
    if (!activeMsisdn) return 0;
    return calls.filter((c) => c.msisdn === activeMsisdn && !c.hasTranscript).length;
  }, [calls, activeMsisdn]);

  const runAnalyze = useCallback(async () => {
    if (!selected?.msisdn || !selected?.recordingId) return;
    if (selected.legacy || selected.readonly) {
      setError("Analiza zapisu jest zablokowana dla starego JSON (tylko podgląd).");
      return;
    }
    setBusy(true);
    setBusyStage("Analiza rozmowy…");
    setError(null);
    try {
      const res = await api.analyze({
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
        mode: compareMode ? "compare" : undefined,
        sid: selected.crmSid ?? focusClient?.crmSid ?? null,
      });
      const status = res.data?.status || res.data?.analysis?.status || "";
      const schemaMode = res.data?.schemaMode || res.data?.analysis?.result?.processingMetadata?.schemaMode || "";
      await openCall(selected);
      await refreshList(appliedFilters);
      const bits = ["Gotowe: analiza zakończona"];
      if (status) bits.push(`status: ${status}`);
      if (schemaMode === "soft_json_fallback") bits.push("tryb soft (częściowa)");
      else if (schemaMode === "strict") bits.push("tryb strict");
      setError(`${bits.join(" · ")}.`);
    } catch (e) {
      if (responseHasOpenAiQuotaError(e.payload?.data, e)) {
        setError(OPENAI_QUOTA_USER_MSG);
      } else {
        setError(e.message || "analyze_failed");
      }
    } finally {
      setBusy(false);
      setBusyStage("");
    }
  }, [selected, focusClient, openCall, refreshList, compareMode, appliedFilters]);

  const diagnoseClientColor = useCallback(async () => {
    if (!selected?.msisdn || !selected?.recordingId) return;
    if (selected.legacy || selected.readonly) {
      setError("Diagnoza koloru jest zablokowana dla starego JSON.");
      return;
    }
    setBusy(true);
    setBusyStage("Diagnoza koloru klienta…");
    setError(null);
    try {
      const res = await api.diagnoseClientColor({
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
        force: true,
      });
      const color = res.data?.clientColor || null;
      setItem((prev) => (prev ? { ...prev, client_color: color } : prev));
      if (color?.color) {
        setClientCalls((prev) => {
          const rows = Array.isArray(prev) ? prev : [];
          return rows.map((r) =>
            String(r.recordingId || r.latestRecordingId || "") === String(selected.recordingId)
              ? { ...r, clientColor: color }
              : r
          );
        });
      }
      const label = color?.color
        ? `Kolor: ${color.color}${color.label ? ` (${color.label})` : ""}`
        : "Kolor nieustalony (za mało sygnału klienta)";
      setError(`Gotowe: ${label}${res.data?.cached ? " · cache" : ""}.`);
    } catch (e) {
      if (responseHasOpenAiQuotaError(e.payload?.data, e)) {
        setError(OPENAI_QUOTA_USER_MSG);
      } else {
        setError(e.message || "client_color_failed");
      }
    } finally {
      setBusy(false);
      setBusyStage("");
    }
  }, [selected]);

  const saveSpeakers = useCallback(
    async (speakers) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      setBusy(true);
      setBusyStage("Zapisywanie mówców…");
      try {
        const res = await api.updateDialogue({
          msisdn: selected.msisdn,
          recordingId: selected.recordingId,
          speakers,
        });
        if (res.data?.item) setItem(res.data.item);
        else await openCall(selected);
      } catch (e) {
        setError(e.message || "dialogue_failed");
      } finally {
        setBusy(false);
        setBusyStage("");
      }
    },
    [selected, openCall]
  );

  const resplitDialogue = useCallback(async () => {
    if (!selected?.msisdn || !selected?.recordingId) return;
    setBusy(true);
    setBusyStage("Podział JA / KLIENT…");
    try {
      const res = await api.resplitDialogue({
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
      });
      if (res.data?.item) setItem(res.data.item);
      else await openCall(selected);
      const turns = Array.isArray(res.data?.item?.transcription?.dialogue)
        ? res.data.item.transcription.dialogue.length
        : 0;
      setError(
        turns > 1
          ? `Podział gotowy: ${turns} tur JA/KLIENT.`
          : "Podział zakończony — sprawdź wynik na zakładce Transkrypcja."
      );
    } catch (e) {
      if (responseHasOpenAiQuotaError(e.payload?.data, e)) {
        setError(OPENAI_QUOTA_USER_MSG);
      } else {
        setError(e.message || "dialogue_resplit_failed");
      }
    } finally {
      setBusy(false);
      setBusyStage("");
    }
  }, [selected, openCall]);

  const approveField = useCallback(
    async (field, proposedValue, opts = {}) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      const approvalMode = opts.approvalMode || "transcript_evidence";
      const payload = {
        action: approvalMode === "manual_override" ? "accept_manual" : "apply",
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
        field,
        approvalMode,
        proposedValue,
      };
      if (approvalMode === "manual_override") {
        payload.manualReason = opts.manualReason || "wartość sprawdzona przez operatora";
      }
      try {
        const res = await api.proposalAction(payload);
        if (res.data?.crmProposal) {
          setItem((prev) => (prev ? { ...prev, crmProposal: res.data.crmProposal } : prev));
        }
        setError(null);
      } catch (e) {
        const msg = String(e.message || e.payload?.error || "");
        if (/transcript_approval_not_allowed/i.test(msg)) {
          setError(
            "Nie można zatwierdzić na podstawie rozmowy — brak wystarczającego dowodu w transkrypcji. Użyj „Zatwierdź ręcznie”, jeśli wartość jest znana z innego źródła."
          );
        } else if (/manual_reason_required/i.test(msg)) {
          setError("Podaj powód ręcznego zatwierdzenia.");
        } else {
          setError(msg || "Błąd zatwierdzania pola.");
        }
      }
    },
    [selected]
  );

  const editProposedValue = useCallback(
    async (field, proposedValue) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      const res = await api.proposalAction({
        action: "set_value",
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
        field,
        proposedValue,
      });
      if (res.data?.crmProposal) {
        setItem((prev) => (prev ? { ...prev, crmProposal: res.data.crmProposal } : prev));
      }
    },
    [selected]
  );

  const rejectField = useCallback(
    async (field) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      const res = await api.proposalAction({
        action: "reject",
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
        field,
      });
      if (res.data?.crmProposal) {
        setItem((prev) => (prev ? { ...prev, crmProposal: res.data.crmProposal } : prev));
      }
    },
    [selected]
  );

  const resolveConflict = useCallback(
    async (field, resolvedValue, opts = {}) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      await api.proposalAction({
        action: "resolve_conflict",
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
        field,
        resolvedValue,
        manualReason: opts.manualReason || "ręczne rozwiązanie konfliktu",
      });
      await openCall(selected);
    },
    [selected, openCall]
  );

  const rejectConflict = useCallback(
    async (field) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      await api.proposalAction({
        action: "reject_conflict",
        msisdn: selected.msisdn,
        recordingId: selected.recordingId,
        field,
      });
      await openCall(selected);
    },
    [selected, openCall]
  );

  const applyCrm = useCallback(
    async (fields) => {
      if (!selected?.msisdn || !selected?.recordingId) return;
      if (compareMode) {
        setError("Tryb porównania — zapis CRM zablokowany.");
        return;
      }
      setBusy(true);
      setBusyStage("Zapis do CRM…");
      setError(null);
      try {
        const res = await api.applyToCrm({
          msisdn: selected.msisdn,
          recordingId: selected.recordingId,
          fields,
          sid: selected.crmSid ?? focusClient?.crmSid ?? null,
        });
        setApplyResult(res.data);
        await openCall(selected);
        await refreshList(appliedFilters);
      } catch (e) {
        const msg = e.message || "crm_apply_failed";
        if (/subscriber_not_found/i.test(msg)) {
          setError(
            "Numer nie jest w CRM (subscriber_not_found). Użyj „Dodaj do CRM” — „Zastosuj” działa tylko dla istniejącego kontaktu."
          );
        } else {
          setError(msg);
        }
      } finally {
        setBusy(false);
        setBusyStage("");
      }
    },
    [selected, focusClient, openCall, refreshList, compareMode, appliedFilters]
  );

  const applyFilters = useCallback(() => {
    let next = withDefaultDates(filters);
    if (msisdnFromSearchQuery(next.q)) {
      // Phone search: always use today → 3 months back.
      next = { ...next, ...threeMonthDateRange() };
    }
    setFilters(next);
    setAppliedFilters(next);
    refreshList(next);
  }, [filters, refreshList]);

  const clearFilters = useCallback(() => {
    const next = withDefaultDates();
    setFilters(next);
    setAppliedFilters(next);
    refreshList(next);
  }, [refreshList]);

  /** Odśwież: from/to = Okno (np. 90 dni), nie domyślne 7 dni z filtrów. */
  const refreshListFromWindow = useCallback(() => {
    const days = normalizeAutoTxDays(autoTxDaysRef.current);
    const range = dateRangeLastDays(days);
    const next = withDefaultDates({
      ...filters,
      ...range,
    });
    setFilters(next);
    setAppliedFilters(next);
    return refreshList(next);
  }, [filters, refreshList]);

  const stopAutoTx = useCallback((reason = "") => {
    autoTxRunningRef.current = false;
    setAutoTxRunning(false);
    setAutoTxStatus(
      reason
        ? `Auto-transkrypcja zatrzymana: ${reason}`
        : "Auto-transkrypcja zatrzymana."
    );
  }, []);

  const startAutoTx = useCallback(() => {
    // Sync ref immediately — first interval tick must not see stale false.
    autoTxRunningRef.current = true;
    setAutoTxRunning(true);
    setError(null);
    const days = normalizeAutoTxDays(autoTxDaysRef.current);
    setAutoTxStatus(
      `Auto-transkrypcja uruchomiona (co 10 s, okno ${days} dni)…`
    );
  }, []);

  const runAutoTxTick = useCallback(async () => {
    if (!autoTxRunningRef.current) return;
    if (autoTickBusyRef.current) return;
    if (busyRef.current) {
      setAutoTxStatus("Auto TX: czekam — trwa ręczna operacja…");
      return;
    }
    autoTickBusyRef.current = true;
    const clock = () => new Date().toLocaleTimeString("pl-PL");
    const days = normalizeAutoTxDays(autoTxDaysRef.current);
    try {
      const range = dateRangeLastDays(days);
      setAutoTxStatus(`Auto TX: pobieram nagrania (${range.from} – ${range.to}, ${days} dni)…`);
      const res = await api.listCalls({
        limit: String(listLimitForDays(days)),
        includePlay: "1",
        from: range.from,
        to: range.to,
      });
      const raw = Array.isArray(res.data?.calls) ? res.data.calls : [];
      const targets = collectPendingAutoTargets(raw, { maxMsisdns: 12 });
      if (!autoTxRunningRef.current) return;

      if (!targets.msisdns.length) {
        setAutoTxStatus(
          `Auto TX: brak nowych nagrań do TX (lista ${days} dni, pending=${targets.pendingCount}, numery z legacy w liście=${targets.skippedLegacyMsisdns}) · ${clock()}`
        );
        await refreshList(appliedFilters);
        return;
      }

      let ok = 0;
      let fail = 0;
      let softSkip = 0;
      let transcribed = 0;
      let legacyMigrated = 0;
      for (let i = 0; i < targets.msisdns.length; i++) {
        if (!autoTxRunningRef.current) break;
        if (busyRef.current) {
          setAutoTxStatus("Auto TX: pauza — trwa ręczna operacja…");
          break;
        }
        const msisdn = targets.msisdns[i];
        const replaceLegacy = targets.needsReplaceLegacy?.has(msisdn) === true;
        setAutoTxStatus(
          `Auto TX: ${i + 1}/${targets.msisdns.length} · ${msisdn}` +
            (replaceLegacy ? " · migracja legacy→v2" : "") +
            (targets.totalMsisdns > targets.msisdns.length
              ? ` (z ${targets.totalMsisdns} numerów)`
              : "")
        );
        const seed = seedRecordingsFromCalls(targets.byMsisdn.get(msisdn) || []);
        if (!seed.length) {
          softSkip++;
          continue;
        }
        let usedReplace = false;
        let numberOk = false;
        let numberFail = 0;
        let lastErr = "";
        for (let s = 0; s < seed.length; s++) {
          if (!autoTxRunningRef.current) break;
          if (busyRef.current) break;
          const rec = seed[s];
          const tryReplace = (replaceLegacy && !usedReplace) || false;
          const runOne = async (withReplace) => {
            const tres = await api.transcribe({
              msisdn,
              recordingId: rec.recordingId,
              recording: rec,
              fromDate: range.from,
              toDate: range.to,
              analyze: true,
              replaceLegacy: withReplace,
            });
            return tres.data || {};
          };
          try {
            let d;
            try {
              d = await runOne(tryReplace);
            } catch (e1) {
              const needRetry = !tryReplace && isLegacyReadonlyFailure(e1);
              if (needRetry) {
                setAutoTxStatus(
                  `Auto TX: ${i + 1}/${targets.msisdns.length} · ${msisdn} · retry migracja legacy→v2`
                );
                d = await runOne(true);
                usedReplace = true;
                legacyMigrated++;
              } else {
                throw e1;
              }
            }
            if (tryReplace) {
              usedReplace = true;
              legacyMigrated++;
            }
            const txStatus = d?.transcription?.status || d?.status || "";
            if (txStatus === "completed" && !d?.transcription?.skipped) {
              transcribed++;
              numberOk = true;
            } else if (d?.transcription?.skipped || d?.reason === "already_transcribed") {
              /* skip */
            } else if (responseHasOpenAiQuotaError(d, null)) {
              stopAutoTx("brak środków / limit OpenAI");
              setError(OPENAI_QUOTA_USER_MSG);
              setAutoTxStatus(`Auto TX zatrzymana: brak środków OpenAI · ${clock()}`);
              return;
            } else if (
              d?.txExcluded ||
              d?.reason === "msisdn_excluded_from_transcription"
            ) {
              softSkip++;
              break;
            } else {
              numberFail++;
              lastErr = transcribeErrorDetail({ data: d }) || "tx_failed";
            }
          } catch (e) {
            if (responseHasOpenAiQuotaError(e.payload?.data, e) || isOpenAiQuotaError(e)) {
              stopAutoTx("brak środków / limit OpenAI");
              setError(OPENAI_QUOTA_USER_MSG);
              setAutoTxStatus(`Auto TX zatrzymana: brak środków OpenAI · ${clock()}`);
              return;
            }
            lastErr = transcribeErrorDetail(e) || "error";
            if (isSoftTranscribeError(e) && !tryReplace && !usedReplace) {
              softSkip++;
              break;
            }
            numberFail++;
          }
        }
        if (numberOk) ok++;
        else if (numberFail > 0) {
          fail++;
          if (lastErr) {
            setAutoTxStatus(
              `Auto TX: ${i + 1}/${targets.msisdns.length} · ${msisdn} · błąd: ${lastErr.slice(0, 80)}`
            );
          }
        } else {
          softSkip++;
        }
      }

      if (!autoTxRunningRef.current) return;
      await refreshList(appliedFilters);
      const extraNote =
        legacyMigrated > 0
          ? ` · migracja legacy: ${legacyMigrated}`
          : softSkip > 0
            ? ` · soft: ${softSkip}`
            : "";
      setAutoTxStatus(
        `Auto TX: cykl OK · numery ${ok}/${targets.totalMsisdns}, nowe TX ${transcribed}, błędy ${fail}${extraNote} · ${clock()}`
      );
    } catch (e) {
      if (responseHasOpenAiQuotaError(e.payload?.data, e) || isOpenAiQuotaError(e)) {
        stopAutoTx("brak środków / limit OpenAI");
        setError(OPENAI_QUOTA_USER_MSG);
        return;
      }
      setAutoTxStatus(`Auto TX: błąd cyklu — ${e.message || "unknown"} · ${clock()}`);
    } finally {
      autoTickBusyRef.current = false;
    }
  }, [appliedFilters, refreshList, stopAutoTx]);

  useEffect(() => {
    if (!autoTxRunning) return undefined;
    let cancelled = false;
    const kick = () => {
      if (!cancelled) runAutoTxTick();
    };
    kick();
    const id = window.setInterval(kick, AUTO_TX_INTERVAL_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [autoTxRunning, runAutoTxTick]);

  return {
    calls: filteredCalls,
    allCallsCount: calls.length,
    legacySkipped,
    playPending,
    playError,
    filters,
    setFilters,
    applyFilters,
    clearFilters,
    deepLink,
    selected,
    focusClient: focusClientView,
    clientSummaries,
    item,
    listLoading,
    busy,
    busyStage,
    busyRecordingId,
    error,
    applyResult,
    lastRefreshAt,
    compareMode,
    mobileShowDetails,
    setMobileShowDetails,
    refreshList,
    refreshListFromWindow,
    openClient,
    openCall,
    closeCallToClient,
    runTranscribe,
    runTranscribeAllForNumber,
    runTranscribeWithModel,
    runCompareTranscriptionModels,
    runActivateTranscriptionVariant,
    runAnalyzeTranscriptionVariant,
    txModelsConfig,
    lastTxComparison,
    pendingForSelectedNumber,
    toggleTxExcluded,
    autoTxRunning,
    autoTxStatus,
    autoTxDays,
    setAutoTxDays,
    startAutoTx,
    stopAutoTx,
    runAnalyze,
    diagnoseClientColor,
    saveSpeakers,
    resplitDialogue,
    approveField,
    editProposedValue,
    rejectField,
    resolveConflict,
    rejectConflict,
    applyCrm,
    appliedFilters,
  };
}
