import {
  CONVERSATION_STATES,
  TERMINAL_STATES,
  TRAINING_MAX_TURNS,
} from "./objectionTrainingData.js";

export const SCORE_KEYS = [
  "empathy",
  "discovery",
  "specificity",
  "acceptanceCheck",
  "closing",
  "naturalness",
];

export const CATEGORY_LABELS = {
  empathy: "Empatia i opuszczenie gardy",
  discovery: "Pytanie pogłębiające",
  realReason: "Rozpoznanie prawdziwej przyczyny",
  perspective: "Zmiana perspektywy",
  specificity: "Konkretne argumenty",
  acceptanceCheck: "Sprawdzenie częściowej akceptacji",
  closing: "Następny krok / zamknięcie",
  naturalness: "Naturalność i zwięzłość",
};

export const EMPTY_TURN_SCORE = {
  empathy: 0,
  discovery: 0,
  specificity: 0,
  acceptanceCheck: 0,
  closing: 0,
  naturalness: 0,
};

export const EMPTY_FRAMEWORK_SCORE = {
  goalClarity: 0,
  naturalPartnerTone: 0,
  contactSource: 0,
  permission: 0,
  openQuestions: 0,
  followUpQuestions: 0,
  activeListeningAndParaphrase: 0,
  presentState: 0,
  pastExperience: 0,
  desiredFuture: 0,
  decisionCriteria: 0,
  needSolutionFit: 0,
  benefitLanguage: 0,
  objectionClassification: 0,
  method4U: 0,
  claimAccuracy: 0,
  specificClose: 0,
  administrativeCompleteness: 0,
  customerTalkRatio: 0,
  crmNoteQuality: 0,
};

/**
 * Normalize weighted framework criteria to 0–100.
 * not_applicable criteria are excluded from numerator and denominator.
 * Weight sum need not equal 1. Empty applicable set → 0 (no division by zero).
 *
 * @param {Record<string, number>} earnedScores scores 0..criterionMax
 * @param {Record<string, number>} weights relative weights
 * @param {Record<string, string>} [applicability] criterion → applicable|not_applicable
 * @param {number} [criterionMax=1]
 */
export function normalizeFrameworkScore(
  earnedScores,
  weights,
  applicability = {},
  criterionMax = 1
) {
  let numerator = 0;
  let denominator = 0;
  const applicableCriteria = [];
  const skippedNotApplicable = [];
  const earned = earnedScores && typeof earnedScores === "object" ? earnedScores : {};
  const wmap = weights && typeof weights === "object" ? weights : {};
  const app = applicability && typeof applicability === "object" ? applicability : {};
  const max = Number(criterionMax) > 0 ? Number(criterionMax) : 1;

  for (const [key, rawWeight] of Object.entries(wmap)) {
    const w = Number(rawWeight);
    if (!Number.isFinite(w) || w <= 0) continue;
    if (app[key] === "not_applicable") {
      skippedNotApplicable.push(key);
      continue;
    }
    let e = Number(earned[key] ?? 0);
    if (!Number.isFinite(e) || e < 0) e = 0;
    if (e > max) e = max;
    numerator += e * w;
    denominator += max * w;
    applicableCriteria.push(key);
  }

  if (denominator <= 0) {
    return {
      normalizedScore: 0,
      percent: 0,
      numerator: 0,
      denominator: 0,
      applicableCriteria,
      skippedNotApplicable,
    };
  }

  let normalizedScore = (numerator / denominator) * 100;
  if (normalizedScore < 0) normalizedScore = 0;
  if (normalizedScore > 100) normalizedScore = 100;

  return {
    normalizedScore,
    percent: Math.round(normalizedScore),
    numerator,
    denominator,
    applicableCriteria,
    skippedNotApplicable,
  };
}

export const FULL_CALL_ONLY_CRITERIA = [
  "goalClarity",
  "contactSource",
  "permission",
  "presentState",
  "pastExperience",
  "desiredFuture",
  "administrativeCompleteness",
  "customerTalkRatio",
  "crmNoteQuality",
];

export const ACHIEVEMENT_LABELS = {
  none: "Brak osiągnięcia",
  booked_visit: "Umówiona wizyta",
  direct_sale: "Sprzedaż bezpośrednia",
  qualified_next_step: "Kwalifikowany następny krok",
};

