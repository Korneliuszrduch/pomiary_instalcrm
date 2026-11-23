import { describe, expect, it } from "vitest";
import {
  SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT,
  fillSampleCallPrzegladPierwszyKontakt,
  PIERWSZY_KONTAKT_FORBIDDEN,
  fillText,
} from "./przegladPierwszyKontaktData.js";
import {
  SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON,
  DRUGI_TELEFON_FORBIDDEN,
} from "./przegladDrugiTelefonData.js";
import {
  SAMPLE_CALL_SEKRETARIAT,
  fillSampleCallSekretariat,
  SEKRETARIAT_FORBIDDEN,
} from "./sampleCallSekretariat.js";
import {
  SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT as reexport1,
  SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON as reexport2,
} from "./sampleCallScriptPrzeglad.js";

function flattenSheet(sheet) {
  return JSON.stringify(sheet);
}

function actionableText(sheet) {
  const bits = [];
  for (const step of sheet.steps || []) {
    bits.push(...(step.say || []));
    bits.push(...(step.follow || []));
    for (const f of step.forks || []) bits.push(f.say || "");
  }
  for (const a of sheet.arguments || []) {
    bits.push(a.fakt, a.edukacja, a.korzysc);
  }
  for (const c of sheet.colorArguments || []) {
    bits.push(c.fakt, c.edukacja, c.close, c.label, c.how);
  }
  return bits.filter(Boolean).join("\n");
}

describe("pierwszy kontakt — źródło prawdy", () => {
  it("ma cel, flow z dniem dobrym i kontraktem, oraz kroki w kolejności", () => {
    const s = SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT;
    expect(s.goal).toMatch(/zgoda na 2–3 min/i);
    expect(s.flow).toMatch(/Dzień dobry i pauza/i);
    expect(s.flow).toMatch(/kontrakt 2–3 min/i);
    expect(s.steps[0].say[0]).toBe("Dzień dobry.");
    expect(s.steps[0].cisza).toBe(true);
    const afterHello = s.steps[0].forks.find((f) => /słucham/i.test(f.when));
    expect(afterHello.say).toMatch(/formularz pod naszą reklamą na Facebooku/);
    expect(afterHello.say).toMatch(/2–3 minuty/);
    expect(afterHello.say).not.toMatch(/leada/i);
    expect(s.steps[1].say.join(" ")).toMatch(/Co skłoniło Pana do pozostawienia kontaktu/);
  });

  it("odpowiada na „o co chodzi?” jawnie (ciepły FB / D01)", () => {
    const fork = SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT.steps[0].forks.find((f) =>
      /o co chodzi/i.test(f.when)
    );
    expect(fork.say).toMatch(/przegląd instalacji elektrycznej/i);
    expect(fork.say).toMatch(/zostawił Pan dane/);
    expect(fork.say).toMatch(/2–3 minut/);
    expect(fork.say).toMatch(/dogodny termin/);
    expect(fork.dontSay).toMatch(/pięciu sekundach/i);
  });

  it("rozróżnia miękką i twardą odmowę", () => {
    const soft = SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT.steps[0].forks.find((f) =>
      /Miękka/i.test(f.when)
    );
    const hard = SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT.steps[0].forks.find((f) =>
      /Twarda/i.test(f.when)
    );
    expect(soft.say).toMatch(/wszystko obecnie działa|załatwiony/);
    expect(hard.say).toMatch(/Życzę dobrego dnia/);
    expect(hard.dontSay).toMatch(/Obiecaliśmy/);
  });

  it("nie zawiera TN-C/TN-S, 90 minut, leada, kategorycznych obietnic w tekście do mówienia", () => {
    const blob = actionableText(SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT);
    for (const bad of PIERWSZY_KONTAKT_FORBIDDEN) {
      expect(blob.includes(bad)).toBe(false);
    }
    expect(blob).not.toMatch(/ubezpieczyciel nie wypłaci/i);
    expect(blob).not.toMatch(/gwarantuję brak/i);
    expect(blob).not.toMatch(/najatrakcyjniejsza/i);
    expect(flattenSheet(SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT)).toMatch(
      /na miejscu lub na podstawie dokumentacji/
    );
  });

  it("pyta o miasto tylko gdy brak w CRM; potwierdza gdy jest", () => {
    const withCity = fillSampleCallPrzegladPierwszyKontakt({
      name_first: "Tomasz",
      field_value_18: "Kraków",
      priceForElectricalInspection: "890",
    });
    const scope = withCity.steps.find((s) => s.scopeCollect);
    expect(scope.say[0]).toMatch(/Widzę, że obiekt jest w Kraków/);
    expect(scope.say.join(" ")).not.toMatch(/^Z jakiego miasta/);

    const noCity = fillSampleCallPrzegladPierwszyKontakt({ name_first: "Tomasz" });
    const scope2 = noCity.steps.find((s) => s.scopeCollect);
    expect(scope2.say[0]).toBe("Z jakiego miasta Pan jest?");
  });

  it("parafraza zostawia markery, nie surowe placeholdery CRM", () => {
    const filled = fillSampleCallPrzegladPierwszyKontakt({ name_first: "Tomasz" });
    const para = filled.steps.find((s) => /Parafraza/i.test(s.title));
    const text = para.say.join(" ");
    expect(text).toMatch(/\[POWTÓRZ POTRZEBĘ WŁASNYMI SŁOWAMI\]/);
    expect(text).toMatch(/\[POWTÓRZ CEL KLIENTA\]/);
    expect(text).not.toMatch(/\[POTRZEBA KLIENTA\]/);
    expect(text).not.toMatch(/\[CEL KLIENTA\]/);
  });

  it("nie buduje formy „Panie Tomasz” bez wołacza", () => {
    expect(fillText("Panie [IMIĘ], działamy?", { name: "Tomasz", vocative: "" })).not.toMatch(
      /Panie Tomasz/
    );
    expect(fillText("Panie [IMIĘ], działamy?", { name: "Tomaszu", vocative: "Tomaszu" })).toMatch(
      /Panie Tomaszu/
    );
    const filled = fillSampleCallPrzegladPierwszyKontakt({ name_first: "Tomasz" });
    expect(actionableText(filled)).not.toMatch(/Panie Tomasz/);
    expect(actionableText(filled)).toMatch(/W takim razie proponuję ustalić termin/);
  });
});

