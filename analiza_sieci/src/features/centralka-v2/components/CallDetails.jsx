import { useEffect, useMemo, useState } from "react";
import { RecordingPlayer } from "./RecordingPlayer.jsx";
import { TranscriptEditor } from "./TranscriptEditor.jsx";
import { AnalysisView } from "./AnalysisView.jsx";
import { ConflictResolver } from "./ConflictResolver.jsx";
import { CrmProposalView } from "./CrmProposalView.jsx";
import { EvaluationView } from "./EvaluationView.jsx";
import { TechnicalDetails } from "./TechnicalDetails.jsx";
import { AddContactModal } from "./AddContactModal.jsx";
import { ConversationSummarySection } from "./ConversationSummarySection.jsx";
import { ClientColorCard, ClientColorBadge } from "./ClientColorCard.jsx";
import { TranscriptionModelPanel } from "./TranscriptionModelPanel.jsx";
import { StatusBadge } from "./StatusBadge.jsx";
import {
  analysisStatusLabel,
  crmStatusLabel,
  directionLabel,
  displayName,
  formatDateTime,
  formatDuration,
  pipelineTone,
  transcriptStatusLabel,
} from "../model/labels.js";
import { clientNeedsAddToCrm, effectiveFieldsFromProposal } from "../model/leadsNewContact.js";
import {
  leadsReturnHrefFromClient,
  leadsReturnLabelFromClient,
} from "../model/leadsBridge.js";
import { appendCommentLine, ensureCommentsInProposal } from "../model/commentsProposal.js";
import { isEmptyCrmValue } from "../model/approvalUi.js";
import { customerPriorityLabels } from "../model/customerPriorityLabels.js";
import { analysisSummary } from "../model/v3.js";

const TABS = [
  { id: "recording", label: "Nagranie" },
  { id: "transcript", label: "Transkrypcja", needs: "transcript" },
  { id: "analysis", label: "Analiza", needs: "analysis" },
  { id: "crm", label: "Propozycje CRM", needs: "analysis" },
  { id: "eval", label: "Ocena rozmowy", needs: "analysis" },
  { id: "tech", label: "Techniczne" },
];