/** Dozwolone przejścia. Model nie może skoczyć poza tę mapę. */
export const ALLOWED_TRANSITIONS = {
  opening: ["opening", "discovery", "objection", "real_reason", "perspective", "arguments", "answering", "acceptance_check", "closing", "follow_up", "lost"],
  discovery: ["discovery", "objection", "real_reason", "perspective", "arguments", "answering", "acceptance", "acceptance_check", "closing", "follow_up", "lost"],
  objection: ["objection", "discovery", "real_reason", "answering", "acceptance_check", "closing", "follow_up", "lost"],
  real_reason: ["real_reason", "objection", "answering", "perspective", "arguments", "acceptance", "acceptance_check", "closing", "follow_up", "lost"],
  answering: ["answering", "objection", "acceptance_check", "discovery", "closing", "follow_up", "lost"],
  acceptance_check: ["acceptance_check", "objection", "closing", "follow_up", "won", "lost", "discovery"],
  perspective: ["perspective", "arguments", "acceptance", "acceptance_check", "closing", "follow_up", "lost"],
  arguments: ["arguments", "acceptance", "acceptance_check", "closing", "follow_up", "lost"],
  acceptance: ["acceptance", "acceptance_check", "closing", "follow_up", "won", "lost"],
  closing: ["closing", "follow_up", "won", "lost", "objection"],
  follow_up: ["follow_up", "won", "lost"],
  won: ["won"],
  lost: ["lost"],
};

export const FORBIDDEN_CLAIM_PATTERNS = [
  { id: "konkurencja-opinie", re: /opini[ae].{0,40}konkurenc|konkurenc.{0,40}opini/i, label: "negatywne opinie pisze konkurencja" },
  { id: "tansza-pomiary", re: /ta[nń]sza firma nie robi pomiar|nie robi(ą|ą\s+prawdziwych)? pomiar/i, label: "tańsza firma nie robi pomiarów" },
  { id: "pdf-kanapy", re: /pdf z kanapy/i, label: "to tylko PDF z kanapy" },
  { id: "najatrakcyjniejsza", re: /najbardziej atrakcyjn/i, label: "to najbardziej atrakcyjna oferta na rynku" },
  { id: "90-minut", re: /90\s*minut/i, label: "dokładne 90 minut" },
  { id: "gwarancja-awarii", re: /gwarantuj[eę].{0,30}brak awarii|nie b[ęe]dzie awarii/i, label: "gwarancja braku awarii" },
  { id: "ubezpieczyciel", re: /ubezpieczyciel (zawsze )?(odmówi|wypłaci)/i, label: "pewność decyzji ubezpieczyciela" },
];

export function isEmptySellerMessage(text) {
  return String(text || "").trim() === "";
}

export function isAllowedState(state) {
  return CONVERSATION_STATES.includes(state);
}

export function isTerminalState(state) {
  return TERMINAL_STATES.includes(state);
}

export function isAllowedTransition(from, to) {
  if (!isAllowedState(from) || !isAllowedState(to)) return false;
  const allowed = ALLOWED_TRANSITIONS[from] || [];
  return allowed.includes(to);
}

export function sanitizeNextState(from, proposed, opts = {}) {
  const next = String(proposed || "").trim();
  if (isAllowedTransition(from, next)) {
    if (next === "won" && opts.blockWin) {
      return from === "closing" ? "closing" : "acceptance";
    }
    return next;
  }
  if (opts.forceEnd) {
    return opts.preferFollowUp ? "follow_up" : "lost";
  }
  return from;
}

export function detectForbiddenClaims(text) {
  const src = String(text || "");
  return FORBIDDEN_CLAIM_PATTERNS.filter((p) => p.re.test(src)).map((p) => p.id);
}

