"use client";

import { useMemo, useState } from "react";
import {
  addMonths,
  startOfMonth,
  eachDayOfInterval,
  endOfMonth,
  getDay,
  format,
  isSameMonth,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { toISODate, fromISODate, nightsBetween } from "@/lib/cottage";

type Props = {
  unavailable: Set<string>; // YYYY-MM-DD blocked/booked nights (checkout day allowed)
  checkIn: string | null;
  checkOut: string | null;
  onPick: (checkIn: string | null, checkOut: string | null) => void;
  months?: number;
  minNights?: number;
  maxNights?: number;
};

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

export default function AvailabilityCalendar({
  unavailable,
  checkIn,
  checkOut,
  onPick,
  months = 2,
  minNights = 2,
  maxNights = 14,
}: Props) {
  const todayISO = toISODate(new Date());
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const [hover, setHover] = useState<string | null>(null);

  const monthGrids = useMemo(() => {
    return Array.from({ length: months }, (_, i) => {
      const mStart = addMonths(cursor, i);
      const first = startOfMonth(mStart);
      const last = endOfMonth(mStart);
      const days = eachDayOfInterval({ start: first, end: last });
      const lead = getDay(first); // 0 = Sunday
      return { key: format(mStart, "yyyy-MM"), label: format(mStart, "MMMM yyyy"), days, lead };
    });
  }, [cursor, months]);

  const rangeEnd = checkOut ?? (checkIn && hover && hover > checkIn ? hover : null);

  function inRange(iso: string) {
    if (!checkIn || !rangeEnd) return false;
    return iso >= checkIn && iso <= rangeEnd;
  }

  function handleDayClick(iso: string) {
    if (iso <= todayISO || unavailable.has(iso)) return;
    if (!checkIn || (checkIn && checkOut)) {
      onPick(iso, null);
      return;
    }
    // picking checkout
    if (iso <= checkIn) {
      onPick(iso, null);
      return;
    }
    const n = nightsBetween(checkIn, iso);
    if (n > maxNights) {
      onPick(iso, null); // restart check-in from clicked date
      return;
    }
    // all nights between must be available (checkout day itself may be unavailable)
    let cur = checkIn;
    let ok = true;
    while (cur < iso) {
      if (unavailable.has(cur)) {
        ok = false;
        break;
      }
      cur = nextDay(cur);
    }
    if (!ok) {
      onPick(iso, null); // restart from this date
      return;
    }
    if (n < minNights) {
      onPick(checkIn, null); // ignore too-short, keep start
      return;
    }
    onPick(checkIn, iso);
  }

  function nextDay(iso: string) {
    const d = fromISODate(iso);
    d.setDate(d.getDate() + 1);
    return toISODate(d);
  }

  const canGoBack = cursor > addMonths(startOfMonth(new Date()), 0);

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button
          onClick={() => canGoBack && setCursor(addMonths(cursor, -1))}
          disabled={!canGoBack}
          className="rounded-full border border-border bg-card p-2 transition hover:bg-sand disabled:opacity-30"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <p className="text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {checkIn && checkOut
            ? `${format(fromISODate(checkIn), "d MMM")} → ${format(fromISODate(checkOut), "d MMM yyyy")}`
            : checkIn
              ? "Select your checkout date"
              : "Select your check-in date"}
        </p>
        <button
          onClick={() => setCursor(addMonths(cursor, 1))}
          className="rounded-full border border-border bg-card p-2 transition hover:bg-sand"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className={cn("grid gap-6", months > 1 ? "sm:grid-cols-2" : "")}>
        {monthGrids.map((g) => (
          <div key={g.key}>
            <p className="mb-2 text-center font-display text-base font-semibold text-bark">
              {g.label}
            </p>
            <div className="grid grid-cols-7 gap-y-1 text-center">
              {WEEKDAYS.map((d) => (
                <span key={d} className="py-1 text-[11px] font-semibold uppercase text-muted-foreground">
                  {d}
                </span>
              ))}
              {Array.from({ length: g.lead }).map((_, i) => (
                <span key={`lead-${i}`} />
              ))}
              {g.days.map((d) => {
                const iso = toISODate(d);
                const past = iso <= todayISO;
                const blocked = unavailable.has(iso);
                const disabled = past || blocked;
                const selectedStart = iso === checkIn;
                const selectedEnd = iso === checkOut;
                const between = inRange(iso) && !selectedStart && !selectedEnd;
                const isToday = iso === todayISO;

                return (
                  <button
                    key={iso}
                    onClick={() => handleDayClick(iso)}
                    onMouseEnter={() => setHover(iso)}
                    onMouseLeave={() => setHover(null)}
                    disabled={disabled}
                    aria-label={format(d, "EEEE, d MMMM yyyy")}
                    aria-disabled={disabled}
                    className={cn(
                      "relative mx-auto flex h-9 w-9 items-center justify-center rounded-full text-sm transition-colors sm:h-10 sm:w-10",
                      disabled && "cursor-not-allowed text-muted-foreground/40 line-through decoration-muted-foreground/30",
                      !disabled && "text-bark hover:bg-ember hover:text-primary-foreground",
                      between && "rounded-none bg-ember-soft text-bark hover:bg-ember hover:text-primary-foreground",
                      (selectedStart || selectedEnd) && "bg-ember font-semibold text-primary-foreground",
                      isToday && !disabled && "ring-1 ring-inset ring-gold"
                    )}
                  >
                    {d.getDate()}
                    {blocked && !past && (
                      <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-ember/70" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 rounded-full bg-ember" /> Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 rounded-full bg-ember-soft" /> Your stay
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 rounded-full border border-border bg-card" /> Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3.5 w-3.5 rounded-full bg-sand" /> Booked / blocked
        </span>
      </div>
    </div>
  );
}

export function useMonthLabel(d: Date) {
  return isSameMonth(d, new Date()) ? "This month" : format(d, "MMMM");
}
