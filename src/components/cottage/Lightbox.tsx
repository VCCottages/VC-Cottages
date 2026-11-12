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
  const [showControls, setShowControls] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const nativeFsActive = useRef(false);

  // Touch swipe support
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);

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

  // Fullscreen toggle: combines Browser Fullscreen API + in-app edge-to-edge fullscreen fallback
  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        const el = containerRef.current || document.documentElement;
        if (el.requestFullscreen) {
          await el.requestFullscreen();
          nativeFsActive.current = true;
        } else if ((el as any).webkitRequestFullscreen) {
          await (el as any).webkitRequestFullscreen();
          nativeFsActive.current = true;
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if ((document as any).webkitExitFullscreen) {
          await (document as any).webkitExitFullscreen();
        }
        nativeFsActive.current = false;
      }
    } catch {
      // Ignored for iOS Safari or restricted environments
    }
    // Always toggle the immersive in-app fullscreen UI mode
    setIsFullscreen((f) => !f);
  }, []);

  // Listen to fullscreen changes (e.g. user presses Esc on keyboard)
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && nativeFsActive.current) {
        nativeFsActive.current = false;
        setIsFullscreen(false);
      }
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

  // Touch swipe & double tap handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - touchStartY.current;

    // Detect double tap for zoom
    const now = Date.now();
    if (Math.abs(deltaX) < 10 && Math.abs(deltaY) < 10) {
      if (now - lastTapRef.current < 300) {
        setIsZoomed((z) => !z);
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;
    }

    // Only swipe if horizontal move was greater than vertical
    if (Math.abs(deltaX) > Math.abs(deltaY) && Math.abs(deltaX) > 40 && !isZoomed) {
      if (deltaX < 0) {
        next();
      } else {
        prev();
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  const handleImageClick = () => {
    if (isZoomed) {
      setIsZoomed(false);
    } else {
      setShowControls((s) => !s);
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "fixed inset-0 z-[120] flex flex-col bg-black transition-colors duration-300",
        isFullscreen ? "p-0" : "bg-black/95"
      )}
      role="dialog"
      aria-modal="true"
      aria-label={`Photo viewer: ${photo.caption}`}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Bar: Counter, Title & Action Controls */}
      <div
        className={cn(
          "flex items-center justify-between px-3.5 py-3 sm:px-6 sm:py-4 text-cream transition-opacity duration-200 z-30",
          isFullscreen
            ? "absolute top-0 inset-x-0 bg-gradient-to-b from-black/85 via-black/40 to-transparent"
            : "border-b border-white/10 bg-black/60 backdrop-blur-md",
          !showControls && isFullscreen && "opacity-0 pointer-events-none"
        )}
      >
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white">
            {lightboxIndex + 1} / {lightboxPhotos.length}
          </span>
          <span className="hidden sm:inline-block text-xs text-cream/80 truncate max-w-md">
            {photo.caption}
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Zoom Toggle */}
          <button
            type="button"
            onClick={() => setIsZoomed(!isZoomed)}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/15 text-cream transition hover:bg-white/25 active:scale-95"
            title={isZoomed ? "Zoom out" : "Zoom in"}
            aria-label={isZoomed ? "Zoom out" : "Zoom in"}
          >
            {isZoomed ? <ZoomOut className="h-4.5 w-4.5 text-gold" /> : <ZoomIn className="h-4.5 w-4.5" />}
          </button>

          {/* Fullscreen Mode Toggle */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-white/15 text-cream transition hover:bg-white/25 active:scale-95"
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
            onClick={() => {
              if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
              closeLightbox();
            }}
            className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-rose-600/90 text-white transition hover:bg-rose-600 active:scale-95 shadow"
            aria-label="Close photo viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden w-full h-full">
        {/* Previous Arrow Button */}
        <button
          type="button"
          onClick={prev}
          className={cn(
            "absolute left-2 sm:left-4 z-20 flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-black/60 text-white border border-white/20 shadow-lg backdrop-blur-md transition hover:bg-black/90 active:scale-95",
            !showControls && isFullscreen && "opacity-0 pointer-events-none"
          )}
          aria-label="Previous photo"
        >
          <ChevronLeft className="h-6 w-6 sm:h-7 sm:w-7" />
        </button>

        {/* The Image */}
        <div
          className={cn(
            "relative flex h-full w-full items-center justify-center cursor-pointer transition-transform duration-200",
            isZoomed && "scale-150 cursor-zoom-out"
          )}
          onClick={handleImageClick}
        >
          <img
            src={photo.url}
            alt={photo.caption}
            className={cn(
              "object-contain transition-all duration-300 select-none",
              isFullscreen
                ? "h-full w-full max-h-screen max-w-screen rounded-none"
                : "max-h-[78vh] sm:max-h-[85vh] max-w-[96vw] sm:max-w-[92vw] rounded-xl shadow-2xl"
            )}
            draggable={false}
          />
        </div>

        {/* Next Arrow Button */}
        <button
          type="button"
          onClick={next}
          className={cn(
            "absolute right-2 sm:right-4 z-20 flex h-11 w-11 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-black/60 text-white border border-white/20 shadow-lg backdrop-blur-md transition hover:bg-black/90 active:scale-95",
            !showControls && isFullscreen && "opacity-0 pointer-events-none"
          )}
          aria-label="Next photo"
        >
          <ChevronRight className="h-6 w-6 sm:h-7 sm:w-7" />
        </button>
      </div>

      {/* Bottom Caption & Mobile Swipe Tip */}
      <div
        className={cn(
          "px-4 pb-4 pt-2 sm:px-6 sm:pb-6 text-center z-20 transition-opacity duration-200",
          isFullscreen
            ? "absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent"
            : "bg-gradient-to-t from-black/90 to-transparent",
          !showControls && isFullscreen && "opacity-0 pointer-events-none"
        )}
      >
        <p className="font-display text-sm sm:text-base italic text-cream drop-shadow">
          {photo.caption}
        </p>
        <p className="mt-1 text-[11px] text-white/60">
          Swipe to browse · Tap photo to toggle controls · Double-tap to zoom
        </p>
      </div>
    </div>
  );
}
