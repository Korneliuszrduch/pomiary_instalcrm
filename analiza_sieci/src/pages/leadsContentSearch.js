export function normalizeSearchText(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function splitSearchTokens(query) {
  return normalizeSearchText(query)
    .split(/[\s,;/\-]+/)
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);
}

function levenshtein(a, b) {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  const row = new Array(n + 1);
  for (let j = 0; j <= n; j += 1) row[j] = j;
  for (let i = 1; i <= m; i += 1) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= n; j += 1) {
      const cur = row[j];
      row[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, row[j], row[j - 1]);
      prev = cur;
    }
  }
  return row[n];
}

function maxEditDistance(token) {
  if (token.length <= 4) return 1;
  if (token.length <= 8) return 2;
  return 3;
}

export function tokenMatchesText(token, text) {
  const t = normalizeSearchText(token);
  const hay = normalizeSearchText(text);
  if (!t) return true;
  if (!hay) return false;
  if (hay.includes(t)) return true;
  if (t.length >= 4 && hay.includes(t.slice(0, 4))) return true;
  if (t.length >= 5 && hay.includes(t.slice(0, -1))) return true;
  if (t.length >= 6 && hay.includes(t.slice(0, -2))) return true;
  const words = hay.split(/[\s,;/\-._@]+/).filter(Boolean);
  const maxDist = maxEditDistance(t);
  return words.some((word) => {
    if (word.length < 3) return false;
    if (Math.abs(word.length - t.length) > maxDist) return false;
    return levenshtein(word, t) <= maxDist;
  });
}

export function contactMatchesSearch(contact, query) {
  const tokens = splitSearchTokens(query);
  if (!tokens.length) return true;
  const blob = [
    contact.name_first,
    contact.name_last,
    `${contact.name_first || ""} ${contact.name_last || ""}`,
    `${contact.name_last || ""} ${contact.name_first || ""}`,
    contact.email,
    contact.phone,
    contact.field_value_18,
    contact.field_value_52,
    contact.field_value_112,
    contact.field_value_115,
    contact.field_value_116,
    contact.field_value_171,
    contact.field_value_234,
    contact.field_value_339,
    contact.field_value_354,
  ]
    .filter(Boolean)
    .join(" ");
  return tokens.every((token) => tokenMatchesText(token, blob));
}
