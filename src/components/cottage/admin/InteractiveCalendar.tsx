"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Ban,
  CalendarCheck2,
  Home,
  Trash2,
  CheckCircle2,
  CalendarRange,
  Loader2,
  TrendingUp,
  PlusCircle,
  Columns3,
  LayoutGrid,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  formatINR,
  formatDateShort,
  eachNight,
  addDays,
  todayIST,
  getProperty,
  allRoomsForProperty,
  allocateBookingsToPhysicalRooms,
  type PropertyId,
} from "@/lib/cottage";
import { resolveBookingProperty } from "@/lib/adminHelpers";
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
  globalProperty?: "ALL" | PropertyId;
  onAddBlock: (date: string, reason: string, propertyId: "all" | PropertyId) => Promise<void>;
  onRemoveBlock: (date: string, propertyId?: string) => Promise<void>;
  onSelectBooking?: (booking: AdminBooking) => void;
  onCreateBookingForDate?: (date: string, propertyId: PropertyId) => void;
  onRefreshNeeded?: () => void;
}

type TimelineLane = {
  key: string;
  propertyId: PropertyId;
  label: string;
  isVilla: boolean;
  roomTypeLabel?: string;
  bookings: AdminBooking[];
};

export function InteractiveCalendar({
  bookings,
  blocked,
  globalProperty = "ALL",
  onAddBlock,
  onRemoveBlock,
  onSelectBooking,
  onCreateBookingForDate,
  onRefreshNeeded,
}: InteractiveCalendarProps) {
  const { toast } = useToast();
  const todayStr = useMemo(() => todayIST(), []);
  const [viewMode, setViewMode] = useState<"timeline" | "month">("timeline");

  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [timelineStart, setTimelineStart] = useState<string>(() => addDays(todayIST(), -1));
  const [timelineDaysCount, setTimelineDaysCount] = useState<14 | 21>(14);

  const [selectedDate, setSelectedDate] = useState<string | null>(todayStr);
  const [quickReason, setQuickReason] = useState("Owner hold");
  const [blockTargetProperty, setBlockTargetProperty] = useState<"all" | PropertyId>(
    globalProperty === "ALL" ? "all" : globalProperty
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sync with topbar global property switcher
  const [propertyFilter, setPropertyFilter] = useState<"ALL" | PropertyId>(globalProperty);
  useEffect(() => {
    setPropertyFilter(globalProperty);
    setBlockTargetProperty(globalProperty === "ALL" ? "all" : globalProperty);
  }, [globalProperty]);

  // Date Range Blocking Modal State
  const [showRangeModal, setShowRangeModal] = useState(false);
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");
  const [rangeReason, setRangeReason] = useState("Owner hold / Maintenance");
  const [rangeProperty, setRangeProperty] = useState<"all" | PropertyId>("all");
  const [rangeSubmitting, setRangeSubmitting] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const filteredBookings = useMemo(() => {
    if (propertyFilter === "ALL") return bookings;
    return bookings.filter((b) => resolveBookingProperty(b).id === propertyFilter);
  }, [bookings, propertyFilter]);

  const filteredBlocked = useMemo(() => {
    if (propertyFilter === "ALL") return blocked;
    return blocked.filter((b) => !b.propertyId || b.propertyId === "all" || b.propertyId === propertyFilter);
  }, [blocked, propertyFilter]);

  // Occupancy Map per YYYY-MM-DD (supports multiple villa bookings cleanly!)
  const occupancyMap = useMemo(() => {
    const map = new Map<
      string,
      {
        villaBookings: AdminBooking[];
        roomBookings: AdminBooking[];
        blockedRecords: BlockedDateRecord[];
      }
    >();

    for (const b of filteredBlocked) {
      const entry = map.get(b.date) ?? { villaBookings: [], roomBookings: [], blockedRecords: [] };
      entry.blockedRecords.push(b);
      map.set(b.date, entry);
    }

    for (const b of filteredBookings) {
      if (b.status !== "CONFIRMED") continue;
      for (const n of eachNight(b.checkIn, b.checkOut)) {
        const entry = map.get(n) ?? { villaBookings: [], roomBookings: [], blockedRecords: [] };
        if (b.mode === "VILLA" || b.mode === "villa") {
          entry.villaBookings.push(b);
        } else {
          entry.roomBookings.push(b);
        }
        map.set(n, entry);
      }
    }

    return map;
  }, [filteredBookings, filteredBlocked]);

  // Month Matrix (always complete 35 or 42 cells!)
  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: Array<{ day: number; dateStr: string; isCurrentMonth: boolean }> = [];

    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const prevM = month === 0 ? 12 : month;
      const prevY = month === 0 ? year - 1 : year;
      const dateStr = `${prevY}-${String(prevM).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({ day: d, dateStr, isCurrentMonth: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      days.push({ day: d, dateStr, isCurrentMonth: true });
    }

    const targetCells = days.length > 35 ? 42 : 35;
    let nextD = 1;
    while (days.length < targetCells) {
      const nextM = month === 11 ? 1 : month + 2;
      const nextY = month === 11 ? year + 1 : year;
      const dateStr = `${nextY}-${String(nextM).padStart(2, "0")}-${String(nextD).padStart(2, "0")}`;
      days.push({ day: nextD, dateStr, isCurrentMonth: false });
      nextD++;
    }

    return days;
  }, [year, month]);

  // Timeline Tape-Chart Dates & Unit Lanes
  const timelineDates = useMemo(() => {
    const arr: string[] = [];
    for (let i = 0; i < timelineDaysCount; i++) {
      arr.push(addDays(timelineStart, i));
    }
    return arr;
  }, [timelineStart, timelineDaysCount]);

  const timelineLanes = useMemo(() => {
    const props: PropertyId[] =
      propertyFilter === "ALL"
        ? ["ooty-royal-misty", "vc-royal-blossom"]
        : [propertyFilter];

    const lanes: TimelineLane[] = [];
    const confirmed = filteredBookings.filter((b) => b.status === "CONFIRMED");

    for (const pid of props) {
      const prop = getProperty(pid);
      const propBookings = confirmed.filter((b) => resolveBookingProperty(b).id === pid);

      // Entire Villa row
      lanes.push({
        key: `${pid}::villa`,
        propertyId: pid,
        label: `Entire Villa (${prop.bedrooms}-BHK)`,
        isVilla: true,
        bookings: propBookings.filter((b) => b.mode === "VILLA" || b.mode === "villa"),
      });

      // Expand Room Categories into physical room lanes (matches unit-level .ics exports 1-to-1)
      const roomBookings = propBookings.filter(
        (b) => b.mode === "ROOM" || b.mode === "room"
      );
      const { byRoomId, unmatched } = allocateBookingsToPhysicalRooms(roomBookings, pid);
      const allRooms = allRoomsForProperty(pid);

      for (const rm of allRooms) {
        lanes.push({
          key: `${pid}::${rm.id}`,
          propertyId: pid,
          label: rm.bed ? `${rm.label} · ${rm.bed}` : rm.label,
          isVilla: false,
          roomTypeLabel: rm.label,
          bookings: byRoomId[rm.id] ?? [],
        });
      }

      // Catch-all lane if any external/custom room booking overflowed physical rooms
      if (unmatched.length > 0) {
        lanes.push({
          key: `${pid}::other-rooms`,
          propertyId: pid,
          label: "Other Room Stays",
          isVilla: false,
          bookings: unmatched,
        });
      }
    }

    return lanes;
  }, [propertyFilter, filteredBookings]);

  // Precompute cross-block sets per property so Tape Chart visually shows Villa ↔ Room blocking
  const crossBlockByProp = useMemo(() => {
    const map = new Map<PropertyId, { villaNights: Set<string>; roomNights: Set<string> }>();
    for (const pid of ["ooty-royal-misty", "vc-royal-blossom"] as PropertyId[]) {
      map.set(pid, { villaNights: new Set(), roomNights: new Set() });
    }
    for (const b of filteredBookings) {
      if (b.status !== "CONFIRMED") continue;
      const pid = resolveBookingProperty(b).id;
      const entry = map.get(pid);
      if (!entry) continue;
      const isVilla = (b.mode || "").toUpperCase() === "VILLA";
      for (const n of eachNight(b.checkIn, b.checkOut)) {
        if (isVilla) entry.villaNights.add(n);
        else entry.roomNights.add(n);
      }
    }
    return map;
  }, [filteredBookings]);

  // Month Stats
  const monthStats = useMemo(() => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    let bookedNights = 0;
    let blockedNights = 0;

    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const occ = occupancyMap.get(dateStr);
      if ((occ?.villaBookings.length ?? 0) > 0 || (occ?.roomBookings.length ?? 0) > 0) {
        bookedNights++;
      } else if ((occ?.blockedRecords.length ?? 0) > 0) {
        blockedNights++;
      }
    }

    const occupancyPercent = daysInMonth > 0 ? Math.round((bookedNights / daysInMonth) * 100) : 0;
    return { daysInMonth, bookedNights, blockedNights, occupancyPercent };
  }, [year, month, occupancyMap]);

  const upcomingHolds = useMemo(
    () => filteredBlocked.filter((b) => b.date >= todayStr).slice(0, 12),
    [filteredBlocked, todayStr]
  );

  const selectedOccupancy = selectedDate ? occupancyMap.get(selectedDate) : null;
  const monthName = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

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
          propertyId: rangeProperty,
          startDate: rangeStart,
          endDate: rangeEnd,
          reason: rangeReason.trim() || "Owner hold",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Date Range Blocked",
          description: `Blocked ${data.count ?? "selected"} night(s).`,
        });
        setShowRangeModal(false);
        onRefreshNeeded?.();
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
      {/* Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-3">
          {/* View Toggle: Tape Chart vs Month Grid */}
          <div className="inline-flex rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-1">
            <button
              type="button"
              onClick={() => setViewMode("timeline")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                viewMode === "timeline"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Columns3 className="h-3.5 w-3.5" /> Tape Chart
            </button>
            <button
              type="button"
              onClick={() => setViewMode("month")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                viewMode === "month"
                  ? "bg-card text-foreground shadow-2xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Month Grid
            </button>
          </div>

          {/* Property Filter Pills */}
          <div className="inline-flex rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-1">
            {(
              [
                { id: "ALL", label: "All Properties" },
                { id: "ooty-royal-misty", label: "Royal Misty" },
                { id: "vc-royal-blossom", label: "Royal Blossom" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPropertyFilter(opt.id)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                  propertyFilter === opt.id
                    ? "bg-card text-foreground shadow-2xs"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const start = selectedDate || todayStr;
              setRangeStart(start);
              setRangeEnd(addDays(start, 3));
              setRangeProperty(propertyFilter === "ALL" ? "all" : propertyFilter);
              setShowRangeModal(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-sand/50 dark:bg-sand/20 px-3 py-1.5 text-xs font-semibold text-foreground hover:bg-sand transition"
          >
            <CalendarRange className="h-3.5 w-3.5 text-ember" />
            <span>Block Date Range</span>
          </button>

          {viewMode === "timeline" ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTimelineDaysCount((c) => (c === 14 ? 21 : 14))}
                className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-sand"
              >
                {timelineDaysCount}D
              </button>
              <button
                type="button"
                onClick={() => setTimelineStart(addDays(todayStr, -1))}
                className="rounded-lg border border-border bg-sand/60 px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-sand"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setTimelineStart((s) => addDays(s, -7))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-sand"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setTimelineStart((s) => addDays(s, 7))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-sand"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <span className="font-display text-sm font-bold text-foreground px-2">{monthName}</span>
              <button
                type="button"
                onClick={() => setCurrentDate(new Date())}
                className="rounded-lg border border-border bg-sand/60 px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-sand"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setCurrentDate(new Date(year, month - 1, 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-sand"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setCurrentDate(new Date(year, month + 1, 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background hover:bg-sand"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Month Occupancy KPI Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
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
              {Math.max(0, monthStats.daysInMonth - monthStats.bookedNights - monthStats.blockedNights)} days
            </span>
          </div>
        </div>
      </div>

      {/* Platforms Legend */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card/70 px-3.5 py-2 shadow-2xs">
        <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground mr-1">
          Channels:
        </span>
        <PlatformBadge source="AIRBNB" />
        <PlatformBadge source="BOOKING_COM" />
        <PlatformBadge source="AGODA" />
        <PlatformBadge source="MAKEMYTRIP" />
        <PlatformBadge source="DIRECT" />
        <PlatformBadge source="WALK_IN" />
        <PlatformBadge source="WHATSAPP" />
        <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
          <Ban className="h-3 w-3" /> Hold / Blocked
        </span>
      </div>

      {/* ─── VIEW 1: MULTI-UNIT PMS TAPE CHART ─── */}
      {viewMode === "timeline" && (
        <div className="rounded-2xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="overflow-x-auto nice-scroll">
            <div className="min-w-[820px]">
              {/* Date Columns Header */}
              <div
                className="grid border-b border-border bg-sand/40 dark:bg-sand/10"
                style={{ gridTemplateColumns: `210px repeat(${timelineDaysCount}, minmax(44px, 1fr))` }}
              >
                <div className="px-3 py-2.5 text-xs font-bold uppercase tracking-wider text-muted-foreground border-r border-border flex items-center">
                  Unit / Inventory
                </div>
                {timelineDates.map((d) => {
                  const isToday = d === todayStr;
                  const dt = new Date(`${d}T00:00:00Z`);
                  const wk = dt.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" });
                  const dayNum = d.slice(8, 10);
                  const isWeekend = wk === "Fri" || wk === "Sat";
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      className={cn(
                        "py-2 text-center border-r border-border/50 last:border-r-0 transition hover:bg-sand/60",
                        isToday && "bg-ember/15 text-ember font-bold",
                        selectedDate === d && !isToday && "bg-amber-500/10",
                        isWeekend && !isToday && "bg-muted/30"
                      )}
                    >
                      <span className="block text-[9px] uppercase text-muted-foreground">{wk}</span>
                      <span className="block text-xs font-bold tabular-nums">{dayNum}</span>
                    </button>
                  );
                })}
              </div>

              {/* Property Group & Lanes */}
              {timelineLanes.map((lane, idx) => {
                const prevLane = idx > 0 ? timelineLanes[idx - 1] : null;
                const showPropHeader = !prevLane || prevLane.propertyId !== lane.propertyId;
                const prop = getProperty(lane.propertyId);

                return (
                  <div key={lane.key}>
                    {showPropHeader && (
                      <div className="bg-muted/40 border-b border-border px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                        <span
                          className={cn(
                            "h-2 w-2 rounded-full",
                            lane.propertyId === "vc-royal-blossom" ? "bg-rose-500" : "bg-emerald-500"
                          )}
                        />
                        {prop.name} ({prop.bedrooms} Bedrooms)
                      </div>
                    )}

                    <div
                      className={cn(
                        "grid border-b border-border/60 last:border-b-0 items-center relative",
                        lane.isVilla && "bg-gold/5"
                      )}
                      style={{ gridTemplateColumns: `210px repeat(${timelineDaysCount}, minmax(44px, 1fr))` }}
                    >
                      <div className="px-3 py-2.5 border-r border-border text-xs font-medium text-foreground truncate flex items-center gap-1.5">
                        {lane.isVilla && <Home className="h-3.5 w-3.5 text-gold shrink-0" />}
                        <span className={cn("truncate", lane.isVilla && "font-bold")}>{lane.label}</span>
                      </div>

                      {timelineDates.map((d) => {
                        const bookingOnDate = lane.bookings.find((b) => b.checkIn <= d && b.checkOut > d);
                        const isStart = bookingOnDate?.checkIn === d;
                        const isBlockedForProp = blocked.some(
                          (bl) =>
                            bl.date === d &&
                            (!bl.propertyId || bl.propertyId === "all" || bl.propertyId === lane.propertyId)
                        );
                        const propCross = crossBlockByProp.get(lane.propertyId);
                        const isCrossBlockedByRoom =
                          lane.isVilla && !bookingOnDate && !isBlockedForProp && Boolean(propCross?.roomNights.has(d));
                        const isCrossBlockedByVilla =
                          !lane.isVilla && !bookingOnDate && !isBlockedForProp && Boolean(propCross?.villaNights.has(d));
                        const meta = bookingOnDate ? getPlatformMeta(bookingOnDate.source) : null;

                        return (
                          <div
                            key={d}
                            onClick={() => {
                              if (bookingOnDate && onSelectBooking) {
                                onSelectBooking(bookingOnDate);
                              } else {
                                setSelectedDate(d);
                              }
                            }}
                            className={cn(
                              "h-10 border-r border-border/40 last:border-r-0 relative cursor-pointer transition hover:bg-sand/30 flex items-center",
                              d === todayStr && "bg-ember/5",
                              isBlockedForProp && !bookingOnDate && "bg-rose-500/15",
                              isCrossBlockedByRoom && "bg-amber-500/10",
                              isCrossBlockedByVilla && "bg-emerald-500/10"
                            )}
                            title={
                              bookingOnDate
                                ? `${bookingOnDate.guestName} (${bookingOnDate.confirmationCode}) · ${bookingOnDate.checkIn} → ${bookingOnDate.checkOut}`
                                : isBlockedForProp
                                  ? "Blocked / Owner Hold"
                                  : isCrossBlockedByRoom
                                    ? "Entire Villa blocked — individual room(s) booked"
                                    : isCrossBlockedByVilla
                                      ? "Room blocked — Entire Villa booked"
                                      : `Open (${d}) — click to inspect or book`
                            }
                          >
                            {bookingOnDate && meta && (
                              <div
                                className={cn(
                                  "h-7 w-full flex items-center gap-1 px-1 text-[10px] font-bold truncate border-y",
                                  meta.color,
                                  isStart && "rounded-l-md border-l ml-0.5",
                                  addDays(d, 1) === bookingOnDate.checkOut && "rounded-r-md border-r mr-0.5"
                                )}
                              >
                                {(isStart || d === timelineStart) && (
                                  <>
                                    <PlatformIcon source={bookingOnDate.source} className="h-3 w-3 shrink-0" />
                                    <span className="truncate">{bookingOnDate.guestName.split(" ")[0]}</span>
                                  </>
                                )}
                              </div>
                            )}

                            {!bookingOnDate && isBlockedForProp && (
                              <div className="mx-auto">
                                <Ban className="h-3 w-3 text-rose-500/70" />
                              </div>
                            )}

                            {isCrossBlockedByRoom && (
                              <div className="mx-auto text-[9px] font-semibold text-amber-700/80 dark:text-amber-300/80">
                                Room
                              </div>
                            )}

                            {isCrossBlockedByVilla && (
                              <div className="mx-auto text-[9px] font-semibold text-emerald-700/80 dark:text-emerald-300/80">
                                Villa
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─── VIEW 2: MONTH GRID + DATE INSPECTOR ─── */}
      <div className="grid gap-4 lg:grid-cols-3">
        {viewMode === "month" ? (
          <div className="lg:col-span-2 overflow-x-auto rounded-2xl border border-border bg-card shadow-xs">
            <div className="min-w-[280px]">
              <div className="grid grid-cols-7 border-b border-border bg-sand/40 dark:bg-sand/10 text-center text-xs font-semibold text-muted-foreground">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
                  <div key={day} className="py-2 sm:py-2.5 text-[11px] sm:text-xs">
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 divide-x divide-y divide-border/60">
                {calendarDays.map((c) => {
                  const occ = occupancyMap.get(c.dateStr);
                  const isToday = c.dateStr === todayStr;
                  const isSelected = c.dateStr === selectedDate;
                  const villaBookings = occ?.villaBookings ?? [];
                  const roomBookings = occ?.roomBookings ?? [];
                  const blockedList = occ?.blockedRecords ?? [];

                  return (
                    <button
                      key={c.dateStr}
                      type="button"
                      onClick={() => setSelectedDate(c.dateStr)}
                      className={cn(
                        "group relative flex min-h-[68px] sm:min-h-[96px] flex-col justify-between p-1 sm:p-2 text-left transition hover:bg-sand/40 dark:hover:bg-sand/15 focus:outline-hidden",
                        !c.isCurrentMonth && "bg-muted/30 text-muted-foreground/40",
                        isSelected && "ring-2 ring-inset ring-ember bg-amber-500/10",
                        isToday && "font-bold text-foreground"
                      )}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={cn(
                            "flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                            isToday && "bg-bark text-cream dark:bg-gold dark:text-bark font-bold",
                            isSelected && !isToday && "bg-ember text-primary-foreground font-bold"
                          )}
                        >
                          {c.day}
                        </span>

                        {villaBookings.length > 0 ? (
                          <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        ) : roomBookings.length > 0 ? (
                          <span className="h-2 w-2 rounded-full bg-amber-500" />
                        ) : blockedList.length > 0 ? (
                          <span className="h-2 w-2 rounded-full bg-rose-500" />
                        ) : null}
                      </div>

                      <div className="mt-1 space-y-0.5 w-full overflow-hidden">
                        {villaBookings.slice(0, 2).map((vb) => {
                          const meta = getPlatformMeta(vb.source);
                          const p = resolveBookingProperty(vb);
                          return (
                            <span
                              key={vb.id}
                              className={cn(
                                "flex items-center gap-1 truncate rounded px-1 py-0.5 text-[9px] font-bold border",
                                meta.color
                              )}
                              title={`${p.badge} · ${meta.label}: ${vb.guestName}`}
                            >
                              <PlatformIcon source={vb.source} className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">
                                {propertyFilter === "ALL" ? `${p.isBlossom ? "RB" : "RM"}: ` : ""}
                                {vb.guestName.split(" ")[0]}
                              </span>
                            </span>
                          );
                        })}

                        {roomBookings.slice(0, Math.max(0, 2 - villaBookings.length)).map((rb) => {
                          const meta = getPlatformMeta(rb.source);
                          return (
                            <span
                              key={rb.id}
                              className={cn(
                                "flex items-center gap-1 truncate rounded px-1 py-0.5 text-[9px] font-bold border",
                                meta.color
                              )}
                            >
                              <PlatformIcon source={rb.source} className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{rb.guestName.split(" ")[0]}</span>
                            </span>
                          );
                        })}

                        {villaBookings.length + roomBookings.length > 2 && (
                          <span className="block text-[8px] font-bold text-muted-foreground px-0.5">
                            +{villaBookings.length + roomBookings.length - 2} more
                          </span>
                        )}

                        {blockedList.slice(0, 1).map((bl) => (
                          <span
                            key={bl.id}
                            className="flex items-center gap-1 truncate rounded bg-rose-500/20 px-1 py-0.5 text-[9px] font-bold text-rose-900 dark:text-rose-300 border border-rose-500/30"
                          >
                            <Ban className="h-2.5 w-2.5 shrink-0" />
                            <span className="truncate">{bl.reason || "Hold"}</span>
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* Upcoming Holds Summary Panel beside Inspector when in Tape Chart mode */
          <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h4 className="font-display text-base font-bold text-foreground">
                  Upcoming Owner &amp; Maintenance Holds ({upcomingHolds.length})
                </h4>
                <p className="text-xs text-muted-foreground">
                  Click any date on the Tape Chart above to inspect occupancy, add bookings, or toggle per-property holds.
                </p>
              </div>
            </div>

            {upcomingHolds.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
                No upcoming owner or maintenance holds scheduled.
              </div>
            ) : (
              <div className="grid sm:grid-cols-2 gap-2.5">
                {upcomingHolds.map((bl) => (
                  <div
                    key={bl.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-rose-500/25 bg-rose-500/5 px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-foreground tabular-nums">
                          {formatDateShort(bl.date)}
                        </span>
                        <span className="rounded bg-card border border-border px-1.5 py-0.5 text-[9px] font-bold">
                          {!bl.propertyId || bl.propertyId === "all"
                            ? "Both Villas"
                            : bl.propertyId === "vc-royal-blossom"
                              ? "Royal Blossom"
                              : "Royal Misty"}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                        {bl.reason || "Owner hold"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveBlock(bl.date, bl.propertyId)}
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-500/15 transition shrink-0"
                      title="Unblock date"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Side Date Inspector Card */}
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between">
          {selectedDate ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Date Inspector
                  </span>
                  <h4 className="font-display text-lg font-bold text-foreground">
                    {formatDateShort(selectedDate)}
                  </h4>
                </div>
                {onCreateBookingForDate && (
                  <button
                    type="button"
                    onClick={() =>
                      onCreateBookingForDate(
                        selectedDate,
                        propertyFilter === "ALL" ? "ooty-royal-misty" : propertyFilter
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-ember px-3 py-1.5 text-[11px] font-bold text-primary-foreground shadow-2xs hover:bg-ember-dark transition"
                  >
                    <PlusCircle className="h-3.5 w-3.5" /> Book Date
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {selectedOccupancy?.villaBookings.map((vb) => {
                  const p = resolveBookingProperty(vb);
                  return (
                    <div key={vb.id} className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-900 dark:text-emerald-300">
                            <Home className="h-3.5 w-3.5" /> {p.badge} Villa
                          </span>
                          <PlatformBadge source={vb.source} />
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                          {vb.confirmationCode}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm font-semibold text-foreground">{vb.guestName}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">
                        {vb.guests} Adults · {formatINR(vb.totalAmount)}
                      </p>
                      {onSelectBooking && (
                        <button
                          type="button"
                          onClick={() => onSelectBooking(vb)}
                          className="mt-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300 underline"
                        >
                          Inspect Reservation →
                        </button>
                      )}
                    </div>
                  );
                })}

                {selectedOccupancy?.roomBookings && selectedOccupancy.roomBookings.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-foreground">
                      Room Stays ({selectedOccupancy.roomBookings.length}):
                    </span>
                    {selectedOccupancy.roomBookings.map((b) => {
                      const p = resolveBookingProperty(b);
                      return (
                        <div key={b.id} className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                                {p.badge} · {b.roomType || "Room"}
                              </span>
                              <PlatformBadge source={b.source} />
                            </div>
                            <span className="font-mono text-[10px] text-amber-700 dark:text-amber-300">
                              {b.confirmationCode}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-medium text-foreground">
                            {b.guestName} ({b.guests} pax)
                          </p>
                          {onSelectBooking && (
                            <button
                              type="button"
                              onClick={() => onSelectBooking(b)}
                              className="mt-1.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 underline"
                            >
                              Inspect Reservation →
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {selectedOccupancy?.blockedRecords.map((bl) => (
                  <div key={bl.id} className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-800 dark:text-rose-300">
                        <Ban className="h-3.5 w-3.5" />
                        Hold (
                        {!bl.propertyId || bl.propertyId === "all"
                          ? "Both Villas"
                          : bl.propertyId === "vc-royal-blossom"
                            ? "Royal Blossom"
                            : "Royal Misty"}
                        )
                      </span>
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={async () => {
                          setIsSubmitting(true);
                          await onRemoveBlock(selectedDate, bl.propertyId);
                          setIsSubmitting(false);
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700 transition"
                      >
                        <Trash2 className="h-3 w-3" /> Unblock
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs text-rose-900 dark:text-rose-200">
                      Reason: {bl.reason || "Owner hold"}
                    </p>
                  </div>
                ))}

                {(!selectedOccupancy ||
                  (selectedOccupancy.villaBookings.length === 0 &&
                    selectedOccupancy.roomBookings.length === 0 &&
                    selectedOccupancy.blockedRecords.length === 0)) && (
                    <div className="rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-4 text-center">
                      <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                      <p className="mt-1 text-xs font-semibold text-foreground">Date is Open &amp; Available</p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Guests can reserve entire villa or individual rooms.
                      </p>
                    </div>
                  )}

                {/* Per-Property Quick Hold Form */}
                <div className="mt-4 border-t border-border pt-4 space-y-2.5">
                  <h5 className="text-xs font-semibold text-foreground">
                    Add Owner / Maintenance Hold:
                  </h5>
                  <select
                    value={blockTargetProperty}
                    onChange={(e) => setBlockTargetProperty(e.target.value as "all" | PropertyId)}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
                  >
                    <option value="all">Both Properties (All)</option>
                    <option value="ooty-royal-misty">VC Royal Misty Retreat Only</option>
                    <option value="vc-royal-blossom">VC Royal Blossom Villa Only</option>
                  </select>
                  <input
                    type="text"
                    value={quickReason}
                    onChange={(e) => setQuickReason(e.target.value)}
                    placeholder="Reason (e.g. Owner hold, maintenance)"
                    className="h-9 w-full rounded-lg border border-input bg-background px-3 text-xs text-foreground"
                  />
                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={async () => {
                      setIsSubmitting(true);
                      await onAddBlock(selectedDate, quickReason, blockTargetProperty);
                      setIsSubmitting(false);
                    }}
                    className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white transition disabled:opacity-50"
                  >
                    <Ban className="h-3.5 w-3.5 text-rose-300" /> Hold {formatDateShort(selectedDate)}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center text-muted-foreground">
              <CalendarCheck2 className="h-10 w-10 text-muted-foreground/60 mb-2" />
              <p className="text-sm font-semibold text-foreground">Select any date</p>
              <p className="text-xs mt-1 max-w-[200px]">
                Click a day to inspect reservations, check occupancy, or add a property-specific hold.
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
              Hold a range of consecutive nights for one villa or both properties.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={submitRangeBlock} className="space-y-4 py-2">
            <div>
              <Label htmlFor="range-prop" className="text-xs font-semibold">
                Property Scope
              </Label>
              <select
                id="range-prop"
                value={rangeProperty}
                onChange={(e) => setRangeProperty(e.target.value as "all" | PropertyId)}
                className="mt-1.5 h-9 w-full rounded-lg border border-input bg-background px-3 text-xs font-medium"
              >
                <option value="all">Both Properties (All)</option>
                <option value="ooty-royal-misty">VC Royal Misty Retreat Only</option>
                <option value="vc-royal-blossom">VC Royal Blossom Villa Only</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="range-start" className="text-xs font-semibold">
                  Start Date (From)
                </Label>
                <Input
                  id="range-start"
                  type="date"
                  value={rangeStart}
                  onChange={(e) => setRangeStart(e.target.value)}
                  className="mt-1.5 text-xs font-medium"
                  required
                />
              </div>
              <div>
                <Label htmlFor="range-end" className="text-xs font-semibold">
                  End Date (To)
                </Label>
                <Input
                  id="range-end"
                  type="date"
                  value={rangeEnd}
                  onChange={(e) => setRangeEnd(e.target.value)}
                  className="mt-1.5 text-xs font-medium"
                  required
                />
              </div>
            </div>

            <div>
              <Label htmlFor="range-reason" className="text-xs font-semibold">
                Reason for Hold
              </Label>
              <Input
                id="range-reason"
                placeholder="e.g. Owner personal stay, painting, monsoon maintenance"
                value={rangeReason}
                onChange={(e) => setRangeReason(e.target.value)}
                className="mt-1.5 text-xs"
                required
              />
            </div>

            <DialogFooter className="gap-2.5 pt-3 mt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setShowRangeModal(false)}
                className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={rangeSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-destructive px-5 py-2 text-xs font-bold text-white hover:bg-destructive/90 transition disabled:opacity-50"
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