export function CallDetails({
  selected,
  callMeta,
  item,
  onBack,
  onTranscribe,
  onTranscribeAll,
  onTranscribeModel,
  onCompareModels,
  onActivateVariant,
  onAnalyzeVariant,
  txModelsConfig,
  lastTxComparison,
  pendingForNumber = 0,
  onToggleTxExcluded,
  onAnalyze,
  onSaveSpeakers,
  onResplitDialogue,
  onApprove,
  onEditValue,
  onReject,
  onResolve,
  onRejectConflict,
  onApplyCrm,
  applyResult,
  onDiagnoseClientColor,
  busy,
  busyStage,
  compareMode,
  legacySkipped,
  mobileListHidden,
}) {
  const [tab, setTab] = useState("recording");
  const [addOpen, setAddOpen] = useState(false);
  const [proposalEdits, setProposalEdits] = useState({});
  const [addFieldOverrides, setAddFieldOverrides] = useState(null);
  const [commentStampDone, setCommentStampDone] = useState(false);
  const [highlightSegment, setHighlightSegment] = useState(null);

  const hasTranscript = !!(
    item?.transcription?.text ||
    item?.transcription?.rawText ||
    item?.transcription?.dialogue?.length ||
    item?.transcription?.canonicalSegments?.length
  );
  const analysisResult = item?.analysis?.result || null;
  const hasAnalysis = !!analysisResult;
  const priorityLabels = hasAnalysis ? customerPriorityLabels(analysisResult) : [];
  const proposal = item?.crmProposal || null;
  const txExcluded = !!(selected?.txExcluded || callMeta?.txExcluded);

  useEffect(() => {
    setTab("recording");
    setProposalEdits({});
    setAddFieldOverrides(null);
    setCommentStampDone(false);
    setHighlightSegment(null);
  }, [selected?.msisdn, selected?.recordingId]);

  const conversationSummary = analysisSummary(analysisResult);
  const jumpToSegment = (n) => {
    const idx = Number(n);
    if (!Number.isFinite(idx) || idx < 1) return;
    setHighlightSegment(idx);
    setTab("transcript");
  };
  const enrichedProposal = useMemo(
    () => ensureCommentsInProposal(proposal, conversationSummary),
    [proposal, conversationSummary]
  );
  const commentsChange = useMemo(
    () => (enrichedProposal?.fieldChanges || []).find((c) => c?.field === "comments"),
    [enrichedProposal]
  );

  const appendPointToComment = async (point) => {
    if (compareMode || commentsChange?.decision === "accepted") return;
    let cur = "";
    if (Object.prototype.hasOwnProperty.call(proposalEdits, "comments")) {
      cur = proposalEdits.comments ?? "";
    } else if (commentsChange?.proposedValue != null && String(commentsChange.proposedValue).trim() !== "") {
      cur = String(commentsChange.proposedValue);
    } else if (!isEmptyCrmValue(commentsChange?.oldValue)) {
      cur = String(commentsChange.oldValue);
    }
    const withDate = !commentStampDone;
    const next = appendCommentLine(cur, point, { withDate });
    if (withDate) setCommentStampDone(true);
    setProposalEdits((s) => ({ ...s, comments: next }));
    if (typeof onEditValue === "function") {
      await onEditValue("comments", next);
    }
  };

  const openAddToCrm = async () => {
    // Persist in-progress input edits so Dodaj do CRM sees operator values, not raw JSON.
    const changes = Array.isArray(proposal?.fieldChanges) ? proposal.fieldChanges : [];
    for (const ch of changes) {
      const field = ch?.field;
      if (!field || proposalEdits[field] === undefined) continue;
      const live = proposalEdits[field];
      if (String(live ?? "") === String(ch.proposedValue ?? "")) continue;
      try {
        await onEditValue?.(field, live);
      } catch {
        /* keep going — overrides still passed to modal */
      }
    }
    setAddFieldOverrides(effectiveFieldsFromProposal(proposal, proposalEdits));
    setAddOpen(true);
  };

  const primaryAction = useMemo(() => {
    if (!selected?.recordingId || txExcluded) return null;
    const isLegacy = !!(selected.legacy || selected.readonly || item?.legacy);
    if (!hasTranscript || isLegacy) {
      return {
        label: isLegacy ? "Nowa transkrypcja (stary JSON)" : "Transkrybuj i przeanalizuj",
        run: onTranscribe,
      };
    }
    if (!hasAnalysis) {
      return { label: "Analizuj rozmowę", run: onAnalyze };
    }
    return { label: "Analizuj ponownie", run: onAnalyze };
  }, [selected, item, hasTranscript, hasAnalysis, txExcluded, onTranscribe, onAnalyze]);

  // Play-only rows without JSON still get transcribe if not legacy
  const showPlayHint = !!(selected?.fromPlay && !hasTranscript);
  const isLegacy = !!(selected?.legacy || selected?.readonly || item?.legacy);

  if (!selected) {
    return (
      <div className="cv2-details-panel cv2-empty">
        <h2>Wybierz rozmowę z listy</h2>
        <p>
          Zobaczysz tutaj nagranie, transkrypcję, analizę rozmowy i propozycje zmian w CRM.
        </p>
      </div>
    );
  }

  const name = displayName({ ...callMeta, ...selected, crmName: callMeta?.crmName || selected.crmName });
  const txStatus = transcriptStatusLabel(item?.transcription?.status, hasTranscript);
  const anStatus = analysisStatusLabel(item?.analysis?.status, hasAnalysis);
  const crmSt = callMeta?.crmStatus || proposal?.status || "none";
  const needsAdd = clientNeedsAddToCrm({
    msisdn: selected.msisdn,
    crmName: callMeta?.crmName || selected.crmName,
    crmSid: callMeta?.crmSid || selected.crmSid,
  });
  const leadsClient = {
    msisdn: selected.msisdn,
    crmName: callMeta?.crmName || selected.crmName || "",
    crmSid: callMeta?.crmSid ?? selected.crmSid ?? null,
    crmEmail: callMeta?.crmEmail || selected.crmEmail || "",
  };
  const leadsHref = leadsReturnHrefFromClient(leadsClient);
  const leadsLabel = leadsReturnLabelFromClient(leadsClient);

  return (
    <div className={`cv2-details-panel${mobileListHidden ? " is-mobile-active" : ""}`}>
      <div className="cv2-back-row">
        {mobileListHidden || selected ? (
          <button type="button" className="cv2-btn cv2-btn--ghost cv2-back" onClick={onBack}>
            ← Wróć do rozmów klienta
          </button>
        ) : null}
        {leadsHref ? (
          <a className="cv2-back cv2-back--leads" href={leadsHref}>
            {leadsLabel}
          </a>
        ) : null}
      </div>

      <header className="cv2-details-head">
        <div>
          <h2>{name}</h2>
          <p className="cv2-details-sub">
            <span>{selected.msisdn}</span>
            <span>{formatDateTime(item?.timestamp || callMeta?.timestamp || callMeta?.latestTimestamp)}</span>
            <span>{directionLabel(item?.direction || callMeta?.direction)}</span>
            <span>{formatDuration(item?.durationSeconds ?? callMeta?.durationSeconds)}</span>
          </p>
          <div className="cv2-call-card__badges">
            {txExcluded ? <StatusBadge tone="warn">Wykluczony z TX</StatusBadge> : null}
            {needsAdd ? <StatusBadge tone="warn">Brak w CRM</StatusBadge> : null}
            {isLegacy ? (
              <StatusBadge tone="warn">Stary format — możesz zrobić nową TX (z potwierdzeniem)</StatusBadge>
            ) : null}
            <StatusBadge tone={pipelineTone("transcript", hasTranscript ? "completed" : "pending")}>
              {txStatus}
            </StatusBadge>
            <StatusBadge tone={pipelineTone("analysis", hasAnalysis ? "completed" : "pending")}>
              {anStatus}
            </StatusBadge>
            <ClientColorBadge color={item?.client_color} />
            {priorityLabels.map((tag) => (
              <StatusBadge key={tag} tone="info" title="Co jest ważne dla klienta">
                {tag}
              </StatusBadge>
            ))}
            <StatusBadge tone={pipelineTone("crm", crmSt)}>{crmStatusLabel(crmSt)}</StatusBadge>
          </div>
        </div>
        <div className="cv2-details-actions">
          {needsAdd ? (
            <button type="button" className="cv2-btn cv2-btn--primary" onClick={() => void openAddToCrm()}>
              Dodaj do CRM
            </button>
          ) : null}
          {onToggleTxExcluded ? (
            <button
              type="button"
              className="cv2-btn cv2-btn--ghost"
              disabled={busy}
              onClick={() => onToggleTxExcluded(!txExcluded)}
              title="Numery firmowe / wewnętrzne — bez transkrypcji Whisper"
            >
              {txExcluded ? "Przywróć do TX" : "Wyklucz z TX"}
            </button>
          ) : null}
          {txExcluded ? (
            <p className="cv2-muted" style={{ margin: 0 }}>
              Numer na liście wykluczeń — transkrypcja zablokowana.
            </p>
          ) : null}
          {showPlayHint && !txExcluded ? (
            <p className="cv2-muted" style={{ margin: 0 }}>
              Nagranie z centrali — jeszcze bez transkrypcji.
            </p>
          ) : null}
          {primaryAction ? (
            <button
              type="button"
              className="cv2-btn cv2-btn--primary"
              disabled={busy}
              onClick={primaryAction.run}
              aria-busy={busy}
            >
              {busy ? (
                <>
                  <span className="cv2-spinner" aria-hidden="true" />
                  {busyStage || "Przetwarzanie…"}
                </>
              ) : (
                primaryAction.label
              )}
            </button>
          ) : null}
          {onTranscribeAll && !txExcluded ? (
            <button
              type="button"
              className="cv2-btn cv2-btn--ghost"
              disabled={busy}
              onClick={onTranscribeAll}
              title="Wszystkie nagrania tego numeru z ostatnich 3 miesięcy (max 25)"
            >
              {pendingForNumber > 0
                ? `Transkrybuj wszystkie dla numeru (${pendingForNumber})`
                : "Transkrybuj wszystkie dla numeru"}
            </button>
          ) : null}
          <span className="cv2-sr-only" aria-live="polite">
            {busy ? busyStage || "Przetwarzanie" : ""}
          </span>
        </div>
      </header>

      {!txExcluded && !compareMode && typeof onTranscribeModel === "function" ? (
        <TranscriptionModelPanel
          item={item}
          modelsConfig={txModelsConfig}
          busy={busy}
          disabled={txExcluded || !!compareMode}
          onTranscribeModel={onTranscribeModel}
          onCompareModels={onCompareModels}
          onActivateVariant={onActivateVariant}
          onAnalyzeVariant={onAnalyzeVariant}
          lastComparison={lastTxComparison}
        />
      ) : null}

      <div className={`cv2-details-body${hasAnalysis ? " cv2-details-body--with-summary" : ""}`}>
        <div className="cv2-details-main">
          <div className="cv2-tabs" role="tablist" aria-label="Sekcje rozmowy">
            {TABS.map((t) => {
              const disabled =
                (t.needs === "transcript" && !hasTranscript) || (t.needs === "analysis" && !hasAnalysis);
              const title =
                t.needs === "transcript" && !hasTranscript
                  ? "Najpierw wykonaj transkrypcję"
                  : t.needs === "analysis" && !hasAnalysis
                    ? "Najpierw wykonaj analizę"
                    : undefined;
              return (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === t.id}
                  className={`cv2-tab${tab === t.id ? " is-active" : ""}${disabled ? " is-disabled" : ""}`}
                  disabled={disabled && t.id !== "tech"}
                  title={title}
                  onClick={() => {
                    if (disabled && t.id !== "tech") return;
                    setTab(t.id);
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="cv2-tab-panel" role="tabpanel">
            {tab === "recording" ? <RecordingPlayer item={item} callMeta={callMeta} /> : null}
            {tab === "transcript" ? (
              <TranscriptEditor
                item={item}
                onSaveSpeakers={onSaveSpeakers}
                onResplitDialogue={onResplitDialogue}
                busy={busy || !!(selected.legacy || item?.legacy)}
                highlightSegment={highlightSegment}
              />
            ) : null}
            {tab === "analysis" ? (
              <>
                <AnalysisView
                  analysis={analysisResult}
                  analysisStatus={item?.analysis?.status}
                  onJumpToSegment={jumpToSegment}
                />
                <ConflictResolver
                  conflicts={proposal?.conflictingFacts || analysisResult?.conflictingFacts || []}
                  onResolve={onResolve}
                  onRejectConflict={onRejectConflict}
                  busy={busy}
                />
              </>
            ) : null}
            {tab === "crm" ? (
              selected.legacy || item?.legacy ? (
                <p className="cv2-muted">
                  Propozycje CRM ze starego formatu są tylko do podglądu. Zapis i zatwierdzanie działają wyłącznie dla
                  nowych plików schemaVersion 2.0.
                </p>
              ) : (
                <CrmProposalView
                  proposal={proposal}
                  conversationSummary={conversationSummary}
                  onJumpToSegment={jumpToSegment}
                  hideSummary
                  onApprove={onApprove}
                  onApproveManual={onApprove}
                  onEditValue={onEditValue}
                  onReject={onReject}
                  onResolve={onResolve}
                  onRejectConflict={onRejectConflict}
                  onApplyCrm={onApplyCrm}
                  onAddToCrm={() => void openAddToCrm()}
                  needsAddToCrm={needsAdd}
                  edits={proposalEdits}
                  onEditsChange={setProposalEdits}
                  applyResult={applyResult}
                  busy={busy}
                  compareMode={compareMode}
                />
              )
            ) : null}
            {tab === "eval" ? (
              <>
                <ClientColorCard
                  color={item?.client_color}
                  onDiagnose={
                    onDiagnoseClientColor && !isLegacy
                      ? () => void onDiagnoseClientColor()
                      : undefined
                  }
                  busy={busy}
                />
                <EvaluationView analysis={analysisResult} item={item} onJumpToSegment={jumpToSegment} />
              </>
            ) : null}
            {tab === "tech" ? (
              <TechnicalDetails item={item} callMeta={callMeta} legacySkipped={legacySkipped} />
            ) : null}
          </div>
        </div>

        {hasAnalysis ? (
          <aside className="cv2-details-summary" aria-label="Podsumowanie rozmowy">
            <ConversationSummarySection
              summary={conversationSummary}
              missingHint
              onAppendPoint={
                tab === "crm" && !compareMode && commentsChange?.decision !== "accepted"
                  ? appendPointToComment
                  : undefined
              }
              matchBusy={busy}
              matchDisabled={commentsChange?.decision === "accepted"}
            />
          </aside>
        ) : null}
      </div>
      {addOpen ? (
        <AddContactModal
          msisdn={selected.msisdn}
          seedItem={item}
          fieldOverrides={addFieldOverrides}
          onClose={() => {
            setAddOpen(false);
            setAddFieldOverrides(null);
          }}
        />
      ) : null}
    </div>
  );
}
