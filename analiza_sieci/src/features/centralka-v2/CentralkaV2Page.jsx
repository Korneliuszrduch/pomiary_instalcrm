import { useEffect, useMemo, useRef, useState } from "react";
import { checkLeadsAuth, verifyLeadsPassword } from "../../api/leads.js";
import {
  applyCrmLoginResult,
  getCrmSessionToken,
  getLeadsAuthPassword,
  isLeadsPageUnlocked,
  syncLeadsAuthPasswordFromStorage,
} from "../../pages/objection-training/leadsAuthSession.js";
import {
  useCentralkaV2,
  leadsReturnHrefFromLocation,
  leadsReturnLabelFromLocation,
} from "./hooks/useCentralkaV2.js";
import { leadsReturnHrefForContext, leadsReturnLabelFromClient } from "./model/leadsBridge.js";
import { CallFilters } from "./components/CallFilters.jsx";
import { CallList, ClientOverview } from "./components/CallList.jsx";
import { CallDetails } from "./components/CallDetails.jsx";
import { displayName, formatDateTime } from "./model/labels.js";
import { groupCallsByClient } from "./model/groupClients.js";
import { AUTO_TX_DAY_OPTIONS } from "./model/autoTranscribe.js";
import { clientNeedsAddToCrm, openLeadsNewContact } from "./model/leadsNewContact.js";
import { VoiceCommandPanel } from "../voice-command/VoiceCommandPanel.jsx";
import { formatTodayAttentionMessage, mergeTodayItems, todayYmd } from "../voice-command/todayAttention.js";
import "./CentralkaV2Page.css";

function last9Phone(value) {
  return String(value || "").replace(/\D/g, "").slice(-9);
}

function clientVoiceExcluded(calls, msisdn) {
  const last9 = last9Phone(msisdn);
  if (!last9) return false;
  return groupCallsByClient(calls).some(
    (c) => c.txExcluded && last9Phone(c.msisdn) === last9
  );
}

