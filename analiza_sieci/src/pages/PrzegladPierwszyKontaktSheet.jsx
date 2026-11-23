import { useState } from "react";
import { fillSampleCallPrzegladPierwszyKontakt } from "./przegladPierwszyKontaktData.js";
import { fillSampleCallPrzegladDrugiTelefon } from "./przegladDrugiTelefonData.js";

function Say({ children, optional }) {
  if (!children) return null;
  return (
    <p className={optional ? "cheat-first__say cheat-first__say--opt" : "cheat-first__say"}>
      <span className="cheat-first__turn-who">TY</span>
      {children}
    </p>
  );
}

function DontSay({ children }) {
  if (!children) return null;
  return (
    <p className="cheat-first__dont">
      <span className="cheat-first__dont-label">NIE MÓW</span>
      {children}
    </p>
  );
}

function Cisza({ label }) {
  return <div className="cheat-first__cisza">{label || "CISZA"}</div>;
}

function colorCssKey(color) {
  const c = String(color || "");
  if (c === "żółty" || c === "zolty") return "zolty";
  if (c === "czerwony" || c === "niebieski" || c === "zielony") return c;
  return "";
}

function normalizeColorId(color) {
  const c = String(color || "");
  if (c === "zolty") return "żółty";
  return c;
}

function JustifyByColor({ justifyByColor, suggestedColor }) {
  const colors = Object.keys(justifyByColor || {});
  const suggested = normalizeColorId(suggestedColor);
  const hasSuggested = colors.includes(suggested);
  const [pickedId, setPickedId] = useState(null);
  if (!colors.length) return null;
  const selectedId =
    pickedId && colors.includes(pickedId) ? pickedId : hasSuggested ? suggested : colors[0];
  const lines = justifyByColor[selectedId] || justifyByColor[colors[0]] || [];

  return (
    <div className="cheat-first__justify">
      <div className="cheat-first__justify-label">
        Po 1 / 2 / 3 — język koloru (fakt → edukacja → przyszłość), nie mix
      </div>
      <div className="cheat-first__color-tabs" role="tablist">
        {colors.map((id) => {
          const css = colorCssKey(id);
          const active = id === selectedId;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`cheat-first__color-tab cheat-first__color-tab--${css}${active ? " is-active" : ""}`}
              onClick={() => setPickedId(id)}
            >
              <span className="cheat-first__color-tab-name">{id}</span>
            </button>
          );
        })}
      </div>
      <div className={`cheat-first__justify-lines cheat-first__color-panel--${colorCssKey(selectedId)}`}>
        {lines.map((line) => (
          <p key={line} className="cheat-first__turn cheat-first__turn--ty">
            <span className="cheat-first__turn-who">Ty</span>
            {line}
          </p>
        ))}
      </div>
    </div>
  );
}

