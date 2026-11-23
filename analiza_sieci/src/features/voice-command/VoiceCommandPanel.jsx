import { useEffect, useRef, useState } from "react";
import { sendVoiceCommand } from "./voiceCommandApi.js";
import { executeVoiceActions } from "./executeVoiceActions.js";
import { parseLeadsVoiceCommand } from "./leadsVoiceIntent.js";
import { createVoiceConversation, speakPolish, stopSpeaking } from "./voiceConversation.js";
import "./VoiceCommandPanel.css";

export function VoiceCommandPanel({ context, actionHandlers = {}, defaultOpen = false }) {
  const [open, setOpen] = useState(!!defaultOpen);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [talking, setTalking] = useState(false);
  const [partial, setPartial] = useState("");
  const [status, setStatus] = useState("");
  const [log, setLog] = useState([]);
  const historyRef = useRef([]);
  const contextRef = useRef(context);
  const handlersRef = useRef(actionHandlers);
  const talkRef = useRef(null);
  const logElRef = useRef(null);
  const busyRef = useRef(false);

  contextRef.current = context;
  handlersRef.current = actionHandlers;

  useEffect(() => {
    return () => {
      talkRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    const el = logElRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [log, partial]);

  const pushLog = (role, content, hits = null) => {
    const row = { role, content: String(content || "").trim(), hits: Array.isArray(hits) ? hits : null };
    if (!row.content && !row.hits?.length) return;
    setLog((prev) => [...prev.slice(-24), row]);
    if (role === "user" || role === "assistant") {
      historyRef.current = [...historyRef.current, { role, content: row.content }].slice(-16);
    }
  };

  const openHit = (hit) => {
    const handlers = handlersRef.current || {};
    if (!hit || typeof hit !== "object") return;
    if (typeof handlers.open_lead === "function" && (hit.sid || hit.email || hit.phone)) {
      void handlers.open_lead(hit);
      return;
    }
    if (typeof handlers.open_client === "function" && (hit.msisdn || hit.phone)) {
      void handlers.open_client({ msisdn: hit.msisdn || hit.phone });
    }
  };

  const runTurn = async ({ spoken = "" } = {}) => {
    const cmd = String(spoken || "").trim();
    if (!cmd || busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setStatus("Myślę…");
    pushLog("user", cmd);
    setText("");
    try {
      const handlers = handlersRef.current || {};
      if (
        typeof handlers.apply_leads_filters === "function" ||
        typeof handlers.clear_leads_filters === "function" ||
        typeof handlers.fill_form_field === "function" ||
        typeof handlers.show_today_attention === "function"
      ) {
        const local = parseLeadsVoiceCommand(cmd, {
          selectedInspectionPoint: contextRef.current?.selectedInspectionPoint,
        });
        if (local && local.actions?.length) {
          const first = local.actions[0];
          if (first.type === "show_today_attention" && typeof handlers.show_today_attention === "function") {
            let phpItems = [];
            try {
              const res = await sendVoiceCommand({
                text: cmd,
                context: contextRef.current && typeof contextRef.current === "object" ? contextRef.current : {},
                history: historyRef.current,
              });
              const phpAct = (res.actions || []).find((a) => a && a.type === "show_today_attention");
              phpItems = Array.isArray(phpAct?.items) ? phpAct.items : [];
            } catch {
              phpItems = [];
            }
            const acted = await executeVoiceActions([{ type: "show_today_attention", items: phpItems }], handlers);
            const reply = acted?.message || local.reply || "Zrobione.";
            pushLog("assistant", reply, acted?.hits);
            await speakPolish(reply);
            setStatus(talkRef.current?.active ? "Słucham — mów dalej." : "");
            return;
          }
          const acted = await executeVoiceActions(local.actions, handlers);
          const reply = acted?.message || local.reply || "Zrobione.";
          pushLog("assistant", reply, acted?.hits);
          await speakPolish(reply);
          setStatus(talkRef.current?.active ? "Słucham — mów dalej." : "");
          return;
        }
      }
      const res = await sendVoiceCommand({
        text: cmd,
        context: contextRef.current && typeof contextRef.current === "object" ? contextRef.current : {},
        history: historyRef.current,
      });
      const reply = String(res.reply || "").trim() || "Zrobione.";
      setStatus("Mówię…");
      const acted = await executeVoiceActions(res.actions, handlersRef.current);
      pushLog("assistant", reply, acted?.hits);
      if (acted?.message && acted.message !== reply) {
        pushLog("assistant", acted.message, acted?.hits);
      }
      await speakPolish(acted?.message || reply);
      setStatus(talkRef.current?.active ? "Słucham — mów dalej." : "");
    } catch (e) {
      const msg = e?.message || "Nie udało się wykonać polecenia.";
      pushLog("error", msg);
      setStatus(talkRef.current?.active ? "Słucham — spróbuj jeszcze raz." : "");
    } finally {
      busyRef.current = false;
      setBusy(false);
      if (talkRef.current?.active) talkRef.current.resume();
    }
  };

  const ensureTalker = () => {
    if (talkRef.current) return talkRef.current;
    talkRef.current = createVoiceConversation({
      onPartial: setPartial,
      onStatus: setStatus,
      onError: (msg) => {
        pushLog("error", msg);
        setStatus(msg);
      },
      onUtterance: async (utterance) => {
        await runTurn({ spoken: utterance });
      },
    });
    return talkRef.current;
  };

  const startTalking = () => {
    setOpen(true);
    const talker = ensureTalker();
    if (!talker.supported) {
      setStatus("Brak rozpoznawania mowy w tej przeglądarce. Wpisz w czat (Chrome działa).");
      return;
    }
    talker.start();
    setTalking(true);
    setStatus("Słucham — mów normalnie, jak do człowieka.");
  };

  const stopTalking = () => {
    talkRef.current?.stop();
    setTalking(false);
    setPartial("");
    setStatus("");
  };

  const hidePanel = () => {
    stopTalking();
    setOpen(false);
  };

  if (!open) {
    return (
      <div className="vc-root">
        <button type="button" className="vc-fab" onClick={startTalking}>
          Rozmawiaj
        </button>
      </div>
    );
  }

  return (
    <div className="vc-root">
      <section className="vc-panel" aria-label="Rozmowa z CRM">
        <div className="vc-panel__head">
          <h2>Rozmowa z CRM</h2>
          <button type="button" className="vc-btn vc-btn--ghost" onClick={hidePanel}>
            Schowaj
          </button>
        </div>
        <div className="vc-panel__body">
          <p className="vc-hint">
            Kliknij <strong>Rozmawiaj</strong> i mów. Na Leadach: „znajdź Kowalski”,
            „filtruj etap Spotkanie umówione”, „dodaj cenę 829 zł”. Czat czyta JSON-y rozmów i uwagi.
          </p>
          <div className="vc-quick">
            <button
              type="button"
              className="vc-btn vc-btn--today"
              disabled={busy}
              onClick={() => {
                talkRef.current?.pause();
                void runTurn({ spoken: "ważne na dziś" });
              }}
            >
              Ważne na dziś
            </button>
          </div>
          <div className="vc-talk-row">
            {talking ? (
              <button type="button" className="vc-btn vc-btn--rec" onClick={stopTalking}>
                Zakończ rozmowę
              </button>
            ) : (
              <button type="button" className="vc-btn vc-btn--primary" onClick={startTalking} disabled={busy}>
                Rozmawiaj
              </button>
            )}
            {talking ? <span className="vc-live">● słucham</span> : null}
          </div>
          <ul className="vc-log" ref={logElRef}>
            {log.length === 0 && !partial ? (
              <li className="is-empty">Tu pojawi się rozmowa.</li>
            ) : null}
            {log.map((row, i) => (
              <li
                key={`${row.role}-${i}`}
                className={
                  row.role === "user" ? "is-user" : row.role === "error" ? "is-error" : "is-assistant"
                }
              >
                {row.content}
                {row.hits?.length ? (
                  <ul className="vc-hits">
                    {row.hits.slice(0, 16).map((hit, hi) => (
                      <li key={`${hit.sid || hit.phone || hit.msisdn || hi}`}>
                        <button type="button" className="vc-hit" onClick={() => openHit(hit)}>
                          <strong>{hit.name || hit.phone || hit.msisdn || "Kontakt"}</strong>
                          {hit.city ? <span> · {hit.city}</span> : null}
                          {hit.phone ? <span> · {hit.phone}</span> : null}
                          {!hit.phone && hit.email ? <span> · {hit.email}</span> : null}
                          <em>{(hit.reasons && hit.reasons[0]) || ""}</em>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
            {partial ? <li className="is-partial">{partial}</li> : null}
          </ul>
          <form
            className="vc-row"
            onSubmit={(e) => {
              e.preventDefault();
              const cmd = text.trim();
              if (!cmd) return;
              talkRef.current?.pause();
              void runTurn({ spoken: cmd });
            }}
          >
            <input
              className="vc-input"
              value={text}
              disabled={busy}
              onChange={(e) => setText(e.target.value)}
              placeholder={talking ? "Albo dopisz w czacie…" : "Napisz do asystenta…"}
              aria-label="Wiadomość do asystenta"
            />
            <button type="submit" className="vc-btn vc-btn--primary" disabled={busy || !text.trim()}>
              Wyślij
            </button>
          </form>
          {status ? (
            <p className="vc-status" aria-live="polite">
              {status}
            </p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
