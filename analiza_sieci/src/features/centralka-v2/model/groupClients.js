/**
 * Group flat call rows into client cards (one per MSISDN).
 * @param {array} calls
 * @returns {array} clients sorted by latestTimestamp desc
 */
export function groupCallsByClient(calls) {
  const list = Array.isArray(calls) ? calls : [];
  const by = new Map();

  for (const c of list) {
    if (!c || typeof c !== "object") continue;
    const msisdn = String(c.msisdn || "").trim();
    if (!msisdn) continue;
    const ts = String(c.timestamp || c.latestTimestamp || "");
    let g = by.get(msisdn);
    if (!g) {
      g = {
        msisdn,
        crmName: c.crmName || "",
        crmSid: c.crmSid ?? null,
        crmEmail: c.crmEmail || "",
        calls: [],
        callCount: 0,
        pendingTx: 0,
        hasLegacy: false,
        txExcluded: false,
        latestTimestamp: "",
        latestCall: null,
      };
      by.set(msisdn, g);
    }
    g.calls.push(c);
    g.callCount += 1;
    if (!c.hasTranscript && !c.legacy && !c.txExcluded) g.pendingTx += 1;
    if (c.legacy) g.hasLegacy = true;
    if (c.txExcluded) g.txExcluded = true;
    if (c.crmName) {
      const cur = String(g.crmName || "");
      const next = String(c.crmName);
      // Prefer fuller name (Agnieszka Sionek over Agnieszka) when phone is shared.
      if (!cur || next.length > cur.length) g.crmName = next;
    }
    if (c.crmSid != null && g.crmSid == null) g.crmSid = c.crmSid;
    if (c.crmEmail && !g.crmEmail) g.crmEmail = c.crmEmail;
    if (!g.latestTimestamp || ts > g.latestTimestamp) {
      g.latestTimestamp = ts;
      g.latestCall = c;
    }
  }

  const out = Array.from(by.values());
  for (const g of out) {
    g.calls.sort((a, b) => {
      const ta = String(a.timestamp || a.latestTimestamp || "");
      const tb = String(b.timestamp || b.latestTimestamp || "");
      return tb.localeCompare(ta);
    });
  }
  out.sort((a, b) => String(b.latestTimestamp).localeCompare(String(a.latestTimestamp)));
  return out;
}
