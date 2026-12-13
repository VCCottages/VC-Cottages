"use client";

import { useMemo, useState } from "react";
import { formatINR, getProperty, todayIST, addDays, parseBookingRoomAllocations, type PropertyId } from "@/lib/cottage";
import { isOtaBooking, resolveBookingProperty } from "@/lib/adminHelpers";
import {
  IndianRupee,
  TrendingUp,
  Users,
  Calendar,
  Home,
  Bed,
  CheckCircle2,
  Clock,
  Sparkles,
  Ban,
  Building2,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { cn } from "@/lib/utils";
import type { AdminBooking } from "@/types/admin";

interface AnalyticsTabProps {
  bookings: AdminBooking[];
  globalProperty?: "ALL" | PropertyId;
}

type DateRangePreset = "ALL" | "THIS_MONTH" | "LAST_30" | "LAST_90" | "THIS_FY";

const CHANNEL_COLORS: Record<string, string> = {
  DIRECT: "#059669",
  WALK_IN: "#8b5cf6",
  PHONE: "#d97706",
  WHATSAPP: "#10b981",
  AIRBNB: "#FF5A5F",
  BOOKING_COM: "#003580",
  AGODA: "#5C2D91",
  MAKEMYTRIP: "#EB2026",
  VRBO: "#002F6C",
  OFFLINE: "#64748b",
  OTHER: "#c88a1b",
};

export function AnalyticsTab({ bookings, globalProperty = "ALL" }: AnalyticsTabProps) {
  const todayStr = useMemo(() => todayIST(), []);
  const [rangePreset, setRangePreset] = useState<DateRangePreset>("ALL");

  const { rangeStart, rangeEnd, periodDays } = useMemo(() => {
    const year = Number(todayStr.slice(0, 4));
    const month = Number(todayStr.slice(5, 7));

    if (rangePreset === "THIS_MONTH") {
      const start = `${todayStr.slice(0, 7)}-01`;
      const daysInMo = new Date(year, month, 0).getDate();
      const end = `${todayStr.slice(0, 7)}-${String(daysInMo).padStart(2, "0")}`;
      return { rangeStart: start, rangeEnd: end, periodDays: daysInMo };
    }
    if (rangePreset === "LAST_30") {
      return { rangeStart: addDays(todayStr, -30), rangeEnd: todayStr, periodDays: 30 };
    }
    if (rangePreset === "LAST_90") {
      return { rangeStart: addDays(todayStr, -90), rangeEnd: todayStr, periodDays: 90 };
    }
    if (rangePreset === "THIS_FY") {
      const fyStartYear = month >= 4 ? year : year - 1;
      return {
        rangeStart: `${fyStartYear}-04-01`,
        rangeEnd: `${fyStartYear + 1}-03-31`,
        periodDays: 365,
      };
    }
    return { rangeStart: null, rangeEnd: null, periodDays: 90 };
  }, [rangePreset, todayStr]);

  const scopedBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (globalProperty !== "ALL" && resolveBookingProperty(b).id !== globalProperty) return false;
      if (rangeStart && b.checkIn < rangeStart) return false;
      if (rangeEnd && b.checkIn > rangeEnd) return false;
      return true;
    });
  }, [bookings, globalProperty, rangeStart, rangeEnd]);

  const confirmedBookings = useMemo(
    () => scopedBookings.filter((b) => b.status === "CONFIRMED"),
    [scopedBookings]
  );
  const cancelledBookings = useMemo(
    () => scopedBookings.filter((b) => b.status === "CANCELLED"),
    [scopedBookings]
  );

  // Core Financial Metrics
  const totalRevenue = useMemo(() => confirmedBookings.reduce((s, b) => s + b.totalAmount, 0), [confirmedBookings]);
  const totalCommission = useMemo(() => confirmedBookings.reduce((s, b) => s + (b.channelCommission || 0), 0), [confirmedBookings]);
  const netRevenue = Math.max(0, totalRevenue - totalCommission);
  const verifiedPaid = useMemo(
    () => confirmedBookings.filter((b) => b.paymentStatus === "VERIFIED").reduce((s, b) => s + b.amountPaid, 0),
    [confirmedBookings]
  );
  const pendingPaid = useMemo(
    () => confirmedBookings.filter((b) => b.paymentStatus !== "VERIFIED").reduce((s, b) => s + b.amountPaid, 0),
    [confirmedBookings]
  );
  const totalDue = useMemo(() => confirmedBookings.reduce((s, b) => s + b.amountDue, 0), [confirmedBookings]);
  const totalNights = useMemo(() => confirmedBookings.reduce((s, b) => s + b.nights, 0), [confirmedBookings]);
  const totalGuests = useMemo(() => confirmedBookings.reduce((s, b) => s + b.guests, 0), [confirmedBookings]);

  const adr = totalNights > 0 ? Math.round(totalRevenue / totalNights) : 0;
  const avgStayLength = confirmedBookings.length > 0 ? (totalNights / confirmedBookings.length).toFixed(1) : "0";
  const cancellationRate =
    scopedBookings.length > 0 ? Math.round((cancelledBookings.length / scopedBookings.length) * 100) : 0;

  // Occupancy % estimation over periodDays (1 property-night capacity per villa)
  const villaCapacityNights = (globalProperty === "ALL" ? 2 : 1) * periodDays;
  const occupiedVillaEquivalentNights = useMemo(() => {
    let units = 0;
    for (const b of confirmedBookings) {
      if (b.mode === "VILLA" || b.mode === "villa") {
        units += b.nights;
      } else {
        const prop = getProperty(resolveBookingProperty(b).id);
        const beds = prop.bedrooms;
        const alloc = parseBookingRoomAllocations(b.roomType, prop.id);
        units += (b.nights * alloc.totalRooms) / beds;
      }
    }
    return units;
  }, [confirmedBookings]);

  const occupancyPct =
    rangePreset === "ALL" || villaCapacityNights === 0
      ? null
      : Math.min(100, Math.round((occupiedVillaEquivalentNights / villaCapacityNights) * 100));

  // Property Comparison (when globalProperty === "ALL")
  const propertyBreakdown = useMemo(() => {
    const props: PropertyId[] = ["ooty-royal-misty", "vc-royal-blossom"];
    return props.map((pid) => {
      const list = confirmedBookings.filter((b) => resolveBookingProperty(b).id === pid);
      const rev = list.reduce((s, b) => s + b.totalAmount, 0);
      const nights = list.reduce((s, b) => s + b.nights, 0);
      const ota = list.filter((b) => isOtaBooking(b)).length;
      return {
        id: pid,
        name: getProperty(pid).name,
        bookings: list.length,
        nights,
        revenue: rev,
        directCount: list.length - ota,
        otaCount: ota,
      };
    });
  }, [confirmedBookings]);

  // Villa vs Room Split
  const modeSplit = useMemo(() => {
    let villaCount = 0;
    let roomCount = 0;
    let villaRev = 0;
    let roomRev = 0;

    for (const b of confirmedBookings) {
      if (b.mode === "VILLA" || b.mode === "villa") {
        villaCount++;
        villaRev += b.totalAmount;
      } else {
        roomCount++;
        roomRev += b.totalAmount;
      }
    }

    return [
      { name: "Entire Villa", count: villaCount, revenue: villaRev },
      { name: "Private Rooms", count: roomCount, revenue: roomRev },
    ];
  }, [confirmedBookings]);

  // Monthly Revenue Data (last 12 months)
  const monthlyData = useMemo(() => {
    const map = new Map<string, { month: string; revenue: number; bookings: number }>();

    for (const b of confirmedBookings) {
      const ym = b.checkIn.slice(0, 7);
      if (!ym) continue;
      const [year, month] = ym.split("-");
      const d = new Date(Number(year), Number(month) - 1, 1);
      const label = d.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });

      const entry = map.get(ym) ?? { month: label, revenue: 0, bookings: 0 };
      entry.revenue += b.totalAmount;
      entry.bookings += 1;
      map.set(ym, entry);
    }

    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([, val]) => val)
      .slice(-12);
  }, [confirmedBookings]);

  // Channel Distribution
  const channelData = useMemo(() => {
    const map = new Map<string, { name: string; count: number; revenue: number; color: string }>();
    for (const b of confirmedBookings) {
      const src = (b.source || "DIRECT").toUpperCase();
      const entry = map.get(src) ?? {
        name: src.replace("_", " "),
        count: 0,
        revenue: 0,
        color: CHANNEL_COLORS[src] || "#c88a1b",
      };
      entry.count += 1;
      entry.revenue += b.totalAmount;
      map.set(src, entry);
    }
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [confirmedBookings]);

  return (
    <div className="space-y-6">
      {/* Header & Period Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <h2 className="font-display text-xl font-bold text-foreground">
            Financial &amp; Occupancy Analytics
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time hospitality metrics, channel revenue mix, and collection health.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-border bg-muted/50 p-1">
          {(
            [
              { id: "ALL", label: "All Time" },
              { id: "THIS_MONTH", label: "This Month" },
              { id: "LAST_30", label: "30 Days" },
              { id: "LAST_90", label: "90 Days" },
              { id: "THIS_FY", label: "Current FY" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRangePreset(opt.id)}
              className={cn(
                "rounded-lg px-2.5 py-1 text-xs font-semibold transition",
                rangePreset === opt.id
                  ? "bg-card text-foreground shadow-xs font-bold"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 tabular-nums">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Gross Confirmed</span>
            <IndianRupee className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-foreground">{formatINR(totalRevenue)}</p>
          <div className="mt-2 space-y-1 text-[11px] border-t border-border pt-2">
            <div className="flex justify-between text-muted-foreground">
              <span>Net (after OTA comm):</span>
              <span className="font-semibold text-foreground">{formatINR(netRevenue)}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Verified in Bank:</span>
              <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatINR(verifiedPaid)}</span>
            </div>
            {totalDue > 0 && (
              <div className="flex justify-between text-amber-600 dark:text-amber-400 font-medium">
                <span>Balance Receivable:</span>
                <span>{formatINR(totalDue)}</span>
              </div>
            )}
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Avg. Nightly Rate (ADR)</span>
            <TrendingUp className="h-5 w-5 text-gold" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-foreground">{formatINR(adr)}</p>
          <p className="mt-2 text-[11px] text-muted-foreground border-t border-border pt-2">
            {occupancyPct !== null ? (
              <>
                Period Occupancy: <strong className="text-foreground">{occupancyPct}%</strong>
              </>
            ) : (
              <>Across {totalNights} booked nights</>
            )}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Guest Nights Hosted</span>
            <Calendar className="h-5 w-5 text-pine" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-foreground">{totalNights}</p>
          <p className="mt-2 text-[11px] text-muted-foreground border-t border-border pt-2">
            Avg. stay: <strong className="text-foreground">{avgStayLength} nights</strong> · {totalGuests} guests
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground font-medium">Cancellation Rate</span>
            <Ban className="h-5 w-5 text-rose-500" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-foreground">{cancellationRate}%</p>
          <p className="mt-2 text-[11px] text-muted-foreground border-t border-border pt-2">
            {cancelledBookings.length} cancelled · {confirmedBookings.length} confirmed
          </p>
        </div>
      </div>

      {/* Side-by-Side Property Comparison (when All Properties active) */}
      {globalProperty === "ALL" && (
        <div className="grid gap-4 md:grid-cols-2 tabular-nums">
          {propertyBreakdown.map((p) => (
            <div key={p.id} className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-3">
              <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-ember" />
                  <h4 className="font-display text-sm font-bold text-foreground">{p.name}</h4>
                </div>
                <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
                  {formatINR(p.revenue)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="rounded-xl bg-muted/40 p-2.5">
                  <span className="text-[10px] text-muted-foreground block">Confirmed</span>
                  <strong className="text-foreground">{p.bookings} stays</strong>
                </div>
                <div className="rounded-xl bg-muted/40 p-2.5">
                  <span className="text-[10px] text-muted-foreground block">Room/Villa Nights</span>
                  <strong className="text-foreground">{p.nights} nights</strong>
                </div>
                <div className="rounded-xl bg-muted/40 p-2.5">
                  <span className="text-[10px] text-muted-foreground block">Direct / OTA</span>
                  <strong className="text-foreground">
                    {p.directCount} / {p.otaCount}
                  </strong>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Revenue Chart */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h4 className="font-display text-base font-semibold text-foreground">
                Monthly Revenue Trend
              </h4>
              <p className="text-xs text-muted-foreground">Up to last 12 check-in months</p>
            </div>
            <Sparkles className="h-4 w-4 text-gold" />
          </div>

          <div className="mt-6 h-64 w-full">
            {monthlyData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No monthly data in selected range.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="currentColor" opacity={0.6} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    stroke="currentColor"
                    opacity={0.6}
                    tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [formatINR(Number(val) || 0), "Revenue"]}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderRadius: "12px",
                      border: "1px solid var(--border)",
                      color: "var(--foreground)",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="revenue" fill="#c88a1b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Channel Mix Pie + Mode & Payment Health */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h4 className="font-display text-base font-semibold text-foreground">
                Channel Revenue &amp; Stay Split
              </h4>
              <p className="text-xs text-muted-foreground">Revenue distribution by source &amp; accommodation mode</p>
            </div>
            <Home className="h-4 w-4 text-pine" />
          </div>

          <div className="grid sm:grid-cols-2 gap-4 items-center">
            <div className="h-48 w-full">
              {channelData.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                  No data yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={channelData}
                      cx="50%"
                      cy="50%"
                      innerRadius={42}
                      outerRadius={72}
                      paddingAngle={3}
                      dataKey="revenue"
                      nameKey="name"
                    >
                      {channelData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={(val: unknown) => [formatINR(Number(val) || 0), "Revenue"]}
                      contentStyle={{
                        backgroundColor: "var(--card)",
                        borderRadius: "12px",
                        border: "1px solid var(--border)",
                        color: "var(--foreground)",
                        fontSize: "12px",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>

            <div className="space-y-2 text-xs tabular-nums">
              {channelData.map((c) => (
                <div key={c.name} className="flex items-center justify-between rounded-lg bg-muted/30 px-2.5 py-1.5">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                    {c.name} ({c.count})
                  </span>
                  <span className="font-bold text-foreground">{formatINR(c.revenue)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-border tabular-nums">
            {modeSplit.map((item, idx) => (
              <div key={item.name} className="rounded-xl border border-border bg-sand/20 dark:bg-sand/10 p-3">
                <div className="flex items-center gap-1.5">
                  {idx === 0 ? <Home className="h-3.5 w-3.5 text-emerald-600" /> : <Bed className="h-3.5 w-3.5 text-gold" />}
                  <span className="text-xs font-semibold text-foreground">{item.name}</span>
                </div>
                <p className="mt-1 text-base font-bold text-foreground">{item.count} stays</p>
                <p className="text-[11px] text-muted-foreground">{formatINR(item.revenue)}</p>
              </div>
            ))}
          </div>

          {pendingPaid > 0 && (
            <div className="flex items-center justify-between text-xs rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-amber-700 dark:text-amber-300 tabular-nums">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Clock className="h-3.5 w-3.5" /> Unverified UPI Collections
              </span>
              <span className="font-bold">{formatINR(pendingPaid)}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
