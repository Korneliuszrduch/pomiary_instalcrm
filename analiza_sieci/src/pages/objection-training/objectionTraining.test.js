import { describe, expect, it } from "vitest";
import { PRZEGLAD_OBJECTIONS } from "../przegladObiekcjeData.js";
import {
  TRAINING_OBJECTIONS,
  TRAINING_OBJECTION_IDS,
  TRAINING_MAX_TURNS,
  getTrainingObjection,
} from "./objectionTrainingData.js";
import {
  detectForbiddenClaims,
  detectAcceptanceCheck,
  fallbackTurnPayload,
  isAllowedTransition,
  isEmptySellerMessage,
  sanitizeNextState,
  buildFinalReport,
  buildCrmNote,
  EMPTY_FRAMEWORK_SCORE,
  normalizeFrameworkScore,
} from "./evaluation.js";
import {
  canSendSellerMessage,
  clientSilenceText,
  createSession,
  isHelloWaitTurn,
  SELLER_OPENING,
  SELLER_CLIENT_INTRO,
  trainingReducer,
  mergeUniqueStrings,
  mergeFacts,
} from "./trainingReducer.js";
import {
  classifyClientIntent,
  isChecklistQuestion,
  nextStateForIntent,
  scoreAiSellerTurn,
  conversationTotals,
  sellerReplyIsFarewell,
  unifyEndFromReply,
  extractFollowUpSlot,
  fourUProgress,
  pickClientSellerReply,
  repliesTooSimilar,
  detectFourUStageInReply,
  agreedFollowUpActions,
  followUpConfirmText,
  sessionMessagesForExport,
} from "./clientIntent.js";
import { appendSpokenText, recorderFileName } from "./speechDictation.js";

describe("objection training data", () => {
  it("każda obiekcja treningowa ma unikalne id", () => {
    const ids = TRAINING_OBJECTIONS.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual([...TRAINING_OBJECTION_IDS].sort());
  });

  it("każda obiekcja treningowa i ściągi ma kind", () => {
    for (const o of TRAINING_OBJECTIONS) {
      expect(o.kind).toMatch(/^(opening|key|closing|parameter)$/);
    }
    for (const o of PRZEGLAD_OBJECTIONS) {
      expect(o.id).toBeTruthy();
      expect(o.kind).toMatch(/^(opening|key|closing|parameter)$/);
    }
  });

  it("ściągi z justifyByColor mają 4 języki po 3 linie", () => {
    const withLang = PRZEGLAD_OBJECTIONS.filter((o) => o.justifyByColor);
    expect(withLang.length).toBeGreaterThanOrEqual(4);
    for (const o of withLang) {
      expect(Object.keys(o.justifyByColor).sort()).toEqual(
        ["czerwony", "niebieski", "zielony", "żółty"].sort()
      );
      for (const lines of Object.values(o.justifyByColor)) {
        expect(lines).toHaveLength(3);
        for (const line of lines) expect(String(line).length).toBeGreaterThan(20);
      }
    }
    expect(PRZEGLAD_OBJECTIONS.some((o) => o.id === "konfrontacja")).toBe(true);
    expect(getTrainingObjection("konfrontacja")?.title).toMatch(/walczy/i);
  });

  it("ściąga nadal ma dialogi obiekcji do renderu", () => {
    expect(PRZEGLAD_OBJECTIONS.length).toBeGreaterThanOrEqual(6);
    for (const o of PRZEGLAD_OBJECTIONS) {
      expect(o.title).toBeTruthy();
      expect(Array.isArray(o.turns)).toBe(true);
      expect(o.turns.length).toBeGreaterThan(0);
      expect(o.turns[0].who).toMatch(/^(ty|klient)$/);
      expect(o.turns[0].text).toBeTruthy();
    }
  });
});

