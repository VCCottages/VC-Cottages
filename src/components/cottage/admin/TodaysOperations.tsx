"use client";

import { useMemo, useState } from "react";
import {
  LogIn,
  LogOut,
  Users,
  Phone,
  MessageSquare,
  CheckCircle2,
  Star,
  IndianRupee,
  Loader2,
  Utensils,
} from "lucide-react";
import { formatINR, todayIST } from "@/lib/cottage";
import { resolveBookingProperty } from "@/lib/adminHelpers";
import { PlatformBadge } from "./PlatformBadge";
import { cn } from "@/lib/utils";
import type { AdminBooking } from "@/types/admin";

interface TodaysOperationsProps {
  bookings: AdminBooking[];
  onSelectBooking?: (b: AdminBooking) => void;
  onQuickWhatsApp?: (b: AdminBooking) => void;
  onToggleCheckInOut?: (b: AdminBooking, action: "checkin" | "checkout") => Promise<void>;
  onSendReviewEmail?: (b: AdminBooking) => Promise<void>;
}

export function TodaysOperations({
  bookings,
  onSelectBooking,
  onQuickWhatsApp,
  onToggleCheckInOut,
  onSendReviewEmail,
}: TodaysOperationsProps) {
  const today = useMemo(() => todayIST(), []);
  const [busyId, setBusyId] = useState<string | null>(null);

  const { arrivals, departures, inHouse, balanceDueToday, totalAdultsTonight } = useMemo(() => {
    const arr: AdminBooking[] = [];
    const dep: AdminBooking[] = [];
    const house: AdminBooking[] = [];
    let dueToday = 0;
    let adultsTonight = 0;

    for (const b of bookings) {
      if (b.status !== "CONFIRMED") continue;
      if (b.checkIn === today) {
        arr.push(b);
        dueToday += b.amountDue || 0;
        adultsTonight += b.guests || 0;
      }
      if (b.checkOut === today) {
        dep.push(b);
      }
      if (b.checkIn < today && b.checkOut > today) {
        house.push(b);
        adultsTonight += b.guests || 0;
      }
    }

    return {
      arrivals: arr,
      departures: dep,
      inHouse: house,
      balanceDueToday: dueToday,
      totalAdultsTonight: adultsTonight,
    };
  }, [bookings, today]);

  const cleanPhone = (phone: string) => phone.replace(/[^\d+]/g, "");

  const handleAction = async (key: string, fn: () => Promise<void>) => {
    setBusyId(key);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500" />
          </span>
          <div>
            <h3 className="font-display text-lg font-bold text-foreground">
              Today&apos;s Front Desk Operations
            </h3>
            <p className="text-[11px] text-muted-foreground">
              {new Date().toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "short",
                year: "numeric",
                timeZone: "Asia/Kolkata",
              })}
            </p>
          </div>
        </div>

        {/* Desk Prep Pills */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-sand/40 dark:bg-sand/15 px-3 py-1.5 font-semibold text-foreground tabular-nums">
            <Utensils className="h-3.5 w-3.5 text-ember" />
            {totalAdultsTonight} Adults Tonight
          </span>
          {balanceDueToday > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 font-bold text-amber-800 dark:text-amber-300 tabular-nums">
              <IndianRupee className="h-3.5 w-3.5" />
              Collect Today: {formatINR(balanceDueToday)}
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {/* Arrivals Card */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
              <LogIn className="h-4 w-4" /> Expected Arrivals
            </span>
            <span className="flex h-6 min-w-6 px-1.5 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white tabular-nums">
              {arrivals.length}
            </span>
          </div>

          {arrivals.length === 0 ? (
            <p className="mt-4 text-xs text-muted-foreground">No arrivals scheduled for today.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {arrivals.map((b) => {
                const prop = resolveBookingProperty(b);
                const isCheckedIn = Boolean(b.checkedInAt);
                return (
                  <div key={b.id} className="rounded-xl border border-border bg-background p-3 shadow-2xs space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-xs text-foreground truncate">{b.guestName}</p>
                          <PlatformBadge source={b.source} />
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[9px] font-bold border",
                              prop.isBlossom
                                ? "bg-rose-500/10 text-rose-700 border-rose-500/30 dark:text-rose-300"
                                : "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300"
                            )}
                          >
                            {prop.badge}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {b.mode === "VILLA" ? "Entire Villa" : b.roomType || "Room"} · {b.guests} pax
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectBooking?.(b)}
                        className="font-mono text-[10px] font-bold text-ember hover:underline shrink-0"
                      >
                        {b.confirmationCode}
                      </button>
                    </div>

                    {b.amountDue > 0 && (
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300 tabular-nums">
                        Balance due at check-in: <strong>{formatINR(b.amountDue)}</strong>
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {onToggleCheckInOut && (
                        <button
                          type="button"
                          disabled={busyId === `ci-${b.id}`}
                          onClick={() => handleAction(`ci-${b.id}`, () => onToggleCheckInOut(b, "checkin"))}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold border transition",
                            isCheckedIn
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-card text-foreground border-border hover:bg-sand"
                          )}
                        >
                          {busyId === `ci-${b.id}` ? (
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-2.5 w-2.5" />
                          )}
                          {isCheckedIn ? "Checked In" : "Check In"}
                        </button>
                      )}
                      {cleanPhone(b.guestPhone).length >= 6 && (
                        <a
                          href={`tel:${cleanPhone(b.guestPhone)}`}
                          className="inline-flex items-center gap-1 rounded-lg bg-sand/70 dark:bg-sand/20 px-2 py-1 text-[10px] font-semibold text-foreground hover:bg-sand"
                        >
                          <Phone className="h-2.5 w-2.5" /> Call
                        </a>
                      )}
                      {onQuickWhatsApp && cleanPhone(b.guestPhone).length >= 6 && (
                        <button
                          type="button"
                          onClick={() => onQuickWhatsApp(b)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <MessageSquare className="h-2.5 w-2.5" /> WhatsApp
                        </button>
                      )}
                      {onSelectBooking && (
                        <button
                          type="button"
                          onClick={() => onSelectBooking(b)}
                          className="ml-auto text-[10px] font-semibold text-muted-foreground hover:text-foreground underline"
                        >
                          Voucher
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Departures Card */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
              <LogOut className="h-4 w-4" /> Check-Outs Today
            </span>
            <span className="flex h-6 min-w-6 px-1.5 items-center justify-center rounded-full bg-amber-600 text-xs font-bold text-white tabular-nums">
              {departures.length}
            </span>
          </div>

          {departures.length === 0 ? (
            <p className="mt-4 text-xs text-muted-foreground">No check-outs scheduled for today.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {departures.map((b) => {
                const prop = resolveBookingProperty(b);
                const isCheckedOut = Boolean(b.checkedOutAt);
                const hasValidEmail =
                  Boolean(b.guestEmail) &&
                  !b.guestEmail.endsWith("@direct.vccottages.com") &&
                  b.guestEmail !== "ota-sync@vccottages.com";

                return (
                  <div key={b.id} className="rounded-xl border border-border bg-background p-3 shadow-2xs space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-xs text-foreground truncate">{b.guestName}</p>
                          <PlatformBadge source={b.source} />
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[9px] font-bold border",
                              prop.isBlossom
                                ? "bg-rose-500/10 text-rose-700 border-rose-500/30 dark:text-rose-300"
                                : "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300"
                            )}
                          >
                            {prop.badge}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {b.mode === "VILLA" ? "Entire Villa" : b.roomType || "Room"} · {b.nights}N
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectBooking?.(b)}
                        className="font-mono text-[10px] font-bold text-ember hover:underline shrink-0"
                      >
                        {b.confirmationCode}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {onToggleCheckInOut && (
                        <button
                          type="button"
                          disabled={busyId === `co-${b.id}`}
                          onClick={() => handleAction(`co-${b.id}`, () => onToggleCheckInOut(b, "checkout"))}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold border transition",
                            isCheckedOut
                              ? "bg-amber-600 text-white border-amber-600"
                              : "bg-card text-foreground border-border hover:bg-sand"
                          )}
                        >
                          {busyId === `co-${b.id}` ? (
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-2.5 w-2.5" />
                          )}
                          {isCheckedOut ? "Checked Out" : "Check Out"}
                        </button>
                      )}

                      {onSendReviewEmail && hasValidEmail && (
                        <button
                          type="button"
                          disabled={busyId === `rev-${b.id}`}
                          onClick={() => handleAction(`rev-${b.id}`, () => onSendReviewEmail(b))}
                          className={cn(
                            "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-semibold border transition",
                            b.reviewEmailSentAt
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                              : "border-gold/40 bg-gold/10 text-foreground hover:bg-gold/20"
                          )}
                          title={b.reviewEmailSentAt ? "Review invite already sent — click to resend" : "Send Departure Review Email"}
                        >
                          {busyId === `rev-${b.id}` ? (
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                          ) : (
                            <Star className="h-2.5 w-2.5 text-gold" />
                          )}
                          {b.reviewEmailSentAt ? "Invite Sent ✓" : "Send Review"}
                        </button>
                      )}

                      {onQuickWhatsApp && cleanPhone(b.guestPhone).length >= 6 && (
                        <button
                          type="button"
                          onClick={() => onQuickWhatsApp(b)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700"
                        >
                          <MessageSquare className="h-2.5 w-2.5" />
                        </button>
                      )}
                      {onSelectBooking && (
                        <button
                          type="button"
                          onClick={() => onSelectBooking(b)}
                          className="ml-auto text-[10px] font-semibold text-muted-foreground hover:text-foreground underline"
                        >
                          Details
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Currently In-House */}
        <div className="rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-4 flex flex-col">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Users className="h-4 w-4 text-gold-deep dark:text-gold" /> In-House Guests
            </span>
            <span className="flex h-6 min-w-6 px-1.5 items-center justify-center rounded-full bg-bark dark:bg-gold text-xs font-bold text-cream dark:text-bark tabular-nums">
              {inHouse.length}
            </span>
          </div>

          {inHouse.length === 0 ? (
            <p className="mt-4 text-xs text-muted-foreground">No multi-night stays currently in house.</p>
          ) : (
            <div className="mt-3 space-y-2">
              {inHouse.map((b) => {
                const prop = resolveBookingProperty(b);
                return (
                  <div key={b.id} className="rounded-xl border border-border bg-background p-3 shadow-2xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-semibold text-foreground truncate">{b.guestName}</p>
                          <PlatformBadge source={b.source} />
                        </div>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[9px] font-bold border",
                              prop.isBlossom
                                ? "bg-rose-500/10 text-rose-700 border-rose-500/30 dark:text-rose-300"
                                : "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300"
                            )}
                          >
                            {prop.badge}
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            Departs {b.checkOut} · {b.guests} adults
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {onQuickWhatsApp && cleanPhone(b.guestPhone).length >= 6 && (
                          <button
                            type="button"
                            onClick={() => onQuickWhatsApp(b)}
                            className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-500/10"
                            title="WhatsApp guest"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {onSelectBooking && (
                          <button
                            type="button"
                            onClick={() => onSelectBooking(b)}
                            className="text-[10px] font-semibold text-foreground underline"
                          >
                            View
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
