"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { COTTAGE, whatsappLink } from "@/lib/cottage";
import { Heart, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";

export default function Footer() {
  const { setView, reviewStats, fetchReviews } = useStore();

  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);
  return (
    <footer className="mt-auto border-t border-border bg-bark text-cream w-full max-w-full overflow-hidden">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 w-full max-w-full min-w-0">
        <div className="grid gap-10 md:grid-cols-4 w-full max-w-full">
          <div className="md:col-span-2 min-w-0">
            <Link href="/" onClick={() => setView("home")} className="inline-block focus:outline-none">
              <img
                src="/images/logo/vc-logo.svg"
                alt="VC Cottages crest"
                className="h-16 w-auto transition-transform hover:scale-105"
              />
            </Link>
            <h3 className="mt-3 font-display text-2xl font-semibold">
              VC <span className="text-gold-soft">Cottages</span>
            </h3>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-cream/70">
              {COTTAGE.tagline}. A family-run stone villa in {COTTAGE.region} — for
              misty mornings, warm fires and slow afternoons.
            </p>
            {reviewStats && reviewStats.total > 0 ? (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-cream/80">
                <Star className="h-4 w-4 fill-gold text-gold shrink-0" />
                <span className="font-semibold">{reviewStats.average.toFixed(1)}</span>
                <span>
                  · guest rating out of 5 · {reviewStats.total} verified{" "}
                  {reviewStats.total === 1 ? "review" : "reviews"}
                </span>
              </div>
            ) : (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-cream/80">
                <Star className="h-4 w-4 fill-gold text-gold shrink-0" />
                <span>Direct Boutique Homestays · {COTTAGE.region}</span>
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-cream/60">
              Explore
            </h4>
            <ul className="mt-2 space-y-0.5 text-sm">
              {[
                { h: "/villas", v: "cottage" as const, l: "The Cottage & Villas" },
                { h: "/gallery", v: "gallery" as const, l: "Photo Gallery" },
                { h: "/reviews", v: "reviews" as const, l: "Guest Reviews & Google" },
                { h: "/booking", v: "booking" as const, l: "Book Your Stay" },
                { h: "/about", v: "about" as const, l: "About & Contact" },
                { h: "/policies", v: "policies" as const, l: "Privacy & Policies" },
              ].map((i) => (
                <li key={i.v}>
                  <Link
                    href={i.h}
                    onClick={() => setView(i.v)}
                    className="inline-flex min-h-[44px] items-center py-2 transition-colors hover:text-gold-soft"
                  >
                    {i.l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-[0.16em] text-cream/60">
              Contact
            </h4>
            <ul className="mt-2 space-y-0.5 text-sm text-cream/80">
              <li className="py-2 leading-relaxed">{COTTAGE.address}</li>
              {COTTAGE.phones.map((num, idx) => (
                <li key={num}>
                  <a
                    href={`tel:${num.replace(/\s/g, "")}`}
                    className="inline-flex min-h-[40px] items-center gap-1.5 py-1.5 hover:text-gold-soft"
                  >
                    <span>{num}</span>
                    {idx === 0 && (
                      <span className="rounded-full border border-cream/25 px-2 py-0.5 text-[10px] font-medium text-cream/75">
                        Main · WhatsApp
                      </span>
                    )}
                  </a>
                </li>
              ))}
              <li>
                <a href={`mailto:${COTTAGE.email}`} className="inline-flex min-h-[44px] items-center break-all py-2 hover:text-gold-soft">
                  {COTTAGE.email}
                </a>
              </li>
              <li>
                <a
                  href={whatsappLink("Hi VC Cottages! I have a question about booking a stay.")}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center py-2 hover:text-gold-soft"
                >
                  WhatsApp us — {COTTAGE.responseTime}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-cream/15 pt-6 text-xs text-cream/55 sm:flex-row sm:items-center">
          <p>
            © 2026 VC Cottages · Bengal 7 Acre, Coonoor, The Nilgiris · All rights
            reserved · GSTIN {COTTAGE.gstin} ·{" "}
            <Link
              href="/policies"
              onClick={() => setView("policies")}
              className="inline-flex min-h-[36px] items-center py-1.5 underline underline-offset-2 transition-colors hover:text-gold-soft"
            >
              Privacy &amp; Policies
            </Link>
          </p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5" /> UPI payments · verified by Reception
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Heart className="h-3.5 w-3.5" /> Stay · Relax · Rejuvenate
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
}
