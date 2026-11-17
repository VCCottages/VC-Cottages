"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Orbit, X, Maximize2, Minimize2, ExternalLink, Sparkles, Compass } from "lucide-react";
import { PANORAMA_EMBED, PANORAMA_POSTER } from "@/lib/cottage";

interface PanoramaCardProps {
  embedUrl?: string;
  posterUrl?: string;
  title?: string;
}

// ── 360° virtual tour card with dedicated Fullscreen Modal support ──
export default function PanoramaCard({
  embedUrl = PANORAMA_EMBED,
  posterUrl = PANORAMA_POSTER,
  title = "Rooftop deck · 360° hills & tea-plantation views",
}: PanoramaCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [nativeFs, setNativeFs] = useState(false);
  const fullscreenContainerRef = useRef<HTMLDivElement>(null);

  // Toggle native browser fullscreen
  const toggleNativeFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        const el = fullscreenContainerRef.current || document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if ((el as any).webkitRequestFullscreen) {
          await (el as any).webkitRequestFullscreen();
        }
        setNativeFs(true);
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
        setNativeFs(false);
      }
    } catch {
      setNativeFs(!nativeFs);
    }
  }, [nativeFs]);

  useEffect(() => {
    const handleFsChange = () => {
      setNativeFs(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  // Lock body scroll when fullscreen modal is open
  useEffect(() => {
    if (!isFullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isFullscreen]);

  return (
    <>
      <section aria-label="360 degree virtual tour" className="mt-6 w-full max-w-full">
        <div className="relative overflow-hidden rounded-2xl border border-border bg-bark shadow-sm w-full max-w-full">
          <div className="relative aspect-[4/3] w-full sm:aspect-[16/8]">
            {loaded ? (
              <>
                <iframe
                  src={embedUrl}
                  title="360° interactive view of VC Cottages"
                  className="absolute inset-0 h-full w-full border-0 touch-auto"
                  allowFullScreen
                  loading="lazy"
                  allow="accelerometer; gyroscope; magnetometer; xr-spatial-tracking; fullscreen"
                />

                {/* Top action controls inside inline iframe */}
                <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFullscreen(true)}
                    aria-label="Open 360° tour in full screen"
                    title="Open 360° tour in full screen"
                    className="flex h-10 items-center gap-1.5 rounded-full bg-bark/90 px-3.5 text-xs font-semibold text-cream shadow-md backdrop-blur transition hover:bg-bark active:scale-95"
                  >
                    <Maximize2 className="h-4 w-4 text-gold" />
                    <span>Fullscreen</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setLoaded(false)}
                    aria-label="Close 360° view"
                    className="flex h-10 w-10 items-center justify-center rounded-full bg-bark/90 text-cream shadow-md backdrop-blur transition hover:bg-bark active:scale-95"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 max-w-[calc(100%-2rem)] flex flex-col items-center gap-1 z-10">
                  <span className="truncate rounded-full bg-bark/85 px-4 py-1.5 text-xs font-medium text-cream backdrop-blur shadow-sm">
                    Drag to look around · Pinch or scroll to zoom
                  </span>
                </div>
              </>
            ) : (
              <div
                onClick={() => {
                  setLoaded(true);
                  setIsFullscreen(true);
                }}
                className="relative h-full w-full cursor-pointer group"
              >
                <img
                  src={posterUrl}
                  alt="Rooftop deck with 360° views over the hills and tea plantation"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  loading="lazy"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-[#142a1d]/90 via-[#142a1d]/40 to-[#142a1d]/25" />

                {/* Center Launch Controls */}
                <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 text-center px-4">
                  <span
                    className="mx-auto flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full bg-cream/95 text-ember shadow-2xl transition duration-300 group-hover:scale-110 active:scale-95 border-2 border-gold/40"
                    aria-hidden="true"
                  >
                    <Orbit className="h-8 w-8 sm:h-10 sm:w-10 transition-transform group-hover:rotate-45" />
                  </span>

                  <h3 className="mt-3 sm:mt-4 font-display text-xl sm:text-3xl font-semibold text-[#faf7ec] drop-shadow">
                    Step inside in 360°
                  </h3>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-gold-soft drop-shadow">
                    Interactive Virtual Tour · Rooftop View Deck
                  </p>

                  {/* Dual CTA buttons on Mobile */}
                  <div
                    className="mt-4 flex flex-wrap items-center justify-center gap-2.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setLoaded(true);
                        setIsFullscreen(true);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-ember px-5 py-2.5 text-xs sm:text-sm font-bold text-primary-foreground shadow-lg shadow-black/30 transition hover:bg-ember-dark active:scale-95"
                    >
                      <Maximize2 className="h-4 w-4" /> Fullscreen 360° Mode
                    </button>

                    <button
                      type="button"
                      onClick={() => setLoaded(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-cream/20 border border-white/30 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-cream/30 active:scale-95"
                    >
                      <Compass className="h-4 w-4 text-gold-soft" /> View Inline
                    </button>
                  </div>
                </div>

                <span className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 max-w-[calc(100%-2rem)] truncate rounded-full bg-cream/90 px-3.5 py-1.5 text-[11px] sm:text-xs font-semibold text-bark backdrop-blur">
                  {title}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ── Dedicated Immersive Fullscreen 360 Modal ── */}
      {isFullscreen && (
        <div
          ref={fullscreenContainerRef}
          className="fixed inset-0 z-[130] flex flex-col bg-black text-white"
          role="dialog"
          aria-modal="true"
          aria-label="360° Fullscreen Virtual Tour"
        >
          {/* Top Control Header */}
          <div className="flex items-center justify-between px-3.5 py-3 sm:px-6 sm:py-3.5 bg-black/85 backdrop-blur-md border-b border-white/10 z-20">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gold/20 text-gold-soft shrink-0">
                <Orbit className="h-4 w-4 animate-spin-slow" />
              </span>
              <div className="min-w-0">
                <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                  360° Virtual Tour · VC Cottages
                </h4>
                <p className="text-[10px] text-white/60 hidden min-[400px]:block truncate">
                  {title}
                </p>
              </div>
            </div>

            {/* Top Right Controls */}
            <div className="flex items-center gap-2 shrink-0">
              {/* Native Fullscreen API button */}
              <button
                type="button"
                onClick={toggleNativeFullscreen}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95"
                title={nativeFs ? "Exit Native Fullscreen" : "Enter Native Fullscreen"}
                aria-label={nativeFs ? "Exit Native Fullscreen" : "Enter Native Fullscreen"}
              >
                {nativeFs ? <Minimize2 className="h-4 w-4 text-gold" /> : <Maximize2 className="h-4 w-4" />}
              </button>

              {/* Direct Link External Fallback (accessible on all screens) */}
              <a
                href={embedUrl ? embedUrl.replace("/embed", "") : "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-9 items-center gap-1.5 rounded-full bg-white/15 px-3 text-xs font-semibold text-white transition hover:bg-white/25 active:scale-95"
                title="Open in new window"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden xs:inline">Open in Tab</span>
              </a>

              {/* Exit Fullscreen Mode */}
              <button
                type="button"
                onClick={() => {
                  setIsFullscreen(false);
                  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
                }}
                className="flex h-9 items-center gap-1.5 rounded-full bg-rose-600/90 hover:bg-rose-600 px-3.5 text-xs font-bold text-white shadow transition active:scale-95"
                aria-label="Exit Fullscreen 360 viewer"
              >
                <X className="h-4 w-4" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {/* Full-bleed 360 iFrame */}
          <div className="relative flex-1 w-full h-full overflow-hidden bg-black touch-auto">
            <iframe
              src={embedUrl}
              title="360° interactive virtual tour"
              className="absolute inset-0 h-full w-full border-0 touch-auto"
              allowFullScreen
              allow="accelerometer; gyroscope; magnetometer; xr-spatial-tracking; fullscreen"
            />
          </div>

          {/* Bottom helper bar for mobile users */}
          <div className="px-4 py-2.5 bg-black/85 backdrop-blur-md text-center border-t border-white/10 z-20">
            <p className="text-xs text-white/80 font-medium">
              Drag finger in any direction to look 360° · Pinch to zoom in/out
            </p>
          </div>
        </div>
      )}
    </>
  );
}
