/** Short tags shown next to „Analiza gotowa”. */

const KNOWN = [
  ["bezpieczeństwo", ["bezpieczenstw", "bezpieczn"]],
  ["cena", ["cena", "ceny", "cenie", "koszt", "tanio", "drogo", "kwot"]],
  ["spokój", ["spokoj"]],
  ["przepisy", ["przepis", "zgodnosc", "zgodnosci"]],
  ["termin", ["termin"]],
  ["szybkość", ["szybko", "szybkosc", "pilne"]],
  ["ubezpieczenie", ["ubezpieczen"]],
  ["pewność", ["pewnosc", "poprawn", "rzeteln"]],
  ["brak problemów", ["przyszlosc", "problemow", "problemow"]],
];

function fold(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/Ł/g, "l");
}

function matchKnown(text) {
  const f = fold(text);
  if (!f.trim()) return "";
  for (const [label, needles] of KNOWN) {
    if (needles.some((n) => f.includes(n))) return label;
  }
  return "";
}

function collectPriorities(analysis) {
  if (!analysis || typeof analysis !== "object") return [];
  if (Array.isArray(analysis.customerNeeds) && analysis.customerNeeds.length) {
    return analysis.customerNeeds;
  }
  if (Array.isArray(analysis.customerPriorities)) return analysis.customerPriorities;
  return [];
}

function fromPriority(p) {
  if (!p || typeof p !== "object") return "";
  const labeled = String(p.label || "").trim();
  if (labeled) {
    return labeled.length > 32 ? labeled.slice(0, 32).trim() : labeled;
  }
  const blob = `${p.summary || ""} ${(Array.isArray(p.evidence) ? p.evidence : []).join(" ")}`;
  return matchKnown(blob);
}

/**
 * @param {object|null} analysis analysis.result
 * @returns {string[]}
 */
export function customerPriorityLabels(analysis) {
  const out = [];
  const seen = new Set();
  for (const p of collectPriorities(analysis)) {
    const tag = fromPriority(p);
    if (!tag) continue;
    const key = fold(tag);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(tag);
    if (out.length >= 3) break;
  }
  return out;
}
