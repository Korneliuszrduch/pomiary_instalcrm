/** Klasyfikacja intencji klienta (tryb Ja=klient) — lustrzane reguły PHP. */

export const FOUR_U_STAGES = ["acknowledge", "clarify", "answer", "acceptance_check", "resolved"];

function normIntent(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function isChecklistQuestion(reply) {
  return /z jakiego miasta|typ budynku|ile metrow|powierzchn|kondygnac|fotowoltaika|uziemien|tn-c|tn-s|tn-c-s|nie strzelal w zakres/i.test(
    normIntent(reply)
  );
}

export function sellerReplyIsFarewell(reply) {
  const n = normIntent(reply);
  const bye = /zycze (milego|dobrego) dnia|do widzenia|juz nie dzwonie|dziekuje za rozmowe/.test(n);
  const next = /wysle|zadzwonie|oddzwoni|notuje/.test(n);
  return bye && !next;
}

export function unifyEndFromReply(reply, kind) {
  if (kind === "follow_up_accepted") {
    return { conversationEnded: true, nextState: "follow_up", outcome: "follow_up" };
  }
  if (kind === "hard_refusal" || kind === "goodbye" || sellerReplyIsFarewell(reply)) {
    return { conversationEnded: true, nextState: "lost", outcome: "lost" };
  }
  if (kind === "follow_up_slot") {
    return { conversationEnded: false, nextState: "closing", outcome: null };
  }
  return { conversationEnded: false, nextState: null, outcome: null };
}

export function extractFollowUpSlot(clientLine, clientLines = []) {
  const cur = normIntent(clientLine);
  const all = normIntent([clientLine, ...clientLines].join(" "));
  const day = /pojutrze/.test(cur + " " + all) ? "pojutrze" : "jutro";
  if (/po 16/.test(cur)) return `${day} po 16`;
  if (/po 15|po pietnast/.test(cur)) return `${day} po 15`;
  if (/po poludniu/.test(cur)) return `${day} po południu`;
  if (/po 15/.test(all)) return `${day} po 15`;
  if (/po poludniu/.test(all)) return `${day} po południu`;
  return day;
}

export function agreedFollowUpActions(clientLine, clientLines = []) {
  const blob = normIntent([...(clientLines || []), clientLine].join(" "));
  const sendInformation = /na mail|mailem|wyslij|wyslac|wyslecie|oferte|zakres i |informacje na mail|wyslac (informacje|zakres|oferte)/.test(
    blob
  );
  const callbackRequested = /zadzwon|oddzwoni|telefon|po 15|po 16|po poludniu|jutro|pojutrze/.test(blob);
  return {
    sendInformation: !!sendInformation,
    callbackRequested: !!callbackRequested,
    callbackSlot: extractFollowUpSlot(clientLine, clientLines),
  };
}

export function followUpConfirmText(actions) {
  const slot = actions?.callbackSlot || "w umówionym terminie";
  if (actions?.sendInformation) {
    return `Dobrze, wyślę informacje i zadzwonię ${slot}. Dziękuję za rozmowę.`;
  }
  return `Dobrze, zadzwonię ${slot}. Dziękuję za rozmowę.`;
}

export function classifyClientIntent(text, { clientLines = [], sellerLines = [] } = {}) {
  const src = normIntent(text);
  if (!src) return "unknown";

  const histC = normIntent([...clientLines, text].join(" "));
  const histS = normIntent(sellerLines.join(" "));
  const followAgreed =
    /zadzwon|oddzwoni|jutro po|telefon jutro|wysle informacje/.test(histS) &&
    /jutro|zadzwon|oddzwoni|po 15|po poludniu|czekam na telefon/.test(histC);

  const hardStop = /nie dzwonic|prosze juz nie|konczymy|odczep sie/.test(src);
  if (hardStop) return followAgreed ? "follow_up_accepted" : "hard_refusal";

  if (/na razie dziekuj|dziekuje,? nie umawiam|konczymy,? dziekuj/.test(src) && /nie umawiam|nie zainteres/.test(src)) {
    return followAgreed ? "follow_up_accepted" : "hard_refusal";
  }

  if (
    /zadzwonic|oddzwonic|niech pan dzwoni|niech pan zadzwoni|niech dzwonia|telefon jutro|jutro po|po 15|po poludniu|czekam jutro na telefon|czekam na telefon|wyslijcie.{0,80}zadzwon|info i telefon/.test(
      src
    )
  ) {
    const askedSlot = /przed poludniem czy po|kiedy moge oddzwonic/.test(histS);
    const coarse = /po poludniu|przed poludniem/.test(src) && !/po 15|po 16/.test(src);
    if (/po 15|po 16|najlepiej po 15/.test(src)) return "follow_up_accepted";
    if (askedSlot && coarse) return "follow_up_slot";
    return "follow_up_accepted";
  }
  if (/najlepiej po 15|po 15$/.test(src)) return "follow_up_accepted";

  if (/mail|wyslac|wyslijcie|oferte|informacje na mail/.test(src) && !/zadzwon|jutro|telefon/.test(src)) {
    return "send_offer";
  }

  if (/^(tak )?rozumiem$|^jasne$|^okej$|^ok$/.test(src)) return "client_ack";
  if (/to wyjasnia sprawe|tak to wyjasnia/.test(src)) return "accept_yes";
  if (/wlasnie o to|dokladnie o to/.test(src)) return "confirm_clarify";

  if (/\bo co chodzi\b|\bw jakiej sprawie\b|\bco to za (telefon|rozmowa)\b/.test(src) && !/przeglad/.test(src)) {
    return "what";
  }
  if (/\?|co dokladnie sprawdz|czym (ten )?przeglad (sie )?rozni|co sprawdzacie/.test(src)) {
    return "question";
  }
  if (/swojego elektryk|mam (swojego )?elektryk|przyjezdza gdy|jak sie zepsuje|jak cos padnie/.test(src)) {
    return "own_electrician";
  }
  if (/za drogo|zbedn(y|ym) koszt|obawiam sie.{0,40}koszt|boje sie.{0,40}(koszt|ze)|nic mi nie da|nie przyniesie|placic dwa razy/.test(src)) {
    return "price_concern";
  }
  if (
    /wszystko dziala|nie bylo (zadnej )?awarii|nie ma awarii|przeglad jest potrzebn|nie wiem czy.{0,40}potrzebn|po co mi to/.test(
      src
    )
  ) {
    return "no_need_working";
  }
  if (/nie (jestem )?zainteresow|nie interesuje/.test(src)) return "soft_refusal";
  if (/nie chce umawiac|nie umawiam wizyty|bez wizyty/.test(src)) {
    return followAgreed ? "follow_up_accepted" : "soft_refusal";
  }
  if (/tak,? (ze )?mam chwile|tak chwile mam|mam chwile/.test(src)) return "time_accepted";
  if (/teraz nie mam czasu|nie mam (teraz )?czasu/.test(src)) return "no_time";
  if (/restauracj|miasto|m2|metrow/.test(src)) return "information_answer";
  return "unknown";
}

export function nextStateForIntent(kind, from = "opening") {
  const map = {
    follow_up_accepted: "follow_up",
    hard_refusal: "lost",
    goodbye: "lost",
    appointment_accepted: "won",
    no_need_working: "objection",
    price_concern: "objection",
    own_electrician: "objection",
    need_to_think: "objection",
    soft_refusal: "objection",
    confirm_clarify: "objection",
    client_ack: "acceptance_check",
    accept_yes: "discovery",
    question: "answering",
    send_offer: "closing",
    follow_up_slot: "closing",
    time_accepted: "discovery",
    greeting: "opening",
    no_time: "opening",
    information_answer: "discovery",
    what: "opening",
    unknown: from,
  };
  return map[kind] || from;
}

export function objectionFamily(kind) {
  const map = {
    no_need_working: "no_need_working",
    price_concern: "price_concern",
    own_electrician: "own_electrician",
    need_to_think: "need_to_think",
    soft_refusal: "soft_refusal",
    question: "question",
  };
  return map[kind] || "";
}

export function detectFourUStageInReply(reply) {
  const n = normIntent(reply);
  const hasQ = /\?/.test(String(reply || ""));
  if (
    /czy to wyjasnia|czy to odpowiada|czy taka odpowiedz|czy w takim ujeciu|rozwiewa te watpliw|odpowiada na pana (pytanie|watpliw)/.test(
      n
    )
  ) {
    return "acceptance_check";
  }
  if (
    hasQ &&
    /dobrze rozumiem|bardziej (chodzi|obawia|martwi)|zaufanie.{0,50}czy|cene.{0,40}czy|korzys/.test(n) &&
    !/wyjasnia roznice|rozwiewa/.test(n)
  ) {
    return "clarify";
  }
  if (
    /awari.{0,50}przeglad|przeglad.{0,50}(awari|napraw)|profilaktyk|stan techniczny|pomiary|protokol|zabezpiecz|roznia sie/.test(
      n
    ) &&
    !/dobrze rozumiem/.test(n)
  ) {
    return "answer";
  }
  if (/rozumiem/.test(n) && hasQ) return "clarify";
  if (/^rozumiem/.test(n)) return "acknowledge";
  return "";
}

function seenFourU(sellerLines) {
  const seen = { acknowledge: false, clarify: false, answer: false, acceptance_check: false };
  for (const line of sellerLines || []) {
    const st = detectFourUStageInReply(line);
    if (st === "clarify") {
      seen.acknowledge = true;
      seen.clarify = true;
    } else if (st === "answer") {
      seen.acknowledge = true;
      seen.clarify = true;
      seen.answer = true;
    } else if (st === "acceptance_check") {
      seen.acknowledge = true;
      seen.clarify = true;
      seen.answer = true;
      seen.acceptance_check = true;
    } else if (st === "acknowledge") {
      seen.acknowledge = true;
    }
  }
  return seen;
}

export function fourUProgress(kind, clientLine, sellerLines = []) {
  if (
    [
      "follow_up_accepted",
      "follow_up_slot",
      "hard_refusal",
      "goodbye",
      "appointment_accepted",
      "send_offer",
      "time_yes",
      "time_accepted",
      "hello_intro",
      "hello_anyone",
    ].includes(kind)
  ) {
    return "";
  }
  const seen = seenFourU(sellerLines);
  const cn = normIntent(clientLine);
  if (/zadzwon|oddzwoni|pojutrze|wyslij/.test(cn) && /jutro|po 15|po 16|po poludniu|telefon/.test(cn)) {
    return "resolved";
  }
  if (kind === "question") {
    const last = sellerLines[sellerLines.length - 1] || "";
    const lastSt = detectFourUStageInReply(last);
    if (lastSt === "answer" && /rozumiem/.test(cn)) return "acceptance_check";
    return "answer";
  }
  if (kind === "client_ack") {
    const last = sellerLines[sellerLines.length - 1] || "";
    const lastSt = detectFourUStageInReply(last);
    if (lastSt === "answer" || (seen.answer && !seen.acceptance_check)) return "acceptance_check";
    if (seen.clarify && !seen.answer) return "answer";
    if (seen.acceptance_check || lastSt === "acceptance_check") return "resolved";
    return "clarify";
  }
  if (kind === "accept_yes") return "resolved";
  if (kind === "confirm_clarify") return seen.clarify ? "answer" : "clarify";

  if (!seen.clarify) return "clarify";
  if (!seen.answer) return "answer";
  if (!seen.acceptance_check) {
    if (kind === "question") return "answer";
    return "acceptance_check";
  }
  return "resolved";
}

export function fourULine(family, stage) {
  if (stage === "clarify") {
    if (family === "no_need_working") {
      return "Rozumiem. Czyli zastanawia się Pan, czy przegląd ma sens, skoro teraz wszystko działa i nie było awarii — dobrze rozumiem?";
    }
    if (family === "own_electrician") {
      return "Rozumiem, że ma Pan kogoś na awarie. Chodzi bardziej o zaufanie do tej osoby, czy o to, żeby nie płacić dwa razy?";
    }
    if (family === "price_concern") {
      return "Rozumiem. Bardziej obawia się Pan wysokości ceny, czy tego, że przegląd nie da realnej korzyści?";
    }
    if (family === "need_to_think") {
      return "Rozumiem. Nad czym konkretnie chciałby się Pan zastanowić — nad potrzebą przeglądu, zakresem czy kosztem?";
    }
    if (family === "soft_refusal") {
      return "Rozumiem, że wizyty teraz nie umawiamy. Mogę wysłać krótkie informacje i oddzwonić w innym terminie — pasuje taki krok?";
    }
  }
  if (stage === "answer") {
    if (family === "no_need_working") {
      return "Awaria i przegląd pełnią różne funkcje. Przegląd pozwala sprawdzić stan instalacji i zabezpieczeń, zanim widoczne problemy wystąpią, a wyniki są dokumentowane w protokole.";
    }
    if (family === "own_electrician") {
      return "Elektryk przy awarii usuwa usterkę, która już wystąpiła. Przegląd to pomiary i protokół stanu instalacji — także tego, czego jeszcze nie widać.";
    }
    if (family === "question") {
      return "Sprawdzamy stan techniczny i bezpieczeństwo instalacji, wykonujemy wymagane pomiary, kontrolujemy zabezpieczenia i dokumentujemy wyniki w protokole.";
    }
    if (family === "price_concern") {
      return "Koszt ma sens, gdy dostaje Pan konkret: pomiary, zabezpieczenia i protokół. To pozwala ocenić instalację, zanim pojawi się awaria.";
    }
    return "Przegląd to pomiary, kontrola zabezpieczeń i protokół stanu — zanim usterka się ujawni, a nie naprawa po awarii.";
  }
  if (stage === "acceptance_check") {
    if (family === "own_electrician" || family === "question" || family === "price_concern") {
      return "Czy to wyjaśnia różnicę między przeglądem a naprawą awarii?";
    }
    return "Czy takie wyjaśnienie odpowiada na Pana wątpliwość?";
  }
  if (stage === "resolved") {
    return "Dobrze. Jeśli Pan chce, możemy ustalić krótki telefon albo termin wizyty — co wygodniejsze?";
  }
  return "";
}

export function repliesTooSimilar(a, b) {
  const na = normIntent(a);
  const nb = normIntent(b);
  if (!na || !nb) return false;
  const strippedA = na.replace(/^rozumiem\s*/, "");
  const strippedB = nb.replace(/^rozumiem\s*/, "");
  if (strippedA.length < 24 && strippedB.length < 24) return false;
  if (na === nb || strippedA === strippedB) return true;
  const shorter = strippedA.length <= strippedB.length ? strippedA : strippedB;
  const longer = strippedA.length <= strippedB.length ? strippedB : strippedA;
  if (longer.includes(shorter) && shorter.length / longer.length >= 0.72) return true;
  const wa = new Set(strippedA.split(" ").filter((w) => w.length > 3));
  const wb = new Set(strippedB.split(" ").filter((w) => w.length > 3));
  if (!wa.size || !wb.size) return false;
  let inter = 0;
  for (const w of wa) if (wb.has(w)) inter += 1;
  const union = new Set([...wa, ...wb]).size;
  return inter / union >= 0.78;
}

export function pickClientSellerReply(kind, clientLine, sellerLines = [], clientLines = []) {
  if (kind === "follow_up_accepted") {
    return followUpConfirmText(agreedFollowUpActions(clientLine, clientLines));
  }
  const stage = fourUProgress(kind, clientLine, sellerLines, clientLines);
  const family =
    objectionFamily(kind) ||
    (sellerLines.some((l) => detectFourUStageInReply(l) === "clarify" && /awarii|dziala/.test(normIntent(l)))
      ? "no_need_working"
      : "no_need_working");
  let line = fourULine(family, stage) || fourULine("no_need_working", stage);
  const last = sellerLines[sellerLines.length - 1] || "";
  if (line && repliesTooSimilar(line, last)) {
    const nextStage = stage === "clarify" ? "answer" : stage === "answer" ? "acceptance_check" : stage;
    line = fourULine(family, nextStage) || line;
  }
  return line || "";
}

export function scoreAiSellerTurn(reply, kind) {
  const n = normIntent(reply);
  const checklist = isChecklistQuestion(reply);
  const hasQ = /\?/.test(reply || "");
  const ackStrong = /rozumiem(,| ze| iz)|czyli /.test(n);
  const ackWeak = /^rozumiem\b/.test(n);
  let empathy = ackStrong ? 2 : ackWeak ? 1 : 0;
  if (checklist) empathy = 0;

  let discovery = 0;
  if (!checklist && hasQ) {
    const cause =
      /zaufanie|placic dwa|dwa razy|bardziej (obawia|martwi|chodzi)|ceny czy|cene.{0,40}czy|braku realnej|nie przyniesie.{0,30}korzys|realn(ych|ej) korzys|wysokosc ceny|kryterium|co musialoby|wartosciow|przyczyn|nad czym konkretnie|zakresem czy kosztem|chodzi o brak potrzeby|o koszt czy o czas/.test(
        n
      );
    const general = /najwazniejsze|sklonilo|zostawienia kontaktu|co z tego jest|na czym najbardziej/.test(n);
    const acceptish = /czy to wyjasnia|czy to odpowiada|czy taka odpowiedz|rozwiewa/.test(n);
    if (cause && !acceptish) discovery = 2;
    else if (general && !acceptish) discovery = 1;
  }

  let spec = 0;
  if (!checklist && /protokol|pomiar|zabezpiecz/.test(n)) {
    spec = /stan techniczny|wymagane pomiary|dokumentuj/.test(n) ? 2 : 1;
  }

  let acceptanceCheck = 0;
  if (!checklist && hasQ && discovery === 0) {
    if (/wyjasnia roznice|roznice miedzy przeglad|w takim ujeciu|rozwiewa te watpliw/.test(n)) {
      acceptanceCheck = 2;
    } else if (/czy to odpowiada|czy to wyjasnia|czy taka odpowiedz/.test(n)) {
      acceptanceCheck = 1;
    }
  }

  const closeStep = !checklist && /wysle informacje|zadzwonie|oddzwoni|notuje|termin|wpisuje/.test(n);
  const terminalWin = ["follow_up_accepted", "appointment_accepted"].includes(kind);
  const terminalLost = ["hard_refusal", "goodbye"].includes(kind) || sellerReplyIsFarewell(reply);
  return {
    empathy: terminalLost || terminalWin ? Math.max(empathy, 1) : empathy,
    discovery: terminalLost ? 0 : discovery,
    specificity: spec,
    acceptanceCheck: terminalLost ? 0 : acceptanceCheck,
    closing: terminalWin || closeStep ? 2 : 0,
    naturalness: checklist ? 0 : 2,
  };
}

export function conversationTotals(turnScores) {
  const keys = ["empathy", "discovery", "specificity", "acceptanceCheck", "closing", "naturalness"];
  const totalScore = Object.fromEntries(keys.map((k) => [k, 0]));
  for (const s of turnScores || []) {
    for (const k of keys) totalScore[k] += Number(s[k] || 0);
  }
  const n = (turnScores || []).length;
  const maxPossibleScore = n * keys.length * 2;
  const earnedScore = keys.reduce((a, k) => a + totalScore[k], 0);
  return {
    totalScore,
    maxPossibleScore,
    earnedScore,
    percentage: maxPossibleScore === 0 ? 0 : Math.round((earnedScore / maxPossibleScore) * 100),
  };
}

export function sessionMessagesForExport(session) {
  return (session?.messages || []).map((m, i) => ({
    sequence: i + 1,
    who: m.who === "ty" ? "seller" : "client",
    text: m.text,
    automatic: i === 0 && session?.role === "client" && m.who === "ty",
    scored: !(i === 0 && session?.role === "client" && m.who === "ty"),
  }));
}
