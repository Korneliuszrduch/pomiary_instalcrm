import {
  getScenarioMeta,
  getTrainingObjection,
  OPEN_CLIENT_OBJECTION_ID,
  TRAINING_MAX_TURNS,
} from "./objectionTrainingData.js";
import {
  EMPTY_TURN_SCORE,
  boostScoreFromSellerText,
  detectForbiddenClaims,
  fallbackTurnPayload,
  isAllowedTransition,
  isEmptySellerMessage,
  isTerminalState,
  normalizeTurnScore,
  sanitizeNextState,
} from "./evaluation.js";

export const SELLER_OPENING = "Dzień dobry.";

export const SELLER_CLIENT_INTRO =
  "Korneliusz Rduch z tej strony. Wypełnił Pan formularz pod naszą reklamą na Facebooku. Dzwonię w konkretnym temacie — czy znaleźlibyśmy teraz dla siebie 2–3 minuty na rozmowę?";

export const EMPTY_SESSION = {
  sessionId: "",
  objectionId: "",
  persona: "wlasciciel_firmy",
  difficulty: "medium",
  role: "seller",
  currentState: "opening",
  turnNumber: 0,
  messages: [],
  detectedSkills: [],
  score: { ...EMPTY_TURN_SCORE },
  outcome: null,
  turnLogs: [],
  report: null,
  error: "",
  callGoal: "objection_only_training",
  contactContext: "warm_b2c_inbound_form",
  conversationPhase: "opening",
  conversationStep: "greeting_and_introduction",
  completedSteps: [],
  collectedFacts: {},
  customerNeeds: [],
  decisionCriteria: [],
  buyingSignals: [],
  customerExpectations: [],
  sellerPromises: [],
  openItems: [],
  requiredSteps: [],
  optionalSteps: [],
  achievementType: "none",
  colorHint: { value: null, confidence: 0, evidence: [] },
  frameworkScore: null,
  frameworkScorePercent: null,
  evaluationWeights: null,
  frameworkScoreApplicability: null,
  crmNote: null,
  usedFallback: false,
  exerciseMode: "objection_only",
  availableSlots: [],
};

