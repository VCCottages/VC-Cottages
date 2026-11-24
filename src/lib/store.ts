"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PropertyPricingData, SeasonalRuleData } from "./pricingEngine";
import { DEFAULT_PRICING } from "./pricingEngine";

export type ViewName = "home" | "cottage" | "gallery" | "booking" | "about" | "policies" | "admin" | "reviews";
export type DraftMode = "room" | "villa";
export type PropertyId = "ooty-royal-misty" | "vc-royal-blossom";

type BookingDraft = {
  propertyId: PropertyId;
  mode: DraftMode;
  roomTypeId: string; // bedroom rate card — see ROOM_TYPES in lib/cottage
  checkIn: string | null;
  checkOut: string | null;
  guests: number;
};

type StoreState = {
  view: ViewName;
  setView: (v: ViewName) => void;
  selectedPropertyId: PropertyId;
  setSelectedProperty: (id: PropertyId) => void;
  draft: BookingDraft;
  draftUpdatedAt: number | null;
  setDraft: (d: Partial<BookingDraft>) => void;
  resetDraft: () => void;
  lightboxIndex: number | null;
  openLightbox: (i: number) => void;
  closeLightbox: () => void;
  lightboxPhotos: { url: string; caption: string }[];
  setLightboxPhotos: (p: { url: string; caption: string }[]) => void;
  // Dynamic Pricing & Seasonal Rules
  pricingConfig: Record<PropertyId, PropertyPricingData>;
  seasonalRules: SeasonalRuleData[];
  setPricingConfig: (config: Record<PropertyId, PropertyPricingData>) => void;
  setSeasonalRules: (rules: SeasonalRuleData[]) => void;
  fetchPricing: () => Promise<void>;
};

const VALID: ViewName[] = ["home", "cottage", "gallery", "booking", "about", "policies", "admin", "reviews"];

function viewFromHash(): ViewName {
  if (typeof window === "undefined") return "home";
  const h = window.location.hash.replace("#", "") as ViewName;
  return VALID.includes(h) ? h : "home";
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      view: "home",
      setView: (v) => {
        if (typeof window !== "undefined") {
          window.history.replaceState(null, "", `#${v}`);
          window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
        }
        set({ view: v });
      },
      selectedPropertyId: "ooty-royal-misty",
      setSelectedProperty: (id) =>
        set((s) => ({
          selectedPropertyId: id,
          draft: {
            ...s.draft,
            propertyId: id,
            roomTypeId: id === "vc-royal-blossom" ? "rb-gf-bedroom" : "gf-bedroom",
          },
          draftUpdatedAt: Date.now(),
        })),
      draft: {
        propertyId: "ooty-royal-misty",
        mode: "villa" as DraftMode,
        roomTypeId: "gf-bedroom",
        checkIn: null,
        checkOut: null,
        guests: 2,
      },
      draftUpdatedAt: null,
      setDraft: (d) =>
        set((s) => ({
          draft: { ...s.draft, ...d },
          draftUpdatedAt: Date.now(),
        })),
      resetDraft: () =>
        set((s) => ({
          draft: {
            propertyId: s.selectedPropertyId,
            mode: "villa" as DraftMode,
            roomTypeId: s.selectedPropertyId === "vc-royal-blossom" ? "rb-gf-bedroom" : "gf-bedroom",
            checkIn: null,
            checkOut: null,
            guests: 2,
          },
          draftUpdatedAt: null,
        })),
      lightboxIndex: null,
      openLightbox: (i) => set({ lightboxIndex: i }),
      closeLightbox: () => set({ lightboxIndex: null }),
      lightboxPhotos: [],
      setLightboxPhotos: (p) => set({ lightboxPhotos: p }),
      // Pricing
      pricingConfig: DEFAULT_PRICING,
      seasonalRules: [],
      setPricingConfig: (cfg) => set({ pricingConfig: cfg }),
      setSeasonalRules: (rules) => set({ seasonalRules: rules }),
      fetchPricing: async () => {
        try {
          const res = await fetch("/api/pricing?t=" + Date.now(), { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            if (data.pricing) set({ pricingConfig: data.pricing });
            if (data.rules) set({ seasonalRules: data.rules });
          }
        } catch (e) {
          console.error("fetchPricing error:", e);
        }
      },
    }),
    {
      name: "vc_cottages_booking_store",
      partialize: (state) => ({
        selectedPropertyId: state.selectedPropertyId,
        draft: state.draft,
        draftUpdatedAt: state.draftUpdatedAt,
        pricingConfig: state.pricingConfig,
      }),
    }
  )
);

// Eagerly sync pricing on client initialization
if (typeof window !== "undefined") {
  setTimeout(() => {
    useStore.getState().fetchPricing();
  }, 0);
}
