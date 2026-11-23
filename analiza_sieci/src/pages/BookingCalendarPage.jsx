import { useState, useEffect, useMemo } from "react";
import "./BookingCalendarPage.css";

const STORAGE_KEY = "booking-availability";

function loadAvailability() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveAvailability(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.warn("Nie udało się zapisać dostępności", e);
  }
}

const DAY_NAMES = ["Nd", "Pn", "Wt", "Śr", "Cz", "Pt", "So"];
const MONTH_NAMES = [
  "Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec",
  "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień"
];

export default function BookingCalendarPage() {
  const [current, setCurrent] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [availability, setAvailability] = useState(loadAvailability);
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    saveAvailability(availability);
  }, [availability]);

  const calendarDays = useMemo(() => {
    const { year, month } = current;
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const startPad = first.getDay();
    const daysInMonth = last.getDate();
    const totalCells = startPad + daysInMonth + (6 - last.getDay());
    const rows = Math.ceil(totalCells / 7);
    const days = [];
    for (let i = 0; i < startPad; i++) {
      days.push({ date: null, key: "pad-" + i });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = year + "-" + String(month + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
      days.push({
        date: d,
        dateStr,
        key: dateStr,
        status: availability[dateStr] ?? null,
      });
    }
    const rest = rows * 7 - days.length;
    for (let i = 0; i < rest; i++) {
      days.push({ date: null, key: "pad-end-" + i });
    }
    return days;
  }, [current, availability]);

  const setDayStatus = (dateStr, status) => {
    if (!dateStr) return;
    setAvailability((prev) => {
      const next = { ...prev };
      if (status === null) {
        delete next[dateStr];
      } else {
        next[dateStr] = status;
      }
      return next;
    });
    setSelectedDay(null);
  };

  const goPrev = () => {
    setCurrent((prev) =>
      prev.month === 0
        ? { year: prev.year - 1, month: 11 }
        : { year: prev.year, month: prev.month - 1 }
    );
    setSelectedDay(null);
  };

  const goNext = () => {
    setCurrent((prev) =>
      prev.month === 11
        ? { year: prev.year + 1, month: 0 }
        : { year: prev.year, month: prev.month + 1 }
    );
    setSelectedDay(null);
  };

  const todayStr = useMemo(() => {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }, []);

  return (
    <div className="booking-calendar-page">
      <header className="booking-calendar-header">
        <h1>Kalendarz rezerwacji – dostępność</h1>
        <p className="booking-calendar-hint">
          Kliknij dzień, aby ustawić dostępność. Zielony = dostępny, szary = niedostępny.
        </p>
      </header>

      <div className="booking-calendar-toolbar">
        <button type="button" onClick={goPrev} className="booking-calendar-nav" aria-label="Poprzedni miesiac">
          &#8249;
        </button>
        <h2 className="booking-calendar-title">
          {MONTH_NAMES[current.month]} {current.year}
        </h2>
        <button type="button" onClick={goNext} className="booking-calendar-nav" aria-label="Następny miesiąc">
          &#8250;
        </button>
      </div>

      <div className="booking-calendar-grid">
        {DAY_NAMES.map((name) => (
          <div key={name} className="booking-calendar-day-name">
            {name}
          </div>
        ))}
        {calendarDays.map((cell) => {
          if (cell.date === null) {
            return <div key={cell.key} className="booking-calendar-day booking-calendar-day--empty" />;
          }
          const isToday = cell.dateStr === todayStr;
          const isSelected = selectedDay === cell.dateStr;
          const statusClass = cell.status === "available" ? "booking-calendar-day--available" : cell.status === "unavailable" ? "booking-calendar-day--unavailable" : "";
          return (
            <div key={cell.key} className="booking-calendar-day-wrap">
              <button
                type="button"
                className={"booking-calendar-day " + statusClass + (isToday ? " booking-calendar-day--today" : "") + (isSelected ? " booking-calendar-day--selected" : "")}
                onClick={() => setSelectedDay(isSelected ? null : cell.dateStr)}
              >
                {cell.date}
              </button>
              {isSelected && (
                <div className="booking-calendar-day-actions">
                  <button type="button" onClick={() => setDayStatus(cell.dateStr, "available")}>
                    Dostepny
                  </button>
                  <button type="button" onClick={() => setDayStatus(cell.dateStr, "unavailable")}>
                    Niedostepny
                  </button>
                  <button type="button" onClick={() => setDayStatus(cell.dateStr, null)}>
                    Wyczysc
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="booking-calendar-legend">
        <span className="booking-calendar-legend-item booking-calendar-day--available">Dostępny</span>
        <span className="booking-calendar-legend-item booking-calendar-day--unavailable">Niedostępny</span>
        <span className="booking-calendar-legend-item">Brak ustawienia</span>
      </div>

      <div className="booking-calendar-back">
        <a href="?page=leads">Powrot do Leadow</a>
      </div>
    </div>
  );
}
