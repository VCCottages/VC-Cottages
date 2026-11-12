"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Ban, CalendarCheck2, Home, Bed, Plus, Trash2, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR, formatDateShort, eachNight } from "@/lib/cottage";
import type { AdminBooking, BlockedDateRecord } from "@/types/admin";

interface InteractiveCalendarProps {
  bookings: AdminBooking[];
  blocked: BlockedDateRecord[];
  onAddBlock: (date: string, reason: string) => Promise<void>;
  onRemoveBlock: (date: string) => Promise<void>;
  onSelectBooking?: (booking: AdminBooking) => void;
}

export function InteractiveCalendar({
  bookings,
  blocked,
  onAddBlock,
  onRemoveBlock,
  onSelectBooking,
}: InteractiveCalendarProps) {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [quickReason, setQuickReason] = useState("Owner hold");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Month navigation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  function prevMonth() {
    setCurrentDate(new Date(year, month - 1, 1));
  }
  function nextMonth() {
    setCurrentDate(new Date(year, month + 1, 1));
  }
  function goToToday() {
    setCurrentDate(new Date());
  }

  // Pre-calculate occupancy per date (YYYY-MM-DD)
  const occupancyMap = useMemo(() => {
    const map = new Map<
      string,
      {
        villaBooking?: AdminBooking;
        roomBookings: AdminBooking[];
        blocked?: BlockedDateRecord;
      }
    >();

    // Index blocked dates
    for (const b of blocked) {
      const entry = map.get(b.date) ?? { roomBookings: [] };
      entry.blocked = b;
      map.set(b.date, entry);
    }

    // Index confirmed bookings for each night
    for (const b of bookings) {
      if (b.status !== "CONFIRMED") continue;
      const nights = eachNight(b.checkIn, b.checkOut);
      for (const n of nights) {
        const entry = map.get(n) ?? { roomBookings: [] };
        if (b.mode === "VILLA" || b.mode === "villa") {
          entry.villaBooking = b;
        } else {
          entry.roomBookings.push(b);
        }
        map.set(n, entry);
      }
    }

    return map;
  }, [bookings, blocked]);

  // Calendar matrix calculation
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay(); // 0 is Sunday
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: Array<{ day: number; dateStr: string; isCurrentMonth: boolean }> = [];

    // Prev month padding
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const prevM = month === 0 ? 12 : month;
      const prevY = month === 0 ? year - 1 : year;
      const dateStr = `${prevY}-${String(prevM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({ day: d, dateStr, isCurrentMonth: false });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({ day: d, dateStr, isCurrentMonth: true });
    }

    // Next month padding to fill 35 or 42 cells
    const remaining = 42 - days.length;
    for (let d = 1; d <= remaining && days.length < 35; d++) {
      const nextM = month === 11 ? 1 : month + 2;
      const nextY = month === 11 ? year + 1 : year;
      const dateStr = `${nextY}-${String(nextM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({ day: d, dateStr, isCurrentMonth: false });
    }

    return days;
  }, [year, month]);

  const selectedOccupancy = selectedDate ? occupancyMap.get(selectedDate) : null;
  const monthName = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const todayStr = new Date().toISOString().slice(0, 10);

  return (
    <div className="space-y-4">
      {/* Calendar Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
        <div className="flex items-center gap-2">
          <h3 className="font-display text-xl font-semibold text-bark">{monthName}</h3>
          <button
            onClick={goToToday}
            className="rounded-lg border border-border bg-sand/60 px-2.5 py-1 text-xs font-semibold text-bark hover:bg-sand"
          >
            Today
          </button>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-emerald-500/80" /> Entire Villa Booked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-amber-500/80" /> Rooms Booked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full bg-rose-500/80" /> Owner Hold / Blocked
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-full border border-border bg-background" /> Available
          </span>
        </div>

        {/* Prev / Next buttons */}
        <div className="flex items-center gap-1">
          <button
            onClick={prevMonth}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-bark hover:bg-sand transition"
            aria-label="Previous month"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={nextMonth}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-background text-bark hover:bg-sand transition"
            aria-label="Next month"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Grid Layout: Calendar + Side Inspector */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Main 7-day Month Grid */}
        <div className="lg:col-span-2 overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <div className="min-w-[280px]">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-border bg-sand/40 text-center text-xs font-semibold text-cocoa">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <div key={day} className="py-2 sm:py-2.5 text-[11px] sm:text-xs">
                {day}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 divide-x divide-y divide-border/60">
            {calendarDays.map((c) => {
              const occ = occupancyMap.get(c.dateStr);
              const isToday = c.dateStr === todayStr;
              const isSelected = c.dateStr === selectedDate;
              const hasVilla = !!occ?.villaBooking;
              const roomCount = occ?.roomBookings.length ?? 0;
              const isBlocked = !!occ?.blocked;

              return (
                <button
                  key={c.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(c.dateStr)}
                  className={cn(
                    "group relative flex min-h-[56px] sm:min-h-[84px] flex-col justify-between p-1 sm:p-2 text-left transition hover:bg-sand/40 focus:outline-hidden",
                    !c.isCurrentMonth && "bg-muted/30 text-muted-foreground/40",
                    isSelected && "ring-2 ring-inset ring-ember bg-amber-500/5",
                    isToday && "font-bold text-bark"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[11px] sm:text-xs",
                        isToday ? "bg-bark text-cream font-bold" : "text-bark"
                      )}
                    >
                      {c.day}
                    </span>
                    {isToday && (
                      <span className="hidden sm:inline text-[9px] uppercase tracking-wider text-muted-foreground">
                        Today
                      </span>
                    )}
                  </div>

                  {/* Status badges inside cell */}
                  <div className="mt-0.5 sm:mt-1 space-y-0.5 sm:space-y-1">
                    {hasVilla && (
                      <div className="flex items-center justify-center sm:justify-start gap-1 rounded bg-emerald-500/15 px-1 sm:px-1.5 py-0.5 text-[10px] font-semibold text-emerald-800 dark:text-emerald-300">
                        <Home className="h-2.5 w-2.5 shrink-0" />
                        <span className="hidden sm:inline truncate">
                          {occ.villaBooking?.source && occ.villaBooking.source !== "DIRECT"
                            ? occ.villaBooking.source === "AIRBNB"
                              ? "Airbnb"
                              : occ.villaBooking.source === "BOOKING_COM"
                              ? "Booking"
                              : occ.villaBooking.source
                            : "Villa"}
                        </span>
                      </div>
                    )}
                    {roomCount > 0 && (
                      <div className="flex items-center justify-center sm:justify-start gap-1 rounded bg-amber-500/15 px-1 sm:px-1.5 py-0.5 text-[10px] font-semibold text-amber-800 dark:text-amber-300">
                        <Bed className="h-2.5 w-2.5 shrink-0" />
                        <span className="hidden sm:inline truncate">{roomCount} Room{roomCount > 1 ? "s" : ""}</span>
                        <span className="sm:hidden text-[9px] font-mono leading-none">{roomCount}</span>
                      </div>
                    )}
                    {isBlocked && (
                      <div className="flex items-center justify-center sm:justify-start gap-1 rounded bg-rose-500/15 px-1 sm:px-1.5 py-0.5 text-[10px] font-semibold text-rose-800 dark:text-rose-300">
                        <Ban className="h-2.5 w-2.5 shrink-0" />
                        <span className="hidden sm:inline truncate">Blocked</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          </div>
        </div>

        {/* Selected Day Inspector / Action Sidebar */}
        <div className="rounded-2xl border border-border bg-card p-5">
          {selectedDate ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h4 className="font-display text-base font-semibold text-bark">
                    {formatDateShort(selectedDate)}
                  </h4>
                  <p className="text-xs text-muted-foreground font-mono">{selectedDate}</p>
                </div>
                <button
                  onClick={() => setSelectedDate(null)}
                  className="rounded-lg p-1 text-muted-foreground hover:bg-sand"
                >
                  Clear
                </button>
              </div>

              {/* Status details for this date */}
              <div className="space-y-3">
                {selectedOccupancy?.villaBooking && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                        <Home className="h-3.5 w-3.5" /> Entire Villa Reserved
                        {selectedOccupancy.villaBooking.source && selectedOccupancy.villaBooking.source !== "DIRECT" && (
                          <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[9px] font-bold text-rose-800 dark:text-rose-300 uppercase">
                            {selectedOccupancy.villaBooking.source}
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-emerald-700">
                        {selectedOccupancy.villaBooking.confirmationCode}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-bark">
                      {selectedOccupancy.villaBooking.guestName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedOccupancy.villaBooking.guests} Guests · {formatINR(selectedOccupancy.villaBooking.totalAmount)}
                    </p>
                    {onSelectBooking && (
                      <button
                        onClick={() => onSelectBooking(selectedOccupancy.villaBooking!)}
                        className="mt-2 text-xs font-semibold text-emerald-800 underline underline-offset-2"
                      >
                        Inspect Reservation →
                      </button>
                    )}
                  </div>
                )}

                {selectedOccupancy?.roomBookings && selectedOccupancy.roomBookings.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-bark">
                      Room Stays ({selectedOccupancy.roomBookings.length}/5):
                    </span>
                    {selectedOccupancy.roomBookings.map((b) => (
                      <div key={b.id} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                            {b.roomType || "Room"}
                          </span>
                          <span className="font-mono text-[10px] text-amber-700">{b.confirmationCode}</span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-bark">{b.guestName} ({b.guests} pax)</p>
                      </div>
                    ))}
                  </div>
                )}

                {selectedOccupancy?.blocked && (
                  <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                        <Ban className="h-3.5 w-3.5" /> Blocked by Owner
                      </span>
                      <button
                        disabled={isSubmitting}
                        onClick={async () => {
                          setIsSubmitting(true);
                          await onRemoveBlock(selectedDate);
                          setIsSubmitting(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 transition"
                      >
                        <Trash2 className="h-3 w-3" /> Unblock
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-rose-900 dark:text-rose-200">
                      Reason: {selectedOccupancy.blocked.reason || "Owner hold"}
                    </p>
                  </div>
                )}

                {!selectedOccupancy?.villaBooking &&
                  (!selectedOccupancy?.roomBookings || selectedOccupancy.roomBookings.length === 0) &&
                  !selectedOccupancy?.blocked && (
                    <div className="rounded-xl border border-border bg-sand/30 p-4 text-center">
                      <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600" />
                      <p className="mt-1 text-xs font-semibold text-bark">Date is Open &amp; Available</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Guests can reserve entire villa or individual rooms for this night.
                      </p>
                    </div>
                  )}

                {/* Quick Block Date form if not currently blocked */}
                {!selectedOccupancy?.blocked && (
                  <div className="mt-4 border-t border-border pt-4">
                    <h5 className="text-xs font-semibold text-bark mb-2">Block this date for maintenance/owner:</h5>
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={quickReason}
                        onChange={(e) => setQuickReason(e.target.value)}
                        placeholder="Reason (e.g. Owner hold, deep clean)"
                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs"
                      />
                      <button
                        disabled={isSubmitting}
                        onClick={async () => {
                          setIsSubmitting(true);
                          await onAddBlock(selectedDate, quickReason);
                          setIsSubmitting(false);
                        }}
                        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-bark text-xs font-semibold text-cream hover:bg-bark/90 disabled:opacity-50 transition"
                      >
                        <Ban className="h-3.5 w-3.5" /> Hold / Block {formatDateShort(selectedDate)}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center text-muted-foreground">
              <CalendarCheck2 className="h-10 w-10 text-muted-foreground/60 mb-2" />
              <p className="text-sm font-semibold text-bark">Select any date</p>
              <p className="text-xs mt-1 max-w-[200px]">
                Click a day on the calendar grid to inspect reservations, check room occupancy, or block dates.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
