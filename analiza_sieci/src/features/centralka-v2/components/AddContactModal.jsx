import { useEffect, useMemo, useState } from "react";
import * as api from "../api/centralkaV2Api.js";
import { fieldLabel } from "../model/labels.js";
import {
  emailsFromCallItem,
  fieldsFromCallItem,
  isValidEmail,
  mergeFieldMaps,
  normalizeMsisdn,
  openLeadsNewContact,
  pickPreferredCallItem,
} from "../model/leadsNewContact.js";

function pushEmail(list, email, source, hint) {
  const e = String(email || "").trim();
  if (!e || !isValidEmail(e)) return list;
  if (list.some((x) => x.email.toLowerCase() === e.toLowerCase())) return list;
  return [...list, { email: e, source, hint }];
}

/**
 * Legacy Centralka parity: pick email → open Leads new contact with analysis/approved prefill.
 * Prefers operator-approved proposal values over raw form_fields JSON.
 */
export function AddContactModal({ msisdn, seedItem = null, fieldOverrides = null, onClose }) {
  const phone = normalizeMsisdn(msisdn) || String(msisdn || "").replace(/\D+/g, "");
  const [meta, setMeta] = useState("Ładowanie…");
  const [mailboxStatus, setMailboxStatus] = useState("");
  const [emails, setEmails] = useState([]);
  const [fields, setFields] = useState({});
  const [loading, setLoading] = useState(true);
  const [aiBusy, setAiBusy] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualEmail, setManualEmail] = useState("");

  const fieldRows = useMemo(
    () =>
      Object.entries(fields || {})
        .filter(([, v]) => v != null && String(v).trim() !== "")
        .map(([k, v]) => ({ key: k, label: fieldLabel(k), value: String(v) })),
    [fields]
  );

  const runAiEmailSearch = async () => {
    setAiBusy(true);
    setMailboxStatus((s) => s || "OpenAI szuka maila w rozmowie…");
    try {
      const res = await api.extractEmailFromTranscript({
        msisdn: phone,
        recordingId: seedItem?.recordingId,
      });
      if (!res.ok) {
        setMailboxStatus(res.error || "Błąd AI przy szukaniu maila");
        return;
      }
      if (!res.email) {
        setMailboxStatus(res.note || "AI nie znalazło e-maila w rozmowie.");
        return;
      }
      setEmails((prev) => pushEmail(prev, res.email, "ai", "z rozmowy (AI)"));
      setFields((prev) => ({ ...prev, email: res.email }));
      setMailboxStatus(`AI znalazło: ${res.email}`);
    } catch (e) {
      setMailboxStatus(e.message || "Błąd AI");
    } finally {
      setAiBusy(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setMeta(`Szukam e-maila i danych dla ${phone}…`);
      setMailboxStatus("Szukam e-maila w skrzynce…");

      const seedFields = seedItem ? fieldsFromCallItem(seedItem) : {};
      const overrideFields =
        fieldOverrides && typeof fieldOverrides === "object" ? fieldOverrides : {};
      let fromTx = seedItem ? emailsFromCallItem(seedItem) : [];
      let mergedFields = mergeFieldMaps(seedFields, overrideFields);

      try {
        const rid = String(seedItem?.recordingId || "").trim();
        let doc;
        try {
          doc = await api.getCall(phone, rid);
        } catch {
          doc = await api.getCall(phone, "");
        }
        if (cancelled) return;
        const items = Array.isArray(doc.data?.items)
          ? doc.data.items
          : doc.data?.item
            ? [doc.data.item]
            : [];

        const preferred = pickPreferredCallItem(items, seedItem);
        const preferredFields = preferred ? fieldsFromCallItem(preferred) : {};
        mergedFields = mergeFieldMaps(preferredFields, seedFields, overrideFields);

        for (const it of items) {
          if (!it || it === preferred) continue;
          const gap = fieldsFromCallItem(it);
          for (const [k, v] of Object.entries(gap)) {
            if (mergedFields[k] == null || String(mergedFields[k]).trim() === "") {
              mergedFields[k] = v;
            }
          }
          for (const e of emailsFromCallItem(it)) {
            if (!fromTx.some((x) => x.email.toLowerCase() === e.email.toLowerCase())) {
              fromTx.push(e);
            }
          }
        }

        for (const e of emailsFromCallItem(preferred || seedItem)) {
          if (!fromTx.some((x) => x.email.toLowerCase() === e.email.toLowerCase())) {
            fromTx.unshift(e);
          }
        }
      } catch {
        // Play-only / no JSON yet — continue with mailbox
      }

      if ((!mergedFields.email || !String(mergedFields.email).trim()) && fromTx[0]?.email) {
        mergedFields = { ...mergedFields, email: fromTx[0].email };
      }
      if (overrideFields.email) {
        mergedFields = { ...mergedFields, email: overrideFields.email };
      }

      let emailList = fromTx.map((e) => ({
        ...e,
        hint:
          e.source === "analysis"
            ? "z analizy / propozycji"
            : e.source === "spoken"
              ? "z rozmowy (małpa/kropka)"
              : e.source === "transcription"
                ? "z transkrypcji"
                : e.hint,
      }));

      if (!cancelled) {
        setFields(mergedFields);
        setEmails(emailList);
        setLoading(false);
        setMeta(
          Object.keys(mergedFields).length > 0
            ? `Gotowe: ${Object.keys(mergedFields).length} pól. Szukam jeszcze e-maila w skrzynce…`
            : "Szukam e-maila w skrzynce…"
        );
      }

      try {
        const box = await api.findEmailsByPhone(phone);
        if (cancelled) return;
        if (!box.ok) {
          setMailboxStatus(box.error || "Brak wyników w skrzynce");
        } else if (!box.emails.length) {
          setMailboxStatus("W skrzynce nie znaleziono e-maila dla tego numeru.");
        } else {
          setMailboxStatus(`Znaleziono ${box.emails.length} e-mail(i) w skrzynce.`);
          setEmails((prev) => {
            let next = [...prev];
            for (const row of box.emails) {
              next = pushEmail(
                next,
                row.email,
                "mailbox",
                row.hits != null ? `${row.hits} traf.` : "skrzynka"
              );
            }
            return next;
          });
          emailList = [...emailList]; // length check below uses fromTx + box
          for (const row of box.emails) {
            if (row.email) emailList.push({ email: row.email });
          }
        }
      } catch (e) {
        if (!cancelled) setMailboxStatus(e.message || "Błąd wyszukiwania maili");
      }

      if (cancelled) return;

      const hasAnyEmail =
        emailList.length > 0 || (mergedFields.email && isValidEmail(mergedFields.email));
      if (!hasAnyEmail) {
        setMailboxStatus((s) => `${s || ""} · Szukam maila w rozmowie (AI)…`.trim());
        try {
          const res = await api.extractEmailFromTranscript({
            msisdn: phone,
            recordingId: seedItem?.recordingId,
          });
          if (!cancelled && res.ok && res.email) {
            setEmails((prev) => pushEmail(prev, res.email, "ai", "z rozmowy (AI)"));
            setFields((prev) => ({ ...prev, email: res.email }));
            setMailboxStatus(`AI znalazło: ${res.email}`);
          } else if (!cancelled) {
            setMailboxStatus(
              (s) =>
                `${String(s || "").replace(/\s*·\s*Szukam maila.*/, "")} · ${
                  res.note || "Brak e-maila w rozmowie/skrzynce — wpisz ręcznie."
                }`.trim()
            );
          }
        } catch (e) {
          if (!cancelled) {
            setMailboxStatus((s) => `${s || ""} · AI: ${e.message || "błąd"}`.trim());
          }
        }
      }

      if (!cancelled) {
        setMeta(
          Object.keys(mergedFields).length > 0
            ? `Gotowe: ${Object.keys(mergedFields).length} pól (Twoje poprawki mają pierwszeństwo). Wybierz e-mail.`
            : "Wybierz e-mail, wpisz ręcznie albo dodaj bez e-maila."
        );
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [phone, seedItem, fieldOverrides]);

  const go = (email) => {
    const fromFields = fields.email && isValidEmail(fields.email) ? String(fields.email).trim() : "";
    const chosen = String(email || "").trim() || fromFields;
    openLeadsNewContact(phone, chosen, { ...fields, ...(chosen ? { email: chosen } : {}) }, {
      newTab: true,
    });
    onClose?.();
  };

  if (!phone) return null;

  return (
    <div
      className="cv2-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="cv2-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cv2-add-contact-title"
      >
        <h2 id="cv2-add-contact-title">Dodaj kontakt do CRM</h2>
        <p className="cv2-muted">
          Numer: <strong>{phone}</strong> — brak subskrybenta w CRM.
        </p>
        <p className="cv2-add-meta" aria-live="polite">
          {meta}
        </p>
        {mailboxStatus ? <p className="cv2-muted">{mailboxStatus}</p> : null}

        {fieldRows.length > 0 ? (
          <div className="cv2-add-fields">
            <h3>Pola do Leadów (możesz poprawić przed otwarciem)</h3>
            <ul>
              {fieldRows.slice(0, 16).map((r) => (
                <li key={r.key}>
                  <label className="cv2-muted" htmlFor={`cv2-add-field-${r.key}`}>
                    {r.label}:
                  </label>{" "}
                  <input
                    id={`cv2-add-field-${r.key}`}
                    className="cv2-inline-input"
                    value={String(fields[r.key] ?? "")}
                    onChange={(ev) =>
                      setFields((prev) => ({ ...prev, [r.key]: ev.target.value }))
                    }
                  />
                </li>
              ))}
            </ul>
            {fieldRows.length > 16 ? (
              <p className="cv2-muted">…i {fieldRows.length - 16} kolejnych</p>
            ) : null}
          </div>
        ) : null}

        <h3>Wybierz e-mail</h3>
        {loading ? <p className="cv2-muted">Szukam…</p> : null}
        {!loading && emails.length === 0 ? (
          <p className="cv2-muted">
            Brak e-maili na liście — użyj AI, wpisu ręcznego lub dodaj bez e-maila
            {fields.email ? ` (w polach jest: ${fields.email})` : ""}.
          </p>
        ) : (
          <ul className="cv2-add-email-list">
            {emails.map((e) => (
              <li key={`${e.source}-${e.email}`}>
                <button
                  type="button"
                  className="cv2-btn cv2-btn--primary cv2-btn--sm"
                  onClick={() => go(e.email)}
                >
                  {e.email}
                </button>
                {e.hint ? <span className="cv2-muted"> {e.hint}</span> : null}
              </li>
            ))}
          </ul>
        )}

        {manualOpen ? (
          <div className="cv2-row" style={{ marginTop: "0.75rem", flexWrap: "wrap" }}>
            <input
              className="cv2-inline-input"
              type="email"
              placeholder="email@domena.pl"
              value={manualEmail}
              onChange={(ev) => setManualEmail(ev.target.value)}
              aria-label="E-mail ręcznie"
            />
            <button
              type="button"
              className="cv2-btn cv2-btn--primary cv2-btn--sm"
              onClick={() => {
                const email = manualEmail.trim();
                if (email && !isValidEmail(email)) {
                  window.alert("Niepoprawny e-mail.");
                  return;
                }
                go(email);
              }}
            >
              Otwórz Lead z tym e-mailem
            </button>
          </div>
        ) : null}

        <div className="cv2-row" style={{ marginTop: "1rem", flexWrap: "wrap" }}>
          <button
            type="button"
            className="cv2-btn cv2-btn--ghost"
            disabled={loading || aiBusy}
            onClick={() => void runAiEmailSearch()}
          >
            {aiBusy ? "Szukam maila w rozmowie…" : "Szukaj maila w rozmowie (AI)"}
          </button>
          <button type="button" className="cv2-btn cv2-btn--primary" onClick={() => go("")}>
            {fields.email && isValidEmail(fields.email)
              ? `Otwórz Lead (e-mail: ${fields.email})`
              : "Dodaj bez e-maila"}
          </button>
          <button
            type="button"
            className="cv2-btn cv2-btn--ghost"
            onClick={() => setManualOpen((v) => !v)}
          >
            Wpisz e-mail ręcznie
          </button>
          <button type="button" className="cv2-btn cv2-btn--ghost" onClick={onClose}>
            Anuluj
          </button>
        </div>
      </div>
    </div>
  );
}
