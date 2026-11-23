import { useEffect, useMemo, useState } from "react";
import { getGoogleCalendarFreeSlots } from "../api/leads.js";
import "./KjAvailabilityCalendar.css";

const DAY_NAMES = ["Pn", "Wt", "Śr", "Cz", "Pt", "So", "Nd"];
const MONTH_NAMES = [
  "Styczeń", "Luty", "Marzec", "Kwiecień", "Maj", "Czerwiec",
  "Lipiec", "Sierpień", "Wrzesień", "Październik", "Listopad", "Grudzień",
];

function monthStart(year, month) {
  return `${year}-${String(month + 1).padStart(2, "0")}-01`;
}

function monthEnd(year, month) {
  const last = new Date(year, month + 1, 0).getDate();
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(last).padStart(2, "0")}`;
}

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function bookedTitle(item) {
  const first = String(item?.summary || "").split("\n")[0].trim();
  if (!first) return item?.start && item?.end ? `${item.start}–${item.end}` : "Spotkanie";
  const words = first.split(/\s+/).filter((w) => !/^\d/.test(w) && !/%/.test(w));
  const name = words.slice(0, 2).join(" ");
  return name || first.slice(0, 22);
}

function bookedDetails(item) {
  const lines = String(item?.summary || "").split("\n").map((l) => l.trim()).filter(Boolean);
  const rest = lines.slice(1);
  const loc = String(item?.location || "").trim();
  if (loc && !rest.some((l) => l.includes(loc))) rest.push(loc);
  return rest;
}

function isInspectionMeeting(item) {
  const raw = String(item?.summary || "");
  const n = raw.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/rozmowa\s+telefoniczna/.test(n)) return false;
  return /umowione\s+spotkanie/.test(n) || /\b42%\b/.test(n);
}

function extractBookedPhone(item) {
  const blob = `${item?.summary || ""}\n${item?.location || ""}`;
  const compact = blob.replace(/\D/g, "");
  if (compact.length >= 11 && compact.startsWith("48")) return compact.slice(-9);
  const m = compact.match(/(\d{9})/);
  return m ? m[1] : "";
}

function pendingToBooked(ev) {
  if (!ev?.start || !ev?.end) return null;
  const start = new Date(ev.start);
  const end = new Date(ev.end);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  const pad = (n) => String(n).padStart(2, "0");
  return {
    date: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`,
    start: `${pad(start.getHours())}:${pad(start.getMinutes())}`,
    end: `${pad(end.getHours())}:${pad(end.getMinutes())}`,
    summary: ev.summary || "",
    location: ev.location || "",
  };
}

function intervalOverlaps(interval, start, end) {
  const ivEnd = interval.end && interval.end !== interval.start ? interval.end : interval.start;
  return interval.start < end && ivEnd > start;
}

function mergePendingIntoDays(days, pendingEvent) {
  const extra = pendingToBooked(pendingEvent);
  if (!extra) return days;
  let found = false;
  const next = days.map((d) => {
    if (d.date !== extra.date) return d;
    found = true;
    const booked = Array.isArray(d.booked) ? d.booked.slice() : [];
    const already = booked.some((b) => b.start === extra.start && b.end === extra.end);
    if (!already) booked.push(extra);
    const intervals = (Array.isArray(d.intervals) && d.intervals.length
      ? d.intervals
      : (d.slots || []).map((start) => ({ start, end: start }))
    ).filter((iv) => !intervalOverlaps(iv, extra.start, extra.end));
    return {
      ...d,
      booked,
      intervals,
      slots: intervals.map((i) => i.start),
    };
  });
  if (!found) {
    next.push({
      date: extra.date,
      slots: [],
      intervals: [],
      booked: [extra],
    });
  }
  return next;
}

function timeInWindow(time, start, end) {
  if (!time || !start) return true;
  if (!end || end === start) return time === start;
  return time >= start && time < end;
}

