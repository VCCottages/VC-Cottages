"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PropertyPricingData, SeasonalRuleData } from "./pricingEngine";
import { DEFAULT_PRICING } from "./pricingEngine";
import type { RoomSelectionItem } from "./cottage";

export type ViewName = "home" | "cottage" | "gallery" | "booking" | "about" | "policies" | "admin" | "reviews";
export type DraftMode = "room" | "villa";
export type PropertyId = "ooty-royal-misty" | "vc-royal-blossom";

type BookingDraft = {
  propertyId: PropertyId;
  mode: DraftMode;
  roomTypeId: string; // primary bedroom rate card — see ROOM_TYPES in lib/cottage
  roomSelections: RoomSelectionItem[]; // multi-room quantities by roomTypeId
  selectedRoomIds: string[]; // specific bedroom card IDs toggled in UI
  checkIn: string | null;
  checkOut: string | null;
  guests: number;
};

function defaultRoomSelectionFor(id: PropertyId): {
  roomTypeId: string;
  roomSelections: RoomSelectionItem[];
  selectedRoomIds: string[];
} {
  if (id === "vc-royal-blossom") {
    return {
      roomTypeId: "rb-gf-bedroom",
      roomSelections: [{ roomTypeId: "rb-gf-bedroom", quantity: 1 }],
      selectedRoomIds: ["rb-gf-1"],
    };
  }
  return {
    roomTypeId: "gf-bedroom",
    roomSelections: [{ roomTypeId: "gf-bedroom", quantity: 1 }],
    selectedRoomIds: ["gf-1"],
  };
}

export type PublicReview = {
  id: string;
  name: string;
  city?: string | null;
  rating: number;
  text: string;
  stayType?: string | null;
  stayDate?: string | null;
  avatarHue?: number;
  status?: string;
  postedToGoogle?: boolean;
  source?: string;
  helpfulCount?: number;
  createdAt?: string;
};

export type ReviewStats = {
  total: number;
  historicalTotal: number;
  average: number;
  distribution: Record<number, number>;
  googleCount: number;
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
  // Live Reviews & Stats
  reviews: PublicReview[];
  reviewStats: ReviewStats | null;
  reviewsLoaded: boolean;
  fetchReviews: (force?: boolean) => Promise<void>;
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
        set((s) => {
          const prevIncluded = s.pricingConfig[s.selectedPropertyId]?.villaIncludedGuests ?? DEFAULT_PRICING[s.selectedPropertyId].villaIncludedGuests;
          const nextIncluded = s.pricingConfig[id]?.villaIncludedGuests ?? DEFAULT_PRICING[id].villaIncludedGuests;
          const nextMax = s.pricingConfig[id]?.villaMaxGuests ?? DEFAULT_PRICING[id].villaMaxGuests;
          const defaults = defaultRoomSelectionFor(id);
          const propertyChanged = s.selectedPropertyId !== id;
          const activeSelections = propertyChanged
            ? defaults.roomSelections
            : s.draft.roomSelections && s.draft.roomSelections.length > 0
              ? s.draft.roomSelections
              : defaults.roomSelections;
          const roomCount = Math.max(1, activeSelections.reduce((sum, r) => sum + (r.quantity || 0), 0));
          const roomMax = (s.pricingConfig[id]?.roomMaxGuests ?? DEFAULT_PRICING[id].roomMaxGuests) * roomCount;
          const nextGuests =
            s.draft.mode === "villa"
              ? (s.draft.guests === prevIncluded || s.draft.guests <= 3 ? nextIncluded : Math.min(nextMax, s.draft.guests))
              : Math.min(roomMax, Math.max(1, s.draft.guests || 2));
          return {
            selectedPropertyId: id,
            draft: {
              ...s.draft,
              propertyId: id,
              roomTypeId: propertyChanged ? defaults.roomTypeId : (s.draft.roomTypeId || defaults.roomTypeId),
              roomSelections: activeSelections,
              selectedRoomIds: propertyChanged
                ? defaults.selectedRoomIds
                : (s.draft.selectedRoomIds?.length ? s.draft.selectedRoomIds : defaults.selectedRoomIds),
              guests: nextGuests,
            },
            draftUpdatedAt: Date.now(),
          };
        }),
      draft: {
        propertyId: "ooty-royal-misty",
        mode: "villa" as DraftMode,
        ...defaultRoomSelectionFor("ooty-royal-misty"),
        checkIn: null,
        checkOut: null,
        guests: DEFAULT_PRICING["ooty-royal-misty"].villaIncludedGuests,
      },
      draftUpdatedAt: null,
      setDraft: (d) =>
        set((s) => {
          const merged = { ...s.draft, ...d };
          if (d.roomSelections && d.roomSelections.length > 0 && !d.roomTypeId) {
            merged.roomTypeId = d.roomSelections[0].roomTypeId;
          }
          return {
            draft: merged,
            draftUpdatedAt: Date.now(),
          };
        }),
      resetDraft: () =>
        set((s) => {
          const included =
            get().pricingConfig[s.selectedPropertyId]?.villaIncludedGuests ??
            DEFAULT_PRICING[s.selectedPropertyId].villaIncludedGuests;
          return {
            draft: {
              propertyId: s.selectedPropertyId,
              mode: "villa" as DraftMode,
              ...defaultRoomSelectionFor(s.selectedPropertyId),
              checkIn: null,
              checkOut: null,
              guests: included,
            },
            draftUpdatedAt: null,
          };
        }),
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
      // Live Reviews
      reviews: [],
      reviewStats: null,
      reviewsLoaded: false,
      fetchReviews: async (force = false) => {
        if (!force && get().reviewsLoaded) return;
        try {
          const res = await fetch("/api/reviews", { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            if (data.ok) {
              set({
                reviews: data.reviews || [],
                reviewStats: data.stats || null,
                reviewsLoaded: true,
              });
            }
          }
        } catch (e) {
          console.error("fetchReviews error:", e);
        }
      },
    }),
    {
      name: "vc_cottages_booking_store",
      version: 2,
      migrate: (persistedState: unknown) => {
        if (!persistedState || typeof persistedState !== "object") return persistedState;
        const state = persistedState as Partial<StoreState>;
        if (state.draft) {
          const pid = (state.draft.propertyId || state.selectedPropertyId || "ooty-royal-misty") as PropertyId;
          const defaults = defaultRoomSelectionFor(pid);
          if (!Array.isArray(state.draft.roomSelections)) {
            const rt = state.draft.roomTypeId || defaults.roomTypeId;
            state.draft = {
              ...state.draft,
              roomTypeId: rt,
              roomSelections: [{ roomTypeId: rt, quantity: 1 }],
            };
          }
          if (!Array.isArray(state.draft.selectedRoomIds)) {
            state.draft = {
              ...state.draft,
              selectedRoomIds: defaults.selectedRoomIds,
            };
          }
          if (state.draft.mode === "villa") {
            const included =
              state.pricingConfig?.[pid]?.villaIncludedGuests ??
              DEFAULT_PRICING[pid]?.villaIncludedGuests ??
              10;
            if (!state.draft.guests || state.draft.guests <= 3) {
              state.draft = { ...state.draft, guests: included };
            }
          }
        }
        return state;
      },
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