describe("training reducer", () => {
  it("nie pozwala przekroczyć limitu tur", () => {
    let state = createSession({ objectionId: "za-drogo" });
    for (let i = 0; i < TRAINING_MAX_TURNS + 3; i += 1) {
      state = trainingReducer(state, {
        type: "APPLY_TURN",
        sellerMessage: "Rozumiem. Z czego dokładnie wynika Pana obawa?",
        payload: fallbackTurnPayload(state.currentState, state.turnNumber + 1, "ok"),
      });
    }
    expect(state.turnNumber).toBe(TRAINING_MAX_TURNS);
    expect(["lost", "follow_up", "won"]).toContain(state.outcome);
    const again = trainingReducer(state, {
      type: "APPLY_TURN",
      sellerMessage: "Jeszcze jedno.",
      payload: fallbackTurnPayload(state.currentState, 9, "x"),
    });
    expect(again.turnNumber).toBe(TRAINING_MAX_TURNS);
  });

  it("rola klient: start od otwarcia sprzedawcy, tura odwraca dymki", () => {
    const state = createSession({ objectionId: "za-drogo", role: "client" });
    expect(state.role).toBe("client");
    expect(state.objectionId).toBe("dowolna");
    expect(state.messages[0].who).toBe("ty");
    expect(state.messages[0].text).toBe(SELLER_CLIENT_INTRO);
    expect(state.messages[0].text).toMatch(/2–3 minuty/);
    expect(state.messages[0].text).not.toMatch(/leada/i);
    expect(SELLER_CLIENT_INTRO).not.toMatch(/leada/i);
    expect(state.turnNumber).toBe(0);
    expect(state.turnLogs).toEqual([]);
    const next = trainingReducer(state, {
      type: "APPLY_TURN",
      sellerMessage: "Za drogo, liczyłem na 400.",
      payload: {
        clientReply: "Dobrze, że Pan o tym mówi. Skąd ta kwota?",
        nextState: "discovery",
        turnScore: { empathy: 2, discovery: 2, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 },
      },
    });
    expect(next.messages[1].who).toBe("klient");
    expect(next.messages[1].text).toMatch(/400/);
    expect(next.messages[2].who).toBe("ty");
    expect(next.messages[2].text).toMatch(/Dobrze/);
    expect(isHelloWaitTurn(state)).toBe(true);
    expect(canSendSellerMessage(state, "").ok).toBe(true);
    expect(clientSilenceText(state, "")).toBe("cisza");
  });

  it("nie można wysłać pustej odpowiedzi", () => {
    const state = createSession({ objectionId: "za-drogo" });
    expect(isEmptySellerMessage("   ")).toBe(true);
    expect(canSendSellerMessage(state, "").ok).toBe(false);
    const next = trainingReducer(state, { type: "APPLY_TURN", sellerMessage: "  ", payload: {} });
    expect(next.turnNumber).toBe(0);
    expect(next.error).toMatch(/pustej/i);
  });

  it("niedozwolone przejście stanu jest odrzucane", () => {
    expect(isAllowedTransition("opening", "won")).toBe(false);
    expect(sanitizeNextState("opening", "won")).toBe("opening");
    expect(isAllowedTransition("acceptance", "won")).toBe(true);
    expect(isAllowedTransition("opening", "objection")).toBe(true);
  });

  it("createSession ustawia domyślne pola frameworku", () => {
    const state = createSession({ objectionId: "za-drogo", exerciseMode: "objection_only" });
    expect(state.conversationPhase).toBe("opening");
    expect(state.conversationStep).toBe("greeting_and_introduction");
    expect(state.callGoal).toBe("objection_only_training");
    expect(state.completedSteps).toEqual([]);
    expect(state.customerNeeds).toEqual([]);
    expect(state.exerciseMode).toBe("objection_only");
  });

  it("full_call: sprzedawca zaczyna od warm FB opening", () => {
    const state = createSession({
      objectionId: "przeglad-pierwszy-kontakt-facebook",
      exerciseMode: "full_call",
    });
    expect(state.callGoal).toBe("book_meeting_or_visit");
    expect(state.messages[0].who).toBe("ty");
    expect(state.messages[0].text).toMatch(/Facebooku/);
  });

  it("APPLY_TURN scala statePatch bez duplikatów", () => {
    let state = createSession({ objectionId: "za-drogo" });
    state = {
      ...state,
      customerNeeds: ["bezpieczeństwo"],
      collectedFacts: { miasto: "Kraków" },
    };
    state = trainingReducer(state, {
      type: "APPLY_TURN",
      sellerMessage: "Rozumiem. Z czego wynika ta obawa?",
      payload: {
        clientReply: "Porównuję z tańszą ofertą.",
        nextState: "discovery",
        statePatch: {
          customerNeeds: ["bezpieczeństwo", "protokół"],
          collectedFacts: { miasto: "Kraków", metraz: "120" },
          openItems: ["cena"],
        },
        turnScore: { empathy: 2, discovery: 1, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 },
      },
    });
    expect(state.customerNeeds).toEqual(["bezpieczeństwo", "protokół"]);
    expect(state.collectedFacts).toEqual({ miasto: "Kraków", metraz: "120" });
    expect(state.openItems).toEqual(["cena"]);
  });

  it("pusty completedSteps z payload nie czyści istniejących", () => {
    let state = createSession({ objectionId: "za-drogo" });
    state = { ...state, completedSteps: ["greeting_and_introduction"] };
    state = trainingReducer(state, {
      type: "APPLY_TURN",
      sellerMessage: "Dziękuję.",
      payload: {
        clientReply: "Słucham.",
        nextState: "discovery",
        completedSteps: [],
        turnScore: { empathy: 1, discovery: 0, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 },
      },
    });
    expect(state.completedSteps).toEqual(["greeting_and_introduction"]);
  });

  it("mergeUniqueStrings i mergeFacts działają", () => {
    expect(mergeUniqueStrings(["a"], ["a", "b"])).toEqual(["a", "b"]);
    expect(mergeFacts({ x: 1 }, { y: 2, x: 3 })).toEqual({ x: 3, y: 2 });
  });

  it("po follow_up/lost nie można wysłać kolejnej wiadomości", () => {
    let state = createSession({ objectionId: "za-drogo", role: "client" });
    state = trainingReducer(state, {
      type: "APPLY_TURN",
      sellerMessage: "Proszę zadzwonić jutro po południu.",
      payload: {
        clientReply: "Dobrze, zadzwonię jutro po południu. Dziękuję za rozmowę.",
        nextState: "follow_up",
        conversationEnded: true,
        outcome: "follow_up",
        turnScore: { empathy: 2, discovery: 0, specificity: 0, acceptanceCheck: 0, closing: 2, naturalness: 2 },
      },
    });
    expect(state.outcome).toBe("follow_up");
    expect(canSendSellerMessage(state, "jeszcze jedno").ok).toBe(false);
    const lost = trainingReducer(createSession({ objectionId: "za-drogo", role: "client" }), {
      type: "APPLY_TURN",
      sellerMessage: "Dziękuję, proszę już nie dzwonić",
      payload: {
        clientReply: "Rozumiem. Już nie dzwonię.",
        nextState: "lost",
        conversationEnded: true,
        outcome: "lost",
        turnScore: { empathy: 2, discovery: 0, specificity: 0, acceptanceCheck: 0, closing: 2, naturalness: 2 },
      },
    });
    expect(lost.outcome).toBe("lost");
    expect(canSendSellerMessage(lost, "ok").ok).toBe(false);
  });
});

