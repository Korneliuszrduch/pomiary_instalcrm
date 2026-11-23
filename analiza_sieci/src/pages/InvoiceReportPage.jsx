import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from "recharts";

const ENERGY_COLORS = {
  active: "#51cf66", // energia / moc czynna (import/zużycie)
  export: "#12b886", // energia oddana do sieci (export)
  inductive: "#339af0", // Qi – bierna indukcyjna
  capacitive: "#f59f00", // Qc – bierna pojemnościowa
  limit: "#ced4da", // linie progowe / moc umowna
  inductiveOver: "#74c0fc", // segment "poza limitem" (jaśniejszy odcień)
};

/**
 * Raport do wysłania klientowi (druk/PDF).
 * DOSTOSOWANY DO AKTUALNEGO JSON:
 * - document.period.from/to
 * - energy.active.import_kwh (zużycie za okres)
 * - energy.active.export_kwh (oddane do sieci)
 * - energy.reactive.inductive_kvarh (Qi)
 * - energy.reactive.capacitive_kvarh (Qc)
 * - energy.reactive.inductive_overcontract_kwh_equiv (ponadumowna indukcyjna – ekwiw. kWh)
 * - energy.reactive.capacitive_kvarh (energia pojemnościowa – kvarh)
 * - PPE i taryfa: supply.ppe, supply.site_address, supply.tariff_group, power.contract_power_kw, supply.site_name
 * npm run dev
 * npm run build */