function uid() {
  return `tr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function mergeUniqueStrings(prev, next) {
  const out = [...(Array.isArray(prev) ? prev : [])];
  for (const item of Array.isArray(next) ? next : []) {
    const s = String(item || "").trim();
    if (!s) continue;
    if (!out.some((x) => String(x) === s)) out.push(s);
  }
  return out;
}

export function mergeFacts(prev, patch) {
  const out = { ...(prev && typeof prev === "object" ? prev : {}) };
  if (!patch || typeof patch !== "object") return out;
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined || v === "") continue;
    out[k] = v;
  }
  return out;
}

function applyStatePatch(session, patch) {
  if (!patch || typeof patch !== "object") return {};
  const updates = {};
  if (patch.collectedFacts) {
    updates.collectedFacts = mergeFacts(session.collectedFacts, patch.collectedFacts);
  }
  if (Array.isArray(patch.customerNeeds)) {
    updates.customerNeeds = mergeUniqueStrings(session.customerNeeds, patch.customerNeeds);
  }
  if (Array.isArray(patch.decisionCriteria)) {
    updates.decisionCriteria = mergeUniqueStrings(session.decisionCriteria, patch.decisionCriteria);
  }
  if (Array.isArray(patch.buyingSignals)) {
    updates.buyingSignals = mergeUniqueStrings(session.buyingSignals, patch.buyingSignals);
  }
  if (Array.isArray(patch.customerExpectations)) {
    updates.customerExpectations = mergeUniqueStrings(session.customerExpectations, patch.customerExpectations);
  }
  if (Array.isArray(patch.sellerPromises)) {
    updates.sellerPromises = mergeUniqueStrings(session.sellerPromises, patch.sellerPromises);
  }
  if (Array.isArray(patch.openItems)) {
    updates.openItems = mergeUniqueStrings(session.openItems, patch.openItems);
  }
  return updates;
}

export function createSession({
  objectionId,
  persona,
  difficulty,
  role,
  exerciseMode,
  callGoal,
  contactContext,
}) {
  const asClient = role === "client";
  const mode = exerciseMode || "objection_only";
  const def = getTrainingObjection(asClient ? OPEN_CLIENT_OBJECTION_ID : objectionId);
  if (!def) {
    return { ...EMPTY_SESSION, error: "Nieznany scenariusz." };
  }
  const meta = getScenarioMeta(asClient ? OPEN_CLIENT_OBJECTION_ID : def.id);
  const resolvedCallGoal = callGoal || meta.callGoal || "objection_only_training";
  const resolvedContactContext = contactContext || meta.contactContext || "warm_b2c_inbound_form";
  const sellerStarts = !asClient && (meta.sellerStarts || mode !== "objection_only");

  let opening;
  let openingWho;
  if (asClient) {
    opening = SELLER_CLIENT_INTRO;
    openingWho = "ty";
  } else if (sellerStarts && def.openingLines?.[0]) {
    opening = def.openingLines[0];
    openingWho = "ty";
  } else {
    opening = def.openingLines[0] || "Nie jestem pewien, czy to dla mnie.";
    openingWho = "klient";
  }

  return {
    ...EMPTY_SESSION,
    sessionId: uid(),
    objectionId: asClient ? OPEN_CLIENT_OBJECTION_ID : def.id,
    persona: persona || "wlasciciel_firmy",
    difficulty: difficulty || "medium",
    role: asClient ? "client" : "seller",
    currentState: "opening",
    turnNumber: 0,
    messages: [
      {
        id: uid(),
        who: openingWho,
        text: opening,
        automatic: asClient || sellerStarts,
        scored: false,
      },
    ],
    score: { ...EMPTY_TURN_SCORE },
    turnLogs: [],
    callGoal: resolvedCallGoal,
    contactContext: resolvedContactContext,
    conversationPhase: "opening",
    conversationStep: "greeting_and_introduction",
    requiredSteps: meta.requiredSteps || [],
    optionalSteps: meta.optionalSteps || [],
    exerciseMode: mode,
  };
}

function normHelloLine(text) {
  return String(text || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isHelloWaitTurn(session) {
  if (session?.role !== "client") return false;
  const last = session.messages?.[session.messages.length - 1];
  if (!last || last.who !== "ty") return false;
  const n = normHelloLine(last.text);
  return (
    n === "dzien dobry" ||
    n === "czy ktos tam jest" ||
    n.includes("znalezlibysmy") ||
    n.includes("konkretnym temacie")
  );
}

export function clientSilenceText(session, text) {
  if (!isEmptySellerMessage(text) || !isHelloWaitTurn(session)) {
    return String(text || "").trim();
  }
  return "cisza";
}

export function canSendSellerMessage(session, text) {
  if (!session?.sessionId) return { ok: false, reason: "Brak sesji." };
  if (isTerminalState(session.currentState) || session.outcome) {
    return { ok: false, reason: "Rozmowa już zakończona." };
  }
  if (session.turnNumber >= TRAINING_MAX_TURNS) {
    return { ok: false, reason: `Limit ${TRAINING_MAX_TURNS} tur.` };
  }
  if (isEmptySellerMessage(text) && !isHelloWaitTurn(session)) {
    return { ok: false, reason: "Nie można wysłać pustej odpowiedzi." };
  }
  return { ok: true };
}

function mergeCompletedSteps(prev, incoming) {
  if (!Array.isArray(incoming) || incoming.length === 0) {
    return prev || [];
  }
  return mergeUniqueStrings(prev, incoming);
}

export function trainingReducer(state, action) {
  switch (action.type) {
    case "RESET":
      return { ...EMPTY_SESSION };
    case "START":
      return createSession(action.payload || {});
    case "SET_ERROR":
      return { ...state, error: String(action.error || "") };
    case "APPLY_TURN": {
      if (isTerminalState(state.currentState) || state.outcome) return state;
      if (state.turnNumber >= TRAINING_MAX_TURNS) return state;
      const sellerText = clientSilenceText(state, action.sellerMessage);
      if (isEmptySellerMessage(sellerText) && !isHelloWaitTurn(state)) {
        return { ...state, error: "Nie można wysłać pustej odpowiedzi." };
      }
      const asClient = state.role === "client";
      const payload = action.payload || fallbackTurnPayload(state.currentState, state.turnNumber + 1, sellerText);
      const nextTurn = state.turnNumber + 1;
      const forceEnd = nextTurn >= TRAINING_MAX_TURNS;
      const aiReply = String(payload.clientReply || "").trim();
      const scoredText = asClient ? aiReply : sellerText;
      const forbidden = detectForbiddenClaims(scoredText);
      const patchUpdates = applyStatePatch(state, payload.statePatch);

      const frameworkUpdates = {};
      if (payload.conversationPhase) frameworkUpdates.conversationPhase = payload.conversationPhase;
      if (payload.conversationStep) frameworkUpdates.conversationStep = payload.conversationStep;
      if (Array.isArray(payload.completedSteps)) {
        frameworkUpdates.completedSteps = mergeCompletedSteps(state.completedSteps, payload.completedSteps);
      }
      if (Array.isArray(payload.requiredSteps)) frameworkUpdates.requiredSteps = payload.requiredSteps;
      if (Array.isArray(payload.optionalSteps)) frameworkUpdates.optionalSteps = payload.optionalSteps;
      if (payload.achievementType) frameworkUpdates.achievementType = payload.achievementType;
      if (payload.colorHint && typeof payload.colorHint === "object") {
        frameworkUpdates.colorHint = payload.colorHint;
      }
      if (payload.frameworkScore && typeof payload.frameworkScore === "object") {
        frameworkUpdates.frameworkScore = payload.frameworkScore;
      }
      if (typeof payload.frameworkScorePercent === "number") {
        frameworkUpdates.frameworkScorePercent = payload.frameworkScorePercent;
      }
      if (payload.evaluationWeights && typeof payload.evaluationWeights === "object") {
        frameworkUpdates.evaluationWeights = payload.evaluationWeights;
      }
      if (payload.frameworkScoreApplicability && typeof payload.frameworkScoreApplicability === "object") {
        frameworkUpdates.frameworkScoreApplicability = payload.frameworkScoreApplicability;
      }
      if (payload.crmNote && typeof payload.crmNote === "object") {
        frameworkUpdates.crmNote = payload.crmNote;
      }
      if (payload.fallback) frameworkUpdates.usedFallback = true;

      if (asClient && payload.conversationEnded && (payload.outcome === "follow_up" || payload.outcome === "lost" || payload.outcome === "won")) {
        const forced = payload.outcome === "follow_up" ? "follow_up" : payload.outcome;
        const turnScore = normalizeTurnScore(payload.turnScore);
        const score = { ...state.score };
        for (const k of Object.keys(turnScore)) {
          score[k] = (score[k] || 0) + turnScore[k];
        }
        const turnLogs = [
          ...(state.turnLogs || []),
          {
            turnNumber: nextTurn,
            sellerMessage: scoredText,
            feedback: payload.feedback || "",
            turnScore,
            detectedSkills: payload.detectedSkills || [],
            missedSkills: payload.missedSkills || [],
            forbiddenClaims: [...new Set([...(payload.forbiddenClaims || []), ...forbidden])],
            fallback: !!payload.fallback,
            totalScore: payload.totalScore || score,
            maxPossibleScore: payload.maxPossibleScore,
            percentage: payload.percentage,
          },
        ];
        return {
          ...state,
          ...patchUpdates,
          ...frameworkUpdates,
          currentState: forced,
          turnNumber: nextTurn,
          messages: [
            ...state.messages,
            { id: uid(), who: "klient", text: sellerText.trim(), automatic: false, scored: false },
            { id: uid(), who: "ty", text: aiReply || "…", automatic: false, scored: true },
          ],
          detectedSkills: [...new Set([...(state.detectedSkills || []), ...(payload.detectedSkills || [])])],
          score,
          outcome: payload.outcome,
          turnLogs,
          error: "",
        };
      }
      const blockWin =
        (payload.turnScore?.closing || 0) < 1 &&
        (payload.turnScore?.acceptanceCheck || 0) < 1 &&
        !payload.objectionResolved;
      let nextState = sanitizeNextState(state.currentState, payload.nextState, {
        forceEnd,
        preferFollowUp: (payload.turnScore?.closing || 0) >= 1,
        blockWin,
      });
      if (!isAllowedTransition(state.currentState, nextState)) {
        nextState = forceEnd ? "lost" : state.currentState;
      }
      let outcome = payload.outcome || null;
      let conversationEnded = !!payload.conversationEnded || forceEnd || isTerminalState(nextState);
      if (nextState === "won") outcome = "won";
      if (nextState === "lost") outcome = "lost";
      if (nextState === "follow_up" && conversationEnded) outcome = "follow_up";
      if (forceEnd && !outcome) {
        nextState = (payload.turnScore?.closing || 0) >= 1 ? "follow_up" : "lost";
        outcome = nextState === "follow_up" ? "follow_up" : "lost";
        conversationEnded = true;
      }
      const turnScore = asClient
        ? normalizeTurnScore(payload.turnScore)
        : boostScoreFromSellerText(payload.turnScore, scoredText);
      const score = { ...state.score };
      for (const k of Object.keys(turnScore)) {
        score[k] = (score[k] || 0) + turnScore[k];
      }
      const detected = [...new Set([...(state.detectedSkills || []), ...(payload.detectedSkills || [])])];
      const turnLogs = [
        ...(state.turnLogs || []),
        {
          turnNumber: nextTurn,
          sellerMessage: scoredText,
          feedback: payload.feedback || "",
          turnScore,
          detectedSkills: payload.detectedSkills || [],
          missedSkills: payload.missedSkills || [],
          forbiddenClaims: [...new Set([...(payload.forbiddenClaims || []), ...forbidden])],
          fallback: !!payload.fallback,
        },
      ];
      const messages = [
        ...state.messages,
        {
          id: uid(),
          who: asClient ? "klient" : "ty",
          text: sellerText.trim(),
          automatic: false,
          scored: !asClient,
        },
        {
          id: uid(),
          who: asClient ? "ty" : "klient",
          text: aiReply || "…",
          automatic: false,
          scored: asClient,
        },
      ];
      return {
        ...state,
        ...patchUpdates,
        ...frameworkUpdates,
        currentState: nextState,
        turnNumber: nextTurn,
        messages,
        detectedSkills: detected,
        score,
        outcome: conversationEnded ? outcome : null,
        turnLogs,
        error: "",
      };
    }
    case "END": {
      if (isTerminalState(state.currentState) && state.outcome) return state;
      const outcome = action.outcome === "won" || action.outcome === "follow_up" || action.outcome === "lost"
        ? action.outcome
        : "lost";
      return {
        ...state,
        currentState: outcome === "follow_up" ? "follow_up" : outcome,
        outcome,
      };
    }
    case "SET_REPORT":
      return { ...state, report: action.report || null };
    default:
      return state;
  }
}
