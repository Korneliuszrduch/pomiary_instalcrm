import { describe, expect, it } from "vitest";
import {
  buildLeadsNewContactUrl,
  buildPrefillPayload,
  clientNeedsAddToCrm,
  effectiveFieldsFromProposal,
  emailsFromCallItem,
  emailsFromSpokenText,
  fieldsFromCallItem,
  formatCrmEmail,
  formatCrmZip,
  phoneForLeadsUrl,
} from "./leadsNewContact.js";

describe("leadsNewContact", () => {
  it("detects clients missing from CRM", () => {
    expect(clientNeedsAddToCrm({ msisdn: "48600100200", crmName: "" })).toBe(true);
    expect(clientNeedsAddToCrm({ msisdn: "48600100200", crmName: "Ewa" })).toBe(false);
    expect(clientNeedsAddToCrm({ msisdn: "48600100200", crmSid: 1 })).toBe(false);
  });

  it("builds leads new=1 url and strips 48 for phone param", () => {
    const url = buildLeadsNewContactUrl("48600100200", "a@b.pl", {
      nameFirst: "Anna",
      city: "Gliwice",
    });
    expect(url).toContain("page=leads");
    expect(url).toContain("new=1");
    expect(url).toContain("phone=600100200");
    expect(url).toContain("mail=a%40b.pl");
    expect(url).toContain("fname=Anna");
    expect(url).toContain("city=Gliwice");
    expect(phoneForLeadsUrl("48600100200")).toBe("600100200");
  });

  it("reconstructs spoken Polish emails", () => {
    expect(
      emailsFromSpokenText("mój mail to piotr kropka latowski małpa gmail kropka com")
    ).toContain("piotr.latowski@gmail.com");
    expect(
      emailsFromSpokenText("Piotr Latowski, Małpa, Poczta.fm. Razem pisane.")
    ).toContain("piotrlatowski@poczta.fm");
  });

  it("extracts fields and emails from v2 item", () => {
    const item = {
      transcription: {
        text: "Prosze pisac na test@example.com",
        dialogue: [{ index: 0, speaker: "klient", text: "test@example.com" }],
      },
      crmProposal: {
        fieldChanges: [{ field: "city", proposedValue: "Gliwice" }],
      },
      analysis: {
        result: {
          confirmedFacts: [{ field: "nameFirst", value: "Ewa" }],
        },
      },
    };
    expect(fieldsFromCallItem(item).city).toBe("Gliwice");
    expect(fieldsFromCallItem(item).nameFirst).toBe("Ewa");
    expect(fieldsFromCallItem(item).email).toBe("test@example.com");
    expect(emailsFromCallItem(item).some((e) => e.email === "test@example.com")).toBe(true);
    expect(buildPrefillPayload("48600", "", fieldsFromCallItem(item)).city).toBe("Gliwice");
  });

  it("prefers accepted operator edits over stale form_fields", () => {
    const item = {
      form_fields: {
        city: "Katowic",
        priceForElectricalInspection: "897",
        email: "stary@ex.pl",
      },
      crmProposal: {
        fieldChanges: [
          {
            field: "city",
            proposedValue: "Katowice",
            decision: "accepted",
          },
          {
            field: "priceForElectricalInspection",
            proposedValue: "897 zł",
            decision: "accepted",
          },
          {
            field: "email",
            proposedValue: "klient@firma.pl",
            decision: "accepted",
          },
        ],
      },
    };
    const fields = fieldsFromCallItem(item);
    expect(fields.city).toBe("Katowice");
    expect(fields.priceForElectricalInspection).toBe("897 zł");
    expect(fields.email).toBe("klient@firma.pl");
  });

  it("effectiveFieldsFromProposal uses live UI edits", () => {
    const proposal = {
      fieldChanges: [
        { field: "city", proposedValue: "Przewież" },
        { field: "priceForElectricalInspection", proposedValue: "1200" },
      ],
    };
    const live = effectiveFieldsFromProposal(proposal, {
      city: "Przeworsk",
      priceForElectricalInspection: "1200 zł",
    });
    expect(live.city).toBe("Przeworsk");
    expect(live.priceForElectricalInspection).toBe("1200 zł");
  });

  it("maps all common CRM proposal fields into leads prefill/url", () => {
    const fields = {
      nameFirst: "Piotr",
      nameLast: "Latowski",
      city: "Siewierz",
      streetBuildingNumber: "Klonowa 11",
      email: "piotrlatowski@poczta.fm",
      dateContactCustomer: "2026-09-22T09:00",
      priceForElectricalInspection: "1200",
      selectedElectricalService: "Usługa elektryczna",
      placeRecommendedTerminal: "polecenie - Jacek Hałada",
      selectedHasPhotovoltaics: "Nie",
      selectednumberofsquaremetersofthebuilding: "300 m2",
      selectednumberofstoreys: "4",
      leadStage: "Spotkanie umówione",
      selectedPowerCompensationService: "Usługa kompensacji mocy",
      zipCode: "42-470",
      selectedTypeOfBuilding: "Dom",
    };
    const prefill = buildPrefillPayload("48600924558", fields.email, fields);
    expect(prefill.name_first).toBe("Piotr");
    expect(prefill.name_last).toBe("Latowski");
    expect(prefill.city).toBe("Siewierz");
    expect(prefill.streetBuildingNumber).toBe("Klonowa 11");
    expect(prefill.priceForElectricalInspection).toBe("1200");
    expect(prefill.selectedElectricalService).toBe("Usługa elektryczna");
    expect(prefill.placeRecommendedTerminal).toBe("polecenie - Jacek Hałada");
    expect(prefill.statusStage).toBe("Spotkanie umówione");
    expect(prefill.leadStage).toBe("Spotkanie umówione");
    expect(prefill.selectedNumberOfStoreys).toBe("4");
    expect(prefill.zipCode).toBe("42-470");
    expect(formatCrmZip("43, 215")).toBe("43-215");
    expect(formatCrmEmail("Wojak600@.WP.pl")).toBe("wojak600@wp.pl");
    const url = buildLeadsNewContactUrl("48600924558", fields.email, fields);
    expect(url).toContain("price=1200");
    expect(url).toContain("selectedElectricalService=");
    expect(url).toContain("a=polecenie");
    expect(url).toContain("stage=Spotkanie");
    expect(url).toContain("area=");
    expect(url).toContain("pv=Nie");
    expect(url).toContain("storeys=4");
    expect(url).toContain("zip=42-470");
  });
});