// ------------- pomocnicze formatowanie -------------
function fmtNumber(n, digits = 0) {
  if (n === null || n === undefined || Number.isNaN(Number(n))) return "—";
  return Number(n).toLocaleString("pl-PL", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

function fmtDate(iso) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("pl-PL");
}

function safeStr(s) {
  return s ? String(s) : "—";
}

// ------------- komponenty UI (proste) -------------
function Card({ title, children, right }) {
  return (
    <div style={styles.card}>
      <div style={styles.cardHeader}>
        <div style={styles.cardTitle}>{title}</div>
        {right ? <div style={styles.cardRight}>{right}</div> : null}
      </div>
      <div>{children}</div>
    </div>
  );
}

function KPI({ label, value, hint }) {
  return (
    <div style={styles.kpi}>
      <div style={styles.kpiLabel}>{label}</div>
      <div style={styles.kpiValue}>{value}</div>
      {hint ? <div style={styles.kpiHint}>{hint}</div> : null}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={styles.infoRow}>
      <div style={styles.infoLabel}>{label}</div>
      <div style={styles.infoValue}>{value}</div>
    </div>
  );
}

// ------------- budowanie agregacji (NOWY JSON) -------------
function normalizePpeKey(v) {
  const s = (v ?? "").toString().trim();
  return s || "—";
}

function dateKey(iso) {
  if (!iso) return Number.POSITIVE_INFINITY; // brak daty na koniec
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? Number.POSITIVE_INFINITY : t;
}

function periodSort(a, b) {
  const aFrom = dateKey(a?.inv?.data?.document?.period?.from);
  const bFrom = dateKey(b?.inv?.data?.document?.period?.from);
  if (aFrom !== bFrom) return aFrom - bFrom;

  const aTo = dateKey(a?.inv?.data?.document?.period?.to);
  const bTo = dateKey(b?.inv?.data?.document?.period?.to);
  if (aTo !== bTo) return aTo - bTo;

  // stabilnie: jeżeli daty identyczne, po idx
  return (a?.idx ?? 0) - (b?.idx ?? 0);
}

function buildPpeSections(analysis) {
  const invoices = Array.isArray(analysis?.invoices) ? analysis.invoices : [];
  const fallbackPoint = {
    name: analysis?.supply?.site_name,
    ppe: analysis?.supply?.ppe,
    address: analysis?.supply?.site_address,
    tariff: analysis?.supply?.tariff_group,
    contract_power_kw: analysis?.power?.contract_power_kw,
    price_list_name: null,
  };

  // grupowanie po PPE
  const groups = new Map();
  invoices.forEach((inv, idx) => {
    const ppeValue = inv?.data?.supply?.ppe;
    const key = normalizePpeKey(ppeValue ?? fallbackPoint.ppe);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ inv, idx });
  });

  // stabilna kolejność: PPE rosnąco, ale "—" na końcu
  const keys = Array.from(groups.keys()).sort((a, b) => {
    if (a === "—" && b !== "—") return 1;
    if (b === "—" && a !== "—") return -1;
    return a.localeCompare(b, "pl-PL");
  });

  const sections = keys.map((ppeKey) => {
    const list = groups.get(ppeKey) || [];

    let totalActiveKwh = 0;
    let totalExportKwh = 0;
    let totalQi = 0;
    let totalQc = 0;
    let totalInductiveOveruseEqKwh = 0;
    let totalCapacitiveSettlementKvarh = 0;
    let totalCapacitiveOvercontractKvarh = 0;

    const sortedList = [...list].sort(periodSort);

    const rows = sortedList.map(({ inv, idx }, localIdx) => {
      // Energia czynna - import (zużycie)
      const active_kwh = inv?.data?.energy?.active?.import_kwh != null 
        ? Number(inv.data.energy.active.import_kwh) 
        : 0;

      // Energia czynna - export (oddane do sieci)
      const export_kwh = inv?.data?.energy?.active?.export_kwh != null 
        ? Number(inv.data.energy.active.export_kwh) 
        : 0;

      // Qi z energy.reactive.inductive_kvarh
      const qi_total_kvarh = inv?.data?.energy?.reactive?.inductive_kvarh != null 
        ? Number(inv.data.energy.reactive.inductive_kvarh) 
        : 0;

      // Qc z energy.reactive.capacitive_kvarh
      const qc = inv?.data?.energy?.reactive?.capacitive_kvarh != null 
        ? Number(inv.data.energy.reactive.capacitive_kvarh) 
        : 0;

      // Przekroczenie indukcyjne (ekwiw. kWh)
      const inductive_overuse_eq_kwh = inv?.data?.energy?.reactive?.inductive_overcontract_kwh_equiv != null 
        ? Number(inv.data.energy.reactive.inductive_overcontract_kwh_equiv) 
        : 0;

      // Energia pojemnościowa (kvarh) - używamy capacitive_kvarh
      const capacitive_settlement_kvarh = inv?.data?.energy?.reactive?.capacitive_kvarh != null 
        ? Number(inv.data.energy.reactive.capacitive_kvarh) 
        : 0;

      // Przekroczenie pojemnościowe (kvarh) - używamy capacitive_overcontract_kvarh
      const capacitive_overcontract_kvarh =
        inv?.data?.energy?.reactive?.capacitive_overcontract_kvarh != null
          ? Number(inv.data.energy.reactive.capacitive_overcontract_kvarh)
          : 0;

      // TGFI z energy.reactive.tgfi
      const tgfio = inv?.data?.energy?.reactive?.tgfi != null 
        ? Number(inv.data.energy.reactive.tgfi) 
        : 0;

      totalActiveKwh += active_kwh;
      totalExportKwh += export_kwh;
      totalQi += qi_total_kvarh;
      totalQc += qc;
      totalInductiveOveruseEqKwh += inductive_overuse_eq_kwh;
      totalCapacitiveSettlementKvarh += capacitive_settlement_kvarh;
      totalCapacitiveOvercontractKvarh += capacitive_overcontract_kvarh;

      return {
        key: `${inv?.data?.document?.invoice_number || "inv"}-${idx}`,
        invoice_number: inv?.data?.document?.invoice_number || `Faktura ${localIdx + 1}`,
        period_from: inv?.data?.document?.period?.from,
        period_to: inv?.data?.document?.period?.to,
        active_kwh,
        export_kwh,
        qi: qi_total_kvarh,
        qc,
        inductive_overuse_eq_kwh,
        capacitive_settlement_kvarh,
        capacitive_overcontract_kvarh,
        source: inv?.source || null,
        ppe: inv?.data?.supply?.ppe,
        tgfio,
      };
    });

    // Dane do wykresu energii czynnej (1 rekord = 1 faktura)
    // Dodano export_kwh jako segment na tym samym słupku.
    const chartRows = rows.map((r, i) => {
      const qiTotal = Number(r.qi || 0);
      // Ponadumowna indukcyjna - używamy bezpośrednio inductive_overcontract_kwh_equiv (może być większa niż qiTotal)
      const qiOverRaw = Number(r.inductive_overuse_eq_kwh || 0);

      const qcVal = Number(r.qc || 0);
      const capOverVal = Number(r.capacitive_overcontract_kvarh || 0);
      // Dla każdej faktury: jeśli przekroczenie pojemnościowe > 0, pokazujemy je,
      // w przeciwnym wypadku pokazujemy zwykłą energię pojemnościową (Qc).
      const capacitive_display_kvarh = capOverVal > 0 ? capOverVal : qcVal;

      return {
        label: shortPeriodLabel(r.period_from, r.period_to, i),
        active_kwh: r.active_kwh,
        export_kwh: r.export_kwh,
        qi: qiTotal,
        qc: qcVal,
        inductive_overuse_eq_kwh: qiOverRaw,
        capacitive_settlement_kvarh: r.capacitive_settlement_kvarh,
        capacitive_overcontract_kvarh: capOverVal,
        capacitive_display_kvarh,
        // qi_over_limit używa bezpośrednio inductive_overcontract_kwh_equiv (bez ograniczania do qiTotal)
        qi_over_limit: qiOverRaw,
      };
    });
    // Dla wykresu biernej używamy tych samych rekordów co chartRows (1 rekord = 1 faktura),
    // ale rysujemy 2 słupki w kategorii: (1) Qi (stack: w limicie + ponadumowna), (2) Qc.
    const reactiveChartRows = chartRows;

    // metadane PPE: preferuj dane z faktur, fallback do top-level
    const invWithMeta =
      list
        .map((x) => x.inv)
        .find(
          (inv) => inv?.data?.supply?.site_address || inv?.data?.supply?.tariff_group || inv?.data?.power?.contract_power_kw
        ) || null;

    const point = {
      name: invWithMeta?.data?.supply?.site_name ?? fallbackPoint.name,
      ppe: ppeKey !== "—" ? ppeKey : invWithMeta?.data?.supply?.ppe ?? fallbackPoint.ppe,
      address: invWithMeta?.data?.supply?.site_address ?? fallbackPoint.address,
      tariff: invWithMeta?.data?.supply?.tariff_group ?? fallbackPoint.tariff,
      contract_power_kw:
        invWithMeta?.data?.power?.contract_power_kw ?? fallbackPoint.contract_power_kw,
      price_list_name: null,
    };

    return {
      ppeKey,
      invoiceCount: rows.length,
      rows,
      chartRows,
      reactiveChartRows,
      point,
      totalActiveKwh,
      totalExportKwh,
      totalQi,
      totalQc,
      totalInductiveOveruseEqKwh,
      totalCapacitiveSettlementKvarh,
      totalCapacitiveOvercontractKvarh,
    };
  });

  return {
    sections,
    totalInvoiceCount: invoices.length,
    distinctPpeCount: sections.length,
  };
}

function shortPeriodLabel(from, to, idx) {
  if (!from && !to) return `#${idx + 1}`;
  if (from && !to) return String(from).slice(0, 7);
  if (!from && to) return String(to).slice(0, 7);

  const a = String(from).slice(0, 7);
  const b = String(to).slice(0, 7);
  if (a === b) return a;
  return `${a}–${b}`;
}