export default function CentralkaV2Page({
  embedded = false,
  deepLink: deepLinkProp = null,
  onClose = null,
} = {}) {
  const state = useCentralkaV2({ deepLink: deepLinkProp });
  const [authChecking, setAuthChecking] = useState(true);
  const [unlocked, setUnlocked] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const deepLinkOpened = useRef(false);
  const leadsHref = leadsReturnHrefForContext(
    state.focusClient,
    typeof window !== "undefined" ? window.location.search : ""
  ) || leadsReturnHrefFromLocation();
  const leadsBackLabel = state.focusClient?.msisdn
    ? leadsReturnLabelFromClient(state.focusClient)
    : leadsReturnLabelFromLocation();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        syncLeadsAuthPasswordFromStorage();
        // Embedded in Leads: already authenticated on parent page.
        if (embedded && isLeadsPageUnlocked() && (getLeadsAuthPassword() || getCrmSessionToken())) {
          if (!cancelled) {
            setUnlocked(true);
            setAuthChecking(false);
          }
          return;
        }
        if (embedded && isLeadsPageUnlocked()) {
          // Unlocked without stored password — still allow embed (same session as Leads).
          if (!cancelled) {
            setUnlocked(true);
            setAuthChecking(false);
          }
          return;
        }
        const cfg = await checkLeadsAuth();
        if (cancelled) return;
        if (!cfg?.configured) setUnlocked(true);
        else if (isLeadsPageUnlocked() && (getLeadsAuthPassword() || getCrmSessionToken())) setUnlocked(true);
        else if (isLeadsPageUnlocked() && !getLeadsAuthPassword() && !getCrmSessionToken()) {
          setUnlocked(false);
        }
      } catch {
        if (!cancelled) setUnlocked(true);
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [embedded]);

  useEffect(() => {
    if (!unlocked) return;
    let cancelled = false;
    (async () => {
      await state.refreshList(state.appliedFilters);
      if (cancelled || deepLinkOpened.current) return;
      const msisdn = state.deepLink?.msisdn;
      if (!msisdn) return;
      deepLinkOpened.current = true;
      await state.openClient({
        msisdn,
        crmName: state.deepLink?.returnName || "",
        crmSid: state.deepLink?.returnSid
          ? Number(state.deepLink.returnSid) || state.deepLink.returnSid
          : null,
        crmEmail: state.deepLink?.returnMail || "",
      });
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unlocked]);

  const pendingVoiceTx = useRef("");
  const voiceContext = useMemo(() => {
    const grouped = groupCallsByClient(state.calls);
    const clients = grouped
      .filter((c) => !c.txExcluded)
      .slice(0, 25)
      .map((c) => ({
        msisdn: c.msisdn,
        name: displayName({ crmName: c.crmName, msisdn: c.msisdn, ...(c.latestCall || {}) }),
        needsAdd: clientNeedsAddToCrm(c),
        inCrm: !clientNeedsAddToCrm(c),
        callCount: c.callCount,
      }));
    const focus = state.focusClient;
    const focusExcluded = !!focus?.txExcluded;
    return {
      page: "centralka",
      selectedMsisdn: focusExcluded ? "" : (focus?.msisdn || ""),
      selectedName: focusExcluded || !focus
        ? ""
        : displayName({ crmName: focus.crmName, msisdn: focus.msisdn, ...(focus.latestCall || {}) }),
      inCrm: !focusExcluded && focus ? !clientNeedsAddToCrm(focus) : false,
      clients,
    };
  }, [state.calls, state.focusClient]);

  useEffect(() => {
    const want = pendingVoiceTx.current;
    if (!want || state.busy) return;
    if (String(state.focusClient?.msisdn || "") !== want) return;
    pendingVoiceTx.current = "";
    void state.runTranscribeAllForNumber();
  }, [state.focusClient?.msisdn, state.busy, state.runTranscribeAllForNumber]);

  if (authChecking) {
    return (
      <div className={`cv2-page${embedded ? " cv2-page--embedded" : ""}`} aria-busy="true">
        Sprawdzanie dostępu…
      </div>
    );
  }

  if (!unlocked) {
    return (
      <div className={`cv2-page${embedded ? " cv2-page--embedded" : ""}`}>
        <h1>Centralka</h1>
        <form
          className="cv2-auth"
          onSubmit={async (e) => {
            e.preventDefault();
            setAuthError("");
            try {
              const ok = await verifyLeadsPassword(password, email);
              if (!ok?.ok) {
                setAuthError(ok?.error || "Nieprawidłowe hasło");
                return;
              }
              applyCrmLoginResult(ok, password);
            } catch {
              setAuthError("Błąd logowania");
            }
          }}
        >
          <label>
            Hasło dostępu
            E-mail (elektryk)
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
            />
          </label>
          <label>
            Hasło
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
            />
          </label>
          <button type="submit" className="cv2-btn cv2-btn--primary">
            Wejdź
          </button>
          {authError ? <p className="cv2-error">{authError}</p> : null}
        </form>
        <p className="cv2-back">
          {embedded && typeof onClose === "function" ? (
            <button type="button" className="cv2-btn cv2-btn--ghost" onClick={onClose}>
              Zamknij
            </button>
          ) : (
            <a href={leadsHref}>{leadsBackLabel}</a>
          )}
        </p>
      </div>
    );
  }

  const clientCount = groupCallsByClient(state.calls).length;
  const showCallDetails = !!(state.selected?.recordingId || state.item);
  const voiceHandlers = {
    open_client: async (action) => {
      const msisdn = String(action.msisdn || "");
      if (!msisdn) return { ok: false };
      if (clientVoiceExcluded(state.calls, msisdn)) {
        return { ok: false, message: "Ten numer jest wykluczony — pomijam." };
      }
      await state.openClient({ msisdn });
      return { ok: true };
    },
    transcribe_client: async (action) => {
      const msisdn = String(action.msisdn || state.focusClient?.msisdn || "");
      if (!msisdn) return { ok: false };
      if (clientVoiceExcluded(state.calls, msisdn)) {
        return { ok: false, message: "Ten numer jest wykluczony — pomijam." };
      }
      if (String(state.focusClient?.msisdn || "") === msisdn) {
        await state.runTranscribeAllForNumber();
        return { ok: true };
      }
      pendingVoiceTx.current = msisdn;
      await state.openClient({ msisdn });
      return { ok: true };
    },
    show_today_attention: async (action) => {
      const today = String(action.date || todayYmd());
      const hits = mergeTodayItems(action.items || [], []).map((it) => ({
        ...it,
        msisdn: it.msisdn || (String(it.phone || "").replace(/\D/g, "").length === 9
          ? `48${String(it.phone).replace(/\D/g, "")}`
          : String(it.phone || "")),
      }));
      return { ok: true, message: formatTodayAttentionMessage(hits, today), hits };
    },
    add_contact: async (action) => {
      if (clientVoiceExcluded(state.calls, action.msisdn)) {
        return { ok: false, message: "Ten numer jest wykluczony — pomijam." };
      }
      openLeadsNewContact(action.msisdn, action.fields?.email || "", action.fields || {}, {
        newTab: true,
      });
      return { ok: true };
    },
  };

  return (
    <div className={`cv2-page${embedded ? " cv2-page--embedded" : ""}`}>
      <header className="cv2-top">
        <div>
          <p className="cv2-back">
            {embedded && typeof onClose === "function" ? (
              <button type="button" className="cv2-btn cv2-btn--ghost cv2-btn--sm" onClick={onClose}>
                ← Zamknij (wróć do Leads)
              </button>
            ) : (
              <a href={leadsHref}>{leadsBackLabel}</a>
            )}
          </p>
          <h1>Centralka</h1>
          <p className="cv2-subtitle">
            Nagranie → transkrypcja → analiza → propozycja CRM → zapis
            {state.deepLink?.msisdn ? (
              <>
                {" · "}
                klient: <strong>{state.deepLink.msisdn}</strong>
              </>
            ) : null}
          </p>
        </div>
        <div className="cv2-top__meta">
          <span className="cv2-stat" aria-live="polite">
            Klienci: <strong>{clientCount}</strong>
            {" · "}
            rozmowy: <strong>{state.calls.length}</strong>
            {state.allCallsCount !== state.calls.length
              ? ` (z ${state.allCallsCount})`
              : ""}
            {state.playPending > 0 ? ` · do TX: ${state.playPending}` : ""}
            {state.legacySkipped > 0 ? ` · stary format: ${state.legacySkipped}` : ""}
          </span>
          <span className="cv2-stat">
            Odświeżono: {state.lastRefreshAt ? formatDateTime(state.lastRefreshAt.toISOString()) : "—"}
          </span>
          <label className="cv2-auto-tx-days">
            <span className="cv2-auto-tx-days__label">Okno</span>
            <select
              className="cv2-auto-tx-days__select"
              value={state.autoTxDays}
              disabled={state.autoTxRunning}
              onChange={(e) => state.setAutoTxDays(e.target.value)}
              title="Zakres listy Play: Odśwież i auto-TX (dni wstecz od dziś)"
              aria-label="Liczba dni listy (Odśwież i auto-TX)"
            >
              {AUTO_TX_DAY_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d} dni
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={`cv2-btn${state.autoTxRunning ? " cv2-btn--danger" : " cv2-btn--primary"}`}
            onClick={() =>
              state.autoTxRunning ? state.stopAutoTx() : state.startAutoTx()
            }
            title={`Co 10 s: lista ${state.autoTxDays} dni → TX brakujących (max 12 numerów/cykl). Przy starym JSON robi kopię .bak i migrację v2. Tylko przy otwartej karcie.`}
            aria-pressed={state.autoTxRunning}
          >
            {state.autoTxRunning ? "Zatrzymaj auto-TX" : "Start auto-TX"}
          </button>
          <button
            type="button"
            className="cv2-btn cv2-btn--primary"
            onClick={() => state.refreshListFromWindow()}
            disabled={state.listLoading || state.busy}
            title={`Odśwież całą listę z ostatnich ${state.autoTxDays} dni`}
          >
            Odśwież
          </button>
        </div>
      </header>

      {state.autoTxStatus ? (
        <p
          className={`cv2-auto-status${state.autoTxRunning ? " is-running" : ""}`}
          aria-live="polite"
        >
          {state.autoTxStatus}
        </p>
      ) : null}

      <CallFilters
        filters={state.filters}
        onChange={state.setFilters}
        onSubmit={state.applyFilters}
        onClear={state.clearFilters}
        busy={state.listLoading}
      />

      {state.error ? (
        <div
            className={
            /stary format|legacy|^Gotowe:|Play chwilowo|Curl error|Recv failure|zerwał połączenie/i.test(state.error)
              ? "cv2-notice"
              : /OpenAI|brak.rodk|quota|billing/i.test(state.error)
                ? "cv2-error cv2-error--quota"
                : "cv2-error"
          }
          role="alert"
          aria-live="assertive"
        >
          {state.error}
        </div>
      ) : null}

      <div className={`cv2-layout${state.mobileShowDetails ? " cv2-layout--details" : ""}`}>
        <CallList
          calls={state.calls}
          focusClient={state.focusClient}
          onSelectClient={state.openClient}
          loading={state.listLoading}
        />
        {showCallDetails ? (
          <CallDetails
            selected={state.selected}
            callMeta={state.selected}
            item={state.item}
            onBack={state.closeCallToClient}
            onTranscribe={state.runTranscribe}
            onTranscribeAll={state.runTranscribeAllForNumber}
            onTranscribeModel={state.runTranscribeWithModel}
            onCompareModels={state.runCompareTranscriptionModels}
            onActivateVariant={state.runActivateTranscriptionVariant}
            onAnalyzeVariant={state.runAnalyzeTranscriptionVariant}
            txModelsConfig={state.txModelsConfig}
            lastTxComparison={state.lastTxComparison}
            pendingForNumber={state.pendingForSelectedNumber}
            onToggleTxExcluded={state.toggleTxExcluded}
            onAnalyze={state.runAnalyze}
            onDiagnoseClientColor={state.diagnoseClientColor}
            onSaveSpeakers={state.saveSpeakers}
            onResplitDialogue={state.resplitDialogue}
            onApprove={state.approveField}
            onEditValue={state.editProposedValue}
            onReject={state.rejectField}
            onResolve={state.resolveConflict}
            onRejectConflict={state.rejectConflict}
            onApplyCrm={state.applyCrm}
            applyResult={state.applyResult}
            busy={state.busy}
            busyStage={state.busyStage}
            compareMode={state.compareMode}
            legacySkipped={state.legacySkipped}
            mobileListHidden={state.mobileShowDetails}
          />
        ) : (
          <ClientOverview
            client={state.focusClient}
            calls={state.focusClient?.calls}
            summariesByRecordingId={state.clientSummaries}
            onOpenCall={state.openCall}
            onBack={() => state.setMobileShowDetails(false)}
            onTranscribeAll={state.runTranscribeAllForNumber}
            onToggleTxExcluded={state.toggleTxExcluded}
            busy={state.busy}
            busyStage={state.busyStage}
            busyRecordingId={state.busyRecordingId}
            mobileListHidden={state.mobileShowDetails}
          />
        )}
      </div>
      <VoiceCommandPanel context={voiceContext} actionHandlers={voiceHandlers} />
    </div>
  );
}
