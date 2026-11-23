import { useEffect, useState } from "react";
import { instalcrmBridge } from "../../api/leads.js";

function text(value) {
  return String(value || "").trim();
}

function contactWhen(value) {
  const raw = text(value).replace("T", " ");
  const iso = raw.match(/^(\d{4}-\d{2}-\d{2})(?:\s+(\d{2}):(\d{2}))?/);
  if (iso) {
    return `${iso[1]}T${iso[2] || "09"}:${iso[3] || "00"}`;
  }
  const eu = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
  if (!eu) {
    return "";
  }
  const pad = (part, fallback) => String(part || fallback).padStart(2, "0");
  return `${eu[3]}-${pad(eu[2], "1")}-${pad(eu[1], "1")}T${pad(eu[4], "9")}:${pad(eu[5], "0")}`;
}

function inspectionDay(value) {
  const when = contactWhen(value);
  return when ? when.slice(0, 10) : "";
}

function field(contact, id) {
  return text(contact?.[`field_value_${id}`]);
}

function splitAddressLine(value) {
  const text = String(value || "").trim().replace(/\s+/g, " ");
  const withUnit = text.match(/^(.*\S)\s+(\d+[A-Za-z]?(?:-\d+[A-Za-z]?)?)\s*(?:\/|mieszkanie|lok(?:al)?\.?|m\.?)\s*(\d+[A-Za-z]?)$/iu);
  if (withUnit) {
    return { street: withUnit[1].trim(), building: withUnit[2], unit: withUnit[3] };
  }
  const buildingOnly = text.match(/^(.*\S)\s+(\d+[A-Za-z]?(?:-\d+[A-Za-z]?)?)$/iu);
  if (buildingOnly) {
    return { street: buildingOnly[1].trim(), building: buildingOnly[2], unit: "" };
  }
  return { street: text, building: "", unit: "" };
}

function propertyFrom(contact, spec) {
  let street = spec.streetIds.map((id) => field(contact, id)).filter(Boolean).join(" ");
  let building = spec.buildingId ? field(contact, spec.buildingId) : "";
  let unit = spec.unitId ? field(contact, spec.unitId) : "";
  if (!building && !unit) {
    const parts = splitAddressLine(street);
    street = parts.street;
    building = parts.building;
    unit = parts.unit;
  }
  const item = {
    name: spec.name || field(contact, spec.nameId),
    street,
    building_number: building,
    unit_number: unit,
    postal_code: field(contact, spec.postalId),
    city: field(contact, spec.cityId),
    site_contact_name: [field(contact, spec.firstId), field(contact, spec.lastId)].filter(Boolean).join(" "),
    site_contact_phone: spec.phoneId ? field(contact, spec.phoneId) : "",
    site_contact_email: spec.emailId ? field(contact, spec.emailId) : "",
    building_kind: spec.kindId ? field(contact, spec.kindId) : "",
    floors: spec.floorsId ? field(contact, spec.floorsId) : "",
    area_m2: spec.areaId ? field(contact, spec.areaId) : "",
    grid_type: spec.gridId ? field(contact, spec.gridId) : "",
    photovoltaic: spec.pvId ? field(contact, spec.pvId) : "",
    service: spec.serviceId ? field(contact, spec.serviceId) : "",
    service_price: spec.priceId ? field(contact, spec.priceId) : "",
    service_date: spec.dateId ? inspectionDay(field(contact, spec.dateId)) : "",
    service_time: spec.timeId ? field(contact, spec.timeId) : "",
    extra_price: spec.extraPriceId ? field(contact, spec.extraPriceId) : "",
    extra_time: spec.extraTimeId ? field(contact, spec.extraTimeId) : "",
  };
  if (!item.city && !item.street) return null;
  return item;
}

function hasInspectionDetail(contact, spec) {
  return [spec.kindId, spec.floorsId, spec.areaId, spec.gridId, spec.pvId, spec.priceId, spec.dateId, spec.timeId, spec.extraPriceId, spec.extraTimeId, spec.serviceId]
    .some((id) => id && field(contact, id));
}

