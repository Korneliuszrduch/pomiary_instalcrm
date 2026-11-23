import { useMemo, useState } from "react";
import { fieldLabel, factStatusLabel, factStatusTone, crmDisplayValue, looksLikeDatetimeLocal } from "../model/labels.js";
import { evidenceIndexes } from "../model/v3.js";
import {
  APPROVAL_MANUAL,
  APPROVAL_TRANSCRIPT,
  approvalBadge,
  canApproveManual,
  canApproveTranscript,
  isEmptyCrmValue,
  isReadyForCrmApply,
  needsManualResolve,
} from "../model/approvalUi.js";
import {
  appendCommentLine,
  ensureCommentsInProposal,
} from "../model/commentsProposal.js";
import { StatusBadge } from "./StatusBadge.jsx";
import { EvidenceQuotes, EvidenceIndexLinks } from "./EvidenceIndexLinks.jsx";
import { CrmApplyResult } from "./CrmApplyResult.jsx";
import { ConversationSummarySection } from "./ConversationSummarySection.jsx";

const DEFAULT_MANUAL_REASON = "wartość sprawdzona przez operatora";

function commentsDraftValue(ch, edits) {
  if (Object.prototype.hasOwnProperty.call(edits, "comments")) {
    return edits.comments ?? "";
  }
  const proposed = ch?.proposedValue;
  if (proposed != null && String(proposed).trim() !== "") {
    return proposed;
  }
  // Start from existing CRM comment so arrows append into it.
  if (!isEmptyCrmValue(ch?.oldValue)) {
    return String(ch.oldValue);
  }
  return "";
}

