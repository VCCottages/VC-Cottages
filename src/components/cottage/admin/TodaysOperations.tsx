"use client";

import { useMemo } from "react";
import { LogIn, LogOut, Users, Phone, MessageSquare, CheckCircle, Home, Bed } from "lucide-react";
import { formatINR, toISODate } from "@/lib/cottage";
import { PlatformBadge } from "./PlatformBadge";
import type { AdminBooking } from "@/types/admin";

interface TodaysOperationsProps {
  bookings: AdminBooking[];
  onSelectBooking?: (b: AdminBooking) => void;
  onQuickWhatsApp?: (b: AdminBooking) => void;
}

export function TodaysOperations({ bookings, onSelectBooking, onQuickWhatsApp }: TodaysOperationsProps) {
  const today = useMemo(() => toISODate(new Date()), []);

  const { arrivals, departures, inHouse } = useMemo(() => {
    const arr: AdminBooking[] = [];
    const dep: AdminBooking[] = [];
    const house: AdminBooking[] = [];

    for (const b of bookings) {
      if (b.status !== "CONFIRMED") continue;
      if (b.checkIn === today) {
        arr.push(b);
      }
      if (b.checkOut === today) {
        dep.push(b);
      }
      if (b.checkIn < today && b.checkOut > today) {
        house.push(b);
      }
    }

    return { arrivals: arr, departures: dep, inHouse: house };
  }, [bookings, today]);

  const cleanPhone = (phone: string) => phone.replace(/[^\d+]/g, "");

  const getWhatsAppLink = (b: AdminBooking) => {
    const phone = cleanPhone(b.guestPhone);
    const text = encodeURIComponent(
      `Hello ${b.guestName}, greetings from VC Cottages, Coonoor! Looking forward to hosting you for your stay (${b.confirmationCode}). Let us know if you need directions or arrival assistance.`
    );
    return `https://wa.me/${phone}?text=${text}`;
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <span className="flex h-3 w-3 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
          </span>
          <h3 className="font-display text-lg font-semibold text-foreground">Today&apos;s Front Desk Operations</h3>
        </div>
        <span className="font-mono text-xs text-muted-foreground font-semibold">
          {new Date().toLocaleDateString("en-IN", {
            weekday: "long",
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </span>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {/* Arrivals Card */}
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                <LogIn className="h-4 w-4" /> Expected Arrivals
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-xs font-bold text-white">
                {arrivals.length}
              </span>
            </div>

            {arrivals.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">No arrivals scheduled for today.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {arrivals.map((b) => (
                  <div key={b.id} className="rounded-lg border border-border bg-background p-2.5 shadow-2xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-xs text-foreground">{b.guestName}</p>
                          <PlatformBadge source={b.source} />
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {b.mode === "VILLA" ? "Entire Villa" : b.roomType || "Room"} · {b.guests} pax
                        </p>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-ember">{b.confirmationCode}</span>
                    </div>

                    {b.amountDue > 0 && (
                      <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                        Collect balance at check-in: <strong>{formatINR(b.amountDue)}</strong>
                      </p>
                    )}

                    <div className="mt-2 flex items-center gap-2">
                      <a
                        href={`tel:${cleanPhone(b.guestPhone)}`}
                        className="inline-flex items-center gap-1 rounded bg-sand/80 dark:bg-sand/20 px-2 py-1 text-[10px] font-semibold text-foreground hover:bg-sand"
                        title="Call guest"
                      >
                        <Phone className="h-2.5 w-2.5" /> Call
                      </a>
                      {onQuickWhatsApp ? (
                        <button
                          type="button"
                          onClick={() => onQuickWhatsApp(b)}
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700"
                          title="WhatsApp guest"
                        >
                          <MessageSquare className="h-2.5 w-2.5" /> WhatsApp
                        </button>
                      ) : (
                        <a
                          href={getWhatsAppLink(b)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-emerald-700"
                          title="WhatsApp guest"
                        >
                          <MessageSquare className="h-2.5 w-2.5" /> WhatsApp
                        </a>
                      )}
                      {onSelectBooking && (
                        <button
                          onClick={() => onSelectBooking(b)}
                          className="ml-auto text-[10px] font-semibold text-muted-foreground hover:text-foreground"
                        >
                          View
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Departures Card */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-amber-300">
                <LogOut className="h-4 w-4" /> Check-Outs Today
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-amber-600 text-xs font-bold text-white">
                {departures.length}
              </span>
            </div>

            {departures.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">No check-outs scheduled for today.</p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {departures.map((b) => (
                  <div key={b.id} className="rounded-lg border border-border bg-background p-2.5 shadow-2xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="font-semibold text-xs text-foreground">{b.guestName}</p>
                          <PlatformBadge source={b.source} />
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {b.mode === "VILLA" ? "Entire Villa" : b.roomType || "Room"} · {b.nights}N stay
                        </p>
                      </div>
                      <span className="font-mono text-[10px] font-bold text-ember">{b.confirmationCode}</span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">11:00 AM check-out</span>
                      <div className="flex items-center gap-2">
                        {onQuickWhatsApp && (
                          <button
                            type="button"
                            onClick={() => onQuickWhatsApp(b)}
                            className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
                          >
                            <MessageSquare className="h-2.5 w-2.5" /> WhatsApp
                          </button>
                        )}
                        {onSelectBooking && (
                          <button
                            onClick={() => onSelectBooking(b)}
                            className="text-[10px] font-semibold text-foreground underline"
                          >
                            Details
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Currently In-House */}
        <div className="rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Users className="h-4 w-4 text-gold-deep dark:text-gold" /> In-House Guests
              </span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-bark dark:bg-gold text-xs font-bold text-cream dark:text-bark">
                {inHouse.length}
              </span>
            </div>

            {inHouse.length === 0 ? (
              <p className="mt-3 text-xs text-muted-foreground">No current multi-night stays in house.</p>
            ) : (
              <div className="mt-3 space-y-2">
                {inHouse.map((b) => (
                  <div key={b.id} className="rounded-lg border border-border bg-background p-2.5 shadow-2xs">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <p className="text-xs font-semibold text-foreground">{b.guestName}</p>
                          <PlatformBadge source={b.source} />
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {b.mode === "VILLA" ? "Villa" : b.roomType || "Room"} · Departs {b.checkOut} ({b.guests} guests)
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {onQuickWhatsApp && (
                          <button
                            type="button"
                            onClick={() => onQuickWhatsApp(b)}
                            className="p-1 rounded text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
                            title="WhatsApp guest"
                          >
                            <MessageSquare className="h-3 w-3" />
                          </button>
                        )}
                        {onSelectBooking && (
                          <button
                            onClick={() => onSelectBooking(b)}
                            className="text-[10px] font-semibold text-foreground underline"
                          >
                            View
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