function payloadFrom(contact) {
  const point1Spec = {
    nameId: 372,
    streetIds: [368, 369],
    postalId: 370,
    cityId: 371,
    firstId: 374,
    lastId: 375,
    phoneId: 376,
    emailId: 411,
    kindId: 342,
    floorsId: 343,
    areaId: 344,
    gridId: 353,
    pvId: 350,
    serviceId: 339,
    priceId: 345,
    dateId: 360,
    timeId: 351,
    extraPriceId: 349,
    extraTimeId: 352,
  };
  let point1 = propertyFrom(contact, point1Spec);
  if (!point1 && hasInspectionDetail(contact, point1Spec)) {
    point1 = propertyFrom(contact, {
      ...point1Spec,
      name: field(contact, 372) || "Przegląd 1",
      streetIds: [52],
      postalId: 53,
      cityId: 18,
    });
  }
  return {
    sid: text(contact?.sid),
    first_name: text(contact?.name_first),
    last_name: text(contact?.name_last),
    email: text(contact?.email),
    phone: text(contact?.phone),
    business_name: field(contact, 147),
    client_nip: field(contact, 120),
    client_street: field(contact, 148),
    client_building: field(contact, 149),
    client_unit: field(contact, 150),
    client_postal: field(contact, 151),
    client_city: field(contact, 152),
    home_street: field(contact, 52),
    home_postal: field(contact, 53),
    home_city: field(contact, 18),
    sales_stage: field(contact, 357),
    next_contact_local: contactWhen(field(contact, 171)),
    comments: field(contact, 116),
    customer_status: field(contact, 115),
    acquisition_source: field(contact, 86),
    service: field(contact, 339),
    cashless: field(contact, 340),
    power: field(contact, 354),
    training: field(contact, 341),
    offer_sent: field(contact, 234),
    offer_opened: field(contact, 114),
    compensator_id: field(contact, 355),
    compensator_serial: field(contact, 356),
    properties: [
      point1,
      propertyFrom(contact, {
        name: "Adres klienta",
        streetIds: [52],
        postalId: 53,
        cityId: 18,
      }),
      propertyFrom(contact, {
        nameId: 377,
        streetIds: [378],
        postalId: 379,
        cityId: 380,
        firstId: 381,
        lastId: 382,
        phoneId: 383,
        emailId: 412,
        kindId: 393,
        floorsId: 394,
        areaId: 395,
        gridId: 391,
        pvId: 392,
        priceId: 396,
        dateId: 397,
        timeId: 398,
        extraPriceId: 399,
        extraTimeId: 400,
      }),
      propertyFrom(contact, {
        nameId: 384,
        streetIds: [385],
        postalId: 386,
        cityId: 387,
        firstId: 388,
        lastId: 389,
        phoneId: 390,
        emailId: 413,
        kindId: 403,
        floorsId: 404,
        areaId: 405,
        gridId: 401,
        pvId: 402,
        priceId: 406,
        dateId: 407,
        timeId: 408,
        extraPriceId: 409,
        extraTimeId: 410,
      }),
      propertyFrom(contact, {
        name: "Kompensacja",
        streetIds: [364, 365],
        postalId: 366,
        cityId: 367,
      }),
    ].filter(Boolean),
  };
}

export default function InstalCrmSend({ contact }) {
  const [state, setState] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const body = payloadFrom(contact);
  const key = `${body.sid}|${body.phone}|${body.email}`;

  useEffect(() => {
    let cancelled = false;
    setError("");
    setState(null);
    if (!body.phone && !body.email) {
      return undefined;
    }
    instalcrmBridge("status", {
      sid: body.sid,
      phone: body.phone,
      email: body.email,
    }).then((res) => {
      if (cancelled) return;
      const found = Boolean(res.existed) || Number(res.id) > 0;
      setState({
        ...res,
        existed: found,
        created: false,
        message: found
          ? (res.message || "Ten kontakt jest w InstalCRM. Możesz otworzyć kartę albo dopisać puste pola.")
          : "",
      });
    }).catch((err) => {
      if (!cancelled) setError(err.message || "Nie udało się sprawdzić.");
    });
    return () => {
      cancelled = true;
    };
  }, [key]);

  if (!body.phone && !body.email) return null;
  if (state && state.allowed === false) return null;
  if (!state && !error) return null;

  async function send() {
    if (state?.existed && !window.confirm("Ten kontakt już jest w InstalCRM. Dopisać tylko puste pola? Uzupełnione dane zostaną bez zmian.")) {
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await instalcrmBridge("send", {
        ...body,
        contact_id: Number(state?.id) || 0,
      });
      setState({
        ...state,
        allowed: true,
        ready: true,
        id: res.id,
        url: res.url,
        existed: Boolean(res.existed),
        created: !res.existed,
        message: res.message || (res.existed ? "Ten kontakt już jest w InstalCRM." : ""),
      });
      if (res.url && !res.existed) window.open(res.url, "_blank", "noopener");
    } catch (err) {
      setError(err.message || "Nie udało się wysłać.");
    } finally {
      setBusy(false);
    }
  }

  const url = state?.url || "";
  const existed = Boolean(state?.existed) && !state?.created;
  const problem = error || (state && state.ready === false ? state.error : "");
  const note = existed ? (state?.message || "Ten kontakt jest w InstalCRM. Możesz otworzyć kartę albo dopisać puste pola.") : "";
  return (
    <span className="instalcrm-send">
      {url ? (
        <a className="contact-follow-tools__btn" href={url} target="_blank" rel="noopener noreferrer">
          Otwórz w InstalCRM
        </a>
      ) : null}
      <button type="button" className="contact-follow-tools__btn" disabled={busy} onClick={send}>
        {busy ? "Wysyłam…" : url ? "Dopisz brakujące dane" : "Wyślij do InstalCRM"}
      </button>
      {note ? <span className="instalcrm-send__note">{note}</span> : null}
      {problem ? <span className="instalcrm-send__error">{problem}</span> : null}
    </span>
  );
}