describe("evaluation", () => {
  it("błędna / pusta ocena AI uruchamia fallback", () => {
    const fb = fallbackTurnPayload("discovery", 2, "Rozumiem, skąd ta obawa?");
    expect(fb.fallback).toBe(true);
    expect(fb.clientReply).toBeTruthy();
    expect(fb.turnScore.empathy).toBe(0);
  });

  it("wykrywa sprawdzenie 20% także po STT", () => {
    expect(detectAcceptanceCheck("Czy choć w części udało mi się odpowiedzieć?")).toBe(true);
    expect(detectAcceptanceCheck("sprawdzilem chy choc w czesci odpowiedzialem na puytanie")).toBe(true);
    expect(detectAcceptanceCheck("Choć w 20%?")).toBe(true);
    expect(detectAcceptanceCheck("Rozumiem. Z czego to wynika?")).toBe(false);
    const report = buildFinalReport({
      objectionId: "za-drogo",
      outcome: "follow_up",
      messages: [{ who: "ty", text: "Czy choć w części udało mi się odpowiedzieć na to pytanie?" }],
      turnLogs: [{ turnScore: { empathy: 2, discovery: 2, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 } }],
    });
    expect(report.categoryScores.acceptanceCheck).toBeGreaterThanOrEqual(2);
    expect(report.errors.join(" ")).not.toMatch(/Nie sprawdziłeś/i);
    expect(report.strengths.join(" ")).toMatch(/w części/i);
  });

  it("odpowiedź z zakazanym twierdzeniem zostaje oznaczona", () => {
    const hits = detectForbiddenClaims(
      "To najbardziej atrakcyjna oferta, 90 minut, PDF z kanapy, konkurencja pisze opinie."
    );
    expect(hits.length).toBeGreaterThanOrEqual(3);
    expect(hits).toContain("najatrakcyjniejsza");
    expect(hits).toContain("90-minut");
    expect(hits).toContain("pdf-kanapy");
  });

  it("buildCrmNote zwraca strukturę notatki", () => {
    const note = buildCrmNote({
      objectionId: "za-drogo",
      callGoal: "objection_only_training",
      outcome: "follow_up",
      customerNeeds: ["protokół"],
      decisionCriteria: ["cena"],
      openItems: ["termin"],
      sellerPromises: ["oddzwonię jutro po południu"],
    });
    expect(note.needs).toEqual(["protokół"]);
    expect(note.decision_criteria).toEqual(["cena"]);
    expect(note.status).toBe("follow_up");
    expect(note.next_action).toBeTruthy();
  });

  it("betterExample dla nie-mam-czasu bez właśnie dlatego i bez fake godzin", () => {
    const report = buildFinalReport({ objectionId: "nie-mam-czasu", outcome: "follow_up", turnLogs: [] });
    expect(report.betterExample).not.toMatch(/Właśnie dlatego/i);
    expect(report.betterExample).not.toMatch(/10:15|17:40|13:05|14:15/i);
    expect(report.betterExample).toMatch(/przed południem czy po południu/i);
    expect(report.nextBestLine).toBe(report.betterExample);
  });

  it("EMPTY_FRAMEWORK_SCORE ma wszystkie klucze", () => {
    expect(Object.keys(EMPTY_FRAMEWORK_SCORE)).toContain("goalClarity");
    expect(Object.keys(EMPTY_FRAMEWORK_SCORE)).toContain("crmNoteQuality");
  });

  it("raport końcowy powstaje dla won, lost i limitu tur", () => {
    const base = createSession({ objectionId: "za-drogo" });
    const won = buildFinalReport({ ...base, outcome: "won", turnLogs: [{ turnScore: { empathy: 2, discovery: 2, specificity: 1, acceptanceCheck: 2, closing: 2, naturalness: 2 }, detectedSkills: ["empathy"] }] });
    const lost = buildFinalReport({ ...base, outcome: "lost", turnLogs: [] });
    let limitState = base;
    for (let i = 0; i < 8; i += 1) {
      limitState = trainingReducer(limitState, {
        type: "APPLY_TURN",
        sellerMessage: "Rozumiem. Z czego dokładnie wynika Pana obawa?",
        payload: fallbackTurnPayload(limitState.currentState, i + 1, "ok"),
      });
    }
    const limitReport = buildFinalReport(limitState);
    expect(won.outcome).toBe("won");
    expect(won.overallPercent).toBeGreaterThan(0);
    expect(lost.outcome).toBe("lost");
    expect(limitState.turnNumber).toBe(8);
    expect(limitReport.turnCount).toBe(8);
    expect(getTrainingObjection("za-drogo").title).toBe("Za drogo");
  });

  it("pytanie o PV nie daje closing; wynik końcowy to suma tur", () => {
    const pv = scoreAiSellerTurn(
      "Czy jest fotowoltaika — brak, sama instalacja, czy z magazynem energii?",
      "fop_change",
      "boję się zbędnego kosztu"
    );
    expect(pv.closing).toBe(0);
    expect(pv.acceptanceCheck).toBe(0);
    expect(isChecklistQuestion("Czy jest fotowoltaika?")).toBe(true);
    const totals = conversationTotals([
      { empathy: 2, discovery: 2, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 },
      pv,
    ]);
    expect(totals.totalScore.closing).toBe(0);
    expect(totals.maxPossibleScore).toBe(24);
    expect(totals.percentage).not.toBe(Math.round(((pv.empathy + pv.naturalness) / 12) * 100));
    const report = buildFinalReport({
      role: "client",
      outcome: "follow_up",
      turnLogs: [
        { turnScore: { empathy: 2, discovery: 2, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 } },
        { turnScore: pv },
      ],
    });
    expect(report.analysisTitle).toMatch(/sprzedawcy AI/i);
    expect(report.percentage).toBe(totals.percentage);
    expect(report.totalScore.discovery).toBe(2);
  });
});

