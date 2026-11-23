import { useEffect, useMemo, useReducer, useRef, useState } from "react";
import {
  CALL_GOAL_LABELS,
  getScenariosForExerciseType,
  getTrainingObjection,
  PHASE_LABELS,
  STEP_LABELS,
  TRAINING_DIFFICULTIES,
  TRAINING_EXERCISE_TYPES,
  TRAINING_MAX_TURNS,
  TRAINING_PERSONAS,
} from "./objectionTrainingData.js";
import {
  ACHIEVEMENT_LABELS,
  buildFinalReport,
  CATEGORY_LABELS,
  isTerminalState,
} from "./evaluation.js";
import { EMPTY_SESSION, canSendSellerMessage, clientSilenceText, isHelloWaitTurn, trainingReducer } from "./trainingReducer.js";
import { postTrainingTurn } from "./trainingApi.js";
import { useSpeechDictation } from "./speechDictation.js";
import "./ObjectionTraining.css";

const OUTCOME_LABEL = {
  won: "Umówiony termin",
  follow_up: "Follow-up",
  lost: "Klient utracony / limit tur",
};

function formatCrmNoteText(note) {
  if (!note || typeof note !== "object") return "";
  const lines = [];
  if (note.needs?.length) lines.push(`Potrzeby: ${note.needs.join("; ")}`);
  if (note.decision_criteria?.length) lines.push(`Kryteria decyzji: ${note.decision_criteria.join("; ")}`);
  if (note.objections?.length) lines.push(`Obiekcje: ${note.objections.join("; ")}`);
  if (note.buying_signals?.length) lines.push(`Sygnały zakupowe: ${note.buying_signals.join("; ")}`);
  if (note.customer_expectations?.length) lines.push(`Oczekiwania klienta: ${note.customer_expectations.join("; ")}`);
  if (note.seller_promises?.length) lines.push(`Obietnice sprzedawcy: ${note.seller_promises.join("; ")}`);
  if (note.status) lines.push(`Status: ${note.status}`);
  if (note.next_action) lines.push(`Następny krok: ${note.next_action}`);
  if (note.follow_up_at) lines.push(`Follow-up: ${note.follow_up_at}`);
  return lines.join("\n");
}

function buildPlayHelp(session, objection) {
  const phase = session.conversationPhase || "opening";
  const step = session.conversationStep || "greeting_and_introduction";
  const hints = objection?.helpHints || {};
  const phaseGoal = hints[phase] || "Kontynuuj zgodnie z celem etapu rozmowy.";

  let questionType = "Pytanie otwarte";
  if (phase === "opening") questionType = "Kontrakt czasu lub źródło kontaktu";
  else if (phase === "development") questionType = "Pytanie pogłębiające (obecna sytuacja / przeszłość / przyszłość)";
  else if (phase === "administration") questionType = "Konkretny następny krok (termin A/B)";

  const missing = [];
  if (!(session.customerNeeds || []).length) missing.push("główna potrzeba klienta");
  if (!(session.decisionCriteria || []).length && phase !== "opening") {
    missing.push("kryteria decyzji");
  }
  if ((session.openItems || []).length) {
    missing.push(...session.openItems.slice(0, 2));
  }

  let nextMove = "Dopytaj, zanim argumentujesz.";
  if (phase === "administration") nextMove = "Zaproponuj konkretny termin lub follow-up z datą.";
  else if (phase === "development") nextMove = "Parafraza + jedno pytanie otwarte.";

  const example =
    objection?.discoveryQuestions?.[0] ||
    objection?.acceptanceChecks?.[0] ||
    objection?.closingQuestions?.[0] ||
    "Rozumiem. Z czego dokładnie wynika Pana obawa?";

  return { phaseGoal, questionType, missing, nextMove, example, phase, step };
}