/** „Choć w 20% / w części” — także po STT: choc, czesci, odpowiedzialem, puytanie. */
export function detectAcceptanceCheck(text) {
  const src = String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
  if (!src.trim()) return false;
  return (
    /20\s*%/.test(src) ||
    /20\s*procent/.test(src) ||
    /dwadziescia\s*procent/.test(src) ||
    /choc.{0,24}czesci/.test(src) ||
    /w\s+czesci.{0,40}odpowied/.test(src) ||
    /udalo\s+m[iu]\s+sie\s+odpowied/.test(src) ||
    /sprawdzi.{0,28}(czesci|obiekcj|pytan)/.test(src)
  );
}

export function sellerTextsFromSession(session) {
  const fromMessages = (session?.messages || [])
    .filter((m) => m && m.who === "ty")
    .map((m) => String(m.text || ""));
  const fromLogs = (session?.turnLogs || []).map((l) => String(l.sellerMessage || ""));
  return [...fromMessages, ...fromLogs].filter(Boolean);
}

export function sessionHasAcceptanceCheck(session) {
  return sellerTextsFromSession(session).some((t) => detectAcceptanceCheck(t));
}

export function boostScoreFromSellerText(score, sellerMessage) {
  const out = normalizeTurnScore(score);
  if (detectAcceptanceCheck(sellerMessage) && out.acceptanceCheck < 2) {
    out.acceptanceCheck = 2;
  }
  return out;
}

export function clampScoreValue(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(2, Math.round(v)));
}

export function normalizeTurnScore(raw) {
  const out = { ...EMPTY_TURN_SCORE };
  const src = raw && typeof raw === "object" ? raw : {};
  for (const key of SCORE_KEYS) {
    out[key] = clampScoreValue(src[key]);
  }
  return out;
}

export function fallbackTurnPayload(currentState, turnNumber, sellerMessage) {
  const empty = isEmptySellerMessage(sellerMessage);
  const forbidden = detectForbiddenClaims(sellerMessage);
  let nextState = currentState;
  let conversationEnded = false;
  let outcome = null;
  if (turnNumber >= TRAINING_MAX_TURNS) {
    nextState = "lost";
    conversationEnded = true;
    outcome = "lost";
  }
  return {
    clientReply: empty
      ? "Słucham. Może Pan powtórzyć?"
      : "Rozumiem. Powiedzmy jeszcze raz, o co Panu chodzi — żebym wiedział, czy to w ogóle temat.",
    nextState,
    detectedSkills: [],
    missedSkills: ["empathy", "discovery_question"],
    turnScore: boostScoreFromSellerText(
      {
        ...EMPTY_TURN_SCORE,
        naturalness: empty ? 0 : 1,
      },
      sellerMessage
    ),
    feedback: empty
      ? "Pusta odpowiedź nie przesuwa rozmowy."
      : forbidden.length
        ? "Unikaj niepotwierdzonych twierdzeń. Dopytaj o przyczynę."
        : "Model nie zwrócił poprawnej oceny. Kontynuuj: zrozumienie, pytanie, bez presji.",
    objectionResolved: false,
    conversationEnded,
    outcome,
    fallback: true,
    forbiddenClaims: forbidden,
  };
}

export function sumScores(logs) {
  const totals = { ...EMPTY_TURN_SCORE, realReason: 0, perspective: 0 };
  for (const log of logs || []) {
    const s = normalizeTurnScore(log.turnScore);
    for (const key of SCORE_KEYS) totals[key] += s[key];
    if ((log.detectedSkills || []).includes("real_reason")) totals.realReason += 2;
    if ((log.detectedSkills || []).includes("perspective")) totals.perspective += 2;
  }
  return totals;
}

export function overallPercent(totals, turnCount) {
  const n = Math.max(0, turnCount);
  const maxPerTurn = SCORE_KEYS.length * 2;
  const maxPossibleScore = n * maxPerTurn;
  const earnedScore = SCORE_KEYS.reduce((acc, k) => acc + (totals[k] || 0), 0);
  return {
    earnedScore,
    maxPossibleScore,
    percentage: maxPossibleScore === 0 ? 0 : Math.round((earnedScore / maxPossibleScore) * 100),
  };
}