describe("client intent (Ja jestem klientem)", () => {
  it("wszystko działa zatrzymuje checklistę", () => {
    const k = classifyClientIntent("Na razie wszystko działa.", { state: "discovery" });
    expect(k).toBe("no_need_working");
    expect(nextStateForIntent(k, "discovery")).toBe("objection");
    expect(isChecklistQuestion("Z jakiego miasta Pan jest?")).toBe(true);
  });

  it("zbędny koszt uruchamia uściślenie", () => {
    expect(classifyClientIntent("Obawiam się, że przegląd będzie zbędnym kosztem.")).toBe("price_concern");
    const line = "Rozumiem. Bardziej obawia się Pan wysokości ceny czy braku korzyści?";
    const s = scoreAiSellerTurn(line, "price_concern", "zbędnym kosztem");
    expect(s.empathy).toBeGreaterThan(0);
    expect(s.discovery).toBeGreaterThan(0);
  });

  it("własny elektryk nie jest pytaniem technicznym", () => {
    expect(classifyClientIntent("Mam swojego elektryka.")).toBe("own_electrician");
    expect(nextStateForIntent("own_electrician", "discovery")).toBe("objection");
  });

  it("zgoda na telefon kończy jako follow_up; nowsza godzina zastępuje poprzednią", () => {
    expect(classifyClientIntent("Proszę zadzwonić jutro.")).toBe("follow_up_accepted");
    expect(classifyClientIntent("Jutro po południu.")).toBe("follow_up_accepted");
    expect(classifyClientIntent("Niech Pan zadzwoni po 15.")).toBe("follow_up_accepted");
    expect(nextStateForIntent("follow_up_accepted", "closing")).toBe("follow_up");
    expect(classifyClientIntent("Najlepiej po 15.")).toBe("follow_up_accepted");
  });

  it("definitywna odmowa kończy jako lost", () => {
    expect(classifyClientIntent("Dziękuję, proszę już nie dzwonić")).toBe("hard_refusal");
    expect(nextStateForIntent("hard_refusal", "objection")).toBe("lost");
  });

  it("start: intro sprzedawcy przed klientem, pusta = cisza", () => {
    const state = createSession({ role: "client" });
    expect(state.messages[0].text).toMatch(/znaleźlibyśmy/);
    expect(isHelloWaitTurn(state)).toBe(true);
    expect(clientSilenceText(state, "")).toBe("cisza");
    expect(classifyClientIntent("Tak, mam chwilę.")).toBe("time_accepted");
    expect(classifyClientIntent("Teraz nie mam czasu.")).toBe("no_time");
    expect(classifyClientIntent("O co chodzi?", { state: "opening" })).toBe("what");
  });

  it("pożegnanie wymusza conversationEnded", () => {
    const bye = "Rozumiem, dziękuję za informację. Życzę miłego dnia!";
    expect(sellerReplyIsFarewell(bye)).toBe(true);
    const u = unifyEndFromReply(bye, "soft_refusal");
    expect(u.conversationEnded).toBe(true);
    expect(u.outcome).toBe("lost");
    const openReply = "Mogę wysłać info i oddzwonić w innym terminie — pasuje?";
    const open = unifyEndFromReply(openReply, "soft_refusal");
    expect(open.conversationEnded).toBe(false);
    expect(sellerReplyIsFarewell(openReply)).toBe(false);
  });

  it("punktacja discovery: 2 / 1 / 0", () => {
    expect(
      scoreAiSellerTurn(
        "Czy bardziej chodzi o zaufanie do własnego elektryka, czy o obawę przed podwójnym kosztem?",
        "own_electrician",
        "mam elektryka"
      ).discovery
    ).toBe(2);
    expect(
      scoreAiSellerTurn("A co jest dla Pana najważniejsze przy takim przeglądzie?", "need", "ok").discovery
    ).toBe(1);
    expect(scoreAiSellerTurn("Z jakiego miasta Pan jest?", "fop_city", "działa").discovery).toBe(0);
    expect(scoreAiSellerTurn("Czy jest fotowoltaika?", "fop_change", "koszt").discovery).toBe(0);
    expect(scoreAiSellerTurn("Czy jest fotowoltaika?", "fop_change", "koszt").closing).toBe(0);
  });

  it("suma tur nie jest wynikiem ostatniej tury", () => {
    const t1 = { empathy: 2, discovery: 2, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 };
    const t2 = scoreAiSellerTurn("Czy jest fotowoltaika?", "fop_change", "x");
    const tot = conversationTotals([t1, t2]);
    expect(tot.totalScore.discovery).toBe(2);
    expect(tot.maxPossibleScore).toBe(24);
  });

  it("zmiana terminu: po południu → po 15", () => {
    const ask = "Oczywiście, wyślę informacje. Kiedy mogę oddzwonić — jutro przed południem czy po południu?";
    expect(
      classifyClientIntent("Jutro po południu", { sellerLines: [ask] })
    ).toBe("follow_up_slot");
    expect(nextStateForIntent("follow_up_slot")).toBe("closing");
    expect(unifyEndFromReply("Dobrze, notuję jutro po południu.", "follow_up_slot").conversationEnded).toBe(false);
    expect(classifyClientIntent("Jednak najlepiej po 15.", { sellerLines: [ask] })).toBe("follow_up_accepted");
    expect(extractFollowUpSlot("Jednak najlepiej po 15.", ["Jutro po południu"])).toMatch(/po 15/);
  });

  it("druga identyczna obiekcja nie powtarza clarify", () => {
    const clarify =
      "Rozumiem. Czyli zastanawia się Pan, czy przegląd ma sens, skoro teraz wszystko działa i nie było awarii — dobrze rozumiem?";
    expect(fourUProgress("no_need_working", "Nie wiem, czy przegląd jest potrzebny.", [clarify], ["Wszystko działa."])).toBe(
      "answer"
    );
    const next = pickClientSellerReply("no_need_working", "Nie wiem, czy przegląd jest potrzebny.", [clarify], [
      "Wszystko działa.",
    ]);
    expect(repliesTooSimilar(next, clarify)).toBe(false);
    expect(detectFourUStageInReply(next)).toBe("answer");
  });

  it("po clarify następuje answer, potem acceptance_check", () => {
    const clarify =
      "Rozumiem. Czyli zastanawia się Pan, czy przegląd ma sens, skoro teraz wszystko działa i nie było awarii — dobrze rozumiem?";
    expect(fourUProgress("confirm_clarify", "Tak, właśnie o to mi chodzi.", [clarify], ["Wszystko działa."])).toBe("answer");
    const answer = pickClientSellerReply("confirm_clarify", "Tak, właśnie o to mi chodzi.", [clarify], ["Wszystko działa."]);
    expect(detectFourUStageInReply(answer)).toBe("answer");
    expect(fourUProgress("client_ack", "Rozumiem.", [clarify, answer], ["Wszystko działa.", "Tak"])).toBe("acceptance_check");
  });

  it("discovery: cena vs korzyść = 2; ogólne = 1; metraż = 0", () => {
    expect(
      scoreAiSellerTurn(
        "Czy bardziej martwi się Pan o cenę przeglądu, czy o to, że nie przyniesie on realnych korzyści?",
        "price_concern",
        "Nie chcę płacić dwa razy."
      ).discovery
    ).toBe(2);
    expect(scoreAiSellerTurn("A co jest dla Pana najważniejsze przy takim przeglądzie?", "need", "ok").discovery).toBe(1);
    expect(scoreAiSellerTurn("Ile to metrów kwadratowych?", "fop_size", "ok").discovery).toBe(0);
  });

  it("acceptanceCheck: 2 / 1 / 0; discovery nie daje acceptance", () => {
    expect(
      scoreAiSellerTurn("Czy to wyjaśnia różnicę między przeglądem a naprawą awarii?", "question", "ok").acceptanceCheck
    ).toBe(2);
    expect(scoreAiSellerTurn("Czy to odpowiada na Pana pytanie?", "question", "ok").acceptanceCheck).toBe(1);
    expect(scoreAiSellerTurn("Co jest dla Pana najważniejsze?", "need", "ok").acceptanceCheck).toBe(0);
    expect(
      scoreAiSellerTurn(
        "Czy bardziej martwi się Pan o cenę przeglądu, czy o to, że nie przyniesie on realnych korzyści?",
        "price_concern",
        "koszt"
      ).acceptanceCheck
    ).toBe(0);
  });

  it("sam telefon nie dopina wysyłki informacji", () => {
    const onlyPhone = agreedFollowUpActions("Proszę tylko zadzwonić jutro po 15.", []);
    expect(onlyPhone.sendInformation).toBe(false);
    expect(followUpConfirmText(onlyPhone)).toBe("Dobrze, zadzwonię jutro po 15. Dziękuję za rozmowę.");
    expect(followUpConfirmText(onlyPhone)).not.toMatch(/wyślę informacje/);
    const both = agreedFollowUpActions("Proszę wysłać zakres i zadzwonić jutro po 15.", []);
    expect(both.sendInformation).toBe(true);
    expect(followUpConfirmText(both)).toMatch(/wyślę informacje/);
    expect(followUpConfirmText(both)).toMatch(/zadzwonię jutro po 15/);
  });

  it("finalResult ma earnedScore i percentage", () => {
    const t1 = { empathy: 2, discovery: 2, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 };
    const t2 = { empathy: 1, discovery: 0, specificity: 2, acceptanceCheck: 2, closing: 2, naturalness: 2 };
    const tot = conversationTotals([t1, t2]);
    expect(tot.earnedScore).toBe(15);
    expect(tot.maxPossibleScore).toBe(24);
    expect(tot.percentage).toBe(63);
    expect(conversationTotals([]).percentage).toBe(0);
    expect(conversationTotals([]).maxPossibleScore).toBe(0);
  });

  it("początkowa wiadomość w historii nie jest punktowana", () => {
    const state = createSession({ role: "client" });
    expect(state.messages[0].automatic).toBe(true);
    expect(state.messages[0].scored).toBe(false);
    expect(state.turnLogs).toEqual([]);
    const exportMsgs = sessionMessagesForExport(state);
    expect(exportMsgs[0].automatic).toBe(true);
    expect(exportMsgs[0].scored).toBe(false);
    expect(exportMsgs[0].who).toBe("seller");
  });

  it("script_done nie kończy sesji w reducerze", () => {
    let state = createSession({ role: "client" });
    state = trainingReducer(state, {
      type: "APPLY_TURN",
      sellerMessage: "Tak, mam chwilę.",
      payload: {
        clientReply: "Dziękuję. Co skłoniło Pana do zostawienia kontaktu?",
        nextState: "discovery",
        conversationEnded: false,
        outcome: null,
        turnScore: { empathy: 1, discovery: 1, specificity: 0, acceptanceCheck: 0, closing: 0, naturalness: 2 },
      },
    });
    expect(state.outcome).toBeNull();
    expect(canSendSellerMessage(state, "dalej").ok).toBe(true);
  });
});