describe("drugi telefon — źródło prawdy", () => {
  it("zaczyna od dnia dobrego i przypomnienia oferty", () => {
    const s = SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON;
    expect(s.steps[0].say[0]).toBe("Dzień dobry.");
    const open = s.steps[0].forks.find((f) => /słucham/i.test(f.when));
    expect(open.say).toMatch(/wysłałem ofertę/);
    expect(open.say).toMatch(/2–3 minuty/);
    expect(s.steps[1].say.join(" ")).toMatch(/wykonany czy nadal jest otwarty/);
    expect(s.steps[2].say.join(" ")).toMatch(/zatrzymało decyzję/);
  });

  it("nie wymusza pełnej ankiety i zakazanych fraz w tekście do mówienia", () => {
    const blob = actionableText(SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON);
    for (const bad of DRUGI_TELEFON_FORBIDDEN) {
      expect(blob.includes(bad)).toBe(false);
    }
    expect(flattenSheet(SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON)).toMatch(/brakuje albo która mogła się zmienić/);
  });
});

describe("sekretariat — uczciwy język", () => {
  it("nie zawiera agresywnych tekstów jako rekomendowanych kwestii TY", () => {
    const tyOnly = SAMPLE_CALL_SEKRETARIAT.split("\n")
      .filter((line) => /^\s*TY:/.test(line) || /^\s*„Rduch/.test(line))
      .join("\n");
    for (const bad of SEKRETARIAT_FORBIDDEN) {
      expect(tyOnly.includes(bad)).toBe(false);
    }
    expect(SAMPLE_CALL_SEKRETARIAT).toMatch(
      /Czy może mnie Pani połączyć z osobą, która odpowiada za przeglądy/
    );
    expect(SAMPLE_CALL_SEKRETARIAT).toMatch(/Chodzi konkretnie o pomiary instalacji i protokół/);
    expect(SAMPLE_CALL_SEKRETARIAT).toMatch(/okresowego przeglądu/);
  });

  it("wypełnia miasto i imię w mianowniku", () => {
    const text = fillSampleCallSekretariat({
      name_first: "Tomasz",
      field_value_18: "Gliwice",
    });
    expect(text).toMatch(/Gliwice/);
    expect(text).toMatch(/pan Tomasz/);
    expect(text).not.toMatch(/Panie Tomasz/);
  });
});

describe("eksporty = źródło prawdy", () => {
  it("sampleCallScriptPrzeglad re-eksportuje te same obiekty", () => {
    expect(reexport1).toBe(SAMPLE_CALL_PRZEGLAD_PIERWSZY_KONTAKT);
    expect(reexport2).toBe(SAMPLE_CALL_PRZEGLAD_DRUGI_TELEFON);
  });
});
