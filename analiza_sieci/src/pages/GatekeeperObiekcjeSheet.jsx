import { fillGatekeeperObjections } from "./przegladGatekeeperObiekcjeData.js";

export default function GatekeeperObiekcjeSheet({ contact }) {
  const sheet = fillGatekeeperObjections(contact);
  return (
    <details className="cheat-first__obj" open>
      <summary>Obiekcje sekretariatu (tarcze — nie 4U)</summary>
      <p className="cheat-first__obj-rule">{sheet.objectionRule}</p>
      {sheet.objections.map((obj) => (
        <div key={obj.id} className="cheat-first__obj-item">
          <div className="cheat-first__obj-title">{obj.title}</div>
          {obj.hears ? <p className="cheat-first__obj-hears">Słyszysz: {obj.hears}</p> : null}
          {obj.wrong ? <p className="cheat-first__obj-wrong">Nie mów: {obj.wrong}</p> : null}
          {obj.flip ? <p className="cheat-first__obj-flip">{obj.flip}</p> : null}
          {(obj.turns || []).map((turn, i) => (
            <p
              key={`${obj.id}-${i}`}
              className={`cheat-first__turn cheat-first__turn--${turn.who === "ty" ? "ty" : "klient"}`}
            >
              <span className="cheat-first__turn-who">
                {turn.who === "ty" ? "Ty" : "Sekretariat"}
                {turn.note ? ` · ${turn.note}` : ""}
              </span>
              {turn.text}
            </p>
          ))}
        </div>
      ))}
    </details>
  );
}
