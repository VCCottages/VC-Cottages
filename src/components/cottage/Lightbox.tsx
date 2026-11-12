"use client";

import { useEffect, useCallback, useState, useRef } from "react";
import { useStore } from "@/lib/store";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function Lightbox() {
  const { lightboxIndex, lightboxPhotos, closeLightbox, openLightbox } = useStore();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Touch swipe support
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  const prev = useCallback(() => {
    if (lightboxIndex === null || lightboxPhotos.length === 0) return;
    setIsZoomed(false);
    openLightbox((lightboxIndex - 1 + lightboxPhotos.length) % lightboxPhotos.length);
  }, [lightboxIndex, lightboxPhotos.length, openLightbox]);

  const next = useCallback(() => {
    if (lightboxIndex === null || lightboxPhotos.length === 0) return;
    setIsZoomed(false);
    openLightbox((lightboxIndex + 1) % lightboxPhotos.length);
  }, [lightboxIndex, lightboxPhotos.length, openLightbox]);

  // Fullscreen API toggle
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        const el = containerRef.current || document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if ((el as any).webkitRequestFullscreen) {
          await (el as any).webkitRequestFullscreen();
        }
        setIsFullscreen(true);
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
        setIsFullscreen(false);
      }
    } catch {
      // Fullscreen not supported or blocked by user/browser permissions
      setIsFullscreen(!isFullscreen);
    }
  }, [isFullscreen]);

  // Listen to fullscreen changes (e.g. user presses Esc on keyboard)
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", handleFsChange);
    document.addEventListener("webkitfullscreenchange", handleFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFsChange);
      document.removeEventListener("webkitfullscreenchange", handleFsChange);
    };
  }, []);

  // Keyboard navigation & body scroll lock
  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
      if (e.key === "f" || e.key === "F") toggleFullscreen();
    };
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [lightboxIndex, closeLightbox, prev, next, toggleFullscreen]);

  // Reset zoom on photo change
  useEffect(() => {
    setIsZoomed(false);
  }, [lightboxIndex]);

  if (lightboxIndex === null || !lightboxPhotos[lightboxIndex]) return null;
  const photo = lightboxPhotos[lightboxIndex];

  // Touch swipe handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;

    // Only swipe if horizontal move was greater than vertical (avoid hijacking page scroll)
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 40) {
      if (deltaX < 0) {
        next();
      } else {
        prev();
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-[120] flex flex-col bg-black/95 select-none touch-none backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo viewer: ${photo.caption}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Bar: Counter, Title & Action Controls */}
      <div className="flex items-center justify-between px-3.5 py-3 sm:px-6 sm:py-4 text-cream border-b border-white/10 bg-black/40 backdrop-blur-md z-20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold text-white/90">
            {lightboxIndex + 1} / {lightboxPhotos.length}
          </span>
          <span className="hidden sm:inline-block text-xs text-cream/70 truncate max-w-md">
            {photo.caption}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Zoom Toggle */}
          <button
            type="button"
            onClick={() => setIsZoomed(!isZoomed)}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/10 text-cream transition hover:bg-white/20 active:scale-95"
            title={isZoomed ? "Zoom out" : "Zoom in"}
            aria-label={isZoomed ? "Zoom out" : "Zoom in"}
          >
            {isZoomed ? <ZoomOut className="h-4.5 w-4.5" /> : <ZoomIn className="h-4.5 w-4.5" />}
          </button>

          {/* Fullscreen API Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/10 text-cream transition hover:bg-white/20 active:scale-95"
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4.5 w-4.5 text-gold" />
            ) : (
              <Maximize2 className="h-4.5 w-4.5" />
            )}
          </button>

          {/* Close Button */}
          <button
            type="button"
            onClick={closeLightbox}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/15 text-cream transition hover:bg-rose-600/80 hover:text-white active:scale-95"
            aria-label="Close photo viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-2 py-2 sm:px-12 sm:py-6">
        {/* Previous Arrow Button */}
        <button
          type="button"
          onClick={prev}
          className="absolute left-2 sm:left-4 z-20 flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-black/60 text-white border border-white/20 shadow-lg backdrop-blur-md transition hover:bg-black/90 active:scale-95"
          aria-label="Previous photo"
        >
          <ChevronLeft className="h-6 w-6 sm:h-7 sm:w-7" />
        </button>

        {/* The Image */}
        <div
          className={cn(
            "relative flex h-full w-full items-center justify-center transition-transform duration-200",
            isZoomed && "scale-125 cursor-zoom-out"
          )}
          onClick={() => setIsZoomed(!isZoomed)}
        >
          <img
            src={photo.url}
            alt={photo.caption}
            className="max-h-[78vh] sm:max-h-[84vh] max-w-full rounded-xl object-contain shadow-2xl transition-all"
            draggable={false}
          />
        </div>

        {/* Next Arrow Button */}
        <button
          type="button"
          onClick={next}
          className="absolute right-2 sm:right-4 z-20 flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-black/60 text-white border border-white/20 shadow-lg backdrop-blur-md transition hover:bg-black/90 active:scale-95"
          aria-label="Next photo"
        >
          <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7" />
        </button>
      </div>

      {/* Bottom Caption & Mobile Swipe Tip */}
      <div className="px-4 pb-4 pt-1 sm:px-6 sm:pb-6 text-center z-20 bg-gradient-to-t from-black/80 to-transparent">
        <p className="font-display text-sm sm:text-base italic text-cream drop-shadow">
          {photo.caption}
        </p>
        <p className="mt-1 text-[11px] text-white/50 sm:hidden">
          Swipe left or right to browse photos · Tap photo to zoom
        </p>
      </div>
    </div>
  );
}
