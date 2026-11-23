import { describe, expect, it } from "vitest";
import {
  buildCentralkaHrefForContact,
  leadsReturnHrefFromSearch,
  leadsReturnHrefFromClient,
  leadsReturnLabelFromClient,
  leadsReturnLabelFromLocation,
} from "./leadsBridge.js";
import { msisdnFromSearchQuery } from "./filterCalls.js";

describe("Leads ↔ Centralka deep link", () => {
  it("builds centralka URL with msisdn, return_phone, sid and mail", () => {
    const href = buildCentralkaHrefForContact({
      phone: "512653945",
      sid: 10196,
      email: "agnieszka.sionek@gmail.com",
      name_first: "Agnieszka",
      name_last: "Sionek",
    });
    expect(href).toContain("page=centralka");
    expect(href).toContain("msisdn=48512653945");
    expect(href).toContain("return_phone=512653945");
    expect(href).toContain("return_sid=10196");
    expect(href).toContain("return_mail=agnieszka.sionek%40gmail.com");
    expect(href).toContain("return_name=Agnieszka+Sionek");
    expect(msisdnFromSearchQuery("48512653945")).toBe("48512653945");
  });

  it("returns to Leads for any selected client via msisdn/sid/mail", () => {
    const href = leadsReturnHrefFromClient({
      msisdn: "48600080122",
      crmSid: 55,
      crmEmail: "monika@example.com",
      crmName: "Monika Szpigiel",
    });
    expect(href).toContain("page=leads");
    expect(href).toContain("phone=600080122");
    expect(href).toContain("sid=55");
    expect(href).toContain("mail=monika%40example.com");
    expect(leadsReturnLabelFromClient({ crmName: "Monika Szpigiel" })).toBe(
      "← Wróć do Leadów (Monika Szpigiel)"
    );
  });
});

describe("leadsReturnLabelFromLocation", () => {
  it("includes contact name when return_name is set", () => {
    const prev = window.location.search;
    window.history.replaceState({}, "", "/crm-react/?page=centralka&return_name=Agnieszka%20Sionek");
    expect(leadsReturnLabelFromLocation()).toBe("← Wróć do Leadów (Agnieszka Sionek)");
    window.history.replaceState({}, "", `/crm-react/${prev || ""}`);
  });
});
