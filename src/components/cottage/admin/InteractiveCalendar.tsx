"use client";

import { useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Ban,
  CalendarCheck2,
  Home,
  Bed,
  Plus,
  Trash2,
  CheckCircle2,
  CalendarRange,
  Loader2,
  TrendingUp,
  Filter,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatINR, formatDateShort, eachNight, toISODate, type PropertyId } from "@/lib/cottage";
import { PlatformIcon, PlatformBadge, getPlatformMeta } from "@/components/cottage/admin/PlatformBadge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import type { AdminBooking, BlockedDateRecord } from "@/types/admin";

interface InteractiveCalendarProps {
  bookings: AdminBooking[];
  blocked: BlockedDateRecord[];
  onAddBlock: (date: string, reason: string) => Promise<void>;
  onRemoveBlock: (date: string) => Promise<void>;
  onSelectBooking?: (booking: AdminBooking) => void;
  onRefreshNeeded?: () => void;
}

export function InteractiveCalendar({
  bookings,
  blocked,
  onAddBlock,
  onRemoveBlock,
  onSelectBooking,
  onRefreshNeeded,
}: InteractiveCalendarProps) {
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [quickReason, setQuickReason] = useState("Owner hold");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Property filter
  const [propertyFilter, setPropertyFilter] = useState<"ALL" | PropertyId>("ALL");

  // Date Range Blocking Modal State
  const [showRangeModal, setShowRangeModal] = useState(false);
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [rangeReason, setRangeReason] = useState("Owner hold / Maintenance");
  const [rangeSubmitting, setRangeSubmitting] = useState(false);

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

  // Filter bookings according to property filter
  const filteredBookings = useMemo(() => {
    if (propertyFilter === "ALL") return bookings;
    return bookings.filter((b) => {
      if (b.propertyId) return b.propertyId === propertyFilter;
      const isBlossom =
        b.confirmationCode.startsWith("VC-RB-") ||
        (b.roomType?.toLowerCase().includes("royal blossom") ?? false);
      return propertyFilter === "vc-royal-blossom" ? isBlossom : !isBlossom;
    });
  }, [bookings, propertyFilter]);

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
    for (const b of filteredBookings) {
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
  }, [filteredBookings, blocked]);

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

  // Monthly stats
  const monthStats = useMemo(() => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let bookedNights = 0;
    let blockedNights = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const occ = occupancyMap.get(dateStr);
      if (occ?.villaBooking || (occ?.roomBookings && occ.roomBookings.length > 0)) {
        bookedNights++;
      } else if (occ?.blocked) {
        blockedNights++;
      }
    }

    const occupancyPercent = daysInMonth > 0 ? Math.round((bookedNights / daysInMonth) * 100) : 0;

    return {
      daysInMonth,
      bookedNights,
      blockedNights,
      occupancyPercent,
    };
  }, [year, month, occupancyMap]);

  const selectedOccupancy = selectedDate ? occupancyMap.get(selectedDate) : null;
  const monthName = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const todayStr = new Date().toISOString().slice(0, 10);

  // Handle Range Block
  async function submitRangeBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!rangeStart || !rangeEnd || rangeStart >= rangeEnd) {
      toast({ title: "End date must be after start date", variant: "destructive" });
      return;
    }
    setRangeSubmitting(true);
    try {
      const res = await fetch("/api/blocked-dates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          startDate: rangeStart,
          endDate: rangeEnd,
          reason: rangeReason.trim() || "Owner hold",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Date Range Blocked",
          description: `Successfully blocked ${data.count ?? "selected"} dates.`,
        });
        setShowRangeModal(false);
        if (onRefreshNeeded) onRefreshNeeded();
      } else {
        toast({ title: "Failed to block range", description: data.error, variant: "destructive" });
      }
    } catch {
      toast({ title: "Failed to block range", variant: "destructive" });
    } finally {
      setRangeSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Calendar Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <h3 className="font-display text-xl font-bold text-foreground">{monthName}</h3>
            <button
              onClick={goToToday}
              className="rounded-lg border border-border bg-sand/60 dark:bg-sand/20 px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-sand transition"
            >
              Today
            </button>
          </div>

          {/* Property Filter Tabs */}
          <div className="inline-flex rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-1">
            <button
              onClick={() => setPropertyFilter("ALL")}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                propertyFilter === "ALL" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              All Properties
            </button>
            <button
              onClick={() => setPropertyFilter("ooty-royal-misty")}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                propertyFilter === "ooty-royal-misty" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Royal Misty
            </button>
            <button
              onClick={() => setPropertyFilter("vc-royal-blossom")}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                propertyFilter === "vc-royal-blossom" ? "bg-card text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
            >
              Royal Blossom
            </button>
          </div>
        </div>

        {/* Action Buttons: Prev/Next & Block Range */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setRangeStart(selectedDate || todayStr);
              const nextWeek = new Date();
              nextWeek.setDate(nextWeek.getDate() + 7);
              setRangeEnd(toISODate(nextWeek));
              setShowRangeModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-sand/50 dark:bg-sand/20 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-sand transition"
          >
            <CalendarRange className="h-3.5 w-3.5 text-ember" />
            <span>Block Date Range</span>
          </button>

          <div className="flex items-center gap-1">
            <button
              onClick={prevMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-sand transition"
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={nextMonth}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-foreground hover:bg-sand transition"
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Month Occupancy KPI Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3 shadow-2xs">
          <span className="text-[11px] text-muted-foreground block font-medium">Month Occupancy</span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <span className="font-display text-lg font-bold text-foreground">{monthStats.occupancyPercent}%</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3 shadow-2xs">
          <span className="text-[11px] text-muted-foreground block font-medium">Booked Nights</span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <span className="font-display text-lg font-bold text-foreground">{monthStats.bookedNights} days</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3 shadow-2xs">
          <span className="text-[11px] text-muted-foreground block font-medium">Owner Holds</span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
            <span className="font-display text-lg font-bold text-foreground">{monthStats.blockedNights} days</span>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-3 shadow-2xs">
          <span className="text-[11px] text-muted-foreground block font-medium">Open Nights</span>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className="h-2.5 w-2.5 rounded-full bg-border" />
            <span className="font-display text-lg font-bold text-foreground">
              {monthStats.daysInMonth - monthStats.bookedNights - monthStats.blockedNights} days
            </span>
          </div>
        </div>
      </div>

      {/* Booking Channels & Source Badges Legend */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card/70 px-3.5 py-2.5 shadow-2xs">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground dark:text-gold/90 mr-1">
          Platforms &amp; Sources:
        </span>
        <PlatformBadge source="AIRBNB" />
        <PlatformBadge source="BOOKING_COM" />
        <PlatformBadge source="AGODA" />
        <PlatformBadge source="MAKEMYTRIP" />
        <PlatformBadge source="VRBO" />
        <PlatformBadge source="DIRECT" />
        <PlatformBadge source="WALK_IN" />
        <PlatformBadge source="WHATSAPP" />
        <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
          <Ban className="h-3 w-3" /> Hold / Blocked
        </span>
      </div>

      {/* Grid Layout: Calendar + Side Inspector */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Main 7-day Month Grid */}
        <div className="lg:col-span-2 overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
          <div className="min-w-[280px]">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 border-b border-border bg-sand/40 dark:bg-sand/10 text-center text-xs font-semibold text-muted-foreground dark:text-slate-300">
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
                      "group relative flex min-h-[64px] sm:min-h-[92px] flex-col justify-between p-1 sm:p-2 text-left transition hover:bg-sand/40 dark:hover:bg-sand/15 focus:outline-hidden",
                      !c.isCurrentMonth && "bg-muted/30 text-muted-foreground/40",
                      isSelected && "ring-2 ring-inset ring-ember bg-amber-500/10",
                      isToday && "font-bold text-foreground"
                    )}
                  >
                    {/* Top Row: Date Number + Today indicator */}
                    <div className="flex items-center justify-between">
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
                          isToday && "bg-bark text-cream dark:bg-gold dark:text-bark font-bold",
                          isSelected && !isToday && "bg-ember text-primary-foreground font-bold"
                        )}
                      >
                        {c.day}
                      </span>

                      {/* Status indicator dot */}
                      {hasVilla ? (
                        <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-xs" title="Entire Villa Booked" />
                      ) : roomCount > 0 ? (
                        <span className="h-2 w-2 rounded-full bg-amber-500 shadow-xs" title={`${roomCount} Rooms Booked`} />
                      ) : isBlocked ? (
                        <span className="h-2 w-2 rounded-full bg-rose-500 shadow-xs" title="Blocked / Hold" />
                      ) : null}
                    </div>

                    {/* Bottom Status Labels with Platform Logo */}
                    <div className="mt-1 space-y-0.5 truncate w-full">
                      {hasVilla && (() => {
                        const meta = getPlatformMeta(occ?.villaBooking?.source);
                        return (
                          <span
                            className={cn(
                              "flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold border shadow-2xs transition",
                              meta.color
                            )}
                            title={`${meta.label}: ${occ?.villaBooking?.guestName || "Entire Villa"}`}
                          >
                            <PlatformIcon source={occ?.villaBooking?.source} className="h-3 w-3 shrink-0" />
                            <span className="truncate">{occ?.villaBooking?.guestName ? occ.villaBooking.guestName.split(" ")[0] : "Villa"}</span>
                          </span>
                        );
                      })()}
                      {!hasVilla && roomCount > 0 && (
                        <div className="space-y-0.5 truncate">
                          {occ?.roomBookings.slice(0, 2).map((rb) => {
                            const meta = getPlatformMeta(rb.source);
                            return (
                              <span
                                key={rb.id}
                                className={cn(
                                  "flex items-center gap-1 truncate rounded px-1.5 py-0.5 text-[9px] sm:text-[10px] font-bold border shadow-2xs transition",
                                  meta.color
                                )}
                                title={`${meta.label}: ${rb.guestName || rb.roomType || "Room"}`}
                              >
                                <PlatformIcon source={rb.source} className="h-2.5 w-2.5 shrink-0" />
                                <span className="truncate">{rb.guestName ? rb.guestName.split(" ")[0] : (rb.roomType || "Room")}</span>
                              </span>
                            );
                          })}
                          {occ && occ.roomBookings.length > 2 && (
                            <span className="block text-[8px] font-bold text-muted-foreground px-0.5">
                              +{occ.roomBookings.length - 2} more
                            </span>
                          )}
                        </div>
                      )}
                      {isBlocked && (
                        <span className="flex items-center gap-1 truncate rounded bg-rose-500/20 px-1 py-0.5 text-[9px] sm:text-[10px] font-bold text-rose-900 dark:text-rose-300 border border-rose-500/30">
                          <Ban className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{occ?.blocked?.reason || "Hold"}</span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Side Inspector Card */}
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          {selectedDate ? (
            <div className="space-y-4">
              <div className="border-b border-border pb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground dark:text-gold/90">
                  Date Inspector
                </span>
                <h4 className="font-display text-lg font-bold text-foreground mt-0.5">
                  {formatDateShort(selectedDate)}
                </h4>
              </div>

              {/* Status details */}
              <div className="space-y-3">
                {selectedOccupancy?.villaBooking && (
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                          <Home className="h-3.5 w-3.5" /> Entire Villa Reserved
                        </span>
                        <PlatformBadge source={selectedOccupancy.villaBooking.source} />
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                        {selectedOccupancy.villaBooking.confirmationCode}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-foreground">
                      {selectedOccupancy.villaBooking.guestName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedOccupancy.villaBooking.guests} Guests · {formatINR(selectedOccupancy.villaBooking.totalAmount)}
                    </p>
                    {selectedOccupancy.villaBooking.externalBookingId && (
                      <p className="mt-1 font-mono text-[11px] text-muted-foreground">
                        OTA Ref: <span className="font-semibold text-foreground">{selectedOccupancy.villaBooking.externalBookingId}</span>
                      </p>
                    )}
                    {onSelectBooking && (
                      <button
                        onClick={() => onSelectBooking(selectedOccupancy.villaBooking!)}
                        className="mt-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline underline-offset-2 hover:opacity-80 transition"
                      >
                        Inspect Reservation →
                      </button>
                    )}
                  </div>
                )}

                {selectedOccupancy?.roomBookings && selectedOccupancy.roomBookings.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-foreground">
                      Room Stays ({selectedOccupancy.roomBookings.length}):
                    </span>
                    {selectedOccupancy.roomBookings.map((b) => (
                      <div key={b.id} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                              {b.roomType || "Room"}
                            </span>
                            <PlatformBadge source={b.source} />
                          </div>
                          <span className="font-mono text-[10px] text-amber-700 dark:text-amber-300">{b.confirmationCode}</span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-foreground">{b.guestName} ({b.guests} pax)</p>
                        {b.externalBookingId && (
                          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
                            OTA Ref: <span className="font-semibold text-foreground">{b.externalBookingId}</span>
                          </p>
                        )}
                        {onSelectBooking && (
                          <button
                            onClick={() => onSelectBooking(b)}
                            className="mt-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 underline underline-offset-2 hover:opacity-80 transition"
                          >
                            Inspect Reservation →
                          </button>
                        )}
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
                    <div className="rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-4 text-center">
                      <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                      <p className="mt-1 text-xs font-semibold text-foreground">Date is Open &amp; Available</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Guests can reserve entire villa or individual rooms for this night.
                      </p>
                    </div>
                  )}

                {/* Quick Block Date form if not currently blocked */}
                {!selectedOccupancy?.blocked && (
                  <div className="mt-4 border-t border-border pt-4">
                    <h5 className="text-xs font-semibold text-foreground mb-2">Block this date for maintenance/owner:</h5>
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={quickReason}
                        onChange={(e) => setQuickReason(e.target.value)}
                        placeholder="Reason (e.g. Owner hold, deep clean)"
                        className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground placeholder:text-muted-foreground focus:outline-hidden focus:ring-1 focus:ring-ember"
                      />
                      <button
                        disabled={isSubmitting}
                        onClick={async () => {
                          setIsSubmitting(true);
                          await onAddBlock(selectedDate, quickReason);
                          setIsSubmitting(false);
                        }}
                        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 active:scale-95 text-xs font-bold text-white transition disabled:opacity-50 shadow-xs cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5 text-rose-300" /> Hold / Block {formatDateShort(selectedDate)}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center text-muted-foreground">
              <CalendarCheck2 className="h-10 w-10 text-muted-foreground/60 mb-2" />
              <p className="text-sm font-semibold text-foreground">Select any date</p>
              <p className="text-xs mt-1 max-w-[200px]">
                Click a day on the calendar grid to inspect reservations, check room occupancy, or block dates.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Block Date Range Dialog */}
      <Dialog open={showRangeModal} onOpenChange={setShowRangeModal}>
        <DialogContent className="max-w-md sm:rounded-2xl border-border bg-card shadow-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold text-foreground">
              Block Date Range
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Hold a range of consecutive dates for renovations, owner personal stay, or seasonal closure.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submitRangeBlock} className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="range-start" className="text-xs font-semibold text-foreground/80 dark:text-slate-300">
                  Start Date (From)
                </Label>
                <Input
                  id="range-start"
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="mt-1.5 text-xs font-medium text-foreground"
                  required
                />
              </div>

              <div>
                <Label htmlFor="range-end" className="text-xs font-semibold text-foreground/80 dark:text-slate-300">
                  End Date (To)
                </Label>
                <Input
                  id="range-end"
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="mt-1.5 text-xs font-medium text-foreground"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="range-reason" className="text-xs font-semibold text-foreground/80 dark:text-slate-300">
                Reason for Block
              </Label>
              <Input
                id="range-reason"
                placeholder="e.g. Owner personal stay, deep painting, monsoon maintenance"
                value={rangeReason}
                onChange={(e) => setRangeReason(e.target.value)}
                className="mt-1.5 text-xs text-foreground placeholder:text-muted-foreground"
                required
              />
            </div>

            <DialogFooter className="gap-2.5 sm:justify-end pt-3 mt-2 border-t border-border flex flex-row items-center justify-end">
              <button
                type="button"
                onClick={() => setShowRangeModal(false)}
                className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 dark:hover:bg-sand/20 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={rangeSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-destructive px-5 py-2 text-xs font-bold text-white hover:bg-destructive/90 transition disabled:opacity-50 shadow-md cursor-pointer"
              >
                {rangeSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Ban className="h-4 w-4" />}
                <span>Block Selected Range</span>
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