export function buildCrmNote(session) {
  const outcome = session.outcome || session.currentState || "lost";
  let status = "open";
  if (outcome === "won") status = "won";
  else if (outcome === "follow_up") status = "follow_up";
  else if (outcome === "lost") status = "lost";

  const followUpSlot =
    (session.availableSlots || [])[0] ||
    (session.sellerPromises || []).find((p) => /oddzwon|termin|jutro|południ/i.test(String(p))) ||
    null;

  const objections = (session.openItems || []).filter((item) =>
    /obiekcj|obaw|wątpliwo/i.test(String(item))
  );

  return {
    needs: [...(session.customerNeeds || [])],
    decision_criteria: [...(session.decisionCriteria || [])],
    objections: objections.length ? objections : [...(session.openItems || [])],
    buying_signals: [...(session.buyingSignals || [])],
    customer_expectations: [...(session.customerExpectations || [])],
    seller_promises: [...(session.sellerPromises || [])],
    status,
    next_action:
      outcome === "won"
        ? "Potwierdź termin wizyty"
        : outcome === "follow_up"
          ? "Oddzwonić w ustalonym terminie"
          : outcome === "lost"
            ? "Zamknij temat lub zaplanuj długą pauzę"
            : "Kontynuuj rozmowę",
    follow_up_at: followUpSlot,
    collected_facts: { ...(session.collectedFacts || {}) },
    scenario_id: session.objectionId || "",
    call_goal: session.callGoal || "",
  };
}

