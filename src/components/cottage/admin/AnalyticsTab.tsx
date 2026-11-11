"use client";

import { useMemo } from "react";
import { formatINR } from "@/lib/cottage";
import {
  IndianRupee,
  TrendingUp,
  Users,
  Calendar,
  CreditCard,
  Home,
  Bed,
  CheckCircle2,
  Clock,
  Sparkles,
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
import type { AdminBooking } from "@/types/admin";

interface AnalyticsTabProps {
  bookings: AdminBooking[];
}

const COLORS = ["#c88a1b", "#142a1d", "#8c5404", "#059669", "#d97706"];

export function AnalyticsTab({ bookings }: AnalyticsTabProps) {
  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === "CONFIRMED"),
    [bookings]
  );

  // Key Financial KPIs
  const totalRevenue = useMemo(
    () => confirmedBookings.reduce((sum, b) => sum + b.totalAmount, 0),
    [confirmedBookings]
  );
  const verifiedPaid = useMemo(
    () => confirmedBookings.filter((b) => b.paymentStatus === "VERIFIED").reduce((sum, b) => sum + b.amountPaid, 0),
    [confirmedBookings]
  );
  const pendingPaid = useMemo(
    () => confirmedBookings.filter((b) => b.paymentStatus !== "VERIFIED").reduce((sum, b) => sum + b.amountPaid, 0),
    [confirmedBookings]
  );
  const totalDue = useMemo(
    () => confirmedBookings.reduce((sum, b) => sum + b.amountDue, 0),
    [confirmedBookings]
  );
  const totalNights = useMemo(
    () => confirmedBookings.reduce((sum, b) => sum + b.nights, 0),
    [confirmedBookings]
  );
  const totalGuests = useMemo(
    () => confirmedBookings.reduce((sum, b) => sum + b.guests, 0),
    [confirmedBookings]
  );
  const avgBookingValue = confirmedBookings.length > 0 ? Math.round(totalRevenue / confirmedBookings.length) : 0;
  const avgStayLength = confirmedBookings.length > 0 ? (totalNights / confirmedBookings.length).toFixed(1) : "0";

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

  // Monthly Revenue Data (Grouped by check-in month)
  const monthlyData = useMemo(() => {
    const map = new Map<string, { month: string; revenue: number; bookings: number }>();

    for (const b of confirmedBookings) {
      const ym = b.checkIn.slice(0, 7); // YYYY-MM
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
      .slice(-6); // last 6 months
  }, [confirmedBookings]);

  // Payment Status Distribution
  const paymentBreakdown = useMemo(() => {
    const verified = confirmedBookings.filter((b) => b.paymentStatus === "VERIFIED").length;
    const pending = confirmedBookings.filter((b) => b.paymentStatus !== "VERIFIED").length;
    return [
      { name: "Verified UPI", value: verified },
      { name: "Pending Verification", value: pending },
    ];
  }, [confirmedBookings]);

  return (
    <div className="space-y-6">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Total Confirmed</span>
            <IndianRupee className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-bark">{formatINR(totalRevenue)}</p>
          <div className="mt-2 space-y-1 text-[11px] border-t border-border pt-2">
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Verified in Bank:</span>
              <span className="font-semibold text-emerald-700">{formatINR(verifiedPaid)}</span>
            </div>
            {pendingPaid > 0 && (
              <div className="flex items-center justify-between text-amber-700 font-medium">
                <span>Pending Verification:</span>
                <span>{formatINR(pendingPaid)}</span>
              </div>
            )}
            <div className="flex items-center justify-between text-muted-foreground">
              <span>Due at Check-in:</span>
              <span className="font-semibold text-bark">{formatINR(totalDue)}</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Avg. Booking Value</span>
            <TrendingUp className="h-5 w-5 text-gold-deep" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-bark">{formatINR(avgBookingValue)}</p>
          <p className="mt-2 text-[11px] text-muted-foreground border-t border-border pt-2">
            Per confirmed reservation
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Guest Nights Hosted</span>
            <Calendar className="h-5 w-5 text-pine" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-bark">{totalNights}</p>
          <p className="mt-2 text-[11px] text-muted-foreground border-t border-border pt-2">
            Avg. stay: <strong className="text-bark">{avgStayLength} nights</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground">Total Guests Hosted</span>
            <Users className="h-5 w-5 text-ember" />
          </div>
          <p className="mt-2 font-display text-2xl font-bold text-bark">{totalGuests}</p>
          <p className="mt-2 text-[11px] text-muted-foreground border-t border-border pt-2">
            Across {confirmedBookings.length} groups
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Monthly Revenue Chart */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h4 className="font-display text-base font-semibold text-bark">Revenue by Check-In Month</h4>
              <p className="text-xs text-muted-foreground">Monthly total of confirmed reservations</p>
            </div>
            <Sparkles className="h-4 w-4 text-gold-deep" />
          </div>

          <div className="mt-6 h-64 w-full">
            {monthlyData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
                No monthly data recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                  <YAxis
                    tick={{ fontSize: 11 }}
                    tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                  />
                  <Tooltip
                    formatter={(val: unknown) => [formatINR(Number(val) || 0), "Revenue"]}
                    contentStyle={{
                      backgroundColor: "#241503",
                      borderRadius: "10px",
                      color: "#fcfaf7",
                      fontSize: "12px",
                    }}
                  />
                  <Bar dataKey="revenue" fill="#c88a1b" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Villa vs Room Split & Payment Health */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h4 className="font-display text-base font-semibold text-bark">Villa vs. Room Breakdown</h4>
                <p className="text-xs text-muted-foreground">Distribution of stay modes and revenue</p>
              </div>
              <Home className="h-4 w-4 text-pine" />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              {modeSplit.map((item, idx) => (
                <div key={item.name} className="rounded-xl border border-border bg-sand/30 p-4">
                  <div className="flex items-center gap-2">
                    {idx === 0 ? <Home className="h-4 w-4 text-emerald-600" /> : <Bed className="h-4 w-4 text-gold-deep" />}
                    <span className="text-xs font-semibold text-bark">{item.name}</span>
                  </div>
                  <p className="mt-2 text-xl font-bold text-bark">{item.count} stays</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatINR(item.revenue)}</p>
                </div>
              ))}
            </div>

            {/* Payment Health Indicator */}
            <div className="mt-6 space-y-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-cocoa">Payment Verification Health</h5>
              <div className="space-y-1.5">
                {paymentBreakdown.map((p, idx) => (
                  <div key={p.name} className="flex items-center justify-between text-xs rounded-lg bg-sand/50 px-3 py-2">
                    <span className="flex items-center gap-1.5">
                      {idx === 0 ? (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 text-amber-600" />
                      )}
                      <span className="font-medium text-bark">{p.name}</span>
                    </span>
                    <span className="font-bold text-bark">{p.value} bookings</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-muted-foreground border-t border-border pt-3">
            Real-time analytics computed directly from your Postgres database.
          </p>
        </div>
      </div>
    </div>
  );
}