describe("normalizeFrameworkScore", () => {
  const weights = { a: 0.5, b: 0.4, c: 0.2 }; // sum 1.1

  it("all max → exactly 100", () => {
    const r = normalizeFrameworkScore({ a: 1, b: 1, c: 1 }, weights);
    expect(r.percent).toBe(100);
    expect(r.normalizedScore).toBe(100);
  });

  it("all zero → 0", () => {
    const r = normalizeFrameworkScore({ a: 0, b: 0, c: 0 }, weights);
    expect(r.percent).toBe(0);
  });

  it("not_applicable excluded from num and den", () => {
    const r = normalizeFrameworkScore(
      { a: 1, b: 0, c: 1 },
      weights,
      { b: "not_applicable" }
    );
    expect(r.skippedNotApplicable).toContain("b");
    expect(r.percent).toBe(100);
  });

  it("weight sum > 1 still caps at 100", () => {
    const r = normalizeFrameworkScore({ a: 1, b: 1, c: 1 }, { a: 2, b: 2, c: 2 });
    expect(r.percent).toBe(100);
  });

  it("empty applicable → 0 without NaN", () => {
    const r = normalizeFrameworkScore({ a: 1 }, { a: 1 }, { a: "not_applicable" });
    expect(r.percent).toBe(0);
    expect(Number.isFinite(r.normalizedScore)).toBe(true);
  });
});

describe("speech dictation", () => {
  it("dokleja wypowiedź ze spacją i zostawia interpunkcję", () => {
    expect(appendSpokenText("", "Rozumiem")).toBe("Rozumiem");
    expect(appendSpokenText("Rozumiem", "z czego to wynika")).toBe("Rozumiem z czego to wynika");
    expect(appendSpokenText("Rozumiem ", ", jasne.")).toBe("Rozumiem, jasne.");
    expect(appendSpokenText("tekst", "   ")).toBe("tekst");
  });

  it("dobiera rozszerzenie pliku nagrania do typu MIME", () => {
    expect(recorderFileName("audio/webm;codecs=opus")).toBe("clip.webm");
    expect(recorderFileName("audio/mp4")).toBe("clip.m4a");
    expect(recorderFileName("audio/ogg;codecs=opus")).toBe("clip.ogg");
  });
});
