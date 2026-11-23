import React, { Suspense, lazy } from "react";

const InvoiceReportPage = lazy(() => import("./pages/InvoiceReportPage"));
const LeadsPage = lazy(() => import("./pages/LeadsPage"));
const BookingCalendarPage = lazy(() => import("./pages/BookingCalendarPage"));
const EnergyPage = lazy(() => import("./pages/EnergyPage.jsx"));
const CentralkaPage = lazy(() => import("./features/centralka-v2/CentralkaV2Page.jsx"));
const IntegracjePage = lazy(() => import("./pages/IntegracjePage.jsx"));
const FirmaPage = lazy(() => import("./pages/FirmaPage.jsx"));
const UstawHasloPage = lazy(() => import("./pages/UstawHasloPage.jsx"));

function RouteLoading() {
  return (
    <div
      style={{
        minHeight: "40vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "system-ui, sans-serif",
        color: "#475569",
        fontSize: 14,
      }}
    >
      Ładowanie…
    </div>
  );
}

/** Path: /crm-react/energy/2, /energy/2 — legacy: /energy/shelly/2 */
function parseEnergyDeviceIdFromPath() {
  const path = window.location.pathname || "";
  const patterns = [
    /\/energy\/shelly\/(\d+)\/?$/i,
    /\/crm-react\/energy\/shelly\/(\d+)\/?$/i,
    /\/energy\/(\d+)\/?$/i,
    /\/crm-react\/energy\/(\d+)\/?$/i,
  ];
  for (const re of patterns) {
    const match = path.match(re);
    if (match) {
      const id = parseInt(match[1], 10);
      if (Number.isFinite(id) && id > 0) return id;
    }
  }
  return null;
}

function parseEnergyRoute() {
  const params = new URLSearchParams(window.location.search);
  const page = params.get("page");
  const pathDeviceId = parseEnergyDeviceIdFromPath();

  if (page !== "energy" && pathDeviceId === null) {
    return null;
  }

  let deviceId = pathDeviceId;
  if (page === "energy") {
    const fromQuery = params.get("device_id") || params.get("deviceId");
    if (fromQuery) {
      const id = parseInt(fromQuery, 10);
      if (Number.isFinite(id) && id > 0) deviceId = id;
    }
  }

  const meterSerial =
    params.get("meter_serial") || params.get("serial") || params.get("meterSerial") || null;
  const from =
    params.get("from") || params.get("date_from") || params.get("start") || null;
  const to = params.get("to") || params.get("date_to") || params.get("stop") || null;
  const trimParam = (key) => {
    const v = params.get(key);
    return v ? String(v).trim() : "";
  };

  return {
    deviceId: deviceId ?? null,
    meterSerial: meterSerial ? String(meterSerial).trim() : null,
    from: from ? String(from).trim() : null,
    to: to ? String(to).trim() : null,
    compensationAddress: {
      street: trimParam("comp_street"),
      building: trimParam("comp_building"),
      zip: trimParam("comp_zip"),
      city: trimParam("comp_city"),
    },
    crmMail: trimParam("crm_mail"),
    crmPhone: trimParam("crm_phone"),
  };
}

export default function App() {
  const params = new URLSearchParams(window.location.search);

  const mail = params.get("mail") || params.get("email");
  const page = params.get("page");
  const uid = params.get("uid");
  const folder = params.get("folder");

  const energyRoute = parseEnergyRoute();
  let pageNode = null;

  if (energyRoute !== null) {
    pageNode = (
      <EnergyPage
        deviceId={energyRoute.deviceId}
        meterSerial={energyRoute.meterSerial}
        from={energyRoute.from}
        to={energyRoute.to}
        compensationAddress={energyRoute.compensationAddress}
        crmMail={energyRoute.crmMail}
        crmPhone={energyRoute.crmPhone}
      />
    );
  } else if (page === "calendar") {
    pageNode = <BookingCalendarPage />;
  } else if (page === "centralka" || page === "centralka-v2" || page === "centralka_v2") {
    // Jedna pozycja UI: Centralka. Alias centralka-v2 tylko dla starych zakładek.
    pageNode = <CentralkaPage />;
  } else if (page === "integracje") {
    pageNode = <IntegracjePage />;
  } else if (page === "firma") {
    pageNode = <FirmaPage />;
  } else if (page === "ustaw-haslo") {
    pageNode = <UstawHasloPage />;
  } else if (
    page === "leads" ||
    ((!uid || String(uid).trim() === "") &&
      (mail || params.get("phone") || params.get("sid")))
  ) {
    pageNode = <LeadsPage />;
  } else {
    const effectiveUid = uid || "";
    const effectiveFolder = folder || "INBOX";
    pageNode = <InvoiceReportPage uid={effectiveUid} folder={effectiveFolder} />;
  }

  return <Suspense fallback={<RouteLoading />}>{pageNode}</Suspense>;
}
