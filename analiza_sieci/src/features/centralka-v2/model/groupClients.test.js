import { describe, expect, it } from "vitest";
import { groupCallsByClient } from "./groupClients.js";

describe("groupCallsByClient shared phone names", () => {
  it("prefers fuller crmName when several rows share msisdn", () => {
    const clients = groupCallsByClient([
      { msisdn: "48512653945", crmName: "Agnieszka", timestamp: "2026-01-01" },
      { msisdn: "48512653945", crmName: "Agnieszka Sionek", timestamp: "2026-01-02" },
    ]);
    expect(clients).toHaveLength(1);
    expect(clients[0].crmName).toBe("Agnieszka Sionek");
  });
});