// ------------- główny komponent (JEDEN export default) -------------
export default function InvoiceReportPage({ uid, folder }) {
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [printMode, setPrintMode] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const sp = new URLSearchParams(window.location.search);
  const mailParam = sp.get("mail") || sp.get("email");
  const phoneParam = sp.get("phone");
  const sidParam = sp.get("sid") || "";
  const leadStageParam = sp.get("leadStage") || "";
  const uidParam = uid ?? sp.get("uid") ?? "";
  const folderParam = folder ?? sp.get("folder") ?? "";
  const [resolvedUid, setResolvedUid] = useState("");
  const [resolvedFolder, setResolvedFolder] = useState("INBOX");

  // Jeśli mamy mail i phone, ale nie mamy uid i folder, próbujemy znaleźć najnowszy mail
  useEffect(() => {
    if (uidParam && folderParam) {
      setResolvedUid(uidParam);
      setResolvedFolder(folderParam);
      return;
    }

    if (!mailParam && !phoneParam) {
      setResolvedUid("");
      setResolvedFolder("INBOX");
      return;
    }

    // Próbujemy znaleźć uid i folder na podstawie mail i phone
    async function findMailByEmailAndPhone() {
      try {
        setLoading(true);
        const url = `/php/api/find_mail_by_contact.php?mail=${encodeURIComponent(mailParam || "")}&phone=${encodeURIComponent(phoneParam || "")}`;
        const res = await fetch(url, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const data = await res.json();
        if (data.ok && data.uid && data.folder) {
          setResolvedUid(data.uid);
          setResolvedFolder(data.folder);
        } else {
          setErr("Nie znaleziono maila dla podanego emaila i telefonu");
          setLoading(false);
        }
      } catch (e) {
        setErr(e?.message || "Błąd wyszukiwania maila");
        setLoading(false);
      }
    }

    findMailByEmailAndPhone();
  }, [uidParam, folderParam, mailParam, phoneParam]);

  const effectiveUid = resolvedUid || uidParam;
  const effectiveFolder = resolvedFolder || folderParam || "INBOX";

  const leadsPageUrl = (() => {
    const base = window.location.origin + (window.location.pathname || "/crm-react/").replace(/\/$/, "");
    const mail = mailParam || analysis?.mail_from || analysis?.mail_to || "";
    const q = new URLSearchParams({ page: "leads" });
    if (mail) q.set("mail", mail);
    return `${base}?${q.toString()}`;
  })();

  useEffect(() => {
    // eslint-disable-next-line no-console
    console.log("UID:", effectiveUid, "FOLDER:", effectiveFolder);
  }, [effectiveUid, effectiveFolder]);

  // PRINT MODE
  useEffect(() => {
    const onBeforePrint = () => setPrintMode(true);
    const onAfterPrint = () => setPrintMode(false);

    window.addEventListener("beforeprint", onBeforePrint);
    window.addEventListener("afterprint", onAfterPrint);

    const mql = window.matchMedia?.("print");
    const onMql = (e) => setPrintMode(!!e.matches);

    if (mql?.addEventListener) mql.addEventListener("change", onMql);
    else if (mql?.addListener) mql.addListener(onMql);

    return () => {
      window.removeEventListener("beforeprint", onBeforePrint);
      window.removeEventListener("afterprint", onAfterPrint);
      if (mql?.removeEventListener) mql.removeEventListener("change", onMql);
      else if (mql?.removeListener) mql.removeListener(onMql);
    };
  }, []);

  // LOAD JSON
  useEffect(() => {
    if (!effectiveUid) {
      // Jeśli nie ma uid, ale jest mail/phone, czekamy na rozwiązanie
      if (mailParam || phoneParam) {
        return; // Czekamy na useEffect, który znajdzie uid i folder
      }
      // Jeśli nie ma ani uid ani mail/phone, pokazujemy błąd
      setLoading(false);
      setErr("Brak parametrów: wymagane są uid i folder, lub mail i phone");
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        setLoading(true);
        setErr("");

        const url = `/php/api/analysis.php?folder=${encodeURIComponent(
          effectiveFolder
        )}&uid=${encodeURIComponent(effectiveUid)}`;

        const res = await fetch(url, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });

        const text = await res.text();

        if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
        if (!text.trim())
          throw new Error("API zwróciło pustą odpowiedź (brak JSON).");

        let data;
        try {
          data = JSON.parse(text);
        } catch {
          throw new Error(`API nie zwróciło JSON. Początek: ${text.slice(0, 200)}`);
        }

        if (!cancelled) {
          // eslint-disable-next-line no-console
          console.log("Loaded analysis data:", data);
          // eslint-disable-next-line no-console
          console.log("First invoice data:", data?.invoices?.[0]?.data);
          setAnalysis(data);
        }
      } catch (e) {
        if (!cancelled) setErr(e?.message || "Błąd pobierania danych");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [effectiveUid, effectiveFolder]);

  const effectiveAnalysis = analysis ?? SAMPLE_ANALYSIS;
  const { sections, totalInvoiceCount, distinctPpeCount } = useMemo(
    () => buildPpeSections(effectiveAnalysis),
    [effectiveAnalysis]
  );

  const filteredSections = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sections;

    return sections.filter((s) => {
      const headerText = [
        s.point?.ppe,
        s.point?.name,
        s.point?.address,
        s.point?.tariff,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (headerText.includes(q)) return true;

      return s.rows.some((r) => {
        const rowText = [
          r.invoice_number,
          r.ppe,
          r.period_from,
          r.period_to,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return rowText.includes(q);
      });
    });
  }, [sections, searchQuery]);

  // Funkcja do weryfikacji
  const handleVerify = async () => {
    if (!effectiveUid || !effectiveFolder) {
      alert("Brak UID lub folderu");
      return;
    }

    if (!confirm("Czy na pewno chcesz oznaczyć ten raport jako zweryfikowany z fakturami rzeczywistymi?")) {
      return;
    }

    setVerifying(true);
    try {
      const formData = new FormData();
      formData.append("uid", effectiveUid);
      formData.append("folder", effectiveFolder);
      // Przekaż mail/telefon kontaktu do backendu (opcjonalnie),
      // aby można było je zapisać w centralnym indeksie zweryfikowanych raportów.
      if (mailParam) {
        formData.append("contact_mail", mailParam);
      }
      if (phoneParam) {
        formData.append("contact_phone", phoneParam);
      }

      const res = await fetch("/php/api/verify_analysis.php", {
        method: "POST",
        body: formData,
      });

      const text = await res.text();
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}: ${text.slice(0, 200)}`);
      }

      const result = JSON.parse(text);
      if (result.ok) {
        const leadStageValue = "Dokumenty zweryfikowane";
        let leadStageUpdated = false;
        let currentLeadStage = "Brak";
        const sidForLead = sidParam && /^\d+$/.test(String(sidParam).trim()) ? String(sidParam).trim() : "";
        const emailForLead = mailParam || analysis?.mail_from || analysis?.mail_to || "";
        let msg = "Raport został oznaczony jako zweryfikowany!";

        if (sidForLead || emailForLead) {
          try {
            if (leadStageParam) currentLeadStage = leadStageParam;

            let shouldUpdate = true;
            if (currentLeadStage !== leadStageValue) {
              shouldUpdate = confirm(
                "Czy chcesz zmienić status leada na Dokumenty zweryfikowane, bo obecny status to: " +
                  currentLeadStage +
                  "?"
              );
            }

            if (shouldUpdate) {
              const fd = new FormData();
              fd.append("leadStage", leadStageValue);
              fd.append("only_lead_stage", "1");
              if (sidForLead) fd.append("sid", sidForLead);
              else fd.append("email", emailForLead);
              const r = await fetch("/php/update_contact.php", {
                method: "POST",
                body: fd,
              });
              const j = await r.json().catch(() => ({}));
              if (r.ok && j?.sid) {
                leadStageUpdated = true;
                msg =
                  currentLeadStage === leadStageValue
                    ? `Raport został oznaczony jako zweryfikowany!\n\nEtap leada już ustawiony na: ${leadStageValue}.`
                    : `Raport został oznaczony jako zweryfikowany!\n\nEtap leada zmieniony z „${currentLeadStage}” na „${leadStageValue}”.`;
              } else {
                console.warn("Nie zaktualizowano etapu leada:", j?.error || r.status);
                msg = `Raport został oznaczony jako zweryfikowany!\n\nNie udało się zaktualizować etapu leada. Obecny status: ${currentLeadStage}.`;
              }
            } else {
              msg = `Raport został oznaczony jako zweryfikowany!\n\nEtap leada pozostał bez zmian: ${currentLeadStage}.`;
            }
          } catch (e) {
            console.warn("update_contact:", e?.message);
            msg = `Raport został oznaczony jako zweryfikowany!\n\nBłąd przy etapie leada: ${e?.message || "nieznany"}. Obecny status: ${currentLeadStage}.`;
          }
        } else {
          msg =
            "Raport został oznaczony jako zweryfikowany!\n\nBrak identyfikatora kontaktu (email/sid), nie zaktualizowano etapu leada.";
        }

        const url = `/php/api/analysis.php?folder=${encodeURIComponent(
          effectiveFolder
        )}&uid=${encodeURIComponent(effectiveUid)}`;
        const res2 = await fetch(url, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const text2 = await res2.text();
        if (!res2.ok) {
          throw new Error(`HTTP ${res2.status}: ${text2.slice(0, 200)}`);
        }
        const data = JSON.parse(text2);
        setAnalysis(data);
        alert(msg);
      } else {
        throw new Error(result.error || "Błąd weryfikacji");
      }
    } catch (e) {
      alert(`Błąd: ${e?.message || "Nie udało się zweryfikować raportu"}`);
    } finally {
      setVerifying(false);
    }
  };

  // Sortuj źródła w takiej samej kolejności jak faktury w tabeli
  const sortedSources = useMemo(() => {
    if (!Array.isArray(effectiveAnalysis?.sources) || !effectiveAnalysis.sources.length) {
      return [];
    }

    if (!Array.isArray(effectiveAnalysis?.invoices) || !effectiveAnalysis.invoices.length) {
      return effectiveAnalysis.sources;
    }

    // Utwórz mapę źródeł po filename dla szybkiego wyszukiwania
    const sourcesMap = new Map();
    effectiveAnalysis.sources.forEach((src) => {
      const filename = src?.filename;
      if (filename) {
        sourcesMap.set(filename, src);
      }
    });

    // Pobierz wszystkie faktury i posortuj je tak samo jak w buildPpeSections
    const invoices = effectiveAnalysis.invoices;
    
    // Grupowanie po PPE (tak samo jak w buildPpeSections)
    const groups = new Map();
    invoices.forEach((inv, idx) => {
      const ppeValue = inv?.data?.supply?.ppe;
      const key = normalizePpeKey(ppeValue ?? effectiveAnalysis?.supply?.ppe);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push({ inv, idx });
    });

    // Sortowanie kluczy PPE (tak samo jak w buildPpeSections)
    const keys = Array.from(groups.keys()).sort((a, b) => {
      if (a === "—" && b !== "—") return 1;
      if (b === "—" && a !== "—") return -1;
      return a.localeCompare(b, "pl-PL");
    });

    // Zbierz wszystkie faktury w kolejności jak w tabeli
    const orderedSources = [];
    const seenFilenames = new Set();

    keys.forEach((ppeKey) => {
      const list = groups.get(ppeKey) || [];
      const sortedList = [...list].sort(periodSort);

      sortedList.forEach(({ inv }) => {
        // Szukaj filename w różnych miejscach struktury faktury
        const filename = 
          inv?.data?.source?.filename || 
          inv?.source?.filename || 
          inv?.source?.saved_as?.split('/').pop();
        
        if (filename && sourcesMap.has(filename) && !seenFilenames.has(filename)) {
          orderedSources.push(sourcesMap.get(filename));
          seenFilenames.add(filename);
        }
      });
    });

    // Dodaj źródła, które nie zostały znalezione w fakturach (na końcu)
    effectiveAnalysis.sources.forEach((src) => {
      if (src?.filename && !seenFilenames.has(src.filename)) {
        orderedSources.push(src);
      }
    });

    return orderedSources;
  }, [sections, effectiveAnalysis]);

  if (loading) return <div style={{ padding: 24 }}>Ładowanie raportu…</div>;
  if (err) return <div style={{ padding: 24, color: "tomato" }}>Błąd: {err}</div>;

  return (
    <div style={styles.page}>
      {/* Pasek akcji (nie drukujemy) */}
      <div className="no-print" style={styles.topBar}>
        <div style={styles.topBarTitle}>Raport faktur energii</div>
        <div style={styles.topBarActions}>
          <input
            type="text"
            placeholder="Szukaj po treści…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={styles.searchInput}
          />
          {effectiveAnalysis?.verified ? (
            <div style={{ ...styles.verifiedBadge, marginRight: 8 }}>
              ✓ Zweryfikowano
            </div>
          ) : (
            <button
              type="button"
              onClick={handleVerify}
              disabled={verifying}
              style={{
                ...styles.btn,
                ...styles.btnVerify,
                opacity: verifying ? 0.6 : 1,
                cursor: verifying ? "wait" : "pointer",
              }}
            >
              {verifying ? "Weryfikowanie..." : "Zweryfikuj dane"}
            </button>
          )}
          <button type="button" onClick={() => window.print()} style={styles.btn}>
            Pobierz PDF
          </button>
          <a href={leadsPageUrl} style={{ ...styles.btn, textDecoration: "none" }} className="no-print">
            Panel leadów
          </a>
        </div>
      </div>

      {/* Nagłówek raportu */}
      <div style={styles.header}>
        <div>
          <h1 style={styles.h1}>Raport – podsumowanie faktur</h1>
          <div style={styles.sub}>
            UID: <b>{safeStr(effectiveAnalysis?.meta?.uid || effectiveUid)}</b>
          </div>
        </div>

        <div style={styles.headerBox}>
          <div style={styles.headerRow}>
            <span style={styles.muted}>Liczba PPE:</span>{" "}
            <b>{fmtNumber(distinctPpeCount, 0)}</b>
          </div>
          <div style={styles.headerRow}>
            <span style={styles.muted}>Liczba faktur:</span>{" "}
            <b>{fmtNumber(totalInvoiceCount, 0)}</b>
          </div>
          <div style={styles.headerRow}>
            <span style={styles.muted}>Status weryfikacji:</span>{" "}
            {effectiveAnalysis?.verified ? (
              <b style={{ color: "#51cf66" }}>✓ Zweryfikowano</b>
            ) : (
              <b style={{ color: "#f59f00" }}>Nie zweryfikowano</b>
            )}
          </div>
          {effectiveAnalysis?.verified_at && (
            <div style={styles.headerRow}>
              <span style={styles.muted}>Zweryfikowano:</span>{" "}
              <b>{new Date(effectiveAnalysis.verified_at).toLocaleString("pl-PL")}</b>
            </div>
          )}
        </div>
      </div>

      {/* Sekcje per PPE */}
      {filteredSections.length ? (
        filteredSections.map((s, idx) => (
          <div
            key={`ppe-section-${s.ppeKey}-${idx}`}
            style={{
              marginBottom: 18,
              border: "1px solid #2a2a2a",
              borderRadius: 16,
              padding: 14,
              background: "rgba(10,10,10,0.15)",
              breakInside: "avoid",
            }}
          >
            {/* Nagłówek PPE */}
            <div style={styles.sectionHeader}>
              <div>
                <div style={styles.sectionTitle}>
                  PPE: {safeStr(s.point?.ppe)} ({s.invoiceCount} faktur, sekcja {idx + 1}/{filteredSections.length})
                </div>
                <div style={styles.sectionSub}>
                  {safeStr(s.point?.name)} • {safeStr(s.point?.address)}
                </div>
              </div>
              <div style={styles.sectionMeta}>
                <div style={styles.sectionMetaRow}>
                  <span style={styles.muted}>Taryfa:</span>{" "}
                  <b>{safeStr(s.point?.tariff)}</b>
                </div>
                <div style={styles.sectionMetaRow}>
                  <span style={styles.muted}>Moc umowna:</span>{" "}
                  <b>
                    {s.point?.contract_power_kw
                      ? `${s.point.contract_power_kw} kW`
                      : "—"}
                  </b>
                </div>
                <div style={styles.sectionMetaRow}>
                  <span style={styles.muted}>Cennik:</span>{" "}
                  <b>—</b>
                </div>
              </div>
            </div>

            {/* KPI */}
            <Card
              title="Podsumowanie (agregacja) – PPE"
              right={<span style={styles.badge}>{s.invoiceCount} faktur</span>}
            >
              <div style={styles.kpiGrid}>
                <KPI
                  label="Zużycie energii czynnej (kWh)"
                  value={fmtNumber(s.totalActiveKwh, 0)}
                  hint="Suma energy.active.import_kwh"
                />
                <KPI
                  label="Oddane do sieci (kWh)"
                  value={fmtNumber(s.totalExportKwh, 0)}
                  hint="Suma energy.active.export_kwh"
                />
                <KPI
                  label="Qi (kvarh)"
                  value={fmtNumber(s.totalQi, 0)}
                  hint="Suma energy.reactive.inductive_kvarh"
                />
                <KPI
                  label="Qc (kvarh)"
                  value={fmtNumber(s.totalQc, 0)}
                  hint="Suma energy.reactive.capacitive_kvarh"
                />
                <KPI
                  label="Przekroczenie indukcyjne (ekwiw. kWh)"
                  value={fmtNumber(s.totalInductiveOveruseEqKwh, 4)}
                  hint="Suma energy.reactive.inductive_overcontract_kwh_equiv"
                />
                <KPI
                  label="Rozliczenie pojemnościowe (kvarh)"
                  value={fmtNumber(s.totalCapacitiveSettlementKvarh, 0)}
                  hint="Suma energy.reactive.capacitive_kvarh"
                />
                <KPI
                  label="Moc umowna"
                  value={
                    s.point?.contract_power_kw
                      ? `${s.point.contract_power_kw} kW`
                      : "—"
                  }
                  hint="contract_power_kw"
                />
              </div>
            </Card>

            {/* Wykresy */}
            <div className="no-break charts-grid" style={styles.twoCol}>
            <Card title="Energia czynna (kWh) – per faktura (zużycie + oddane do sieci)">
              <div className="chart-print" style={{ height: 260 }}>
                {s.chartRows.length ? (
                  printMode ? (
                    <BarChart width={480} height={300} data={s.chartRows}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="label" height={40} tickMargin={8} />
                      <YAxis width={48} tickMargin={8} />
                      <Tooltip />
                      <Legend />
                      {/* Jeden słupek – stacking: zużycie + oddane */}
                      <Bar
                        dataKey="active_kwh"
                        name="Zużycie (kWh)"
                        fill={ENERGY_COLORS.active}
                        stackId="active"
                      />
                      <Bar
                        dataKey="export_kwh"
                        name="Oddane do sieci (kWh)"
                        fill={ENERGY_COLORS.export}
                        stackId="active"
                      />
                    </BarChart>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={s.chartRows}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="label" height={40} tickMargin={8} />
                        <YAxis width={48} tickMargin={8} />
                        <Tooltip />
                        <Legend />
                        {/* Jeden słupek – stacking: zużycie + oddane */}
                        <Bar
                          dataKey="active_kwh"
                          name="Zużycie (kWh)"
                          fill={ENERGY_COLORS.active}
                          stackId="active"
                        />
                        <Bar
                          dataKey="export_kwh"
                          name="Oddane do sieci (kWh)"
                          fill={ENERGY_COLORS.export}
                          stackId="active"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )
                ) : (
                  <div style={{ opacity: 0.7, fontSize: 13 }}>
                    Brak danych do wykresu.
                  </div>
                )}
              </div>
            </Card>

            {(() => {
              const hasCapOver =
                Array.isArray(s.reactiveChartRows) &&
                s.reactiveChartRows.some(
                  (row) => (row.capacitive_overcontract_kvarh || 0) > 0
                );
              const capLabel = hasCapOver
                ? "Przekr. poj. (kvarh)"
                : "Energia poj. (kvarh)";

              return (
                <Card title="Energia indukcyjna poza limitem (Qi kvar) + pojemnościowa/przekroczenie poj. – per faktura">
                  <div className="chart-print" style={{ height: 260 }}>
                    {s.reactiveChartRows.length ? (
                      printMode ? (
                        <BarChart
                          width={480}
                          height={300}
                          data={s.reactiveChartRows}
                          barCategoryGap="25%"
                          barGap={6}
                        >
                          <CartesianGrid strokeDasharray="3 3" />

                          <XAxis dataKey="label" height={40} tickMargin={8} />
                          <YAxis width={56} tickMargin={8} />
                          <Tooltip />
                          <Legend
                            verticalAlign="bottom"
                            align="left"
                            wrapperStyle={{ paddingTop: 6 }}
                            payload={[
                              {
                                value: "Qi – indukcyjna poza limitem",
                                type: "square",
                                color: ENERGY_COLORS.inductiveOver,
                                id: "qi_over",
                              },
                              {
                                value: capLabel,
                                type: "square",
                                color: ENERGY_COLORS.capacitive,
                                id: "qc_or_cap_over",
                              },
                            ]}
                          />

                          <Bar
                            dataKey="qi_over_limit"
                            fill={ENERGY_COLORS.inductiveOver}
                            name="Qi – indukcyjna poza limitem"
                          />
                          <Bar
                            dataKey="capacitive_display_kvarh"
                            fill={ENERGY_COLORS.capacitive}
                            name={capLabel}
                          />
                        </BarChart>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={s.reactiveChartRows}
                            barCategoryGap="25%"
                            barGap={6}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="label" height={40} tickMargin={8} />
                            <YAxis width={56} tickMargin={8} />
                            <Tooltip />
                            <Legend
                              verticalAlign="bottom"
                              align="left"
                              wrapperStyle={{ paddingTop: 6 }}
                              payload={[
                                {
                                  value: "Qi – indukcyjna poza limitem",
                                  type: "square",
                                  color: ENERGY_COLORS.inductiveOver,
                                  id: "qi_over",
                                },
                                {
                                  value: capLabel,
                                  type: "square",
                                  color: ENERGY_COLORS.capacitive,
                                  id: "qc_or_cap_over",
                                },
                              ]}
                            />

                            {/* UWAGA: nie ma już qi_within_limit */}
                            <Bar
                              dataKey="qi_over_limit"
                              fill={ENERGY_COLORS.inductiveOver}
                              name="Qi – indukcyjna poza limitem"
                            />
                            <Bar
                              dataKey="capacitive_display_kvarh"
                              fill={ENERGY_COLORS.capacitive}
                              name={capLabel}
                            />
                          </BarChart>
                        </ResponsiveContainer>
                      )
                    ) : (
                      <div style={{ opacity: 0.7, fontSize: 13 }}>
                        Brak danych do wykresu.
                      </div>
                    )}
                  </div>
                </Card>
              );
            })()}

            </div>

            {/* Punkt poboru */}
            <Card title="Punkt poboru (PPE) i taryfa">
              <div style={styles.infoGrid}>
                <InfoRow label="PPE" value={safeStr(s.point?.ppe)} />
                <InfoRow label="Adres PPE" value={safeStr(s.point?.address)} />
                <InfoRow label="Taryfa" value={safeStr(s.point?.tariff)} />
                <InfoRow
                  label="Moc umowna"
                  value={
                    s.point?.contract_power_kw
                      ? `${s.point.contract_power_kw} kW`
                      : "—"
                  }
                />
              </div>
            </Card>

            {/* Tabela faktur */}
            <Card title="Faktury w zestawie – PPE">
              {!s.rows.length ? (
                <div style={{ opacity: 0.7, fontSize: 13 }}>
                  Brak faktur do wyświetlenia.
                </div>
              ) : (
                <div style={styles.tableWrap}>
                  <table style={styles.table}>
                    <thead>
                      <tr>
                        <th style={styles.th}>Nr faktury</th>
                 
                        <th style={styles.thRight}>TGFI</th>
                        <th style={styles.th}>Okres</th>
                        <th style={styles.thRight}>Zużycie (kWh)</th>
                        <th style={styles.thRight}>Oddane (kWh)</th>
                        <th style={styles.thRight}>Qi (kvarh)</th>
                        <th style={styles.thRight}>Przekr. induk. (kvarh)</th>
                        <th style={styles.thRight}>Energia poj. (kvarh)</th>
                        <th style={styles.thRight}>Przekr. poj. (kvarh)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {s.rows.map((r) => {
                        const sourceSavedAs = r.source?.saved_as;
                        const downloadUrl = sourceSavedAs
                          ? `/php/attachment_download.php?path=${encodeURIComponent(sourceSavedAs)}`
                          : null;
                        const invoiceNumber = r.invoice_number;

                        return (
                          <tr key={r.key}>
                            <td style={styles.td}>
                              {downloadUrl ? (
                                <a
                                  href={downloadUrl}
                                  download={invoiceNumber}
                                  style={{
                                    color: "#51cf66",
                                    textDecoration: "none",
                                    fontWeight: 600,
                                    cursor: "pointer",
                                  }}
                                  onMouseEnter={(e) => {
                                    e.target.style.textDecoration = "underline";
                                  }}
                                  onMouseLeave={(e) => {
                                    e.target.style.textDecoration = "none";
                                  }}
                                >
                                  {invoiceNumber}
                                </a>
                              ) : (
                                invoiceNumber
                              )}
                            </td>
                 
                            <td style={styles.tdRight}>{fmtNumber(r.tgfio, 2)}</td>
                          <td style={styles.td}>
                            {fmtDate(r.period_from)} → {fmtDate(r.period_to)}
                          </td>
                          <td style={styles.tdRight}>{fmtNumber(r.active_kwh, 0)}</td>
                          <td style={styles.tdRight}>{fmtNumber(r.export_kwh, 0)}</td>
                          <td style={styles.tdRight}>{fmtNumber(r.qi, 0)}</td>
                          <td style={styles.tdRight}>
                            {fmtNumber(r.inductive_overuse_eq_kwh, 4)}
                          </td>
                          <td style={styles.tdRight}>
                            {fmtNumber(r.capacitive_settlement_kvarh, 0)}
                          </td>
                          <td style={styles.tdRight}>
                            {fmtNumber(r.capacitive_overcontract_kvarh, 0)}
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td style={styles.tf} colSpan={3}>
                          <b>Suma</b>
                        </td>
                        <td style={styles.tfRight}>
                          <b>{fmtNumber(s.totalActiveKwh, 0)}</b>
                        </td>
                        <td style={styles.tfRight}>
                          <b>{fmtNumber(s.totalExportKwh, 0)}</b>
                        </td>
                        <td style={styles.tfRight}>
                          <b>{fmtNumber(s.totalQi, 0)}</b>
                        </td>
                        <td style={styles.tfRight}>
                          <b>{fmtNumber(s.totalInductiveOveruseEqKwh, 4)}</b>
                        </td>
                        <td style={styles.tfRight}>
                          <b>{fmtNumber(s.totalCapacitiveSettlementKvarh, 0)}</b>
                        </td>
                        <td style={styles.tfRight}>
                          <b>{fmtNumber(s.totalCapacitiveOvercontractKvarh, 0)}</b>
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </Card>

            {/* Page break w druku */}
            {idx < filteredSections.length - 1 ? <div style={styles.printBreak} /> : null}
          </div>
        ))
      ) : (
        <Card title="Brak danych">
          <div style={{ opacity: 0.7, fontSize: 13 }}>
            {searchQuery.trim()
              ? `Brak wyników dla wyszukiwania „${searchQuery.trim()}”.`
              : "Nie znaleziono faktur w JSON."}
          </div>
        </Card>
      )}

      {/* Źródła */}
      <Card title="Źródła (PDF)">
        {sortedSources.length > 0 ? (
          <div style={{ fontSize: 13, lineHeight: 1.5, opacity: 0.9 }}>
            {sortedSources.map((s, idx) => {
              const savedAs = s?.saved_as;
              const filename = s?.filename || "plik";
              const downloadUrl = savedAs
                ? `/php/attachment_download.php?path=${encodeURIComponent(savedAs)}`
                : null;

              return (
                <div
                  key={`${s?.filename || "src"}-${idx}`}
                  style={{ marginBottom: 6 }}
                >
                  {downloadUrl ? (
                    <a
                      href={downloadUrl}
                      download={filename}
                      style={{
                        color: "#51cf66",
                        textDecoration: "none",
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.textDecoration = "underline";
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.textDecoration = "none";
                      }}
                    >
                      <b>{safeStr(filename)}</b>
                    </a>
                  ) : (
                    <b>{safeStr(filename)}</b>
                  )}{" "}
                  <span style={styles.mutedSmall}>({safeStr(s?.type)})</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ opacity: 0.7, fontSize: 13 }}>
            Brak listy źródeł w JSON.
          </div>
        )}

        {Array.isArray(effectiveAnalysis?.warnings) &&
          effectiveAnalysis.warnings.length ? (
          <div style={styles.note}>
            <b>Ostrzeżenia:</b> {effectiveAnalysis.warnings.join(", ")}
          </div>
        ) : null}
      </Card>

      {/* stopka */}
      <div style={styles.footer}>
        <div>
          Źródło: analiza faktur energii elektrycznej (JSON) + agregacje w panelu.
        </div>
        <div className="no-print" style={styles.footerHint}>
          Wersja do druku: kliknij „Pobierz PDF” i wybierz „Zapisz jako PDF”.
        </div>
      </div>
    </div>
  );
}

// ------------- minimalne style (biznesowo, drukowalnie) -------------
const styles = {
  page: {
    padding: 24,
    maxWidth: 1100,
    margin: "0 auto",
    color: "#eaeaea",
    background: "transparent",
  },
  topBar: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  topBarTitle: { fontSize: 14, opacity: 0.9 },
  topBarActions: { display: "flex", gap: 8 },
  searchInput: {
    minWidth: 220,
    maxWidth: 320,
    padding: "7px 10px",
    borderRadius: 10,
    border: "1px solid #3b3b3b",
    background: "#111",
    color: "#fff",
    fontSize: 13,
  },
  btn: {
    border: "1px solid #3b3b3b",
    background: "#1c1c1c",
    color: "#fff",
    padding: "8px 12px",
    borderRadius: 10,
    cursor: "pointer",
  },
  btnVerify: {
    background: "#51cf66",
    border: "1px solid #51cf66",
    color: "#000",
    fontWeight: 600,
  },
  verifiedBadge: {
    border: "1px solid #51cf66",
    background: "rgba(81, 207, 102, 0.15)",
    color: "#51cf66",
    padding: "8px 12px",
    borderRadius: 10,
    fontSize: 13,
    fontWeight: 600,
  },
  header: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 16,
    marginBottom: 16,
  },
  headerBox: {
    border: "1px solid #333",
    borderRadius: 12,
    padding: 12,
    minWidth: 360,
  },
  headerRow: { marginBottom: 6 },

  sectionHeader: {
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 14,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: 800, letterSpacing: 0.2 },
  sectionSub: { marginTop: 4, fontSize: 12, opacity: 0.8, lineHeight: 1.35 },
  sectionMeta: {
    border: "1px solid #2f2f2f",
    borderRadius: 12,
    padding: 10,
    minWidth: 320,
    background: "rgba(0,0,0,0.12)",
  },
  sectionMetaRow: { marginBottom: 6 },

  printBreak: { height: 1, breakAfter: "page" },

  h1: { margin: 0, fontSize: 28, letterSpacing: 0.2 },
  sub: { marginTop: 6, opacity: 0.85, fontSize: 13 },
  muted: { opacity: 0.7 },
  mutedSmall: { opacity: 0.7, fontSize: 12 },
  badge: {
    border: "1px solid #333",
    padding: "4px 10px",
    borderRadius: 999,
    fontSize: 12,
    opacity: 0.9,
  },
  card: {
    border: "1px solid #333",
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    background: "rgba(20,20,20,0.35)",
  },
  cardHeader: {
    display: "flex",
    alignItems: "baseline",
    justifyContent: "space-between",
    marginBottom: 10,
    gap: 12,
  },
  cardTitle: { fontSize: 15, opacity: 0.95 },
  cardRight: { opacity: 0.95 },

  kpiGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: 12,
  },
  kpi: {
    border: "1px solid #2f2f2f",
    borderRadius: 12,
    padding: 12,
    background: "rgba(0,0,0,0.15)",
  },
  kpiLabel: { opacity: 0.8, fontSize: 12, marginBottom: 6 },
  kpiValue: { fontSize: 20, fontWeight: 700, marginBottom: 4 },
  kpiHint: { opacity: 0.7, fontSize: 12 },

twoCol: {
  display: "grid",
  gridTemplateColumns: "1fr", // 👈 jeden wykres pod drugim
  gap: 12,
},


  infoGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: 10,
  },
  infoRow: {
    border: "1px solid #2f2f2f",
    borderRadius: 12,
    padding: 10,
  },
  infoLabel: { opacity: 0.75, fontSize: 12, marginBottom: 6 },
  infoValue: { fontSize: 13, fontWeight: 600 },

  tableWrap: { overflowX: "auto" },
  table: { width: "100%", borderCollapse: "collapse", fontSize: 13 },
  th: {
    textAlign: "left",
    borderBottom: "1px solid #333",
    padding: "8px 6px",
    opacity: 0.85,
  },
  thRight: {
    textAlign: "right",
    borderBottom: "1px solid #333",
    padding: "8px 6px",
    opacity: 0.85,
  },
  td: { borderBottom: "1px solid #2a2a2a", padding: "8px 6px" },
  tdRight: {
    borderBottom: "1px solid #2a2a2a",
    padding: "8px 6px",
    textAlign: "right",
  },
  tf: { padding: "10px 6px" },
  tfRight: { padding: "10px 6px", textAlign: "right" },

  note: { marginTop: 10, fontSize: 12, opacity: 0.75 },
  footer: { marginTop: 16, opacity: 0.8, fontSize: 12 },
  footerHint: { marginTop: 6, opacity: 0.8 },
};

// ------------- fallback (gdy API nie odpowie) -------------
const SAMPLE_ANALYSIS = {
  meta: { uid: "301" },
  invoices: [],
};