export default function ObjectionTraining({ onClose, nameFirst = "" }) {
  const scenariosForType = getScenariosForExerciseType("objection_only");
  const [setup, setSetup] = useState({
    exerciseMode: "objection_only",
    objectionId: scenariosForType[0]?.id || "za-drogo",
    persona: TRAINING_PERSONAS[0].id,
    difficulty: "medium",
    role: "seller",
  });
  const [session, dispatch] = useReducer(trainingReducer, EMPTY_SESSION);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [sendError, setSendError] = useState("");
  const [showExample, setShowExample] = useState(false);
  const [copyOk, setCopyOk] = useState(false);
  const { supported: micSupported, listening, transcribing, speechError, toggle: toggleMic, stop: stopMic } =
    useSpeechDictation(setDraft, { disabled: busy });
  const inputLocked = busy || transcribing || listening;
  const logRef = useRef(null);
  const logEndRef = useRef(null);
  const inputRef = useRef(null);

  const active = !!session.sessionId;
  const ended = !!(session.outcome || isTerminalState(session.currentState));
  const objection = getTrainingObjection(session.objectionId || setup.objectionId);
  const asClient = (session.role || setup.role) === "client";
  const scenarioList = useMemo(
    () => getScenariosForExerciseType(setup.exerciseMode),
    [setup.exerciseMode]
  );

  useEffect(() => {
    if (ended && session.sessionId && !session.report) {
      dispatch({ type: "SET_REPORT", report: buildFinalReport(session) });
    }
  }, [ended, session]);

  useEffect(() => {
    const box = logRef.current;
    if (box) {
      box.scrollTop = box.scrollHeight;
    }
    logEndRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [session.messages, busy]);

  useEffect(() => {
    if (!active || ended || inputLocked) {
      return;
    }
    const el = inputRef.current;
    if (el) {
      el.focus();
    }
  }, [active, ended, inputLocked, session.turnNumber]);

  useEffect(() => {
    setShowExample(false);
  }, [session.turnNumber, session.conversationStep]);

  const remaining = Math.max(0, TRAINING_MAX_TURNS - session.turnNumber);

  const historyForApi = useMemo(
    () =>
      (session.messages || []).map((m) => ({
        who: m.who,
        text: m.text,
      })),
    [session.messages]
  );

  const playHelp = useMemo(
    () => (active && !ended ? buildPlayHelp(session, objection) : null),
    [active, ended, session, objection]
  );

  function onExerciseModeChange(mode) {
    const list = getScenariosForExerciseType(mode);
    setSetup((s) => ({
      ...s,
      exerciseMode: mode,
      objectionId: list[0]?.id || s.objectionId,
    }));
  }

  function start() {
    dispatch({ type: "START", payload: setup });
    setDraft("");
    setSendError("");
    setShowExample(false);
    setCopyOk(false);
  }

  async function send() {
    const check = canSendSellerMessage(session, draft);
    if (!check.ok) {
      setSendError(check.reason);
      return;
    }
    stopMic();
    setBusy(true);
    setSendError("");
    const sellerMessage = clientSilenceText(session, draft);
    try {
      const payload = await postTrainingTurn({
        objectionId: session.objectionId,
        persona: session.persona,
        difficulty: session.difficulty,
        role: session.role || "seller",
        currentState: session.currentState,
        turnNumber: session.turnNumber,
        history: historyForApi,
        sellerMessage: asClient ? undefined : sellerMessage,
        clientMessage: asClient ? sellerMessage : undefined,
        nameFirst: String(nameFirst || "").trim() || "Tomaszu",
        scoreSoFar: session.score || {},
        frameworkVersion: "1.0",
        callGoal: session.callGoal,
        contactContext: session.contactContext,
        conversationPhase: session.conversationPhase,
        conversationStep: session.conversationStep,
        completedSteps: session.completedSteps,
        collectedFacts: session.collectedFacts,
        customerNeeds: session.customerNeeds,
        decisionCriteria: session.decisionCriteria,
        buyingSignals: session.buyingSignals,
        customerExpectations: session.customerExpectations,
        sellerPromises: session.sellerPromises,
        openItems: session.openItems,
        availableSlots: session.availableSlots,
      });
      dispatch({ type: "APPLY_TURN", sellerMessage, payload });
      setDraft("");
    } catch (err) {
      setSendError(err?.message || "Nie udało się wysłać tury.");
    } finally {
      setBusy(false);
    }
  }

  function finish() {
    stopMic();
    dispatch({ type: "END", outcome: "follow_up" });
  }

  async function copyCrmNote() {
    const text = formatCrmNoteText(session.report?.crmNote);
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopyOk(true);
      setTimeout(() => setCopyOk(false), 2000);
    } catch {
      setCopyOk(false);
    }
  }

  return (
    <div className="obj-train" role="dialog" aria-modal="true" aria-labelledby="obj-train-title">
      <div className="obj-train__panel">
        <header className="obj-train__head">
          <h2 id="obj-train-title">Trening obiekcji</h2>
          <button type="button" className="obj-train__x" onClick={onClose} aria-label="Zamknij">
            ×
          </button>
        </header>

        {!active ? (
          <div className="obj-train__setup">
            <div className="obj-train__roles" role="group" aria-label="Kto sprzedaje">
              <button
                type="button"
                className={`obj-train__role${setup.role === "seller" ? " is-on" : ""}`}
                onClick={() => setSetup((s) => ({ ...s, role: "seller" }))}
              >
                Ja sprzedaję
              </button>
              <button
                type="button"
                className={`obj-train__role${setup.role === "client" ? " is-on" : ""}`}
                onClick={() => setSetup((s) => ({ ...s, role: "client" }))}
              >
                Ja jestem klientem
              </button>
            </div>
            <label>
              Typ ćwiczenia
              <select
                value={setup.exerciseMode}
                onChange={(e) => onExerciseModeChange(e.target.value)}
              >
                {TRAINING_EXERCISE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            {setup.role === "seller" ? (
              <label>
                Scenariusz
                <select
                  value={setup.objectionId}
                  onChange={(e) => setSetup((s) => ({ ...s, objectionId: e.target.value }))}
                >
                  {scenarioList.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.title}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            <label>
              Persona
              <select
                value={setup.persona}
                onChange={(e) => setSetup((s) => ({ ...s, persona: e.target.value }))}
              >
                {TRAINING_PERSONAS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Poziom
              <select
                value={setup.difficulty}
                onChange={(e) => setSetup((s) => ({ ...s, difficulty: e.target.value }))}
              >
                {TRAINING_DIFFICULTIES.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="obj-train__hint">
              {setup.role === "client"
                ? `Odpowiadasz jako klient — na pytania i kiedy chcesz obiekcję. OpenAI sprzedaje według kodu. Max ${TRAINING_MAX_TURNS} tur. Ocena na końcu albo wcześniej — «Chcę oceny».`
                : setup.exerciseMode === "objection_only"
                  ? `Klient AI nie podpowiada. Max ${TRAINING_MAX_TURNS} tur. Scoring po limicie albo wcześniej, gdy klikniesz «Chcę oceny».`
                  : `Pełna rozmowa według frameworku 3×9. Max ${TRAINING_MAX_TURNS} tur.`}
            </p>
            <button type="button" className="obj-train__primary" onClick={start}>
              Rozpocznij trening
            </button>
          </div>
        ) : null}

        {active && !ended ? (
          <div className="obj-train__play">
            <div className="obj-train__meta">
              <span>
                {asClient ? "Ty = klient" : objection?.title}
                {session.usedFallback ? (
                  <span className="obj-train__badge obj-train__badge--warn">Fallback AI</span>
                ) : null}
              </span>
              <span>
                Tura {session.turnNumber}/{TRAINING_MAX_TURNS} · zostało {remaining}
              </span>
            </div>
            <div className="obj-train__framework">
              <span className="obj-train__phase">
                {PHASE_LABELS[session.conversationPhase] || session.conversationPhase}
                {" · "}
                {STEP_LABELS[session.conversationStep] || session.conversationStep}
              </span>
              <span className="obj-train__goal">
                Cel: {CALL_GOAL_LABELS[session.callGoal] || session.callGoal}
              </span>
            </div>
            {playHelp ? (
              <details className="obj-train__help">
                <summary>Pomoc na tym etapie</summary>
                <p>
                  <strong>Cel etapu:</strong> {playHelp.phaseGoal}
                </p>
                <p>
                  <strong>Typ pytania:</strong> {playHelp.questionType}
                </p>
                {playHelp.missing.length ? (
                  <p>
                    <strong>Brakuje:</strong> {playHelp.missing.join(", ")}
                  </p>
                ) : null}
                <p>
                  <strong>Następny ruch:</strong> {playHelp.nextMove}
                </p>
                <button
                  type="button"
                  className="obj-train__ghost obj-train__example-btn"
                  onClick={() => setShowExample((v) => !v)}
                >
                  {showExample ? "Ukryj przykład" : "Pokaż przykład"}
                </button>
                {showExample ? <p className="obj-train__example">{playHelp.example}</p> : null}
              </details>
            ) : null}
            <div className="obj-train__log" ref={logRef} aria-live="polite">
              {session.messages.map((m) => (
                <p key={m.id} className={`obj-train__bubble obj-train__bubble--${m.who}`}>
                  <span>
                    {m.who === "klient"
                      ? asClient
                        ? "Ty (klient)"
                        : session.exerciseMode === "gatekeeper"
                          ? "Gatekeeper"
                          : "Klient"
                      : asClient
                        ? "Sprzedawca"
                        : "Ty"}
                  </span>
                  {m.text}
                </p>
              ))}
              <div ref={logEndRef} />
            </div>
            <div className="obj-train__compose">
              <textarea
                ref={inputRef}
                className="obj-train__input"
                rows={3}
                value={draft}
                readOnly={inputLocked}
                placeholder={
                  asClient && isHelloWaitTurn(session)
                    ? "Odpowiedz albo wyślij puste = cisza (czy ktoś tam jest?)"
                    : asClient
                      ? "Twoja odpowiedź… albo kliknij mikrofon"
                      : "Twoja odpowiedź… albo kliknij mikrofon (tekst można poprawić przed wysłaniem)"
                }
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter" || e.shiftKey || e.nativeEvent?.isComposing) {
                    return;
                  }
                  e.preventDefault();
                  if (!inputLocked) {
                    send();
                  }
                }}
              />
              <button
                type="button"
                className={`obj-train__mic${listening ? " is-on" : ""}${transcribing ? " is-wait" : ""}`}
                disabled={inputLocked && !listening}
                aria-pressed={listening}
                aria-label={
                  transcribing
                    ? "Rozpoznaję mowę"
                    : listening
                      ? "Zatrzymaj mikrofon"
                      : "Mów z mikrofonu"
                }
                title={
                  !micSupported
                    ? "Przeglądarka nie obsługuje mikrofonu"
                    : transcribing
                      ? "Rozpoznaję mowę…"
                      : listening
                        ? "Zatrzymaj nagrywanie"
                        : "Mów z mikrofonu"
                }
                onClick={() => toggleMic(draft)}
              >
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 14a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V20H9v2h6v-2h-2v-2.08A7 7 0 0 0 19 11h-2z"
                  />
                </svg>
              </button>
            </div>
            {listening ? (
              <p className="obj-train__listening">Nagrywam… kliknij mikrofon, żeby zakończyć.</p>
            ) : null}
            {transcribing ? <p className="obj-train__listening is-wait">Rozpoznaję mowę (Whisper)…</p> : null}
            {speechError ? <p className="obj-train__err">{speechError}</p> : null}
            {sendError ? <p className="obj-train__err">{sendError}</p> : null}
            <div className="obj-train__actions">
              <button type="button" className="obj-train__primary" disabled={inputLocked} onClick={send}>
                {busy
                  ? asClient
                    ? "Czekam na sprzedawcę…"
                    : "Czekam na klienta…"
                  : transcribing
                    ? "Rozpoznaję mowę…"
                    : "Wyślij"}
              </button>
              <button type="button" className="obj-train__ghost" disabled={inputLocked} onClick={finish}>
                Chcę oceny
              </button>
            </div>
          </div>
        ) : null}

        {active && ended && session.report ? (
          <div className="obj-train__report">
            <h3>{asClient ? "Analiza rozmowy sprzedawcy AI" : session.report.analysisTitle || "Raport"}</h3>
            {session.report.usedFallback || session.usedFallback ? (
              <p>
                <span className="obj-train__badge obj-train__badge--warn">Ocena częściowo z fallback AI</span>
              </p>
            ) : null}
            <p>
              <strong>Rezultat:</strong> {OUTCOME_LABEL[session.report.outcome] || session.report.outcome}
            </p>
            {session.report.achievementType && session.report.achievementType !== "none" ? (
              <p>
                <strong>Osiągnięcie:</strong>{" "}
                {ACHIEVEMENT_LABELS[session.report.achievementType] || session.report.achievementType}
              </p>
            ) : null}
            <p>
              <strong>Wynik całej rozmowy:</strong> {session.report.percentage ?? session.report.overallPercent}%
              {" "}({session.report.turnCount} tur, max {session.report.maxPossibleScore || "—"})
            </p>
            {session.report.frameworkScore ? (
              <details className="obj-train__fw-score">
                <summary>Ocena frameworku</summary>
                <ul className="obj-train__cats">
                  {Object.entries(session.report.frameworkScore).map(([k, v]) => (
                    <li key={k}>
                      {k}: {v}
                    </li>
                  ))}
                </ul>
              </details>
            ) : null}
            <ul className="obj-train__cats">
              {Object.entries(session.report.categoryScores || {}).map(([k, v]) => (
                <li key={k}>
                  {CATEGORY_LABELS[k] || k}: {v}
                </li>
              ))}
            </ul>
            {session.report.crmNote ? (
              <>
                <h4>Notatka CRM</h4>
                <pre className="obj-train__crm">{formatCrmNoteText(session.report.crmNote)}</pre>
                <button type="button" className="obj-train__ghost" onClick={copyCrmNote}>
                  {copyOk ? "Skopiowano!" : "Skopiuj notatkę"}
                </button>
              </>
            ) : null}
            <h4>Mocne strony</h4>
            <ul>
              {(session.report.strengths || []).map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <h4>Błędy</h4>
            <ul>
              {(session.report.errors || []).map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <h4>Gdzie dopytać</h4>
            <ul>
              {(session.report.askMoments || []).map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
            <h4>Lepsza wersja</h4>
            <p className="obj-train__example">{session.report.betterExample}</p>
            <h4>Na następny trening</h4>
            <p>{session.report.recommendation}</p>
            <div className="obj-train__actions">
              <button type="button" className="obj-train__primary" onClick={() => dispatch({ type: "RESET" })}>
                Nowe ćwiczenie
              </button>
              <button type="button" className="obj-train__ghost" onClick={onClose}>
                Zamknij
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
