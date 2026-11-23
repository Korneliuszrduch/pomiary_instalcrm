import { useState } from "react";
import { StatusBadge } from "./StatusBadge.jsx";
import { AddContactModal } from "./AddContactModal.jsx";
import {
  analysisStatusLabel,
  crmStatusLabel,
  directionLabel,
  displayName,
  formatDateTime,
  formatDuration,
  outcomeLabel,
  pipelineTone,
  transcriptStatusLabel,
} from "../model/labels.js";
import { groupCallsByClient } from "../model/groupClients.js";
import { clientNeedsAddToCrm } from "../model/leadsNewContact.js";
import {
  leadsReturnHrefFromClient,
  leadsReturnLabelFromClient,
} from "../model/leadsBridge.js";
import { splitSummaryIntoPoints } from "../model/commentsProposal.js";
import { ClientColorBadge } from "./ClientColorCard.jsx";

export function CallList({ calls, focusClient, onSelectClient, loading }) {
  const clients = groupCallsByClient(calls);
  const [addPhone, setAddPhone] = useState(null);

  if (loading && (!calls || calls.length === 0)) {
    return (
      <aside className="cv2-list-panel" aria-busy="true" aria-live="polite">
        <p className="cv2-muted">Ładowanie listy klientów…</p>
      </aside>
    );
  }

  if (!clients.length) {
    return (
      <aside className="cv2-list-panel">
        <p className="cv2-muted">
          {loading
            ? "Ładowanie listy klientów…"
            : "Brak rozmów w wybranym zakresie. Ustaw daty, kliknij Filtruj / Odśwież."}
        </p>
      </aside>
    );
  }

  return (
    <aside className="cv2-list-panel" aria-label="Lista klientów">
      <p className="cv2-list-hint">Kliknij klienta, aby zobaczyć wszystkie jego rozmowy.</p>
      <ul className="cv2-call-cards">
        {clients.map((client) => {
          const active = focusClient?.msisdn === client.msisdn;
          const sample = client.latestCall || {};
          const needsAdd = clientNeedsAddToCrm(client);
          return (
            <li key={client.msisdn}>
              <div className={`cv2-call-card-wrap${active ? " is-selected" : ""}`}>
                <button
                  type="button"
                  className={`cv2-call-card${active ? " is-selected" : ""}`}
                  onClick={() => onSelectClient(client)}
                  aria-pressed={active}
                >
                  <div className="cv2-call-card__name">
                    {displayName({ ...sample, crmName: client.crmName, msisdn: client.msisdn })}
                  </div>
                  <div className="cv2-call-card__phone">{client.msisdn}</div>
                  <div className="cv2-call-card__meta">
                    <span>
                      {client.callCount}{" "}
                      {client.callCount === 1
                        ? "rozmowa"
                        : client.callCount < 5
                          ? "rozmowy"
                          : "rozmów"}
                    </span>
                    <span>ostatnia: {formatDateTime(client.latestTimestamp)}</span>
                  </div>
                  <div className="cv2-call-card__badges">
                    {client.txExcluded ? (
                      <StatusBadge tone="warn">Wykluczony z TX</StatusBadge>
                    ) : null}
                    {needsAdd ? <StatusBadge tone="warn">Brak w CRM</StatusBadge> : null}
                    {client.hasLegacy ? <StatusBadge tone="warn">Stary format</StatusBadge> : null}
                    {client.txExcluded ? null : client.pendingTx > 0 ? (
                      <StatusBadge tone="info">Do transkrypcji: {client.pendingTx}</StatusBadge>
                    ) : (
                      <StatusBadge tone="ok">Transkrypcje gotowe</StatusBadge>
                    )}
                  </div>
                </button>
                {needsAdd ? (
                  <button
                    type="button"
                    className="cv2-btn cv2-btn--primary cv2-btn--sm cv2-call-card__add"
                    onClick={(e) => {
                      e.stopPropagation();
                      setAddPhone(client.msisdn);
                    }}
                  >
                    Dodaj
                  </button>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
      {addPhone ? <AddContactModal msisdn={addPhone} onClose={() => setAddPhone(null)} /> : null}
    </aside>
  );
}

/** Overview: all calls for one client; each row shows its conversation summary. */
export function ClientOverview({
  client,
  calls,
  summariesByRecordingId = {},
  onOpenCall,
  onBack,
  onTranscribeAll,
  onToggleTxExcluded,
  busy,
  busyStage,
  busyRecordingId = null,
  mobileListHidden,
}) {
  const [addOpen, setAddOpen] = useState(false);

  const rows = Array.isArray(calls) ? calls : client?.calls || [];
  const summaryMap =
    summariesByRecordingId && typeof summariesByRecordingId === "object"
      ? summariesByRecordingId
      : {};

  if (!client?.msisdn) {
    return (
      <div className="cv2-details-panel cv2-empty">
        <h2>Wybierz klienta z listy</h2>
        <p>Najpierw zobaczysz wszystkie rozmowy tego numeru, potem wejdziesz w wybraną rozmowę.</p>
      </div>
    );
  }

  const name = displayName({
    crmName: client.crmName,
    msisdn: client.msisdn,
    ...(client.latestCall || {}),
  });
  const pending = rows.filter((c) => !c.hasTranscript && !c.txExcluded).length;
  const txExcluded = !!client.txExcluded;
  const showBulk = !txExcluded && onTranscribeAll && (pending > 0 || client.hasLegacy);
  const needsAdd = clientNeedsAddToCrm(client);
  const leadsHref = leadsReturnHrefFromClient(client);
  const leadsLabel = leadsReturnLabelFromClient(client);

  return (
    <div className={`cv2-details-panel${mobileListHidden ? " is-mobile-active" : ""}`}>
      <div className="cv2-back-row">
        {mobileListHidden ? (
          <button type="button" className="cv2-btn cv2-btn--ghost cv2-back" onClick={onBack}>
            ← Wróć do klientów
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
            <span>{client.msisdn}</span>
            <span>
              {rows.length}{" "}
              {rows.length === 1 ? "rozmowa" : rows.length < 5 ? "rozmowy" : "rozmów"}
            </span>
            {txExcluded ? <span>wykluczony z TX</span> : null}
            {!txExcluded && pending > 0 ? <span>bez TX: {pending}</span> : null}
            {client.hasLegacy ? <span>stary format</span> : null}
            {needsAdd ? <span>brak w CRM</span> : null}
          </p>
          {txExcluded ? (
            <div className="cv2-call-card__badges">
              <StatusBadge tone="warn">Wykluczony z TX</StatusBadge>
            </div>
          ) : null}
        </div>
        <div className="cv2-details-actions">
          {needsAdd ? (
            <button type="button" className="cv2-btn cv2-btn--primary" onClick={() => setAddOpen(true)}>
              Dodaj do CRM
            </button>
          ) : null}
          {onToggleTxExcluded ? (
            <button
              type="button"
              className="cv2-btn cv2-btn--ghost"
              disabled={busy}
              onClick={() => onToggleTxExcluded(!txExcluded)}
            >
              {txExcluded ? "Przywróć do TX" : "Wyklucz z TX"}
            </button>
          ) : null}
          {showBulk ? (
            <button
              type="button"
              className="cv2-btn cv2-btn--primary"
              disabled={busy}
              onClick={onTranscribeAll}
            >
              {busy ? (
                <>
                  <span className="cv2-spinner" aria-hidden="true" />
                  {busyStage || "Przetwarzanie…"}
                </>
              ) : client.hasLegacy ? (
                `Nowa transkrypcja (stary JSON)${pending > 0 ? ` · ${pending}` : ""}`
              ) : (
                `Transkrybuj wszystkie (${pending})`
              )}
            </button>
          ) : null}
        </div>
      </header>

      <p className="cv2-muted" style={{ marginTop: 0 }}>
        Wszystkie rozmowy tego numeru (także poza filtrem dat z listy). Podsumowanie w każdym
        wierszu — kliknij rozmowę, aby otworzyć nagranie, transkrypcję i analizę.
      </p>

      <ul className="cv2-client-calls">
        {rows.map((c) => {
          const rid = c.recordingId || c.latestRecordingId;
          const ridKey = String(rid || "");
          const txLabel = transcriptStatusLabel(c.transcriptStatus, c.hasTranscript);
          const anLabel = analysisStatusLabel(c.analysisStatus, c.hasAnalysis);
          const summaryText = ridKey && summaryMap[ridKey] ? String(summaryMap[ridKey]) : "";
          const points = splitSummaryIntoPoints(summaryText);
            const isBusyRow = busyRecordingId && ridKey === String(busyRecordingId);
            return (
              <li key={`${c.msisdn}-${rid || "x"}`}>
                <button
                  type="button"
                  className={`cv2-client-call${isBusyRow ? " is-busy" : ""}`}
                  onClick={() => onOpenCall(c)}
                >
                <div className="cv2-client-call__main">
                  <strong>{formatDateTime(c.timestamp || c.latestTimestamp)}</strong>
                  <span className="cv2-client-call__duration" title="Czas trwania nagrania">
                    {formatDuration(c.durationSeconds)}
                  </span>
                  <span>{directionLabel(c.direction)}</span>
                </div>
                <div className="cv2-call-card__badges">
                  {c.legacy ? <StatusBadge tone="warn">Stary format</StatusBadge> : null}
                  {c.fromPlay && !c.hasTranscript ? (
                    <StatusBadge tone="info">Do transkrypcji</StatusBadge>
                  ) : null}
                  <StatusBadge
                    tone={pipelineTone("transcript", c.hasTranscript ? "completed" : c.transcriptStatus)}
                  >
                    {txLabel}
                  </StatusBadge>
                  <StatusBadge
                    tone={pipelineTone("analysis", c.hasAnalysis ? "completed" : c.analysisStatus)}
                  >
                    {anLabel}
                  </StatusBadge>
                  <ClientColorBadge color={c.clientColor} />
                  {(c.hasAnalysis ? c.customerPriorityLabels : null)?.length
                    ? c.customerPriorityLabels.map((tag) => (
                        <StatusBadge key={tag} tone="info" title="Co jest ważne dla klienta">
                          {tag}
                        </StatusBadge>
                      ))
                    : null}
                  <StatusBadge tone={c.outcome ? "ok" : "muted"}>{outcomeLabel(c.outcome)}</StatusBadge>
                  <StatusBadge tone={pipelineTone("crm", c.crmStatus)}>
                    {crmStatusLabel(c.crmStatus)}
                  </StatusBadge>
                </div>
                {points.length > 0 ? (
                  <ul className="cv2-client-call__summary" aria-label="Podsumowanie rozmowy">
                    {points.map((point, i) => (
                      <li key={`${ridKey}-${i}`}>{point}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="cv2-client-call__summary-empty">
                    {isBusyRow
                      ? "Trwa transkrypcja i analiza…"
                      : busy &&
                          String(busyStage || "").includes("Ładowanie rozmów") &&
                          !summaryText
                        ? "Ładowanie podsumowania…"
                        : c.hasAnalysis
                          ? "Brak podsumowania w analizie"
                          : "Brak analizy — otwórz rozmowę lub uruchom analizę"}
                  </p>
                )}
              </button>
            </li>
            );
        })}
      </ul>

      {addOpen ? <AddContactModal msisdn={client.msisdn} onClose={() => setAddOpen(false)} /> : null}
    </div>
  );
}
