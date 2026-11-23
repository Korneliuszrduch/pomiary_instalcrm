import { useMemo, useState } from "react";
import { EMPTY_FILTERS } from "../model/filterCalls.js";

function countActiveFilters(filters) {
  if (!filters) return 0;
  let n = 0;
  if (String(filters.q || "").trim()) n += 1;
  if (String(filters.direction || "").trim()) n += 1;
  if (String(filters.transcriptStatus || "").trim()) n += 1;
  if (String(filters.outcome || "").trim()) n += 1;
  if (String(filters.analysisStatus || "").trim()) n += 1;
  if (String(filters.crmStatus || "").trim()) n += 1;
  // Dates always have defaults — count only when both set (always) as 0 for badge,
  // unless we want to show "zakres dat" — skip dates to avoid permanent badge.
  return n;
}

export function CallFilters({
  filters,
  onChange,
  onSubmit,
  onClear,
  busy,
  defaultOpen = false,
}) {
  const [open, setOpen] = useState(!!defaultOpen);
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const activeCount = useMemo(() => countActiveFilters(filters), [filters]);

  return (
    <div className={`cv2-filters-wrap${open ? " is-open" : ""}`}>
      <div className="cv2-filters-bar">
        <button
          type="button"
          className="cv2-btn cv2-btn--ghost cv2-filters-toggle"
          aria-expanded={open}
          aria-controls="cv2-filters-panel"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Ukryj filtry" : "Filtry"}
          {activeCount > 0 ? (
            <span className="cv2-filters-badge" aria-label={`Aktywne filtry: ${activeCount}`}>
              {activeCount}
            </span>
          ) : null}
        </button>
        {!open && (filters?.from || filters?.to) ? (
          <span className="cv2-filters-hint">
            {filters.from || "…"} – {filters.to || "…"}
            {filters.q ? ` · ${filters.q}` : ""}
          </span>
        ) : null}
      </div>

      {open ? (
        <form
          id="cv2-filters-panel"
          className="cv2-filters"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          aria-label="Filtry rozmów"
        >
          <label>
            Szukaj
            <input
              type="search"
              value={filters.q || ""}
              onChange={set("q")}
              placeholder="Numer, imię lub nazwisko"
              autoComplete="off"
            />
          </label>
          <label>
            Data od
            <input type="date" value={filters.from || ""} onChange={set("from")} />
          </label>
          <label>
            Data do
            <input type="date" value={filters.to || ""} onChange={set("to")} />
          </label>
          <label>
            Kierunek
            <select value={filters.direction || ""} onChange={set("direction")}>
              <option value="">Wszystkie</option>
              <option value="MT">Przychodząca</option>
              <option value="MO">Wychodząca</option>
            </select>
          </label>
          <label>
            Transkrypcja
            <select value={filters.transcriptStatus || ""} onChange={set("transcriptStatus")}>
              <option value="">Wszystkie</option>
              <option value="completed">Gotowa</option>
              <option value="no_transcript">Brak</option>
              <option value="processing">W toku</option>
              <option value="failed">Błąd</option>
            </select>
          </label>
          <label>
            Wynik rozmowy
            <input
              value={filters.outcome || ""}
              onChange={set("outcome")}
              placeholder="np. BOOKED"
              autoComplete="off"
            />
          </label>
          <label>
            Analiza
            <select value={filters.analysisStatus || ""} onChange={set("analysisStatus")}>
              <option value="">Wszystkie</option>
              <option value="completed">Gotowa</option>
              <option value="pending">Brak</option>
              <option value="failed">Błąd</option>
            </select>
          </label>
          <label>
            Status CRM
            <select value={filters.crmStatus || ""} onChange={set("crmStatus")}>
              <option value="">Wszystkie</option>
              <option value="none">Brak propozycji</option>
              <option value="pending">Do decyzji</option>
              <option value="ready">Gotowe do zapisu</option>
              <option value="completed">Zapisano</option>
              <option value="partial">Częściowy zapis</option>
              <option value="failed">Błąd</option>
            </select>
          </label>
          <div className="cv2-filters__actions">
            <button type="submit" className="cv2-btn cv2-btn--primary" disabled={busy}>
              Filtruj
            </button>
            <button
              type="button"
              className="cv2-btn cv2-btn--ghost"
              disabled={busy}
              onClick={() => {
                onChange({ ...EMPTY_FILTERS });
                onClear?.();
              }}
            >
              Wyczyść
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
