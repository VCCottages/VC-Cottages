"use client";

import { CarFront, MapPinned, MessageCircle, Plane, TrainFront } from "lucide-react";
import { EPASS_INFO, TAXI_SERVICES, TAXI_NOTE, whatsappLink } from "@/lib/cottage";

const TAXI_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "station-transfer": TrainFront,
  "airport-transfer": Plane,
  sightseeing: MapPinned,
  "full-day-taxi": CarFront,
};

// ── Taxi & transfers info section — The Cottage page ──
// All fares are settled with the driver at the property; nothing is charged online.
export default function TaxiSection() {
  return (
    <section className="mt-8 sm:mt-12 w-full max-w-full min-w-0" aria-label="Taxi and transfers">
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-7 w-full max-w-full min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-ember-soft text-ember">
              <CarFront className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg sm:text-2xl font-semibold text-bark">
                Taxi &amp; transfers
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Available at additional cost — booked through Reception
              </p>
            </div>
          </div>
          <a
            href={whatsappLink(
              "Hi! I'd like to arrange a taxi during my stay at VC Cottages — please share the fares."
            )}
            target="_blank"
            rel="noreferrer"
            className="w-full sm:w-auto justify-center inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm transition hover:brightness-105 active:scale-95"
          >
            <MessageCircle className="h-4 w-4" /> Ask for taxi fares
          </a>
        </div>

        <div className="mt-5 sm:mt-6 grid gap-3 sm:gap-4 sm:grid-cols-2 w-full max-w-full min-w-0">
          {TAXI_SERVICES.map((t) => {
            const Icon = TAXI_ICONS[t.id] ?? CarFront;
            return (
              <div key={t.id} className="flex gap-3 rounded-xl bg-sand/50 p-3 sm:p-4 w-full max-w-full min-w-0 items-start">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-card text-ember shadow-xs mt-0.5">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <h3 className="text-xs sm:text-sm font-semibold text-bark">{t.label}</h3>
                    <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-gold-deep shrink-0">
                      {t.rate}
                    </span>
                  </div>
                  <p className="mt-1 text-xs sm:text-sm leading-relaxed text-cocoa break-words">{t.detail}</p>
                </div>
              </div>
            );
          })}
        </div>

        <p className="mt-4 sm:mt-5 text-xs leading-relaxed text-muted-foreground break-words">{TAXI_NOTE}</p>
        {EPASS_INFO.enabled && (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground break-words">
            <strong className="text-bark">Nilgiris E-Pass:</strong> Local TN-43 taxis &amp;
            Coonoor station pickups arranged by Reception are exempt. Outstation cabs &amp;
            private vehicles need a free QR e-pass from{" "}
            <a
              href={EPASS_INFO.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-pine underline underline-offset-2"
            >
              {EPASS_INFO.officialDomain}
            </a>
            .
          </p>
        )}
      </div>
    </section>
  );
}