function ColorArguments({ items, suggestedColor }) {
  const suggested = normalizeColorId(suggestedColor);
  const hasSuggested = items.some((item) => item.id === suggested);
  const defaultNeedId = items[0]?.defaultNeedId || "dokumentacja";
  const defaultNeedLabel = items[0]?.defaultNeedLabel || "Dokumentacja";
  const [pickedId, setPickedId] = useState(null);
  const [needId, setNeedId] = useState(defaultNeedId);
  const selectedId =
    pickedId && items.some((item) => item.id === pickedId)
      ? pickedId
      : hasSuggested
        ? suggested
        : items[0]?.id;
  const selected = items.find((item) => item.id === selectedId) || items[0];
  if (!selected) return null;

  const needBlock =
    needId === defaultNeedId
      ? selected
      : selected.ifNeed?.find((n) => n.id === needId) || selected;
  const fakt = needBlock.fakt || selected.fakt;
  const edukacja = needBlock.edukacja || selected.edukacja;
  const close = needBlock.close || selected.close;

  return (
    <div className="cheat-first__colors">
      <div className="cheat-first__colors-label">
        Język koloru — jak mówić (tempo, szczegóły). Odpowiedzi klienta = o czym. Po ofercie jeden argument.
      </div>
      <div className="cheat-first__color-tabs" role="tablist">
        {items.map((item) => {
          const css = colorCssKey(item.id);
          const active = item.id === selected.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              className={`cheat-first__color-tab cheat-first__color-tab--${css}${active ? " is-active" : ""}`}
              onClick={() => setPickedId(item.id)}
            >
              <span className="cheat-first__color-tab-name">{item.id}</span>
              <span className="cheat-first__color-tab-meta">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className={`cheat-first__color-panel cheat-first__color-panel--${colorCssKey(selected.id)}`}>
        {hasSuggested && selected.id === suggested ? (
          <div className="cheat-first__color-detected">z transkrypcji</div>
        ) : null}
        <div className="cheat-first__color-meta">
          Napęd: {selected.naped} · Język: {selected.jezyk}
        </div>
        <p className="cheat-first__color-how">{selected.how}</p>

        <div className="cheat-first__need-tabs">
          <button
            type="button"
            className={`cheat-first__need-tab${needId === defaultNeedId ? " is-active" : ""}`}
            onClick={() => setNeedId(defaultNeedId)}
          >
            {defaultNeedLabel}
          </button>
          {(selected.ifNeed || []).map((need) => (
            <button
              key={need.id}
              type="button"
              className={`cheat-first__need-tab${needId === need.id ? " is-active" : ""}`}
              onClick={() => setNeedId(need.id)}
            >
              {need.label}
            </button>
          ))}
        </div>

        <p>
          <strong>Fakt.</strong> {fakt}
        </p>
        <p>
          <strong>Edukacja.</strong> {edukacja}
        </p>
        <p>
          <strong>{selected.closeLabel}.</strong> {close}
        </p>
      </div>
    </div>
  );
}

export function PrzegladCallSheet({ sheet, suggestedColor }) {
  if (!sheet) return null;
  return (
    <div className="cheat-first" onClick={(e) => e.stopPropagation()}>
      {sheet.goal ? <div className="cheat-first__goal">{sheet.goal}</div> : null}
      <div className="cheat-first__flow">{sheet.flow}</div>
      <p className="cheat-first__note">{sheet.note}</p>
      {sheet.colorRule ? <p className="cheat-first__color-rule">{sheet.colorRule}</p> : null}

      <details className="cheat-first__remember cheat-first__remember--top">
        <summary className="cheat-first__remember-title">
          <span>Pamiętaj (szczegóły)</span>
          <span className="cheat-first__remember-fold" />
        </summary>
        <ul>
          {sheet.remember.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </details>

      {sheet.steps.map((step) => (
        <section key={step.n} className="cheat-first__step">
          <div className="cheat-first__head">
            <span className="cheat-first__n">{step.n}</span>
            <h3 className="cheat-first__title">{step.title}</h3>
          </div>
          {step.hint ? <p className="cheat-first__hint">{step.hint}</p> : null}
          {step.internalNote ? (
            <details className="cheat-first__internal">
              <summary>Notatka wewnętrzna</summary>
              <p>{step.internalNote}</p>
            </details>
          ) : null}
          {(step.say || []).map((line) => (
            <Say key={line} optional={!!step.optionalSay}>
              {line}
            </Say>
          ))}
          {step.ifShort ? (
            <p className="cheat-first__if">
              Krótka odpowiedź: <span>{step.ifShort}</span>
            </p>
          ) : null}
          {(step.forks || []).map((fork) => (
            <div key={fork.when} className="cheat-first__fork">
              <div className="cheat-first__fork-when">
                <span className="cheat-first__turn-who cheat-first__turn-who--klient">KLIENT</span>
                {fork.when}
              </div>
              <Say>{fork.say}</Say>
              <DontSay>{fork.dontSay}</DontSay>
            </div>
          ))}
          {step.motives ? (
            <div className="cheat-first__motives">
              {step.motives.map((m) => (
                <span key={m} className="cheat-first__chip">
                  {m}
                </span>
              ))}
            </div>
          ) : null}
          {step.showArguments
            ? (sheet.arguments || []).map((arg) => (
                <div key={arg.id} className="cheat-first__arg">
                  <div className="cheat-first__arg-label">{arg.label}</div>
                  <p>
                    <strong>Fakt.</strong> {arg.fakt}
                  </p>
                  <p>
                    <strong>Edukacja.</strong> {arg.edukacja}
                  </p>
                  <p>
                    <strong>Korzyść.</strong> {arg.korzysc}
                  </p>
                </div>
              ))
            : null}
          {step.showColorArguments && sheet.colorArguments?.length ? (
            <ColorArguments items={sheet.colorArguments} suggestedColor={suggestedColor} />
          ) : null}
          {step.after ? <p className="cheat-first__after">{step.after}</p> : null}
          {(step.follow || []).map((line) => (
            <p key={line} className="cheat-first__follow">
              {line}
            </p>
          ))}
          {step.cisza ? <Cisza label={step.ciszaLabel || "CISZA"} /> : null}
        </section>
      ))}

      <details className="cheat-first__obj">
        <summary>Obiekcje (rozwijane)</summary>
        <p className="cheat-first__obj-rule">{sheet.objectionRule}</p>
        {sheet.objections.map((obj) => (
          <div key={obj.title} className="cheat-first__obj-item">
            <div className="cheat-first__obj-title">{obj.title}</div>
            {obj.hears ? <p className="cheat-first__obj-hears">Słyszysz: {obj.hears}</p> : null}
            {obj.wrong ? <p className="cheat-first__obj-wrong">Nie mów: {obj.wrong}</p> : null}
            {obj.flip ? <p className="cheat-first__obj-flip">{obj.flip}</p> : null}
            {obj.turns?.length
              ? obj.turns.map((turn, i) => (
                  <div key={`${obj.title}-${i}`}>
                    <p className={`cheat-first__turn cheat-first__turn--${turn.who}`}>
                      <span className="cheat-first__turn-who">
                        {turn.who === "klient" ? "Klient" : "Ty"}
                      </span>
                      {turn.note ? (
                        <span className="cheat-first__turn-note">{turn.note}</span>
                      ) : null}
                      {turn.text}
                    </p>
                    {turn.showJustify && obj.justifyByColor ? (
                      <JustifyByColor
                        justifyByColor={obj.justifyByColor}
                        suggestedColor={suggestedColor}
                      />
                    ) : null}
                  </div>
                ))
              : (
                <>
                  <Say>{obj.say}</Say>
                  {obj.then ? <p className="cheat-first__follow">{obj.then}</p> : null}
                </>
              )}
            {obj.cisza ? <Cisza /> : null}
          </div>
        ))}
      </details>
    </div>
  );
}

export default function PrzegladPierwszyKontaktSheet({ contact, suggestedColor }) {
  return (
    <PrzegladCallSheet
      sheet={fillSampleCallPrzegladPierwszyKontakt(contact)}
      suggestedColor={suggestedColor}
    />
  );
}

export function PrzegladDrugiTelefonSheet({ contact, suggestedColor }) {
  return (
    <PrzegladCallSheet
      sheet={fillSampleCallPrzegladDrugiTelefon(contact)}
      suggestedColor={suggestedColor}
    />
  );
}