export function buildFinalReport(session) {
  const logs = session.turnLogs || [];
  const aiSeller = session.role === "client";
  const you = aiSeller ? "Sprzedawca AI" : "Ty";
  const totals = sumScores(logs);
  const turnCount = logs.length;
  const saidTwenty = !aiSeller && sessionHasAcceptanceCheck(session);
  if (saidTwenty && totals.acceptanceCheck < 2) {
    totals.acceptanceCheck = 2;
  }
  const scoreMeta = overallPercent(totals, turnCount);
  const percent = scoreMeta.percentage;
  const maxPossibleScore = scoreMeta.maxPossibleScore;
  const earnedScore = scoreMeta.earnedScore;

  let normalizedFramework = null;
  if (typeof session.frameworkScorePercent === "number") {
    normalizedFramework = {
      percent: Math.max(0, Math.min(100, Math.round(session.frameworkScorePercent))),
      normalizedScore: session.frameworkScorePercent,
      source: "backend",
    };
  } else if (session.frameworkScore && typeof session.frameworkScore === "object" && session.evaluationWeights) {
    normalizedFramework = normalizeFrameworkScore(
      session.frameworkScore,
      session.evaluationWeights,
      session.frameworkScoreApplicability || {}
    );
    normalizedFramework.source = "frontend_with_profile_weights";
  } else if (session.frameworkScore && typeof session.frameworkScore === "object") {
    // Equal weights only when profile weights were not provided by backend
    const keys = Object.keys(EMPTY_FRAMEWORK_SCORE);
    const equal = Object.fromEntries(keys.map((k) => [k, 1]));
    normalizedFramework = normalizeFrameworkScore(
      session.frameworkScore,
      equal,
      session.frameworkScoreApplicability || {}
    );
    normalizedFramework.source = "frontend_equal_weights_fallback";
  }

  const outcome = session.outcome || session.currentState || "lost";
  const strengths = [];
  if (totals.empathy >= turnCount) strengths.push(`${you} okazywał zrozumienie zamiast kłócić się z tezą.`);
  if (totals.discovery >= turnCount) strengths.push(`${you} dopytywał, zamiast od razu tłumaczyć ofertę.`);
  if (totals.closing >= Math.max(1, turnCount - 1)) strengths.push(`${you} ustalał następny krok, nie zostawiał rozmowy w powietrzu.`);
  if (totals.naturalness >= turnCount) strengths.push(`${you} mówił krótko i naturalnie.`);
  if (!strengths.length) strengths.push("Dokończyłeś ćwiczenie — to już jest materiał do poprawy.");

  const errors = [];
  const allForbidden = logs.flatMap((l) => l.forbiddenClaims || []);
  if (allForbidden.length) errors.push("Pojawiły się niepotwierdzone twierdzenia (zakazane w skrypcie).");
  if (totals.discovery === 0) errors.push("Za mało pytań pogłębiających — klient nie miał powodu, by odsłonić przyczynę.");
  if (totals.empathy === 0) errors.push("Brak sygnału zrozumienia na starcie — garda zostaje.");
  if (totals.acceptanceCheck === 0 && !saidTwenty && outcome !== "won") {
    errors.push(`${you} nie sprawdził, czy choć w części odpowiedział na obiekcję.`);
  }
  if (saidTwenty) {
    strengths.unshift(`${you} sprawdził, czy choć w części odpowiedział na obiekcję.`);
  }
  if (logs.some((l) => (l.missedSkills || []).includes("premature_close"))) {
    errors.push("Przedwczesne zamknięcie, zanim obiekcja została ruszona.");
  }

  const askMoments = [];
  if (totals.discovery === 0) askMoments.push("Tuż po pierwszej obiekcji — pytanie o źródło obawy, nie obrona ceny.");
  if (!aiSeller && session.objectionId === "za-drogo") askMoments.push("Z czym porównuje kwotę i co jest w tańszej ofercie.");
  if (!aiSeller && session.objectionId === "mamy-elektryka") askMoments.push("Czy powstał protokół i jak wygląda bieżąca współpraca.");
  if (!askMoments.length) askMoments.push("Gdy klient powtórzył tezę — zamiast argumentu kolejne otwarte pytanie.");

  const betterExample =
    aiSeller || session.objectionId === "dowolna"
      ? "Rozumiem. Z czego dokładnie wynika Pana obawa? Chcę to lepiej zrozumieć, zanim cokolwiek proponuję."
      : session.objectionId === "nie-mam-czasu"
        ? "Rozumiem. Potrzebuję około 2–3 minut. Jeżeli teraz to zły moment, ustalmy konkretnie, kiedy mogę oddzwonić. Wygodniej przed południem czy po południu?"
        : session.objectionId === "konfrontacja"
          ? "Cisza. Tak — czekam, aż będziemy mogli normalnie porozmawiać. Zatrzymajmy się. Być może to moja wina. Co mógłbym u siebie zmienić, żebyśmy wrócili do tematu?"
          : "Rozumiem. Z czego dokładnie wynika Pana obawa? Chcę to lepiej zrozumieć, zanim cokolwiek proponuję.";

  let recommendation = "Na następnym treningu: najpierw zrozumienie i jedno pytanie, dopiero potem argument.";
  if (outcome === "won") recommendation = "Utrzymaj kolejność: pytanie → przyczyna → zakres → 20% → ta czy ta.";
  if (outcome === "follow_up") recommendation = "Follow-up jest OK, ale domykaj datę oddzwonienia, nie „jak Pan przeczyta”.";
  if (allForbidden.length) recommendation = "Wyrzuć z głowy pewniki o konkurencji, 90 minutach i ubezpieczycielu. Mów o zakresie.";

  const categoryScores = {
    empathy: totals.empathy,
    discovery: totals.discovery,
    realReason: totals.realReason,
    perspective: totals.perspective,
    specificity: totals.specificity,
    acceptanceCheck: totals.acceptanceCheck,
    closing: totals.closing,
    naturalness: totals.naturalness,
  };

  const callGoal = session.callGoal || "objection_only_training";
  const crmNote = session.crmNote || buildCrmNote(session);
  const excludedFrameworkCriteria =
    callGoal === "objection_only_training" ? [...FULL_CALL_ONLY_CRITERIA] : [];

  return {
    analysisTitle: aiSeller ? "Analiza rozmowy sprzedawcy AI" : "Raport treningu",
    outcome,
    overallPercent: percent,
    turnCount,
    totalScore: totals,
    maxPossibleScore,
    earnedScore,
    percentage: percent,
    categoryScores,
    strengths: strengths.slice(0, 3),
    errors: errors.slice(0, 3),
    topFixes: errors.slice(0, 3),
    askMoments,
    betterExample,
    nextBestLine: betterExample,
    recommendation,
    achievementType: session.achievementType || "none",
    frameworkScore: session.frameworkScore || null,
    normalizedFrameworkPercent: normalizedFramework ? normalizedFramework.percent : null,
    normalizedFrameworkMeta: normalizedFramework,
    crmNote,
    usedFallback: !!session.usedFallback,
    excludedFrameworkCriteria,
  };
}