function formatDayPl(ymd) {
  if (!ymd || ymd.length < 10) return "";
  return ymd.slice(0, 10).split("-").reverse().join(".");
}

const QUICK_HOURS = ["09:00", "10:00", "10:30", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00"];

function mergeDayPlan(booked, free) {
  const items = [
    ...(booked || []).map((item) => ({
      kind: "booked",
      start: item.start,
      end: item.end,
      title: bookedTitle(item),
      details: bookedDetails(item),
      summary: item.summary,
      location: item.location || "",
      phone: extractBookedPhone(item),
      meeting: isInspectionMeeting(item),
    })),
    ...(free || []).map((interval) => ({
      kind: "free",
      start: interval.start,
      end: interval.end && interval.end !== interval.start ? interval.end : "",
    })),
  ];
  items.sort((a, b) => String(a.start).localeCompare(String(b.start)));
  return items;
}

export default function KjAvailabilityCalendar({ onSelectSlot, onOpenBooked, selectedValue, refreshKey = 0, pendingEvent = null }) {
  const now = new Date();
  const [current, setCurrent] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [days, setDays] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pickedDay, setPickedDay] = useState(null);
  const [chosenInterval, setChosenInterval] = useState(null);

  const selectedDate = String(selectedValue || "").slice(0, 10);
  const selectedTime = String(selectedValue || "").slice(11, 16);

  useEffect(() => {
    let cancelled = false;
    const { year, month } = current;
    setLoading(true);
    setError("");
    getGoogleCalendarFreeSlots({
      from: monthStart(year, month),
      to: `${monthEnd(year, month)}T23:59:00`,
    }).then((res) => {
      if (cancelled) return;
      if (!res?.ok) {
        setDays([]);
        setError(res?.error || "Nie udało się pobrać wolnych terminów.");
        return;
      }
      setDays(Array.isArray(res.days) ? res.days : []);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [current.year, current.month, refreshKey]);

  useEffect(() => {
    const extra = pendingToBooked(pendingEvent);
    if (extra?.date) setPickedDay(extra.date);
  }, [pendingEvent]);

  const visibleDays = useMemo(() => mergePendingIntoDays(days, pendingEvent), [days, pendingEvent]);

  const slotsByDate = useMemo(() => {
    const map = new Map();
    visibleDays.forEach((d) => {
      const intervals = Array.isArray(d.intervals) && d.intervals.length
        ? d.intervals
        : (d.slots || []).map((start) => ({ start, end: start }));
      map.set(d.date, intervals);
    });
    return map;
  }, [visibleDays]);

  const bookedByDate = useMemo(() => {
    const map = new Map();
    visibleDays.forEach((d) => map.set(d.date, Array.isArray(d.booked) ? d.booked : []));
    return map;
  }, [visibleDays]);

  const cells = useMemo(() => {
    const { year, month } = current;
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const mondayPad = (first.getDay() + 6) % 7;
    const list = [];
    for (let i = 0; i < mondayPad; i += 1) list.push({ key: `pad-${i}`, date: null });
    for (let d = 1; d <= last.getDate(); d += 1) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      list.push({
        key: dateStr,
        date: d,
        dateStr,
        slots: slotsByDate.get(dateStr) || [],
        booked: bookedByDate.get(dateStr) || [],
      });
    }
    return list;
  }, [current, slotsByDate, bookedByDate]);

  const pickedSlots = pickedDay ? slotsByDate.get(pickedDay) || [] : [];
  const pickedBooked = pickedDay ? bookedByDate.get(pickedDay) || [] : [];
  const pickedPlan = mergeDayPlan(pickedBooked, pickedSlots);
  const today = todayStr();

  const goPrev = () => {
    setPickedDay(null);
    setCurrent((prev) => (
      prev.month === 0 ? { year: prev.year - 1, month: 11 } : { year: prev.year, month: prev.month - 1 }
    ));
  };

  const goNext = () => {
    setPickedDay(null);
    setCurrent((prev) => (
      prev.month === 11 ? { year: prev.year + 1, month: 0 } : { year: prev.year, month: prev.month + 1 }
    ));
  };

  return (
    <div className="kj-avail">
      <div className="kj-avail__toolbar">
        <button type="button" className="kj-avail__nav" onClick={goPrev} aria-label="Poprzedni miesiąc">‹</button>
        <div className="kj-avail__title">
          {MONTH_NAMES[current.month]} {current.year}
        </div>
        <button type="button" className="kj-avail__nav" onClick={goNext} aria-label="Następny miesiąc">›</button>
      </div>
      <p className="kj-avail__hint">
        Przeglądy po 5 h: pn 13–18, wt 9–14, śr–pt 13–18, sob 9–14. Niedziela wolna. Zajęte okna pokazują dane klienta. Kliknij wolny zakres, potem możesz zmienić godzinę (np. 9:00) przed rezerwacją.
      </p>
      {loading ? <div className="kj-avail__status">Ładowanie wolnych terminów…</div> : null}
      {error ? <div className="kj-avail__error">{error}</div> : null}
      <div className="kj-avail__grid">
        {DAY_NAMES.map((name) => (
          <div key={name} className="kj-avail__dow">{name}</div>
        ))}
        {cells.map((cell) => {
          if (!cell.date) return <div key={cell.key} className="kj-avail__day kj-avail__day--empty" />;
          const hasSlots = cell.slots.length > 0;
          const hasBooked = cell.booked.length > 0;
          const hasMeeting = cell.booked.some((item) => isInspectionMeeting(item));
          const isPast = cell.dateStr < today;
          const isPicked = pickedDay === cell.dateStr;
          const isSelected = selectedDate === cell.dateStr;
          const who = hasBooked && !hasSlots ? bookedTitle(cell.booked[0]) : "";
          const extra = hasBooked && !hasSlots && cell.booked.length > 1 ? ` +${cell.booked.length - 1}` : "";
          return (
            <button
              key={cell.key}
              type="button"
              disabled={!hasSlots && !hasBooked}
              className={[
                "kj-avail__day",
                hasSlots ? "kj-avail__day--free" : "",
                hasBooked && !hasSlots ? (hasMeeting ? "kj-avail__day--meeting" : "kj-avail__day--booked") : "",
                isPast ? "kj-avail__day--past" : "",
                isPicked ? "kj-avail__day--picked" : "",
                isSelected ? "kj-avail__day--selected" : "",
              ].filter(Boolean).join(" ")}
              onClick={() => setPickedDay(cell.dateStr)}
            >
              <span className="kj-avail__day-num">{cell.date}</span>
              {hasSlots ? <small className="kj-avail__day-free">wolny</small> : null}
              {!hasSlots && hasBooked ? <small className="kj-avail__day-who">{who}{extra}</small> : null}
            </button>
          );
        })}
      </div>
      {pickedDay ? (
        <div className="kj-avail__slots">
          <div className="kj-avail__slots-title">
            Plan dnia {pickedDay.split("-").reverse().join(".")}
          </div>
          {pickedPlan.length === 0 ? (
            <div className="kj-avail__status">Brak wpisów w tym dniu.</div>
          ) : (
            <div className="kj-avail__plan">
              {pickedPlan.map((item, idx) => {
                if (item.kind === "booked") {
                  const looksLikeClient = Boolean(item.phone)
                    || /umowion/i.test(String(item.summary || "").normalize("NFD").replace(/[\u0300-\u036f]/g, ""));
                  const openClient = looksLikeClient && typeof onOpenBooked === "function";
                  const Row = openClient ? "button" : "div";
                  return (
                    <Row
                      key={`b-${item.start}-${item.end}-${idx}`}
                      type={openClient ? "button" : undefined}
                      className={`kj-avail__row kj-avail__row--booked${item.meeting ? " kj-avail__row--meeting" : ""}${openClient ? " kj-avail__row--link" : ""}`}
                      onClick={openClient ? () => onOpenBooked(item) : undefined}
                    >
                      <div className="kj-avail__row-badge">Zajęte</div>
                      <div className="kj-avail__row-time">{item.start}–{item.end}</div>
                      <div className="kj-avail__row-title">{item.title}</div>
                      {item.details.length > 0 ? (
                        <div className="kj-avail__row-meta">{item.details.join(" · ")}</div>
                      ) : null}
                      {openClient ? (
                        <div className="kj-avail__row-meta">Kliknij, aby otworzyć kartę klienta</div>
                      ) : null}
                    </Row>
                  );
                }
                const time = item.start;
                const value = `${pickedDay}T${time}`;
                const intervalEnd = item.end || "";
                const active = chosenInterval
                  ? chosenInterval.date === pickedDay
                    && chosenInterval.start === item.start
                    && (chosenInterval.end || "") === intervalEnd
                  : selectedDate === pickedDay && selectedTime === time;
                const isPastSlot = pickedDay < today;
                const label = item.end ? `${item.start}–${item.end}` : item.start;
                return (
                  <button
                    key={`f-${value}-${item.end || ""}`}
                    type="button"
                    disabled={isPastSlot}
                    className={`kj-avail__row kj-avail__row--free${active ? " kj-avail__row--active" : ""}`}
                    onClick={() => {
                      setChosenInterval({ date: pickedDay, start: item.start, end: intervalEnd });
                      onSelectSlot?.(value);
                    }}
                  >
                    <div className="kj-avail__row-badge">Wolne</div>
                    <div className="kj-avail__row-time">{label}</div>
                    <div className="kj-avail__row-title">Przegląd do rezerwacji</div>
                    <div className="kj-avail__row-meta">Kliknij, potem zmień godzinę jeśli trzeba</div>
                  </button>
                );
              })}
            </div>
          )}
          {selectedDate === pickedDay || (chosenInterval && chosenInterval.date === pickedDay) ? (
            <div className="kj-avail__time-edit">
              <div className="kj-avail__time-edit-title">
                Godzina wizyty {formatDayPl(pickedDay)}
                {chosenInterval?.start && chosenInterval?.end
                  ? ` · okno ${chosenInterval.start}–${chosenInterval.end}`
                  : ""}
              </div>
              <div className="kj-avail__time-edit-row">
                <label className="kj-avail__time-edit-label" htmlFor={`kj-visit-time-${pickedDay}`}>
                  Godzina
                </label>
                <input
                  id={`kj-visit-time-${pickedDay}`}
                  type="time"
                  className="kj-avail__time-edit-input"
                  step="300"
                  value={selectedDate === pickedDay ? selectedTime : (chosenInterval?.start || "")}
                  onChange={(e) => {
                    const hhmm = String(e.target.value || "").slice(0, 5);
                    if (!hhmm) return;
                    onSelectSlot?.(`${pickedDay}T${hhmm}`);
                  }}
                />
              </div>
              <div className="kj-avail__time-chips" role="group" aria-label="Szybkie godziny">
                {QUICK_HOURS.map((hhmm) => (
                  <button
                    key={hhmm}
                    type="button"
                    className={`kj-avail__time-chip${selectedTime === hhmm && selectedDate === pickedDay ? " kj-avail__time-chip--on" : ""}`}
                    onClick={() => onSelectSlot?.(`${pickedDay}T${hhmm}`)}
                  >
                    {hhmm}
                  </button>
                ))}
              </div>
              {selectedDate === pickedDay && selectedTime && chosenInterval
                && !timeInWindow(selectedTime, chosenInterval.start, chosenInterval.end) ? (
                <div className="kj-avail__time-warn" role="status">
                  {selectedTime} jest poza oknem {chosenInterval.start}
                  {chosenInterval.end ? `–${chosenInterval.end}` : ""} — możesz i tak zarezerwować.
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
