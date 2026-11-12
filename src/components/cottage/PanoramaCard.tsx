"use client";

import { useState } from "react";
import { Orbit, X } from "lucide-react";
import { PANORAMA_EMBED, PANORAMA_POSTER } from "@/lib/cottage";

// ── 360° virtual tour card ──
// Poster-first (click to load) so the heavy Panoraven iframe never slows the page down.
export default function PanoramaCard() {
  const [loaded, setLoaded] = useState(false);

  return (
    <section aria-label="360 degree virtual tour" className="mt-6">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-bark shadow-sm">
        <div className="relative aspect-[4/3] w-full sm:aspect-[16/8]">
          {loaded ? (
            <>
              <iframe
                src={PANORAMA_EMBED}
                title="360° view of VC Cottages"
                className="absolute inset-0 h-full w-full"
                allowFullScreen
                loading="lazy"
                allow="accelerometer; gyroscope; fullscreen; vr"
                referrerPolicy="strict-origin-when-cross-origin"
              />
              <button
                onClick={() => setLoaded(false)}
                aria-label="Close 360° view"
                className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-bark/70 text-cream backdrop-blur transition hover:bg-bark"
              >
                <X className="h-5 w-5" />
              </button>
              <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-2rem)] truncate rounded-full bg-bark/70 px-4 py-1.5 text-xs font-medium text-cream backdrop-blur">
                Drag to look around · scroll or pinch to zoom
              </span>
            </>
          ) : (
            <button
              onClick={() => setLoaded(true)}
              className="group absolute inset-0 block h-full w-full"
              aria-label="Open 360° virtual tour"
            >
              <img
                src={PANORAMA_POSTER}
                alt="Rooftop deck with 360° views over the hills and tea plantation"
                className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                loading="lazy"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-[#142a1d]/80 via-[#142a1d]/20 to-transparent" />
              <span className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center">
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-cream/95 text-ember shadow-lg transition duration-300 group-hover:scale-110">
                  <Orbit className="h-8 w-8" />
                </span>
                <span className="mt-4 block px-4 font-display text-xl font-semibold text-[#faf7ec] drop-shadow sm:text-2xl">
                  Step inside in 360°
                </span>
                <span className="mt-1 block text-xs font-medium uppercase tracking-[0.18em] text-[#faf7ec]/85">
                  Virtual tour · rooftop view deck
                </span>
              </span>
              <span className="absolute bottom-4 left-4 max-w-[calc(100%-2rem)] truncate rounded-full bg-cream/90 px-4 py-1.5 text-xs font-semibold text-bark backdrop-blur">
                Rooftop deck · 360° hills &amp; tea-plantation views
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
