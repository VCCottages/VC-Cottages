"use client";

import { useEffect, useCallback } from "react";
import { useStore } from "@/lib/store";
import { X, ChevronLeft, ChevronRight } from "lucide-react";

export default function Lightbox() {
  const { lightboxIndex, lightboxPhotos, closeLightbox, openLightbox } = useStore();

  const prev = useCallback(() => {
    if (lightboxIndex === null) return;
    openLightbox((lightboxIndex - 1 + lightboxPhotos.length) % lightboxPhotos.length);
  }, [lightboxIndex, lightboxPhotos.length, openLightbox]);

  const next = useCallback(() => {
    if (lightboxIndex === null) return;
    openLightbox((lightboxIndex + 1) % lightboxPhotos.length);
  }, [lightboxIndex, lightboxPhotos.length, openLightbox]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [lightboxIndex, closeLightbox, prev, next]);

  if (lightboxIndex === null || !lightboxPhotos[lightboxIndex]) return null;
  const photo = lightboxPhotos[lightboxIndex];

  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col bg-bark/95 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Photo viewer: ${photo.caption}`}
    >
      <div className="flex items-center justify-between px-4 py-3 text-cream">
        <p className="text-sm">
          {lightboxIndex + 1} <span className="text-cream/60">/ {lightboxPhotos.length}</span>
        </p>
        <button
          onClick={closeLightbox}
          className="rounded-full p-2 transition hover:bg-cream/10"
          aria-label="Close photo viewer"
        >
          <X className="h-6 w-6" />
        </button>
      </div>
      <div className="relative flex flex-1 items-center justify-center overflow-hidden px-2 pb-4">
        <button
          onClick={prev}
          className="absolute left-3 z-10 rounded-full bg-cream/10 p-3 text-cream transition hover:bg-cream/20"
          aria-label="Previous photo"
        >
          <ChevronLeft className="h-6 w-6" />
        </button>
        { }
        <img
          src={photo.url}
          alt={photo.caption}
          className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
        />
        <button
          onClick={next}
          className="absolute right-3 z-10 rounded-full bg-cream/10 p-3 text-cream transition hover:bg-cream/20"
          aria-label="Next photo"
        >
          <ChevronRight className="h-6 w-6" />
        </button>
      </div>
      <p className="px-6 pb-5 text-center font-display text-base italic text-cream/85 sm:text-lg">
        {photo.caption}
      </p>
    </div>
  );
}
