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
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Info,
  Moon,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  toISODate,
  fromISODate,
  nightsBetween,
  eachNight,
  addDays as cottageAddDays,
} from "@/lib/cottage";
import { useIsMobile } from "@/hooks/use-mobile";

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
  const isMobile = useIsMobile();
  const todayISO = toISODate(new Date());

  const [cursor, setCursor] = useState(() =>
    checkIn ? startOfMonth(fromISODate(checkIn)) : startOfMonth(new Date())
  );
  const [hover, setHover] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const displayedMonths = isMobile ? 1 : months;

  const monthGrids = useMemo(() => {
    return Array.from({ length: displayedMonths }, (_, i) => {
      const mStart = addMonths(cursor, i);
      const first = startOfMonth(mStart);
      const last = endOfMonth(mStart);
      const days = eachDayOfInterval({ start: first, end: last });
      const lead = getDay(first); // 0 = Sunday
      return { key: format(mStart, "yyyy-MM"), label: format(mStart, "MMMM yyyy"), days, lead };
    });
  }, [cursor, displayedMonths]);

  // Quick jump tabs for the upcoming 12 months (1-year rolling booking horizon)
  const quickMonths = useMemo(() => {
    const start = startOfMonth(new Date());
    return Array.from({ length: 12 }, (_, offset) => {
      const m = addMonths(start, offset);
      return {
        date: m,
        label: format(m, "MMM yyyy"),
        shortLabel: format(m, "MMM"),
        isCurrent: isSameMonth(cursor, m),
      };
    });
  }, [cursor]);

  // Quick getaway preset chips (e.g. This weekend, Next weekend, 2 nights escape)
  const presets = useMemo(() => {
    const list: { id: string; label: string; icon: string; checkIn: string; checkOut: string }[] = [];
    const today = new Date();
    const todayStr = toISODate(today);

    function isRangeAvailable(start: string, end: string) {
      const nights = eachNight(start, end);
      if (nights.length < minNights) return false;
      for (const n of nights) {
        if (n <= todayStr || unavailable.has(n)) return false;
      }
      return true;
    }

    // 1. This weekend (Friday to Sunday or Saturday to Monday)
    const day = today.getDay(); // 0 Sun, 1 Mon, ... 5 Fri, 6 Sat
    const daysToFri = (5 - day + 7) % 7;
    const thisFri = new Date(today);
    thisFri.setDate(today.getDate() + (day === 6 ? 0 : daysToFri === 0 ? 0 : daysToFri));
    const thisSun = new Date(thisFri);
    thisSun.setDate(thisFri.getDate() + Math.max(2, minNights));

    const s1 = toISODate(thisFri);
    const e1 = toISODate(thisSun);
    if (s1 > todayStr && isRangeAvailable(s1, e1)) {
      list.push({ id: "this-weekend", label: "This weekend", icon: "✨", checkIn: s1, checkOut: e1 });
    }

    // 2. Next weekend
    const nextFri = new Date(thisFri);
    nextFri.setDate(thisFri.getDate() + 7);
    const nextSun = new Date(nextFri);
    nextSun.setDate(nextFri.getDate() + Math.max(2, minNights));
    const s2 = toISODate(nextFri);
    const e2 = toISODate(nextSun);
    if (s2 > todayStr && isRangeAvailable(s2, e2)) {
      list.push({ id: "next-weekend", label: "Next weekend", icon: "🌿", checkIn: s2, checkOut: e2 });
    }

    // 3. Earliest available minNights escape
    let candidate = new Date(today);
    candidate.setDate(candidate.getDate() + 1);
    for (let i = 0; i < 21; i++) {
      const cs = toISODate(candidate);
      const ce = cottageAddDays(cs, minNights);
      if (isRangeAvailable(cs, ce) && cs !== s1 && cs !== s2) {
        list.push({
          id: "quick-escape",
          label: `${minNights === 1 ? "1-night" : `${minNights}-night`} escape`,
          icon: "⚡",
          checkIn: cs,
          checkOut: ce,
        });
        break;
      }
      candidate.setDate(candidate.getDate() + 1);
    }

    return list;
  }, [unavailable, minNights]);

  const rangeEnd = checkOut ?? (checkIn && hover && hover > checkIn ? hover : null);

  function inRange(iso: string) {
    if (!checkIn || !rangeEnd) return false;
    return iso >= checkIn && iso <= rangeEnd;
  }

  function handleDayClick(iso: string) {
    if (iso <= todayISO || unavailable.has(iso)) return;

    if (!checkIn || (checkIn && checkOut)) {
      setNotice(null);
      onPick(iso, null);
      return;
    }

    // Picking checkout
    if (iso <= checkIn) {
      setNotice(null);
      onPick(iso, null);
      return;
    }

    const n = nightsBetween(checkIn, iso);
    if (n > maxNights) {
      setNotice(`Maximum stay is ${maxNights} nights.`);
      onPick(iso, null);
      return;
    }

    // All nights between must be available (checkout day itself may be unavailable)
    let cur = checkIn;
    let ok = true;
    while (cur < iso) {
      if (unavailable.has(cur)) {
        ok = false;
        break;
      }
      cur = cottageAddDays(cur, 1);
    }

    if (!ok) {
      setNotice("Some nights in this range are already booked. Picked new check-in date.");
      onPick(iso, null);
      return;
    }

    if (n < minNights) {
      const minValidDate = cottageAddDays(checkIn, minNights);
      const formattedMin = format(fromISODate(minValidDate), "EEE, d MMM");
      setNotice(`Minimum stay is ${minNights} nights. Please choose checkout on or after ${formattedMin}.`);
      return;
    }

    setNotice(null);
    onPick(checkIn, iso);
  }

  function applyPreset(p: { checkIn: string; checkOut: string }) {
    setNotice(null);
    setCursor(startOfMonth(fromISODate(p.checkIn)));
    onPick(p.checkIn, p.checkOut);
  }

  function clearDates() {
    setNotice(null);
    onPick(null, null);
  }

  const maxFutureMonth = addMonths(startOfMonth(new Date()), 11);
  const canGoBack = cursor > addMonths(startOfMonth(new Date()), 0);
  const canGoForward = cursor < maxFutureMonth;
  const stayNights = checkIn && checkOut ? nightsBetween(checkIn, checkOut) : 0;

  return (
    <div className="w-full max-w-full overflow-hidden">
      {/* ── Mobile-First Interactive Status & Preset Header ── */}
      <div className="rounded-2xl border border-border bg-card/90 p-3 sm:p-4 shadow-xs backdrop-blur-xs">
        {/* Check-In / Check-Out tactile cards */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3">
          {/* Check-In Card */}
          <div
            onClick={() => onPick(null, null)}
            className={cn(
              "relative cursor-pointer rounded-xl border p-2.5 sm:p-3 transition-all",
              !checkIn
                ? "border-ember bg-ember-soft/50 ring-2 ring-ember/30 shadow-xs"
                : "border-border bg-sand/30 hover:border-gold/50"
            )}
            role="button"
            tabIndex={0}
            aria-label="Check-in date"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-xs">
                <Calendar className="h-3 w-3 text-ember" /> Check-in
              </span>
              {!checkIn && <span className="h-2 w-2 rounded-full bg-ember animate-pulse" />}
            </div>
            <p className="mt-1 font-display text-sm font-semibold text-bark sm:text-base">
              {checkIn ? format(fromISODate(checkIn), "EEE, d MMM") : "Select date"}
            </p>
            <p className="text-[10px] text-muted-foreground sm:text-xs">From 12:00 PM</p>
          </div>

          {/* Check-Out Card */}
          <div
            onClick={() => checkIn && !checkOut ? null : onPick(checkIn, null)}
            className={cn(
              "relative cursor-pointer rounded-xl border p-2.5 sm:p-3 transition-all",
              checkIn && !checkOut
                ? "border-ember bg-ember-soft/50 ring-2 ring-ember/30 shadow-xs"
                : "border-border bg-sand/30 hover:border-gold/50"
            )}
            role="button"
            tabIndex={0}
            aria-label="Check-out date"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-xs">
                <Calendar className="h-3 w-3 text-ember" /> Check-out
              </span>
              {checkIn && !checkOut && <span className="h-2 w-2 rounded-full bg-ember animate-pulse" />}
            </div>
            <p className="mt-1 font-display text-sm font-semibold text-bark sm:text-base">
              {checkOut ? format(fromISODate(checkOut), "EEE, d MMM") : checkIn ? "Select date" : "—"}
            </p>
            <p className="text-[10px] text-muted-foreground sm:text-xs">By 11:00 AM</p>
          </div>
        </div>

        {/* Sub-bar: Night duration badge & reset button */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-bark">
            {checkIn && checkOut ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-ember px-2.5 py-0.5 text-xs font-semibold text-primary-foreground shadow-2xs">
                <Moon className="h-3 w-3" /> {stayNights} night{stayNights > 1 ? "s" : ""} stay
              </span>
            ) : checkIn ? (
              <span className="inline-flex items-center gap-1 font-semibold text-ember">
                <Moon className="h-3 w-3" /> Select check-out (min {minNights} night{minNights > 1 ? "s" : ""})
              </span>
            ) : (
              <span className="text-muted-foreground">
                Tap a date to set check-in · Min {minNights} night{minNights > 1 ? "s" : ""} stay
              </span>
            )}
          </div>

          {(checkIn || checkOut) && (
            <button
              type="button"
              onClick={clearDates}
              className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground transition hover:text-bark active:scale-95"
            >
              <RotateCcw className="h-3 w-3" /> Clear dates
            </button>
          )}
        </div>

        {/* Quick getaway presets chips (Mobile-friendly shortcuts) */}
        {presets.length > 0 && !checkOut && (
          <div
            className="mt-3.5 flex w-full max-w-full min-w-0 items-center gap-2 overflow-x-auto py-1.5 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none", overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch" }}
          >
            <span className="shrink-0 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-deep">
              <Sparkles className="h-4 w-4 text-gold-deep shrink-0" /> Quick:
            </span>
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => applyPreset(p)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-sand/60 px-4 py-2.5 text-xs sm:text-sm font-semibold text-bark shadow-2xs transition hover:border-gold hover:bg-sand active:scale-95 min-h-[38px]"
              >
                <span className="text-base">{p.icon}</span>
                <span>{p.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Inline validation alert */}
        {notice && (
          <div className="mt-2.5 flex items-center gap-2 rounded-xl border border-destructive/20 bg-destructive/10 px-3 py-2 text-xs text-destructive animate-in fade-in duration-200">
            <Info className="h-4 w-4 shrink-0" />
            <span className="flex-1 font-medium">{notice}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-destructive/70 transition hover:text-destructive"
              aria-label="Dismiss notice"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* ── Month Navigation & Quick-Jump Tabs ── */}
      {/* Mobile view: Jump buttons & month arrow controls */}
      <div className="mt-4 flex w-full max-w-full items-center justify-between gap-2.5 sm:hidden">
        <div
          className="flex flex-1 min-w-0 items-center gap-1.5 overflow-x-auto py-1.5 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none", overscrollBehaviorX: "contain", WebkitOverflowScrolling: "touch" }}
        >
          {quickMonths.map((qm) => (
            <button
              key={qm.label}
              type="button"
              onClick={() => setCursor(qm.date)}
              className={cn(
                "shrink-0 rounded-full px-4 py-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-all shadow-2xs min-h-[38px]",
                qm.isCurrent
                  ? "bg-bark text-cream shadow-xs scale-[1.02] ring-1 ring-gold/40"
                  : "bg-sand/70 text-cocoa hover:bg-sand hover:text-bark"
              )}
            >
              {qm.shortLabel}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5 shrink-0 pl-1">
          <button
            type="button"
            onClick={() => canGoBack && setCursor(addMonths(cursor, -1))}
            disabled={!canGoBack}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-bark shadow-2xs transition hover:bg-sand disabled:opacity-30 active:scale-95"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => canGoForward && setCursor(addMonths(cursor, 1))}
            disabled={!canGoForward}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-border bg-card text-bark shadow-2xs transition hover:bg-sand disabled:opacity-30 active:scale-95"
            aria-label="Next month"
          >
            <ChevronRight className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Desktop view: Navigation header */}
      <div className="mt-4 hidden items-center justify-between sm:flex">
        <button
          type="button"
          onClick={() => canGoBack && setCursor(addMonths(cursor, -1))}
          disabled={!canGoBack}
          className="rounded-full border border-border bg-card p-2 transition hover:bg-sand disabled:opacity-30"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2">
          {quickMonths.slice(0, 4).map((qm) => (
            <button
              key={qm.label}
              type="button"
              onClick={() => setCursor(qm.date)}
              className={cn(
                "rounded-full px-4 py-1.5 text-xs font-semibold transition-all",
                qm.isCurrent
                  ? "bg-bark text-cream shadow-xs"
                  : "bg-sand/60 text-cocoa hover:bg-sand hover:text-bark"
              )}
            >
              {qm.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => canGoForward && setCursor(addMonths(cursor, 1))}
          disabled={!canGoForward}
          className="rounded-full border border-border bg-card p-2 transition hover:bg-sand disabled:opacity-30"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      {/* ── Calendar Grids with Continuous Range Ribbon ── */}
      <div className={cn("mt-4 grid gap-6 w-full max-w-full min-w-0", displayedMonths > 1 ? "sm:grid-cols-2" : "")}>
        {monthGrids.map((g, idx) => (
          <div key={g.key} className={cn("select-none w-full max-w-full min-w-0", idx > 0 && "hidden sm:block")}>
            <p className="mb-2 text-center font-display text-base font-semibold text-bark">
              {g.label}
            </p>
            <div className="grid grid-cols-7 gap-y-1 text-center w-full max-w-full">
              {WEEKDAYS.map((d) => (
                <span
                  key={d}
                  className="py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"
                >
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
                const colIndex = getDay(d);
                const hasBothPicked = !!(checkIn && checkOut);

                return (
                  <div
                    key={iso}
                    className="relative flex items-center justify-center py-0.5 sm:py-1"
                  >
                    {/* Seamless continuous range ribbon */}
                    {hasBothPicked && selectedStart && (
                      <div className="absolute inset-y-0.5 right-0 w-1/2 bg-ember-soft" />
                    )}
                    {hasBothPicked && selectedEnd && (
                      <div className="absolute inset-y-0.5 left-0 w-1/2 bg-ember-soft" />
                    )}
                    {between && (
                      <div
                        className={cn(
                          "absolute inset-y-0.5 inset-x-0 bg-ember-soft",
                          colIndex === 0 && "rounded-l-full",
                          colIndex === 6 && "rounded-r-full"
                        )}
                      />
                    )}

                    {/* Day touch cell */}
                    <button
                      type="button"
                      onClick={() => handleDayClick(iso)}
                      onMouseEnter={() => setHover(iso)}
                      onMouseLeave={() => setHover(null)}
                      disabled={disabled}
                      aria-label={format(d, "EEEE, d MMMM yyyy")}
                      aria-disabled={disabled}
                      className={cn(
                        "relative z-10 flex h-8 w-8 min-[380px]:h-9 min-[380px]:w-9 sm:h-10 sm:w-10 max-w-full items-center justify-center rounded-full text-xs sm:text-sm font-medium transition-all select-none",
                        disabled &&
                          "cursor-not-allowed text-muted-foreground/35 line-through decoration-muted-foreground/30",
                        !disabled &&
                          !selectedStart &&
                          !selectedEnd &&
                          !between &&
                          "text-bark hover:bg-sand active:scale-95",
                        between && "text-bark font-semibold hover:bg-ember hover:text-primary-foreground",
                        (selectedStart || selectedEnd) &&
                          "bg-ember font-bold text-primary-foreground shadow-sm scale-105",
                        isToday &&
                          !disabled &&
                          !selectedStart &&
                          !selectedEnd &&
                          "ring-1.5 ring-inset ring-gold font-bold text-gold-deep"
                      )}
                    >
                      <span>{d.getDate()}</span>
                      {blocked && !past && (
                        <span className="absolute bottom-1 h-1 w-1 rounded-full bg-ember/70" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* ── Responsive Legend ── */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-3 text-xs text-muted-foreground">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full bg-ember" /> Selected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full bg-ember-soft border border-ember/30" /> Stay
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border border-border bg-card" /> Available
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full bg-sand text-[9px] line-through text-muted-foreground text-center leading-3">✕</span> Booked
          </span>
        </div>
        <span className="text-[11px] text-muted-foreground">
          Nilgiris time (IST)
        </span>
      </div>
    </div>
  );
}

export function useMonthLabel(d: Date) {
  return isSameMonth(d, new Date()) ? "This month" : format(d, "MMMM");
}