export function CrmProposalView({
  proposal,
  conversationSummary,
  hideSummary = false,
  onApprove,
  onApproveManual,
  onReject,
  onResolve,
  onRejectConflict,
  onEditValue,
  onApplyCrm,
  onAddToCrm,
  needsAddToCrm = false,
  edits: editsProp,
  onEditsChange,
  applyResult,
  busy,
  compareMode,
  onJumpToSegment,
}) {
  const enrichedProposal = useMemo(
    () => ensureCommentsInProposal(proposal, conversationSummary),
    [proposal, conversationSummary]
  );
  const changes = enrichedProposal?.fieldChanges || [];
  const conflicts = enrichedProposal?.conflictingFacts || proposal?.conflictingFacts || [];
  const [editsLocal, setEditsLocal] = useState({});
  const edits = editsProp ?? editsLocal;
  const setEdits = onEditsChange ?? setEditsLocal;
  const [openEvidence, setOpenEvidence] = useState({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [manualDialog, setManualDialog] = useState(null); // { field, value, reason }
  const [conflictDialog, setConflictDialog] = useState(null); // { field, value }
  /** Date stamp once per append session (any arrow). */
  const [commentStampDone, setCommentStampDone] = useState(false);

  const readyToApply = useMemo(
    () => changes.filter((c) => isReadyForCrmApply(c)),
    [changes]
  );

  const transcriptGroup = readyToApply.filter((c) => c.approvalMode === APPROVAL_TRANSCRIPT);
  const manualGroup = readyToApply.filter((c) => c.approvalMode === APPROVAL_MANUAL);

  const unresolvedConflict =
    conflicts.some((c) => !c.resolvedByHuman && c.decision !== "rejected" && !c.dismissed) ||
    changes.some(
      (c) =>
        (c.status === "conflicting" || c.requiresHumanDecision) &&
        c.decision !== "accepted" &&
        c.decision !== "rejected"
    );

  const canApply = !busy && !compareMode && readyToApply.length > 0 && !unresolvedConflict;

  const commentsChange = changes.find((c) => c.field === "comments");
  const commentsAccepted = commentsChange?.decision === "accepted";

  const setCommentsDraft = async (next, { resetStamp = false } = {}) => {
    const value = next ?? "";
    if (resetStamp || value.trim() === "") {
      setCommentStampDone(false);
    }
    setEdits((s) => ({ ...s, comments: value }));
    if (typeof onEditValue === "function") {
      await onEditValue("comments", value);
    }
  };

  const appendPointToComment = async (point) => {
    const cur = commentsDraftValue(commentsChange, edits);
    const withDate = !commentStampDone;
    const next = appendCommentLine(cur, point, { withDate });
    if (withDate) setCommentStampDone(true);
    await setCommentsDraft(next);
  };

  const summaryBlock = hideSummary ? null : (
    <ConversationSummarySection
      summary={conversationSummary}
      missingHint={false}
      onAppendPoint={compareMode ? undefined : appendPointToComment}
      matchBusy={busy}
      matchDisabled={commentsAccepted}
    />
  );

  if (changes.length === 0) {
    return (
      <div>
        {summaryBlock}
        <p className="cv2-muted">Brak propozycji zmian w CRM.</p>
        <p className="cv2-muted">Uruchom ponownie „Analizuj rozmowę” po wgraniu poprawki analizy.</p>
        <CrmApplyResult result={applyResult || proposal?.lastApplyResult} />
      </div>
    );
  }

  const persistEditIfNeeded = async (field, editVal, original, { force = false } = {}) => {
    const next = crmDisplayValue(field, editVal);
    if (!force && String(next ?? "") === String(original ?? "")) return next;
    if (typeof onEditValue === "function") {
      await onEditValue(field, next);
    }
    return next;
  };

  const fieldExistsOnServer = (field) =>
    Array.isArray(proposal?.fieldChanges) &&
    proposal.fieldChanges.some((c) => c && c.field === field);

  return (
    <div className="cv2-crm">
      {summaryBlock}
      <p className="cv2-muted">
        {needsAddToCrm
          ? "Ten numer nie ma jeszcze karty w CRM. Popraw wartości poniżej, zatwierdź je, potem „Dodaj do CRM” — „Zastosuj…” działa tylko dla istniejącego kontaktu."
          : "„Zatwierdź” wymaga dowodu w rozmowie. „Zatwierdź ręcznie” to świadoma decyzja operatora (bez oznaczania jako potwierdzone rozmową). Zapis CRM dopiero po „Zastosuj…”."}
      </p>

      {conflicts.length > 0 ? (
        <ConflictInline
          conflicts={conflicts}
          busy={busy}
          onRejectConflict={onRejectConflict}
          onAskResolve={(field, val) => setConflictDialog({ field, value: val })}
        />
      ) : null}

      <ul className="cv2-proposal-list">
        {changes.map((ch, i) => {
          const field = ch.field;
          const proposedDisplay = crmDisplayValue(field, ch.proposedValue);
          const editVal =
            field === "comments"
              ? commentsDraftValue(ch, edits)
              : (edits[field] ?? proposedDisplay ?? "");
          const dirty =
            field === "comments"
              ? String(editVal) !== String(ch.proposedValue ?? ch.oldValue ?? "")
              : String(editVal) !== String(proposedDisplay ?? "");
          const decided = ch.decision === "accepted" || ch.decision === "rejected";
          const applied = !!ch.appliedToCrm;
          const canRejectDecision =
            !busy && !applied && ch.decision !== "rejected";
          const isNew = isEmptyCrmValue(ch.oldValue);
          const badge = approvalBadge({
            ...ch,
            humanEdited: ch.humanEdited || dirty,
            proposedValue: editVal,
          });
          const effective = { ...ch, proposedValue: editVal, humanEdited: ch.humanEdited || dirty };
          const showResolveBtn = needsManualResolve(ch) && !decided;
          const showTranscriptBtn = !showResolveBtn && canApproveTranscript(effective) && !dirty;
          const manualAccepted =
            ch.decision === "accepted" && ch.approvalMode === APPROVAL_MANUAL;
          const transcriptAccepted =
            ch.decision === "accepted" && ch.approvalMode === APPROVAL_TRANSCRIPT;
          const showManualBtn =
            !showResolveBtn &&
            !manualAccepted &&
            (canApproveManual(effective) || dirty);

          return (
            <li
              key={field || i}
              className={`cv2-card cv2-proposal${isNew ? " cv2-proposal--new" : ""}`}
            >
              <div className="cv2-proposal__head">
                <strong>{fieldLabel(field)}</strong>
                {isNew ? <StatusBadge tone="info">Nowe</StatusBadge> : null}
                <StatusBadge tone={badge.tone}>{badge.label}</StatusBadge>
                {ch.decision && ch.decision !== "pending" ? (
                  <StatusBadge tone={ch.decision === "accepted" ? "ok" : "muted"}>
                    {ch.decision === "accepted"
                      ? ch.approvalMode === APPROVAL_MANUAL
                        ? "Potwierdzono ręcznie"
                        : "Zatwierdzono"
                      : "Odrzucono"}
                  </StatusBadge>
                ) : null}
                {ch.confidence != null ? (
                  <span className="cv2-muted">Pewność: {Math.round(Number(ch.confidence) * 100)}%</span>
                ) : null}
                {ch.status ? (
                  <StatusBadge tone={factStatusTone(ch.status)}>{factStatusLabel(ch.status)}</StatusBadge>
                ) : null}
                <EvidenceIndexLinks indexes={evidenceIndexes(ch, "evidenceIndexes")} onJump={onJumpToSegment} />
              </div>
              <div className="cv2-proposal__value-block">
                <span className="cv2-muted">Aktualnie:</span>{" "}
                {isNew ? (
                  <span className="cv2-proposal__empty">brak</span>
                ) : field === "comments" ? (
                  <span className="cv2-proposal__old-multiline">{String(ch.oldValue)}</span>
                ) : (
                  String(ch.oldValue)
                )}
                <div>
                  <span className="cv2-muted">Propozycja:</span>
                  {field === "comments" ? (
                    <>
                      <textarea
                        className="cv2-inline-input cv2-inline-textarea"
                        value={editVal}
                        disabled={busy || ch.decision === "accepted"}
                        aria-label={`Edycja wartości dla ${fieldLabel(field)}`}
                        rows={5}
                        onChange={(e) => setEdits((s) => ({ ...s, [field]: e.target.value }))}
                      />
                      <div className="cv2-row cv2-proposal__comment-tools">
                        <button
                          type="button"
                          className="cv2-btn cv2-btn--ghost cv2-btn--sm"
                          data-testid="comments-clear"
                          disabled={busy || ch.decision === "accepted" || !String(editVal).trim()}
                          onClick={() => void setCommentsDraft("", { resetStamp: true })}
                          title="Wyczyść całą propozycję komentarza"
                        >
                          Wyczyść komentarz
                        </button>
                        <button
                          type="button"
                          className="cv2-btn cv2-btn--ghost cv2-btn--sm"
                          data-testid="comments-restore-crm"
                          disabled={
                            busy ||
                            ch.decision === "accepted" ||
                            isEmptyCrmValue(ch.oldValue)
                          }
                          onClick={() =>
                            void setCommentsDraft(String(ch.oldValue ?? ""), { resetStamp: true })
                          }
                          title="Wstaw aktualny komentarz z CRM jako bazę do edycji"
                        >
                          Wstaw aktualny z CRM
                        </button>
                      </div>
                    </>
                  ) : (
                    <input
                      className="cv2-inline-input"
                      type={
                        field === "dateContactCustomer" && looksLikeDatetimeLocal(editVal)
                          ? "datetime-local"
                          : "text"
                      }
                      value={editVal}
                      disabled={busy || ch.decision === "accepted"}
                      aria-label={`Edycja wartości dla ${fieldLabel(field)}`}
                      onChange={(e) => setEdits((s) => ({ ...s, [field]: e.target.value }))}
                      onBlur={() => {
                        if (field !== "priceForElectricalInspection" && field !== "dateContactCustomer") {
                          return;
                        }
                        setEdits((s) => {
                          const cur = Object.prototype.hasOwnProperty.call(s, field)
                            ? s[field]
                            : proposedDisplay;
                          const formatted = crmDisplayValue(field, cur);
                          if (String(formatted) === String(cur ?? "")) return s;
                          return { ...s, [field]: formatted };
                        });
                      }}
                    />
                  )}
                </div>
              </div>
              <div className="cv2-row">
                <button
                  type="button"
                  className="cv2-btn cv2-btn--ghost cv2-btn--sm"
                  onClick={() => setOpenEvidence((s) => ({ ...s, [field]: !s[field] }))}
                >
                  {openEvidence[field] ? "Ukryj dowód" : "Pokaż dowód"}
                </button>
                {showResolveBtn ? (
                  <button
                    type="button"
                    className="cv2-btn cv2-btn--primary cv2-btn--sm"
                    data-testid={`resolve-manual-${field}`}
                    disabled={busy || !String(editVal ?? "").trim()}
                    onClick={() => setConflictDialog({ field, value: editVal })}
                  >
                    Rozwiąż ręcznie
                  </button>
                ) : null}
                {showTranscriptBtn ? (
                  <button
                    type="button"
                    className="cv2-btn cv2-btn--primary cv2-btn--sm"
                    data-testid={`approve-transcript-${field}`}
                    disabled={busy || ch.decision === "accepted"}
                    onClick={() => {
                      void (async () => {
                        await persistEditIfNeeded(
                          field,
                          crmDisplayValue(field, editVal),
                          ch.proposedValue,
                          {
                          force: !fieldExistsOnServer(field),
                        });
                        await onApprove?.(field, crmDisplayValue(field, editVal), {
                          approvalMode: APPROVAL_TRANSCRIPT,
                        });
                      })();
                    }}
                  >
                    Zatwierdź
                  </button>
                ) : null}
                {showManualBtn ? (
                  <button
                    type="button"
                    className="cv2-btn cv2-btn--primary cv2-btn--sm"
                    data-testid={`approve-manual-${field}`}
                    disabled={busy || ch.decision === "accepted"}
                    onClick={() =>
                      setManualDialog({
                        field,
                        value: crmDisplayValue(field, editVal),
                        reason: DEFAULT_MANUAL_REASON,
                        label: dirty ? "Potwierdź wartość ręczną" : "Zatwierdź ręcznie",
                      })
                    }
                  >
                    {dirty ? "Potwierdź wartość ręczną" : "Zatwierdź ręcznie"}
                  </button>
                ) : null}
                {manualAccepted ? (
                  <button
                    type="button"
                    className="cv2-btn cv2-btn--primary cv2-btn--sm"
                    data-testid={`approved-manual-${field}`}
                    disabled
                  >
                    Potwierdzono ręcznie
                  </button>
                ) : null}
                {transcriptAccepted ? (
                  <button
                    type="button"
                    className="cv2-btn cv2-btn--primary cv2-btn--sm"
                    data-testid={`approved-transcript-${field}`}
                    disabled
                  >
                    Zatwierdzono
                  </button>
                ) : null}
                <button
                  type="button"
                  className="cv2-btn cv2-btn--ghost cv2-btn--sm"
                  data-testid={`reject-${field}`}
                  disabled={!canRejectDecision}
                  title={
                    applied
                      ? "Już zapisano w CRM"
                      : ch.decision === "accepted"
                        ? "Cofnij zatwierdzenie (przed zapisem do CRM)"
                        : "Odrzuć propozycję"
                  }
                  onClick={() => onReject(field)}
                >
                  {ch.decision === "accepted" ? "Cofnij zatwierdzenie" : "Odrzuć"}
                </button>
              </div>
              {openEvidence[field] ? (
                <EvidenceQuotes evidence={ch.evidence} value={ch.proposedValue} onJump={onJumpToSegment} />
              ) : null}
            </li>
          );
        })}
      </ul>

      {manualDialog ? (
        <div className="cv2-confirm" role="dialog" aria-labelledby="cv2-manual-title">
          <h4 id="cv2-manual-title">Ręczne zatwierdzenie</h4>
          <p>
            Ta wartość nie została jednoznacznie potwierdzona w rozmowie. Czy chcesz zatwierdzić ją
            ręcznie i dopuścić do zapisu w CRM?
          </p>
          <label className="cv2-muted" htmlFor="cv2-manual-reason">
            Powód (wymagany)
          </label>
          <input
            id="cv2-manual-reason"
            className="cv2-inline-input"
            style={{ width: "100%", maxWidth: "28rem" }}
            value={manualDialog.reason}
            onChange={(e) => setManualDialog((d) => ({ ...d, reason: e.target.value }))}
          />
          <div className="cv2-row" style={{ marginTop: "0.75rem" }}>
            <button
              type="button"
              className="cv2-btn cv2-btn--primary"
              disabled={busy || !String(manualDialog.reason || "").trim()}
              onClick={async () => {
                const { field, value, reason } = manualDialog;
                setManualDialog(null);
                await persistEditIfNeeded(
                  field,
                  value,
                  changes.find((c) => c.field === field)?.proposedValue,
                  { force: !fieldExistsOnServer(field) }
                );
                await (onApproveManual || onApprove)?.(field, value, {
                  approvalMode: APPROVAL_MANUAL,
                  manualReason: reason.trim(),
                });
                // Clear local edit so dirty state does not keep "Potwierdź wartość ręczną".
                setEdits((s) => {
                  if (!(field in s)) return s;
                  const next = { ...s };
                  delete next[field];
                  return next;
                });
              }}
            >
              Potwierdź wartość ręczną
            </button>
            <button type="button" className="cv2-btn cv2-btn--ghost" onClick={() => setManualDialog(null)}>
              Anuluj
            </button>
          </div>
        </div>
      ) : null}

      {conflictDialog ? (
        <div className="cv2-confirm" role="dialog" aria-labelledby="cv2-conflict-title">
          <h4 id="cv2-conflict-title">Rozwiąż ręcznie</h4>
          <p>
            Wybrana wartość zostanie potraktowana jako ręczna decyzja operatora. Czy chcesz
            kontynuować?
          </p>
          <p>
            <strong>{fieldLabel(conflictDialog.field)}</strong>: {String(conflictDialog.value)}
          </p>
          <div className="cv2-row">
            <button
              type="button"
              className="cv2-btn cv2-btn--primary"
              disabled={busy}
              onClick={async () => {
                const { field, value } = conflictDialog;
                setConflictDialog(null);
                await onResolve?.(field, value, {
                  manualReason: "ręczne rozwiązanie konfliktu",
                });
              }}
            >
              Rozwiąż ręcznie
            </button>
            <button
              type="button"
              className="cv2-btn cv2-btn--ghost"
              onClick={() => setConflictDialog(null)}
            >
              Anuluj
            </button>
          </div>
        </div>
      ) : null}

      {canApply && needsAddToCrm ? (
        <div className="cv2-crm-apply">
          <p className="cv2-notice" role="status">
            Kontakt nie istnieje w CRM (<code>subscriber_not_found</code>). Zatwierdzone pola trafią do
            nowego leada przez „Dodaj do CRM”.
          </p>
          <button
            type="button"
            className="cv2-btn cv2-btn--primary"
            disabled={busy}
            onClick={() => onAddToCrm?.()}
          >
            Dodaj do CRM z tymi danymi
          </button>
        </div>
      ) : null}

      {canApply && !needsAddToCrm ? (
        <div className="cv2-crm-apply">
          {!confirmOpen ? (
            <button
              type="button"
              className="cv2-btn cv2-btn--primary"
              disabled={busy}
              onClick={() => setConfirmOpen(true)}
            >
              Zastosuj zatwierdzone zmiany w CRM
            </button>
          ) : (
            <div className="cv2-confirm" role="dialog" aria-labelledby="cv2-crm-confirm-title">
              <h4 id="cv2-crm-confirm-title">Podsumowanie przed zapisem</h4>
              {transcriptGroup.length > 0 ? (
                <div>
                  <h5>Potwierdzone rozmową</h5>
                  <ul className="cv2-confirm__list">
                    {transcriptGroup.map((ch) => (
                      <li key={ch.field}>
                        <div className="cv2-confirm__field-line">
                          <strong>{fieldLabel(ch.field)}</strong>:{" "}
                          <span className="cv2-muted">{formatConfirmValue(ch.oldValue, ch.field)}</span>
                          {" →"}
                        </div>
                        <div
                          className={
                            ch.field === "comments"
                              ? "cv2-confirm__value cv2-confirm__value--multiline"
                              : "cv2-confirm__value"
                          }
                        >
                          {formatConfirmValue(ch.proposedValue, ch.field)}
                        </div>
                        <span className="cv2-muted">
                          Źródło: rozmowa
                          {hasEvidenceIndex(ch)
                            ? ` · Dowód: wypowiedź ${evidenceSpeaker(ch)} nr ${evidenceIndex(ch)}`
                            : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {manualGroup.length > 0 ? (
                <div>
                  <h5>Zatwierdzone ręcznie</h5>
                  <ul className="cv2-confirm__list">
                    {manualGroup.map((ch) => (
                      <li key={ch.field}>
                        <div className="cv2-confirm__field-line">
                          <strong>{fieldLabel(ch.field)}</strong>:{" "}
                          <span className="cv2-muted">{formatConfirmValue(ch.oldValue, ch.field)}</span>
                          {" →"}
                        </div>
                        <div
                          className={
                            ch.field === "comments"
                              ? "cv2-confirm__value cv2-confirm__value--multiline"
                              : "cv2-confirm__value"
                          }
                          data-testid={`confirm-value-${ch.field}`}
                        >
                          {formatConfirmValue(ch.proposedValue, ch.field)}
                        </div>
                        <span className="cv2-muted">
                          Źródło: ręczna decyzja operatora · Powód: {ch.manualReason || "—"}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <p>Czy chcesz zapisać te zmiany w CRM?</p>
              <div className="cv2-row">
                <button
                  type="button"
                  className="cv2-btn cv2-btn--primary"
                  disabled={busy}
                  onClick={async () => {
                    setConfirmOpen(false);
                    await onApplyCrm(readyToApply.map((c) => c.field));
                  }}
                >
                  Tak, zapisz
                </button>
                <button type="button" className="cv2-btn cv2-btn--ghost" onClick={() => setConfirmOpen(false)}>
                  Anuluj
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        <p className="cv2-muted">
          {compareMode
            ? "Tryb porównania — zapis CRM niedostępny."
            : readyToApply.length === 0
              ? "Brak zatwierdzonych zmian gotowych do zapisu."
              : unresolvedConflict
                ? "Najpierw rozwiąż konflikty."
                : null}
        </p>
      )}

      <CrmApplyResult result={applyResult || proposal?.lastApplyResult} />
    </div>
  );
}

function hasEvidenceIndex(ch) {
  return Array.isArray(ch.evidence) && ch.evidence.some((e) => e && e.dialogueIndex != null);
}

function formatConfirmValue(value, field) {
  if (isEmptyCrmValue(value)) return "brak";
  return String(crmDisplayValue(field, value));
}

function evidenceIndex(ch) {
  const e = (ch.evidence || []).find((x) => x && x.dialogueIndex != null);
  return e?.dialogueIndex ?? "—";
}

function evidenceSpeaker(ch) {
  const e = (ch.evidence || []).find((x) => x && x.dialogueIndex != null);
  const sp = String(e?.speaker || "klient").toLowerCase();
  return sp === "ja" ? "sprzedawcy" : "klienta";
}

function ConflictInline({ conflicts, onAskResolve, onRejectConflict, busy }) {
  const open = (conflicts || []).filter(
    (c) => !c.resolvedByHuman && c.decision !== "rejected" && !c.dismissed
  );
  if (open.length === 0) return null;
  return (
    <div className="cv2-card">
      <h3>Konflikty do rozwiązania</h3>
      {open.map((c, i) => (
        <div key={i} className="cv2-conflict">
          <strong>{fieldLabel(c.field)}</strong>
          <StatusBadge tone="danger">Wymaga wyboru wartości</StatusBadge>
          <div className="cv2-row">
            {(c.values || []).map((v, j) => {
              const val = typeof v === "object" && v !== null ? v.value ?? JSON.stringify(v) : v;
              return (
                <button
                  key={j}
                  type="button"
                  className="cv2-btn cv2-btn--primary cv2-btn--sm"
                  disabled={busy}
                  onClick={() => onAskResolve(c.field, val)}
                >
                  Rozwiąż ręcznie: {String(val)}
                </button>
              );
            })}
            <button
              type="button"
              className="cv2-btn cv2-btn--ghost cv2-btn--sm"
              disabled={busy || !onRejectConflict}
              onClick={() => onRejectConflict?.(c.field)}
            >
              Odrzuć konflikt
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
