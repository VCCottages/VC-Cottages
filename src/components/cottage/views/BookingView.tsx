"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { createPortal } from "react-dom";
import { useSession, signOut } from "next-auth/react";
import { useStore } from "@/lib/store";
import GoogleIcon from "../GoogleIcon";
import { triggerGoogleSignIn } from "@/lib/googleAuthHelper";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  COTTAGE, quoteStay, formatINR, formatDateShort, whatsappLink,
  minNightsFor, nightsBetween, todayIST, eachNight, type BookingMode, TAXI_SERVICES,
  UPI, upiLink, type FloorId, type Room,
  PROPERTIES, getProperty, type PropertyId,
  allRoomsForProperty,
  deriveRoomIdsFromSelections,
  deriveSelectionsFromRoomIds,
  formatRoomsListText,
  normalizeRoomSelections,
  parseRoomSelectionsParam,
  serializeRoomSelectionsParam,
  totalSelectedRooms,
  type RoomSelectionItem,
} from "@/lib/cottage";
import {
  calculateDynamicQuote,
  getDynamicVillaRate,
  getDynamicRoomStartingRate,
  getDynamicRoomRate,
  getDynamicFloorGuideText,
  getDynamicExtraMattressFee,
  getDynamicExtraGuestFee,
  getDynamicVillaIncludedGuests,
  getDynamicVillaMaxGuests,
  getDynamicMaxGuests,
} from "@/lib/pricingEngine";
import AvailabilityCalendar from "../AvailabilityCalendar";
import EPassNotice from "../EPassNotice";
import TapToPayModal from "../TapToPayModal";
import { Stars } from "../Stars";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, ArrowRight, CalendarDays, Users, Smartphone, CheckCircle2,
  PartyPopper, MessageCircle, ShieldCheck, Loader2, BedDouble, Home, Coffee,
  QrCode, Copy, BadgeCheck, Hourglass, Car, X, Building2, Printer, Moon, Sparkles,
  RotateCcw, Check, Plus,
} from "lucide-react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";

type Step = 1 | 2 | 3 | 4;

type Confirmation = {
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalAmount: number;
  nights: number;
  paymentPlan: string;
  amountPaid: number;
  amountDue: number;
  upiRef?: string | null;
  paymentStatus?: string;
  guestName: string;
  specialRequests?: string | null;
};

type NightInventory = {
  remainingTotal: number;
  remainingByType: Record<string, number>;
};

const DRAFT_TTL_MS = 24 * 60 * 60 * 1000;

export default function BookingView() {
  const {
    draft, setDraft, resetDraft, setView, selectedPropertyId, setSelectedProperty,
    pricingConfig, seasonalRules, fetchPricing, reviewStats, fetchReviews,
  } = useStore();
  const { toast } = useToast();
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const hydratedRef = useRef(false);

  useEffect(() => {
    fetchPricing();
    fetchReviews();
  }, [fetchPricing, fetchReviews]);
  const [step, setStep] = useState<Step>(1);
  const [roomUnavail, setRoomUnavail] = useState<Set<string>>(new Set());
  const [villaUnavail, setVillaUnavail] = useState<Set<string>>(new Set());
  const [nightInventory, setNightInventory] = useState<Record<string, NightInventory>>({});
  const [loadingAvail, setLoadingAvail] = useState(true);
  const [guest, setGuest] = useState({ name: "", email: "", phone: "", requests: "" });
  const [touched, setTouched] = useState<{ name?: boolean; phone?: boolean; email?: boolean }>({});

  const activePropertyId: PropertyId = (draft.propertyId || selectedPropertyId || "ooty-royal-misty") as PropertyId;
  const currentProperty = getProperty(activePropertyId);
  const currentPricing = pricingConfig[activePropertyId];
  const startingRoomRate = getDynamicRoomStartingRate(activePropertyId, pricingConfig);
  const currentVillaRate = getDynamicVillaRate(activePropertyId, pricingConfig);
  const includedVillaGuests = getDynamicVillaIncludedGuests(activePropertyId, pricingConfig);
  const maxVillaGuests = getDynamicVillaMaxGuests(activePropertyId, pricingConfig);
  const extraGuestFeePerNight = getDynamicExtraGuestFee(activePropertyId, pricingConfig);

  const MODES = useMemo(() => [
    {
      id: "room" as BookingMode,
      icon: BedDouble,
      title: "Private rooms",
      price: `from ${formatINR(startingRoomRate)}/night`,
      blurb: `Book 1 or multiple bedrooms across floors (${currentProperty.bedrooms} bedrooms available)`,
      perks: currentProperty.id === "vc-royal-blossom"
        ? [
          "Pick 1 to 4 rooms across Ground & First floors",
          "Each room sleeps 2 adults (+1 extra bed) · attached baths",
          "Complimentary home-style Nilgiris breakfast included",
        ]
        : [
          "Pick 1 to 5 rooms across Ground & First floors",
          "Each room sleeps 2 adults (+1 extra bed) · attached baths",
          "Complimentary home-style Nilgiris breakfast included",
        ],
    },
    {
      id: "villa" as BookingMode,
      icon: Home,
      title: "The entire villa",
      price: `starts from ${formatINR(currentVillaRate)}/night`,
      blurb: currentProperty.id === "vc-royal-blossom"
        ? "All 4 bedrooms, blossom garden, bonfire corner to yourselves"
        : "All 5 bedrooms, bonfire corner & 360° view deck to yourselves",
      perks: currentProperty.id === "vc-royal-blossom"
        ? [
          `Starts from ${includedVillaGuests} adults (${formatINR(currentVillaRate)}/night)`,
          `Extra adults beyond ${includedVillaGuests} at ${formatINR(extraGuestFeePerNight)}/adult per night`,
          "Complimentary breakfast + bonfire evenings",
          "One additional bed included free for each room",
          "Dedicated driver accommodation included",
        ]
        : [
          `Starts from ${includedVillaGuests} adults (${formatINR(currentVillaRate)}/night)`,
          `Extra adults beyond ${includedVillaGuests} at ${formatINR(extraGuestFeePerNight)}/adult per night`,
          "Complimentary breakfast + bonfire evenings",
          "Free separate room for your drivers",
          "Whole 5-bedroom property to yourselves",
        ],
    },
  ], [currentProperty, startingRoomRate, currentVillaRate, includedVillaGuests, extraGuestFeePerNight]);

  // Auto-fill guest details from Google Session if empty
  useEffect(() => {
    if (session?.user) {
      setGuest((prev) => ({
        ...prev,
        name: prev.name.trim() ? prev.name : session.user?.name || "",
        email: prev.email.trim() ? prev.email : session.user?.email || "",
      }));
    }
  }, [session]);
  const [upiRef, setUpiRef] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [payPlan, setPayPlan] = useState<"FULL" | "ADVANCE">("FULL");
  const [placing, setPlacing] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [taxis, setTaxis] = useState<string[]>([]);
  const [taxiPopup, setTaxiPopup] = useState<"closed" | "ask" | "choose">("closed");
  const [upiFallback, setUpiFallback] = useState(false);
  const [showTapToPay, setShowTapToPay] = useState(false);
  // ── Multi-room picker state across floors ──
  const [floorFilter, setFloorFilter] = useState<"all" | FloorId>("all");
  const [userCustomizedRooms, setUserCustomizedRooms] = useState(false);

  const allPropertyRooms = useMemo(() => allRoomsForProperty(currentProperty.id), [currentProperty.id]);
  const validRoomIdSet = useMemo(() => new Set(allPropertyRooms.map((r) => r.id)), [allPropertyRooms]);

  // Active selected room IDs & normalized RoomSelectionItem[] for this property
  const activeRoomIds = useMemo(() => {
    const rawIds = Array.isArray(draft.selectedRoomIds) ? draft.selectedRoomIds : [];
    const filtered = rawIds.filter((id) => validRoomIdSet.has(id));
    if (filtered.length > 0 || (Array.isArray(draft.selectedRoomIds) && draft.selectedRoomIds.length === 0 && userCustomizedRooms)) {
      return filtered;
    }
    const fromSelections = normalizeRoomSelections(draft.roomSelections, currentProperty.id);
    if (fromSelections.length > 0) {
      return deriveRoomIdsFromSelections(fromSelections, currentProperty.id);
    }
    const fallbackRt = currentProperty.roomTypes.find((r) => r.id === draft.roomTypeId) ?? currentProperty.roomTypes[0];
    return fallbackRt ? deriveRoomIdsFromSelections([{ roomTypeId: fallbackRt.id, quantity: 1 }], currentProperty.id) : [];
  }, [draft.selectedRoomIds, draft.roomSelections, draft.roomTypeId, currentProperty, validRoomIdSet, userCustomizedRooms]);

  const activeRoomSelections = useMemo<RoomSelectionItem[]>(
    () => deriveSelectionsFromRoomIds(activeRoomIds, currentProperty.id),
    [activeRoomIds, currentProperty.id]
  );

  const selectedRoomCount = useMemo(
    () => totalSelectedRooms(activeRoomSelections),
    [activeRoomSelections]
  );

  const selectedCountByType = useMemo(() => {
    const map: Record<string, number> = {};
    for (const sel of activeRoomSelections) {
      map[sel.roomTypeId] = sel.quantity;
    }
    return map;
  }, [activeRoomSelections]);

  useEffect(() => {
    let live = true;
    setLoadingAvail(true);
    fetch(`/api/availability?property=${currentProperty.id}`)
      .then((r) => r.json())
      .then((d) => {
        if (!live) return;
        setRoomUnavail(new Set(d.roomUnavailable ?? []));
        setVillaUnavail(new Set(d.villaUnavailable ?? []));
        setNightInventory(d.nightInventory && typeof d.nightInventory === "object" ? d.nightInventory : {});
      })
      .catch(() => { })
      .finally(() => live && setLoadingAvail(false));
    return () => {
      live = false;
    };
  }, [currentProperty.id]);

  // lock page scroll while the taxi popup is open
  useEffect(() => {
    if (taxiPopup === "closed") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTaxiPopup("closed");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [taxiPopup]);

  const mode = draft.mode;

  // Per-category & total remaining room inventory across the currently selected date range
  const rangeRemaining = useMemo(() => {
    const byType: Record<string, number> = {};
    for (const rt of currentProperty.roomTypes) {
      byType[rt.id] = rt.count;
    }
    let total = currentProperty.bedrooms;
    if (!draft.checkIn || !draft.checkOut) {
      return { total, byType };
    }
    for (const night of eachNight(draft.checkIn, draft.checkOut)) {
      const inv = nightInventory[night];
      if (!inv) continue;
      total = Math.min(total, inv.remainingTotal);
      for (const rt of currentProperty.roomTypes) {
        const rem = inv.remainingByType[rt.id];
        if (typeof rem === "number") {
          byType[rt.id] = Math.min(byType[rt.id], rem);
        }
      }
    }
    return { total, byType };
  }, [draft.checkIn, draft.checkOut, currentProperty, nightInventory]);

  // Unavailable dates for calendar: in room mode, once the user explicitly selects rooms,
  // cross out dates that cannot accommodate all selected rooms.
  const roomAvailForSelection = useMemo(() => {
    if (!userCustomizedRooms || selectedRoomCount <= 0) {
      return roomUnavail;
    }
    const next = new Set<string>(roomUnavail);
    for (const [date, inv] of Object.entries(nightInventory)) {
      if (inv.remainingTotal < selectedRoomCount) {
        next.add(date);
        continue;
      }
      for (const sel of activeRoomSelections) {
        if ((inv.remainingByType[sel.roomTypeId] ?? 0) < sel.quantity) {
          next.add(date);
          break;
        }
      }
    }
    return next;
  }, [roomUnavail, nightInventory, userCustomizedRooms, selectedRoomCount, activeRoomSelections]);

  const avail = mode === "room" ? roomAvailForSelection : villaUnavail;
  const gMax = getDynamicMaxGuests(mode, currentProperty.id, pricingConfig, Math.max(1, selectedRoomCount));

  // Hydrate URL parameters (?property=...&mode=...&rooms=...&checkin=...&checkout=...&guests=...)
  // or expire stale drafts (>24h or past dates) before restoring session progress.
  useEffect(() => {
    if (hydratedRef.current) return;

    const pProp = searchParams.get("property");
    const pMode = searchParams.get("mode");
    const pRooms = searchParams.get("rooms");
    const pRoom = searchParams.get("room");
    const pIn = searchParams.get("checkin");
    const pOut = searchParams.get("checkout");
    const pGuests = searchParams.get("guests");
    const hasUrlParams = Boolean(pProp || pMode || pRooms || pRoom || pIn || pOut || pGuests);

    const state = useStore.getState();
    const today = todayIST();

    if (hasUrlParams) {
      const nextPropId: PropertyId =
        pProp === "vc-royal-blossom" || pProp === "ooty-royal-misty"
          ? pProp
          : state.selectedPropertyId;
      const prop = getProperty(nextPropId);
      const nextMode: BookingMode = pMode === "room" || pMode === "villa" ? pMode : state.draft.mode;
      const defaultRoom = prop.floors[0].rooms[0];

      const parsedMulti = pRooms ? parseRoomSelectionsParam(pRooms, nextPropId) : [];
      const validSingle = pRoom ? prop.roomTypes.find((rt) => rt.id === pRoom) : undefined;
      const nextRoomSelections: RoomSelectionItem[] =
        parsedMulti.length > 0
          ? parsedMulti
          : validSingle
            ? [{ roomTypeId: validSingle.id, quantity: 1 }]
            : [{ roomTypeId: defaultRoom.roomTypeId, quantity: 1 }];
      const nextRoomIds = deriveRoomIdsFromSelections(nextRoomSelections, nextPropId);
      const nextRoomTypeId = nextRoomSelections[0]?.roomTypeId ?? defaultRoom.roomTypeId;
      const nextRoomCount = Math.max(1, totalSelectedRooms(nextRoomSelections));

      if (pRooms && (nextRoomCount > 1 || parsedMulti.length > 0)) {
        setUserCustomizedRooms(true);
      }

      const isoRe = /^\d{4}-\d{2}-\d{2}$/;
      const datesValid =
        pIn &&
        pOut &&
        isoRe.test(pIn) &&
        isoRe.test(pOut) &&
        pIn > today &&
        pOut > pIn &&
        nightsBetween(pIn, pOut) <= prop.maxNights;

      const urlMax = getDynamicMaxGuests(nextMode, nextPropId, state.pricingConfig, nextRoomCount);
      const urlIncluded = getDynamicVillaIncludedGuests(nextPropId, state.pricingConfig);
      const parsedGuests = Number(pGuests);
      const nextGuests =
        Number.isInteger(parsedGuests) && parsedGuests >= 1
          ? Math.min(urlMax, parsedGuests)
          : nextMode === "villa"
            ? urlIncluded
            : Math.min(urlMax, state.draft.mode === "room" ? state.draft.guests || 2 : 2 * nextRoomCount);

      setSelectedProperty(nextPropId);
      setDraft({
        propertyId: nextPropId,
        mode: nextMode,
        roomTypeId: nextRoomTypeId,
        roomSelections: nextRoomSelections,
        selectedRoomIds: nextRoomIds,
        checkIn: datesValid ? pIn : null,
        checkOut: datesValid ? pOut : null,
        guests: nextGuests,
      });

      setStep(1);
      hydratedRef.current = true;
      return;
    }

    const isExpired =
      state.draftUpdatedAt !== null && Date.now() - state.draftUpdatedAt > DRAFT_TTL_MS;
    const isPastDates = Boolean(state.draft.checkIn && state.draft.checkIn <= today);
    const hasValidDates = Boolean(
      state.draft.checkIn &&
      state.draft.checkOut &&
      state.draft.checkIn > today &&
      state.draft.checkOut > state.draft.checkIn
    );

    if (isExpired || isPastDates) {
      resetDraft();
      try {
        sessionStorage.removeItem("vc_booking_guest");
        sessionStorage.removeItem("vc_booking_step");
      } catch { }
      setStep(1);
      hydratedRef.current = true;
      return;
    }

    if (totalSelectedRooms(state.draft.roomSelections) > 1) {
      setUserCustomizedRooms(true);
    }

    try {
      const savedGuest = sessionStorage.getItem("vc_booking_guest");
      if (savedGuest) setGuest(JSON.parse(savedGuest));
      const savedStep = sessionStorage.getItem("vc_booking_step");
      if (savedStep) {
        const s = Number(savedStep) as Step;
        if (s >= 2 && s <= 3 && hasValidDates) {
          setStep(s);
        } else {
          setStep(1);
          sessionStorage.setItem("vc_booking_step", "1");
        }
      }
    } catch { }

    hydratedRef.current = true;
  }, [searchParams, resetDraft, setDraft, setSelectedProperty]);

  // Save guest draft and step after initial hydration
  useEffect(() => {
    if (!hydratedRef.current) return;
    try {
      sessionStorage.setItem("vc_booking_guest", JSON.stringify(guest));
      sessionStorage.setItem("vc_booking_step", String(step));
    } catch { }
  }, [guest, step]);

  // Mirror active booking selection into query params on /booking
  useEffect(() => {
    if (!hydratedRef.current || typeof window === "undefined") return;
    if (window.location.pathname !== "/booking" || step >= 4) return;

    const params = new URLSearchParams();
    params.set("property", activePropertyId);
    params.set("mode", mode);
    if (mode === "room" && activeRoomSelections.length > 0) {
      params.set("rooms", serializeRoomSelectionsParam(activeRoomSelections, activePropertyId));
    }
    if (draft.checkIn) params.set("checkin", draft.checkIn);
    if (draft.checkOut) params.set("checkout", draft.checkOut);
    if (draft.guests > 1) params.set("guests", String(draft.guests));

    const nextUrl = `/booking?${params.toString()}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [activePropertyId, mode, activeRoomSelections, draft.checkIn, draft.checkOut, draft.guests, step]);

  // keep guests within bounds when mode, property, room count, or pricing changes
  useEffect(() => {
    if (draft.guests > gMax) {
      setDraft({ guests: gMax });
    }
  }, [draft.guests, gMax, setDraft]);

  // Reconcile selected rooms if dates were picked and current selection exceeds remaining availability
  useEffect(() => {
    if (mode !== "room" || !draft.checkIn || !draft.checkOut || loadingAvail) return;
    if (selectedRoomCount === 0) return;

    let exceeds = selectedRoomCount > rangeRemaining.total;
    if (!exceeds) {
      for (const sel of activeRoomSelections) {
        if (sel.quantity > (rangeRemaining.byType[sel.roomTypeId] ?? 0)) {
          exceeds = true;
          break;
        }
      }
    }
    if (!exceeds) return;

    // Auto-pick available rooms up to min(selectedRoomCount, rangeRemaining.total)
    const keptIds: string[] = [];
    const catUsed: Record<string, number> = {};
    for (const rid of activeRoomIds) {
      const r = allPropertyRooms.find((x) => x.id === rid);
      if (!r) continue;
      const catAvail = rangeRemaining.byType[r.roomTypeId] ?? 0;
      const used = catUsed[r.roomTypeId] ?? 0;
      if (keptIds.length < rangeRemaining.total && used < catAvail) {
        keptIds.push(rid);
        catUsed[r.roomTypeId] = used + 1;
      }
    }
    if (keptIds.length === 0 && rangeRemaining.total > 0) {
      const firstOpen = allPropertyRooms.find((r) => (rangeRemaining.byType[r.roomTypeId] ?? 0) > 0);
      if (firstOpen) keptIds.push(firstOpen.id);
    }

    const nextSels = deriveSelectionsFromRoomIds(keptIds, currentProperty.id);
    setDraft({
      selectedRoomIds: keptIds,
      roomSelections: nextSels,
      roomTypeId: nextSels[0]?.roomTypeId ?? currentProperty.roomTypes[0]?.id ?? "gf-bedroom",
    });

    toast({
      title: "Updated room selection for chosen dates",
      description:
        keptIds.length > 0
          ? "Some previously selected rooms were already booked on these dates, so we kept only open bedrooms."
          : "All bedrooms are sold out on the chosen dates — please pick another date range.",
    });
  }, [
    mode,
    draft.checkIn,
    draft.checkOut,
    loadingAvail,
    selectedRoomCount,
    rangeRemaining,
    activeRoomSelections,
    activeRoomIds,
    allPropertyRooms,
    currentProperty,
    setDraft,
    toast,
  ]);

  function handleStartOver() {
    resetDraft();
    setStep(1);
    setGuest({ name: "", email: "", phone: "", requests: "" });
    setTouched({});
    setUpiRef("");
    setTaxis([]);
    setFloorFilter("all");
    setUserCustomizedRooms(false);
    try {
      sessionStorage.removeItem("vc_booking_guest");
      sessionStorage.removeItem("vc_booking_step");
    } catch { }
    if (typeof window !== "undefined" && window.location.pathname === "/booking") {
      window.history.replaceState(null, "", "/booking");
    }
    toast({
      title: "Booking reset",
      description: "Cleared your previous selections so you can start fresh.",
    });
  }

  function switchMode(m: BookingMode) {
    const nextGuests = m === "villa" ? includedVillaGuests : 2 * Math.max(1, selectedRoomCount);
    if (m === mode) {
      if (m === "villa" && draft.guests !== includedVillaGuests) {
        setDraft({ guests: includedVillaGuests });
      }
      return;
    }
    // availability differs per mode — reset picked dates and set mode default adults
    setDraft({ mode: m, checkIn: null, checkOut: null, guests: nextGuests });
  }

  function applyRoomIds(nextIds: string[]) {
    setUserCustomizedRooms(true);
    const nextSelections = deriveSelectionsFromRoomIds(nextIds, currentProperty.id);
    const nextCount = totalSelectedRooms(nextSelections);
    const nextMax = getDynamicMaxGuests("room", currentProperty.id, pricingConfig, Math.max(1, nextCount));
    setDraft({
      selectedRoomIds: nextIds,
      roomSelections: nextSelections,
      roomTypeId: nextSelections[0]?.roomTypeId ?? currentProperty.roomTypes[0]?.id ?? "gf-bedroom",
      guests: Math.min(Math.max(1, draft.guests), nextMax),
    });
  }

  function toggleRoom(room: Room) {
    const isSelected = activeRoomIds.includes(room.id);
    if (isSelected) {
      applyRoomIds(activeRoomIds.filter((id) => id !== room.id));
      return;
    }

    if (draft.checkIn && draft.checkOut) {
      const catSelected = selectedCountByType[room.roomTypeId] ?? 0;
      const catAvail = rangeRemaining.byType[room.roomTypeId] ?? 0;
      if (selectedRoomCount >= rangeRemaining.total || catSelected >= catAvail) {
        toast({
          title: "Room limit reached for selected dates",
          description:
            catAvail === 0
              ? "This bedroom category is sold out for your chosen dates."
              : `Only ${catAvail} unit${catAvail > 1 ? "s" : ""} of this category remain open on those dates.`,
          variant: "destructive",
        });
        return;
      }
    }

    applyRoomIds([...activeRoomIds, room.id]);
  }

  const quote = useMemo(
    () =>
      draft.checkIn && draft.checkOut && (mode === "villa" || selectedRoomCount > 0)
        ? calculateDynamicQuote(
          draft.checkIn,
          draft.checkOut,
          draft.guests,
          mode,
          activeRoomSelections[0]?.roomTypeId ?? draft.roomTypeId,
          currentProperty.id,
          currentPricing,
          seasonalRules,
          mode === "room" ? activeRoomSelections : undefined
        ) ||
        quoteStay(
          draft.checkIn,
          draft.checkOut,
          draft.guests,
          mode,
          activeRoomSelections[0]?.roomTypeId ?? draft.roomTypeId,
          currentProperty.id,
          currentPricing,
          mode === "room" ? activeRoomSelections : undefined
        )
        : null,
    [
      draft.checkIn,
      draft.checkOut,
      draft.guests,
      mode,
      draft.roomTypeId,
      activeRoomSelections,
      selectedRoomCount,
      currentProperty.id,
      currentPricing,
      seasonalRules,
    ]
  );

  // Room bookings must have at least 1 bedroom picked before moving on
  const canNext1 = !!quote && (mode === "villa" || selectedRoomCount >= 1);

  // Amount the guest pays via UPI right now — full total or 25% advance
  const payAmount = quote ? (payPlan === "ADVANCE" ? quote.advanceAmount : quote.totalAmount) : 0;
  const utrValid = /^[a-zA-Z0-9-]{6,40}$/.test(upiRef.trim());

  // QR code — encodes the UPI deep link with the amount pre-filled
  useEffect(() => {
    if (!quote) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(
      upiLink(payAmount, payPlan === "ADVANCE" ? "Stay booking advance" : "Stay booking payment"),
      { margin: 1, width: 480, color: { dark: "#3a2000", light: "#ffffff" } }
    )
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [quote, payPlan, payAmount]);

  function copyUpiId() {
    navigator.clipboard
      ?.writeText(UPI.id)
      .then(() => {
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2000);
      })
      .catch(() => { });
  }

  function copyBookingCode() {
    if (!confirmation?.confirmationCode) return;
    navigator.clipboard
      ?.writeText(confirmation.confirmationCode)
      .then(() => {
        setCopiedCode(true);
        toast({
          title: "Booking code copied",
          description: `${confirmation.confirmationCode} copied to clipboard.`,
        });
        setTimeout(() => setCopiedCode(false), 2000);
      })
      .catch(() => { });
  }

  // Note for UPI transaction
  const upiNote = payPlan === "ADVANCE" ? "Stay booking advance" : "Stay booking payment";

  const canNext2 =
    guest.name.trim().length >= 2 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guest.email) &&
    /^[+\d][\d\s-]{8,}$/.test(guest.phone.trim());

  const nameError = touched.name && guest.name.trim().length > 0 && guest.name.trim().length < 2 ? "Please enter at least 2 characters." : null;
  const phoneError = touched.phone && guest.phone.trim().length > 0 && !/^[+\d][\d\s-]{8,}$/.test(guest.phone.trim()) ? "Please enter a valid phone number (at least 9 digits)." : null;
  const emailError = touched.email && guest.email.trim().length > 0 && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guest.email) ? "Please enter a valid email address." : null;

  async function placeBooking() {
    if (placing) return;
    if (!quote || !draft.checkIn || !draft.checkOut) return;
    setPlacing(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          propertyId: currentProperty.id,
          mode: mode === "room" ? "ROOM" : "VILLA",
          checkIn: draft.checkIn,
          checkOut: draft.checkOut,
          guests: draft.guests,
          guestName: guest.name.trim(),
          guestEmail: guest.email.trim(),
          guestPhone: guest.phone.trim(),
          specialRequests: [
            guest.requests.trim(),
            mode === "room" && activeRoomIds.length > 0
              ? `Room preference: ${activeRoomIds
                .map((rid) => {
                  const rm = allPropertyRooms.find((r) => r.id === rid);
                  return rm ? (rm.bed ? `${rm.label} (${rm.bed})` : rm.label) : null;
                })
                .filter(Boolean)
                .join(", ")}`
              : "",
            taxis.length
              ? `Taxi requested: ${taxis
                .map((id) => TAXI_SERVICES.find((t) => t.id === id)?.label)
                .filter(Boolean)
                .join(" · ")}`
              : "",
          ]
            .filter(Boolean)
            .join(" | "),
          paymentPlan: payPlan,
          upiRef: upiRef.trim(),
          roomTypeId: mode === "room" ? (activeRoomSelections[0]?.roomTypeId ?? draft.roomTypeId) : undefined,
          roomSelections: mode === "room" ? activeRoomSelections : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Booking failed",
          description: data.error ?? "Those dates may have just been taken. Please pick again.",
          variant: "destructive",
        });
        if (res.status === 409) {
          setStep(1);
        }
        return;
      }
      setConfirmation(data.booking);
      setStep(4);
      resetDraft();
      try {
        sessionStorage.removeItem("vc_booking_guest");
        sessionStorage.removeItem("vc_booking_step");
      } catch { }
      if (typeof window !== "undefined" && window.location.pathname === "/booking") {
        window.history.replaceState(null, "", "/booking");
      }
    } catch {
      toast({
        title: "Network error",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setPlacing(false);
    }
  }

  const STEPS = [
    { n: 1, label: "Stay & dates", icon: CalendarDays },
    { n: 2, label: "Your details", icon: Users },
    { n: 3, label: "Payment", icon: Smartphone },
    { n: 4, label: "Confirmed", icon: CheckCircle2 },
  ];

  const defaultGuestsForMode = mode === "villa" ? includedVillaGuests : 2;
  const hasDraftActivity = Boolean(
    (step > 1 && step < 4) ||
    draft.checkIn ||
    draft.checkOut ||
    draft.guests !== defaultGuestsForMode ||
    guest.name ||
    guest.email ||
    guest.phone ||
    guest.requests
  );

  return (
    <div className="anim-fade-up mx-auto max-w-5xl px-3 sm:px-6 py-6 sm:py-12 w-full max-w-full min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() => (step === 1 ? setView("cottage") : setStep((step - 1) as Step))}
          className="inline-flex min-h-[36px] items-center gap-1.5 text-sm font-medium text-cocoa transition hover:text-bark"
        >
          <ArrowLeft className="h-4 w-4" /> {step === 1 ? "Back to cottage" : "Previous step"}
        </button>

        {hasDraftActivity && step < 4 && (
          <button
            type="button"
            onClick={handleStartOver}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-semibold text-cocoa transition hover:bg-sand hover:text-bark"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Start over
          </button>
        )}
      </div>

      <h1 className="mt-3 sm:mt-4 font-display text-2xl font-semibold text-bark sm:text-4xl">
        Book VC Cottages
      </h1>

      {/* Stepper */}
      <ol className="mt-5 sm:mt-8 flex items-center gap-0 overflow-x-auto pb-1 w-full max-w-full min-w-0 no-scrollbar [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {STEPS.map((s, i) => (
          <li key={s.n} className="flex items-center">
            <button
              onClick={() => s.n < step && setStep(s.n as Step)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition",
                step === s.n
                  ? "bg-bark text-cream"
                  : step > s.n
                    ? "text-pine hover:bg-pine-soft"
                    : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                  step === s.n ? "bg-ember text-primary-foreground" : step > s.n ? "bg-pine text-cream" : "bg-sand text-cocoa"
                )}
              >
                {step > s.n ? "✓" : s.n}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < STEPS.length - 1 && <span className="mx-1 h-px w-4 bg-border sm:w-8" />}
          </li>
        ))}
      </ol>

      <div className="mt-6 sm:mt-8 grid w-full max-w-full min-w-0 gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="w-full max-w-full min-w-0">
          {/* ── Step 1: mode, dates & guests ── */}
          {step === 1 && (
            <section className="rounded-2xl border border-border bg-card p-4 sm:p-7 w-full max-w-full min-w-0">
              {/* Property Choice Switcher */}
              <div className="mb-6 rounded-2xl border border-border bg-sand/30 p-3.5 sm:p-5 w-full max-w-full min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-deep">
                      Select Sanctuary
                    </span>
                    <h3 className="font-display text-base sm:text-lg font-semibold text-bark break-words">
                      Which property are you booking?
                    </h3>
                  </div>
                  <span className="hidden sm:inline-flex rounded-full bg-sand px-3 py-1 text-xs font-semibold text-cocoa">
                    VC Cottages · Coonoor
                  </span>
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-2 w-full max-w-full min-w-0">
                  {PROPERTIES.map((prop) => {
                    const isSelected = prop.id === currentProperty.id;
                    return (
                      <button
                        key={prop.id}
                        type="button"
                        onClick={() => {
                          setSelectedProperty(prop.id);
                          const firstRoom = prop.floors[0].rooms[0];
                          const nextVillaIncluded = getDynamicVillaIncludedGuests(prop.id, pricingConfig);
                          setDraft({
                            propertyId: prop.id,
                            roomTypeId: firstRoom.roomTypeId,
                            roomSelections: [{ roomTypeId: firstRoom.roomTypeId, quantity: 1 }],
                            selectedRoomIds: [firstRoom.id],
                            checkIn: null,
                            checkOut: null,
                            ...(mode === "villa" ? { guests: nextVillaIncluded } : { guests: 2 }),
                          });
                          setFloorFilter("all");
                          setUserCustomizedRooms(false);
                        }}
                        className={cn(
                          "relative flex w-full max-w-full min-w-0 items-start gap-3 rounded-xl border-2 p-3 sm:p-3.5 text-left transition",
                          isSelected
                            ? "border-ember bg-ember-soft/60 shadow-sm"
                            : "border-border bg-card hover:border-gold/60"
                        )}
                      >
                        <img
                          src={prop.heroImage}
                          alt={prop.name}
                          className="h-16 w-16 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-display text-sm font-bold text-bark line-clamp-1 break-words">
                              {prop.name}
                            </span>
                            <span
                              className={cn(
                                "h-3.5 w-3.5 shrink-0 rounded-full border-2",
                                isSelected ? "border-ember bg-ember" : "border-border"
                              )}
                            />
                          </div>
                          <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1 break-words">
                            {prop.propertyType}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center justify-between gap-1 text-xs">
                            <span className="font-semibold text-ember">
                              Villa starts from {formatINR(getDynamicVillaRate(prop.id, pricingConfig))}
                            </span>
                            <span className="text-[11px] text-muted-foreground">
                              Room from {formatINR(getDynamicRoomStartingRate(prop.id, pricingConfig))}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <h2 className="font-display text-lg sm:text-xl font-semibold text-bark break-words">
                How would you like to stay?
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-muted-foreground break-words">
                Both ways feel like home at {currentProperty.shortName} — pick what suits your crew.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 w-full max-w-full min-w-0">
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => switchMode(m.id)}
                      aria-pressed={active}
                      className={cn(
                        "w-full max-w-full min-w-0 rounded-xl border-2 p-3.5 sm:p-4 text-left transition",
                        active
                          ? "border-ember bg-ember-soft/60 shadow-sm"
                          : "border-border bg-card hover:border-gold/60"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-semibold text-bark min-w-0">
                          <Icon className={cn("h-5 w-5 shrink-0", active ? "text-ember" : "text-cocoa")} />
                          <span className="truncate">{m.title}</span>
                        </span>
                        <span
                          className={cn(
                            "h-4 w-4 shrink-0 rounded-full border-2",
                            active ? "border-ember bg-ember" : "border-border"
                          )}
                        />
                      </div>
                      <p className="mt-1.5 font-display text-lg font-semibold text-ember">
                        {m.price}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground break-words">{m.blurb}</p>
                      <ul className="mt-2.5 space-y-1 text-xs text-cocoa">
                        {m.perks.map((p) => (
                          <li key={p} className="flex items-start gap-1.5 min-w-0">
                            <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-pine" />
                            <span className="break-words">{p}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>

              {/* ── Multi-room picker (room mode only): browse & select 1 or multiple bedrooms across floors ── */}
              {mode === "room" && (
                <div className="mt-5 w-full max-w-full min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base sm:text-lg font-semibold text-bark break-words">
                        Choose your bedrooms ({selectedRoomCount} selected)
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground break-words">
                        Tap any room to add or remove it — book 1 or multiple rooms across floors.{" "}
                        {getDynamicFloorGuideText(currentProperty.id, pricingConfig)}
                      </p>
                    </div>
                  </div>

                  {/* Floor filter tabs with live selected room counts */}
                  <div className="mt-3 flex flex-wrap gap-2 w-full max-w-full min-w-0">
                    <button
                      type="button"
                      onClick={() => setFloorFilter("all")}
                      aria-pressed={floorFilter === "all"}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                        floorFilter === "all"
                          ? "border-ember bg-ember text-primary-foreground shadow-xs"
                          : "border-border bg-card text-cocoa hover:border-gold/60 hover:text-bark"
                      )}
                    >
                      <span>All Floors ({allPropertyRooms.length})</span>
                    </button>
                    {currentProperty.floors.map((f) => {
                      const active = floorFilter === f.id;
                      const floorSelectedCount = f.rooms.filter((r) => activeRoomIds.includes(r.id)).length;
                      const from = Math.min(...f.rooms.map((r) => currentPricing?.roomRates[r.roomTypeId] ?? r.rate));
                      const FloorIcon = f.id === "ground" ? Home : Building2;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFloorFilter(f.id)}
                          aria-pressed={active}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
                            active
                              ? "border-ember bg-ember text-primary-foreground shadow-xs"
                              : "border-border bg-card text-cocoa hover:border-gold/60 hover:text-bark"
                          )}
                        >
                          <FloorIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>{f.label}</span>
                          <span className={cn("text-[11px]", active ? "opacity-90" : "text-muted-foreground")}>
                            · from {formatINR(from)}
                          </span>
                          {floorSelectedCount > 0 && (
                            <span
                              className={cn(
                                "ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold",
                                active ? "bg-white/25 text-white" : "bg-ember/15 text-ember"
                              )}
                            >
                              {floorSelectedCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Rooms grouped by floor */}
                  <div className="mt-4 space-y-5 w-full max-w-full min-w-0">
                    {currentProperty.floors
                      .filter((f) => floorFilter === "all" || floorFilter === f.id)
                      .map((f) => (
                        <div key={f.id} className="w-full max-w-full min-w-0" role="region" aria-label={`Bedrooms on the ${f.label}`}>
                          <div className="flex flex-wrap items-center justify-between gap-1 mb-2.5">
                            <h4 className="text-sm font-semibold text-bark break-words flex items-center gap-1.5">
                              {f.id === "ground" ? (
                                <Home className="h-3.5 w-3.5 text-ember" />
                              ) : (
                                <Building2 className="h-3.5 w-3.5 text-ember" />
                              )}
                              {f.label}
                            </h4>
                            <span className="text-[11px] text-muted-foreground break-words">{f.tagline}</span>
                          </div>
                          <div className="space-y-2.5 w-full max-w-full min-w-0">
                            {f.rooms.map((room) => {
                              const active = activeRoomIds.includes(room.id);
                              const roomRate = currentPricing?.roomRates[room.roomTypeId] ?? room.rate;
                              const rtMeta = currentProperty.roomTypes.find((r) => r.id === room.roomTypeId);
                              const hasDates = Boolean(draft.checkIn && draft.checkOut);
                              const catAvail = hasDates ? (rangeRemaining.byType[room.roomTypeId] ?? 0) : (rtMeta?.count ?? 1);
                              const catSelected = selectedCountByType[room.roomTypeId] ?? 0;
                              const totalLimitReached = hasDates && !active && selectedRoomCount >= rangeRemaining.total;
                              const catLimitReached = hasDates && !active && (catAvail === 0 || catSelected >= catAvail);
                              const disabled = totalLimitReached || catLimitReached;

                              return (
                                <button
                                  key={room.id}
                                  type="button"
                                  disabled={disabled}
                                  onClick={() => toggleRoom(room)}
                                  aria-pressed={active}
                                  aria-label={`${room.label} — ${f.label}, ${formatINR(roomRate)} per night`}
                                  className={cn(
                                    "flex w-full max-w-full min-w-0 items-center gap-2.5 rounded-xl border-2 p-2 text-left transition sm:gap-4 sm:p-3",
                                    active
                                      ? "border-ember bg-ember-soft/60 shadow-sm"
                                      : disabled
                                        ? "border-border/60 bg-muted/40 opacity-55 cursor-not-allowed"
                                        : "border-border bg-card hover:border-gold/60"
                                  )}
                                >
                                  <img
                                    src={room.photo}
                                    alt={`${room.label} — ${f.label} bedroom`}
                                    className="h-16 w-16 shrink-0 rounded-lg object-cover sm:h-20 sm:w-28"
                                    loading="lazy"
                                  />
                                  <span className="min-w-0 flex-1">
                                    <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                                      <span className="flex flex-wrap items-center gap-1.5">
                                        <span className="text-sm font-semibold text-bark">{room.label}</span>
                                        {room.bed && (
                                          <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cocoa">
                                            {room.bed}
                                          </span>
                                        )}
                                        {hasDates && catAvail === 0 && (
                                          <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-[10px] font-bold text-destructive">
                                            Booked on dates
                                          </span>
                                        )}
                                        {hasDates && !active && catAvail > 0 && catSelected >= catAvail && (
                                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                            Only {catAvail} left (selected)
                                          </span>
                                        )}
                                        {hasDates && !disabled && rtMeta && catAvail < rtMeta.count && (
                                          <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                            {catAvail} of {rtMeta.count} left
                                          </span>
                                        )}
                                      </span>
                                      <span className="font-display text-sm font-semibold text-ember">
                                        {formatINR(roomRate)}
                                        <span className="ml-0.5 font-sans text-[11px] font-normal text-muted-foreground">/night</span>
                                      </span>
                                    </span>
                                    <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground break-words line-clamp-2">
                                      {room.detail}
                                    </span>
                                  </span>
                                  <span
                                    className={cn(
                                      "shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition",
                                      active
                                        ? "bg-ember text-primary-foreground shadow-2xs"
                                        : disabled
                                          ? "bg-muted text-muted-foreground"
                                          : "border border-border bg-sand/60 text-bark"
                                    )}
                                  >
                                    {active ? (
                                      <>
                                        <Check className="h-3 w-3" />
                                        <span className="hidden sm:inline">Selected</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="h-3 w-3" />
                                        <span className="hidden sm:inline">Add</span>
                                      </>
                                    )}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                  </div>

                  {/* Selected rooms summary strip */}
                  <div className="mt-4 rounded-xl border border-border bg-sand/40 p-3 sm:p-3.5">
                    {selectedRoomCount === 0 ? (
                      <p className="text-xs font-medium text-destructive">
                        Please select at least 1 bedroom above to continue.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-bark">
                            {selectedRoomCount} bedroom{selectedRoomCount > 1 ? "s" : ""} selected:{" "}
                            <span className="font-normal text-cocoa">
                              {formatRoomsListText(activeRoomSelections, currentProperty.id)}
                            </span>
                          </span>
                          <span className="font-display text-sm font-bold text-ember">
                            {formatINR(
                              activeRoomSelections.reduce((sum, sel) => {
                                const rt = currentProperty.roomTypes.find((r) => r.id === sel.roomTypeId);
                                const rate = currentPricing?.roomRates[sel.roomTypeId] ?? rt?.rate ?? 0;
                                return sum + rate * sel.quantity;
                              }, 0)
                            )}
                            <span className="font-sans text-[11px] font-normal text-muted-foreground">/night</span>
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {activeRoomIds.map((rid) => {
                            const rm = allPropertyRooms.find((r) => r.id === rid);
                            if (!rm) return null;
                            return (
                              <button
                                key={rid}
                                type="button"
                                onClick={() => applyRoomIds(activeRoomIds.filter((id) => id !== rid))}
                                className="inline-flex items-center gap-1 rounded-full border border-ember/30 bg-card px-2.5 py-0.5 text-[11px] font-medium text-bark transition hover:border-destructive/40 hover:bg-destructive/5"
                                title={`Remove ${rm.label}`}
                              >
                                <span>{rm.label}{rm.bed ? ` · ${rm.bed}` : ""}</span>
                                <X className="h-3 w-3 text-muted-foreground" />
                              </button>
                            );
                          })}
                        </div>
                        {selectedRoomCount >= currentProperty.bedrooms && (
                          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gold/40 bg-gold-soft/40 px-3 py-2 text-[11px] text-bark">
                            <span>
                              Selected all {currentProperty.bedrooms} bedrooms? You can also book the{" "}
                              <strong>Entire Villa</strong> ({formatINR(currentVillaRate)}/night) for free driver room &amp; bonfire!
                            </span>
                            <button
                              type="button"
                              onClick={() => switchMode("villa")}
                              className="shrink-0 rounded-full bg-ember px-3 py-1 font-semibold text-primary-foreground hover:bg-ember-dark transition"
                            >
                              Switch to Entire Villa
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground break-words">
                    <BedDouble className="mt-0.5 h-3 w-3 shrink-0 text-cocoa" />
                    Your bedroom preferences are noted — Reception confirms the exact rooms at
                    check-in (same floor, same rate). Every bedroom has an attached bathroom
                    &amp; toilet.
                  </p>
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-xl font-semibold text-bark">
                    When are you coming?
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Standard check-in {currentProperty.checkInWindow} · check-out {currentProperty.checkOutTime}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-sand/80 px-3 py-1 text-xs font-semibold text-cocoa">
                  <Moon className="h-3.5 w-3.5 text-ember" /> Min {minNightsFor(mode, currentProperty.id)} night{minNightsFor(mode, currentProperty.id) > 1 ? "s" : ""} stay
                </span>
              </div>
              <div className="mt-5 w-full max-w-full min-w-0">
                {loadingAvail ? (
                  <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading availability…
                  </div>
                ) : (
                  <AvailabilityCalendar
                    unavailable={avail}
                    checkIn={draft.checkIn}
                    checkOut={draft.checkOut}
                    onPick={(ci, co) => setDraft({ checkIn: ci, checkOut: co })}
                    months={2}
                    minNights={minNightsFor(mode, currentProperty.id)}
                    maxNights={currentProperty.maxNights}
                  />
                )}
              </div>

              <div className="mt-6 rounded-xl bg-sand/60 p-3.5 sm:p-4 w-full max-w-full min-w-0">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-bark">Adults</p>
                    <p className="text-xs text-muted-foreground break-words">
                      {mode === "room"
                        ? `${Math.max(1, selectedRoomCount) * 2} adults included${selectedRoomCount > 1 ? ` (${selectedRoomCount} rooms × 2)` : ""} · max ${gMax} adults (extra bed ${formatINR(getDynamicExtraMattressFee(currentProperty.id, pricingConfig))}/night)`
                        : `Starts from ${includedVillaGuests} adults (${formatINR(currentVillaRate)}/night). Additional adults at ${formatINR(extraGuestFeePerNight)}/adult per night (up to ${maxVillaGuests} adults).`}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-3 sm:justify-start">
                    <button
                      onClick={() => setDraft({ guests: Math.max(1, draft.guests - 1) })}
                      disabled={draft.guests <= 1}
                      className="h-9 w-9 rounded-full border border-border bg-card text-lg font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
                      aria-label="Remove adult"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-bold text-bark">{draft.guests}</span>
                    <button
                      onClick={() => setDraft({ guests: Math.min(gMax, draft.guests + 1) })}
                      disabled={draft.guests >= gMax}
                      className="h-9 w-9 rounded-full border border-border bg-card text-lg font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
                      aria-label="Add adult"
                    >
                      +
                    </button>
                  </div>
                </div>
                {mode === "room" && (
                  <p className="mt-3 flex items-start gap-1.5 border-t border-border pt-3 text-xs text-cocoa break-words">
                    <Coffee className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-deep" />
                    Complimentary home-style Nilgiris breakfast is included with your bedroom
                    too — on the house, every morning.
                  </p>
                )}
                {mode === "villa" && (
                  <p className="mt-3 flex items-start gap-1.5 border-t border-border pt-3 text-xs text-cocoa break-words">
                    <Coffee className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-deep" />
                    Complimentary home-style breakfast for everyone · bonfire evenings and dedicated
                    driver accommodation included.
                  </p>
                )}
              </div>

              <button
                onClick={() => canNext1 && setStep(2)}
                disabled={!canNext1}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-10"
              >
                {mode === "room" && selectedRoomCount < 1
                  ? !draft.checkIn || !draft.checkOut
                    ? "Select rooms & dates to continue"
                    : "Select at least 1 bedroom"
                  : !quote
                    ? "Select your dates first"
                    : "Continue to details"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>
          )}

          {/* ── Step 2: guest details ── */}
          {step === 2 && (
            <section className="rounded-2xl border border-border bg-card p-4 sm:p-7 w-full max-w-full min-w-0">
              <h2 className="font-display text-xl font-semibold text-bark">Who&apos;s coming?</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We&apos;ll send your confirmation here — book as a guest or sign in with Google optionally.
              </p>

              {/* Optional Google Auth prompt / indicator */}
              {session?.user ? (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-pine/30 bg-pine/5 p-3.5 sm:p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9 border border-border">
                      {session.user.image && (
                        <AvatarImage src={session.user.image} alt={session.user.name || "User"} />
                      )}
                      <AvatarFallback className="bg-bark text-xs font-semibold text-cream">
                        {(session.user.name || "U")[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-semibold text-bark sm:text-sm">
                          Signed in as {session.user.name || "Guest"}
                        </p>
                        <span className="inline-flex items-center gap-1 rounded bg-sand px-1.5 py-0.5 text-[10px] font-medium text-cocoa">
                          <GoogleIcon className="h-2.5 w-2.5" />
                          Google
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Your contact details have been pre-filled. You can edit them below.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="shrink-0 text-xs text-muted-foreground underline decoration-dotted hover:text-destructive"
                  >
                    Switch account
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-border bg-sand/30 p-3.5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background shadow-2xs">
                      <GoogleIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-bark sm:text-sm">
                        Speed up with Google <span className="font-normal text-muted-foreground">(Optional)</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Sign in to auto-fill your contact details and track your reservation.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerGoogleSignIn(toast)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-bark shadow-2xs transition hover:bg-sand active:scale-95"
                  >
                    <GoogleIcon className="h-3.5 w-3.5" />
                    <span>Continue with Google</span>
                  </button>
                </div>
              )}
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  setTouched({ name: true, phone: true, email: true });
                  // “Continue to payment” first asks about taxis in a popup —
                  // Yes → taxi options · No → straight to the payment step
                  if (canNext2) setTaxiPopup("ask");
                }}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="bk-name">Full name *</Label>
                    <Input
                      id="bk-name"
                      required
                      value={guest.name}
                      onChange={(e) => setGuest({ ...guest, name: e.target.value })}
                      onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                      placeholder="As on your ID"
                    />
                    {nameError && (
                      <p role="alert" className="text-xs font-medium text-destructive mt-1">
                        {nameError}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bk-phone">Phone / WhatsApp *</Label>
                    <Input
                      id="bk-phone"
                      required
                      value={guest.phone}
                      onChange={(e) => setGuest({ ...guest, phone: e.target.value })}
                      onBlur={() => setTouched((t) => ({ ...t, phone: true }))}
                      placeholder="+91 98XXX XXXXX"
                    />
                    {phoneError && (
                      <p role="alert" className="text-xs font-medium text-destructive mt-1">
                        {phoneError}
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bk-email">Email *</Label>
                  <Input
                    id="bk-email"
                    type="email"
                    required
                    value={guest.email}
                    onChange={(e) => setGuest({ ...guest, email: e.target.value })}
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    placeholder="you@example.com"
                  />
                  {emailError && (
                    <p role="alert" className="text-xs font-medium text-destructive mt-1">
                      {emailError}
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bk-req">Anything we should prepare?</Label>
                  <Textarea id="bk-req" rows={4} value={guest.requests}
                    onChange={(e) => setGuest({ ...guest, requests: e.target.value })}
                    placeholder="Anniversary setup, dietary preferences, airport pickup, early check-in…" />
                </div>
                <p className="rounded-xl bg-sand/50 px-4 py-3 text-xs leading-relaxed text-cocoa">
                  <Car className="mr-1.5 -mt-0.5 inline h-3.5 w-3.5 text-gold-deep" />
                  Need a pickup or a sightseeing taxi? You&apos;ll be asked on the next screen —
                  fares are always paid directly to the driver, never online.
                </p>
                <button
                  type="submit" disabled={!canNext2}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-10"
                >
                  Continue to payment <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </section>
          )}

          {/* ── Step 3: UPI payment with manual verification ── */}
          {step === 3 && (
            <section className="rounded-2xl border border-border bg-card p-4 sm:p-7 w-full max-w-full min-w-0">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-bark">Payment</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold text-gold-deep">
                  <BadgeCheck className="h-3 w-3" /> UPI · verified by Reception
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Pay <span className="font-mono font-semibold text-bark">{UPI.id}</span> from any
                UPI app — scan the QR or tap to pay, then enter your transaction reference below.
              </p>

              {/* ── Payment plan: full or 25% advance ── */}
              <div className="mt-5">
                <p className="text-sm font-semibold text-bark">How would you like to pay?</p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPayPlan("FULL")}
                    aria-pressed={payPlan === "FULL"}
                    className={cn(
                      "rounded-xl border-2 p-4 text-left transition",
                      payPlan === "FULL"
                        ? "border-ember bg-ember-soft/60 shadow-sm"
                        : "border-border bg-card hover:border-gold/60"
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-bark">Pay in full</span>
                      <span className={cn(
                        "h-4 w-4 rounded-full border-2",
                        payPlan === "FULL" ? "border-ember bg-ember" : "border-border"
                      )} />
                    </span>
                    <span className="mt-1 block font-display text-lg font-semibold text-ember">
                      {quote ? formatINR(quote.totalAmount) : "—"}
                      <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">pay now via UPI</span>
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">Nothing to settle at check-in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayPlan("ADVANCE")}
                    aria-pressed={payPlan === "ADVANCE"}
                    className={cn(
                      "rounded-xl border-2 p-4 text-left transition",
                      payPlan === "ADVANCE"
                        ? "border-ember bg-ember-soft/60 shadow-sm"
                        : "border-border bg-card hover:border-gold/60"
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-bark">
                        25% advance
                        <span className="ml-1.5 rounded-full bg-gold/20 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase text-gold-deep">popular</span>
                      </span>
                      <span className={cn(
                        "h-4 w-4 rounded-full border-2",
                        payPlan === "ADVANCE" ? "border-ember bg-ember" : "border-border"
                      )} />
                    </span>
                    <span className="mt-1 block font-display text-lg font-semibold text-ember">
                      {quote ? formatINR(quote.advanceAmount) : "—"}
                      <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">pay now via UPI</span>
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Balance {quote ? formatINR(quote.dueAtStay) : "—"} payable at check-in
                    </span>
                  </button>
                </div>
              </div>

              {/* ── UPI pay panel: QR + tap to pay ── */}
              <div className="mt-6 rounded-2xl border border-gold/40 bg-gradient-to-br from-gold-soft/40 via-transparent to-transparent p-5">
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                  <div className="flex flex-col items-center">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="UPI QR code — scan to pay"
                        className="h-44 w-44 rounded-xl border-4 border-card bg-white shadow-sm"
                      />
                    ) : (
                      <div className="flex h-44 w-44 items-center justify-center rounded-xl border border-border bg-sand">
                        <QrCode className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                      <QrCode className="h-3 w-3" /> Scan with GPay · PhonePe · Paytm · BHIM
                    </p>
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Amount to pay</p>
                    <p className="font-display text-3xl font-bold text-bark">
                      {quote ? formatINR(payAmount) : "—"}
                    </p>
                    <div className="mt-2.5 inline-flex items-center gap-2 rounded-lg bg-card px-3 py-1.5 shadow-sm">
                      <span className="font-mono text-sm font-semibold text-bark">{UPI.id}</span>
                      <button
                        type="button"
                        onClick={copyUpiId}
                        aria-label="Copy UPI ID"
                        title="Copy UPI ID"
                        className="text-muted-foreground transition hover:text-ember"
                      >
                        {copiedUpi ? <CheckCircle2 className="h-4 w-4 text-pine" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                    <div>
                      <button
                        type="button"
                        onClick={() => setShowTapToPay(true)}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-6 py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark active:scale-[0.99] sm:w-auto"
                      >
                        <Smartphone className="h-5 w-5" />
                        Tap to pay {quote ? formatINR(payAmount) : ""}
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Opens UPI app chooser (GPay, PhonePe, Paytm, BHIM) on your phone.
                    </p>
                  </div>
                </div>
              </div>

              {/* ── UTR — manual verification by Reception ── */}
              <form
                className="mt-5 space-y-4"
                onSubmit={(e) => { e.preventDefault(); if (utrValid) placeBooking(); }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="upi-ref">UPI transaction ID (UTR) *</Label>
                  <Input
                    id="upi-ref"
                    required
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    placeholder="e.g. 408952734501"
                    className="font-mono"
                    autoComplete="off"
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    After paying, open the payment in your UPI app and copy the reference / UTR
                    number (usually 12 digits). Reception checks it against our bank statement —
                    your booking is confirmed straight away.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={placing || !quote || !utrValid}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pine py-4 text-base font-semibold text-cream shadow transition hover:bg-pine/90 active:scale-[0.99] disabled:opacity-60"
                >
                  {placing ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" /> Confirming your stay…
                    </>
                  ) : (
                    <>
                      <BadgeCheck className="h-5 w-5" /> I&apos;ve paid{" "}
                      {quote ? formatINR(payAmount) : ""} — confirm my booking
                    </>
                  )}
                </button>
                <p className="text-center text-xs text-muted-foreground">
                  Free cancellation until 24 hours before check-in ·{" "}
                  {payPlan === "ADVANCE" && quote
                    ? `balance ${formatINR(quote.dueAtStay)} due at check-in`
                    : "nothing more to pay at check-in"}
                </p>
                <p className="text-center text-[11px] text-muted-foreground">
                  GSTIN {COTTAGE.gstin} · payment verified manually by Reception
                </p>
              </form>
            </section>
          )}

          {/* ── Step 4: confirmation ── */}
          {step === 4 && confirmation && (
            <section className="overflow-hidden rounded-3xl border border-border bg-card shadow-2xl transition-all w-full max-w-full min-w-0">
              {/* Luxury celebratory header banner (consistent dark forest / gold in both modes) */}
              <div className="relative overflow-hidden bg-gradient-to-br from-[#122e1e] via-[#0d2317] to-[#07150d] px-4 py-8 sm:px-10 sm:py-10 text-center text-white border-b border-gold/30">
                {/* Ambient glow effect */}
                <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-gold/15 blur-3xl" />

                <div className="relative mx-auto flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-gold/20 border border-gold/40 text-gold shadow-lg shadow-gold/10">
                  <PartyPopper className="h-7 w-7 sm:h-8 sm:w-8 text-[#f3c64f]" />
                </div>

                <h2 className="relative mt-4 font-display text-xl font-bold tracking-tight text-white sm:text-3xl">
                  You&apos;re going to the mountains!
                </h2>

                <p className="relative mx-auto mt-2 max-w-lg text-xs text-white/85 sm:text-base">
                  Your reservation is blocked at VC Cottages · Reception is verifying your UPI payment.
                </p>

                {/* Ticket-style Booking Code with 1-click copy */}
                <div className="relative mt-5 sm:mt-6 inline-flex max-w-full flex-col items-center">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#f3c64f]">
                    Official Booking Reference
                  </span>
                  <div className="mt-1.5 flex max-w-full items-center gap-2 sm:gap-2.5 rounded-2xl bg-white/10 px-3.5 py-2 sm:px-5 sm:py-2.5 border border-white/20 backdrop-blur-md shadow-lg overflow-hidden">
                    <span className="font-mono text-base font-bold tracking-wider text-white sm:text-2xl break-all">
                      {confirmation.confirmationCode}
                    </span>
                    <button
                      type="button"
                      onClick={copyBookingCode}
                      className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-lg bg-white/15 px-2 py-1 sm:px-2.5 sm:py-1.5 text-xs font-semibold text-white hover:bg-white/25 active:scale-95 transition"
                      title="Copy confirmation code"
                    >
                      {copiedCode ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                          <span className="text-emerald-200">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* 2-Column Voucher Body: Left = Receipt, Right = Next Steps */}
              <div className="grid gap-5 sm:gap-6 p-4 sm:p-8 lg:grid-cols-2">
                {/* Column 1: Reservation Voucher */}
                <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-secondary/35 p-4 sm:p-6 backdrop-blur-sm">
                  <div>
                    <div className="flex items-center justify-between pb-3.5 border-b border-border/70">
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-gold-deep dark:text-gold" />
                        <h3 className="text-xs font-bold uppercase tracking-wider text-bark">
                          Reservation Summary
                        </h3>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
                        {confirmation.mode === "ROOM"
                          ? confirmation.roomType && (confirmation.roomType.includes("+") || confirmation.roomType.includes("×"))
                            ? "Multi-Room Stay"
                            : "Room Stay"
                          : "Entire Villa"}
                      </span>
                    </div>

                    <div className="mt-4 space-y-3 text-sm">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-muted-foreground">Guest Name:</span>
                        <span className="font-semibold text-bark text-right">{confirmation.guestName}</span>
                      </div>

                      <div className="flex justify-between items-start gap-2">
                        <span className="text-muted-foreground">Selected Stay:</span>
                        <span className="font-semibold text-bark text-right">
                          {confirmation.mode === "ROOM"
                            ? confirmation.roomType ?? "Deluxe Bedroom"
                            : `Entire Villa (${currentProperty.bedrooms} Bedrooms · Starts from ${includedVillaGuests} Adults, max ${maxVillaGuests})`}
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-muted-foreground">Check-in:</span>
                        <span className="font-medium text-bark text-right">
                          {formatDateShort(confirmation.checkIn)}, {currentProperty.checkInWindow}
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-muted-foreground">Check-out:</span>
                        <span className="font-medium text-bark text-right">
                          {formatDateShort(confirmation.checkOut)}, by {currentProperty.checkOutTime}
                        </span>
                      </div>

                      <div className="flex justify-between items-center gap-2">
                        <span className="text-muted-foreground">Stay Duration:</span>
                        <span className="font-medium text-bark text-right">
                          {confirmation.nights} {confirmation.nights === 1 ? "night" : "nights"} · {confirmation.guests} {confirmation.guests === 1 ? "adult" : "adults"}
                        </span>
                      </div>

                      {/* Payment details card */}
                      <div className="mt-4 rounded-xl border border-border/70 bg-card p-4 space-y-2.5 shadow-xs">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Total Stay Amount:</span>
                          <span className="font-bold text-bark">{formatINR(confirmation.totalAmount)}</span>
                        </div>

                        <div className="flex justify-between text-sm items-center">
                          <span className="text-muted-foreground">Paid Online Now:</span>
                          <div className="text-right">
                            <span className="font-bold text-emerald-600 dark:text-emerald-400">
                              {formatINR(confirmation.amountPaid)}
                            </span>
                            <span className="ml-1 text-[11px] text-muted-foreground">
                              ({confirmation.paymentPlan === "ADVANCE" ? "25% advance" : "full payment"})
                            </span>
                          </div>
                        </div>

                        {confirmation.upiRef && (
                          <div className="flex justify-between text-xs items-center pt-1 border-t border-border/40">
                            <span className="text-muted-foreground">UPI Reference (UTR):</span>
                            <span className="font-mono font-bold text-bark">{confirmation.upiRef}</span>
                          </div>
                        )}

                        <div className="flex justify-between items-start pt-2 border-t border-border/50">
                          <span className="text-xs text-muted-foreground">Verification:</span>
                          <div className="text-right">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                confirmation.paymentStatus === "VERIFIED"
                                  ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                  : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                              )}
                            >
                              {confirmation.paymentStatus === "VERIFIED" ? (
                                <>
                                  <BadgeCheck className="h-3.5 w-3.5" /> Payment Verified
                                </>
                              ) : (
                                <>
                                  <Hourglass className="h-3.5 w-3.5" /> Verification Pending
                                </>
                              )}
                            </span>
                            {confirmation.paymentStatus !== "VERIFIED" && (
                              <p className="mt-1 text-[11px] text-muted-foreground max-w-[210px] leading-tight text-right ml-auto">
                                Matching UTR with bank statement. Official receipt sent on WhatsApp shortly.
                              </p>
                            )}
                          </div>
                        </div>

                        {confirmation.amountDue > 0 && (
                          <div className="flex justify-between items-center pt-2.5 border-t border-amber-500/30 text-sm bg-amber-500/10 p-3 rounded-xl mt-2">
                            <span className="font-medium text-amber-800 dark:text-amber-200">
                              Payable at Check-in:
                            </span>
                            <span className="font-bold text-amber-900 dark:text-amber-100 text-base">
                              {formatINR(confirmation.amountDue)}
                            </span>
                          </div>
                        )}
                      </div>

                      {confirmation.specialRequests?.includes("Taxi requested:") && (
                        <div className="mt-3 flex items-start gap-2 rounded-lg bg-card p-3 border border-border/50 text-xs">
                          <Car className="h-4 w-4 text-gold-deep shrink-0 mt-0.5" />
                          <div>
                            <p className="font-semibold text-bark">
                              Taxi: {confirmation.specialRequests?.split("Taxi requested: ")[1]}
                            </p>
                            <p className="text-muted-foreground text-[11px]">
                              Paid directly to the driver · fare & driver details confirmed on WhatsApp
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-border/50 text-[11px] text-muted-foreground flex justify-between items-center">
                    <span>GSTIN: {COTTAGE.gstin}</span>
                    <span>Bengal 7 Acre, Coonoor</span>
                  </div>
                </div>

                {/* Column 2: What Happens Next */}
                <div className="flex flex-col justify-between rounded-2xl border border-border/80 bg-secondary/35 p-6 backdrop-blur-sm">
                  <div>
                    <div className="flex items-center gap-2 pb-3.5 border-b border-border/70">
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                      <h3 className="text-xs font-bold uppercase tracking-wider text-bark">
                        What Happens Next
                      </h3>
                    </div>

                    <div className="mt-4 space-y-4 text-sm text-cocoa">
                      <div className="flex items-start gap-3">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold">
                          1
                        </div>
                        <div>
                          <p className="font-semibold text-bark">Payment Verification & Receipt</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Reception matches your UPI reference with our bank account and emails your receipt.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold">
                          2
                        </div>
                        <div>
                          <p className="font-semibold text-bark">WhatsApp Concierge Within 1 Hour</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            We&apos;ll send you the exact location map pin, our caretaker&apos;s direct number, and check-in details.
                          </p>
                        </div>
                      </div>

                      {confirmation.amountDue > 0 && (
                        <div className="flex items-start gap-3">
                          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-amber-600 dark:text-amber-400 text-xs font-bold">
                            3
                          </div>
                          <div>
                            <p className="font-semibold text-bark">Balance at Check-in</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              Pay the remaining {formatINR(confirmation.amountDue)} at check-in via cash, card, or UPI.
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex items-start gap-3">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-bold">
                          {confirmation.amountDue > 0 ? "4" : "3"}
                        </div>
                        <div>
                          <p className="font-semibold text-bark">Complimentary Inclusions</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {confirmation.mode === "ROOM"
                              ? "Complimentary home-style Nilgiri breakfast arranged each morning — on the house."
                              : "Home-style breakfast, evening bonfire with music, and free separate driver room arranged."}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                          {confirmation.amountDue > 0 ? "5" : "4"}
                        </div>
                        <div>
                          <p className="font-semibold text-bark">Free Cancellation</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Plans change? Free cancellation with full refund up to 24 hours before check-in.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Immediate assistance box */}
                  <div className="mt-6 rounded-xl bg-card p-3.5 border border-border/60 text-xs">
                    <p className="font-semibold text-bark">Need immediate assistance?</p>
                    <p className="text-muted-foreground mt-0.5 text-[11px]">
                      Call Reception directly at{" "}
                      {COTTAGE.phones.map((num, idx) => (
                        <span key={num}>
                          {idx > 0 ? " / " : ""}
                          <a href={`tel:${num.replace(/\s/g, "")}`} className="underline font-semibold text-bark">
                            {num}
                          </a>
                        </span>
                      ))}{" "}
                      or message us on WhatsApp below.
                    </p>
                  </div>
                </div>

                <EPassNotice variant="card" className="lg:col-span-2" />

                {/* Bottom Action Bar */}
                <div className="lg:col-span-2 pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <a
                    href={whatsappLink(
                      `Hi VC Cottages! I just booked the ${confirmation.mode === "ROOM" ? (confirmation.roomType ?? "private room") : "entire villa"} — confirmation ${confirmation.confirmationCode} (${formatDateShort(confirmation.checkIn)} → ${formatDateShort(confirmation.checkOut)}, ${confirmation.guests} adults). Looking forward to our stay!`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#20ba59] px-6 py-3.5 text-base font-bold text-white shadow-md transition active:scale-[0.99]"
                  >
                    <MessageCircle className="h-5 w-5" /> Message Reception on WhatsApp
                  </a>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-3.5 text-sm font-semibold text-bark shadow-xs hover:bg-secondary transition active:scale-[0.99]"
                    title="Print or save PDF receipt"
                  >
                    <Printer className="h-4 w-4 text-muted-foreground" /> Print / Save Voucher
                  </button>

                  <button
                    type="button"
                    onClick={() => { setView("home"); }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 py-3.5 text-sm font-semibold text-bark shadow-xs hover:bg-secondary transition active:scale-[0.99]"
                  >
                    Back to Home
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* ── Price breakdown sidebar ── */}
        <aside className={cn("w-full max-w-full min-w-0 lg:sticky lg:top-24 lg:self-start", step === 4 && "hidden")}>
          <div className="rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-sm w-full max-w-full min-w-0">
            <div className="flex items-center gap-4">
              {reviewStats && reviewStats.total > 0 ? (
                <span className="text-sm">
                  <Stars rating={reviewStats.average} className="mr-1.5 inline-flex [&_svg]:h-3.5 [&_svg]:w-3.5" />
                  <strong>{reviewStats.average.toFixed(1)}</strong>
                  <span className="text-muted-foreground">
                    {" "}
                    · {reviewStats.total} {reviewStats.total === 1 ? "review" : "reviews"}
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <ShieldCheck className="h-3.5 w-3.5" /> Direct Booking · Best Rate Guaranteed
                </span>
              )}
            </div>
            <div className="mt-3 rounded-xl bg-sand/60 p-4 text-sm">
              <p className="font-display text-base font-semibold text-bark">{currentProperty.name}</p>
              <p className="text-xs text-muted-foreground">{currentProperty.location}</p>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                <span className="text-cocoa">
                  {mode === "room"
                    ? `${Math.max(1, selectedRoomCount)} Private bedroom${selectedRoomCount !== 1 ? "s" : ""}`
                    : "Entire villa"}
                </span>
                <span className="font-medium text-bark">{draft.guests} adult{draft.guests > 1 ? "s" : ""}</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-cocoa">
                  {draft.checkIn ? formatDateShort(draft.checkIn) : "—"}
                  {" → "}
                  {draft.checkOut ? formatDateShort(draft.checkOut) : "—"}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                <span>Check-in {currentProperty.checkInWindow}</span>
                <span>Check-out {currentProperty.checkOutTime}</span>
              </div>
            </div>

            {quote ? (
              <div className="mt-4 space-y-2.5 text-sm">
                {quote.seasonalRulesApplied && quote.seasonalRulesApplied.length > 0 && (
                  <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 px-2.5 py-1.5 text-xs text-amber-500 font-semibold flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>Special Period: {quote.seasonalRulesApplied.join(", ")}</span>
                  </div>
                )}
                {quote.hasWeekendRates && (
                  <div className="rounded-lg bg-purple-500/10 border border-purple-500/20 px-2.5 py-1 text-[11px] text-purple-400 font-medium flex items-center gap-1.5">
                    <span>Includes weekend rate adjustment</span>
                  </div>
                )}
                {quote.roomBreakdown && quote.roomBreakdown.length > 0 ? (
                  <div className="space-y-1.5">
                    {quote.roomBreakdown.map((rb) => (
                      <div key={rb.roomTypeId} className="flex justify-between text-cocoa">
                        <span>
                          {rb.quantity > 1 ? `${rb.quantity} × ` : ""}
                          {rb.label}
                          <span className="block text-[11px] text-muted-foreground">
                            {formatINR(rb.nightRate)}/room × {rb.quantity} × {quote.nights}n
                          </span>
                        </span>
                        <span>{formatINR(rb.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex justify-between text-cocoa">
                    <span>
                      {formatINR(quote.nightRate)} × {quote.nights} night{quote.nights > 1 ? "s" : ""}
                      <span className="block text-xs text-muted-foreground">
                        {mode === "room"
                          ? formatRoomsListText(activeRoomSelections, currentProperty.id)
                          : `all ${currentProperty.bedrooms} bedrooms · breakfast, bonfire & driver room included`}
                      </span>
                    </span>
                    <span>{formatINR(quote.baseAmount)}</span>
                  </div>
                )}
                {quote.extraGuestFee > 0 && (
                  <div className="flex justify-between text-cocoa">
                    <span>
                      {mode === "room"
                        ? `Extra bed (${quote.extraGuests} × ${quote.nights}n)`
                        : `Extra adults beyond ${includedVillaGuests} (${quote.extraGuests} × ${formatINR(extraGuestFeePerNight)} × ${quote.nights}n)`}
                    </span>
                    <span>{formatINR(quote.extraGuestFee)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-bark">
                  <span>Total</span>
                  <span>{formatINR(quote.totalAmount)}</span>
                </div>
                {step >= 3 ? (
                  <>
                    <div className="flex justify-between font-semibold text-cocoa">
                      <span>Pay via UPI now</span>
                      <span>{formatINR(payPlan === "ADVANCE" ? quote.advanceAmount : quote.totalAmount)}</span>
                    </div>
                    {payPlan === "ADVANCE" && (
                      <div className="flex justify-between text-cocoa">
                        <span>Due at check-in</span>
                        <span>{formatINR(quote.dueAtStay)}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    At the payment step you scan our UPI QR (or tap to pay) for the full amount or the 25% advance — balance at check-in.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Complimentary breakfast included. All prices final — no extra taxes.
                </p>
                <p className="flex items-center gap-1.5 pt-1 text-xs text-pine">
                  <ShieldCheck className="h-3.5 w-3.5" /> Best rate guaranteed — direct booking
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Pick your dates to see the full price breakdown.
              </p>
            )}
            <EPassNotice variant="inline" className="mt-4" />
          </div>
        </aside>
      </div>

      {/* ── Tap to Pay UPI App Chooser Modal ── */}
      {quote && (
        <TapToPayModal
          open={showTapToPay}
          onClose={() => setShowTapToPay(false)}
          amount={payAmount}
          paymentPlan={payPlan}
          note={upiNote}
          qrDataUrl={qrDataUrl}
          onProceedToUtr={() => {
            setShowTapToPay(false);
            setTimeout(() => {
              const input = document.getElementById("upi-ref");
              input?.focus();
              input?.scrollIntoView({ behavior: "smooth", block: "center" });
            }, 150);
          }}
        />
      )}

      {/* ── Taxi & transfers popup — opened by "Continue to payment" on Step 2 ──
          Portalled to <body> so position:fixed isn't trapped by the anim-fade-up
          transform on this view's root (a transformed ancestor would otherwise
          become the containing block and push the dialog off-viewport). */}
      {taxiPopup !== "closed" &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
            onClick={() => setTaxiPopup("closed")}
            role="presentation"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Taxi and transfers"
              className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setTaxiPopup("closed")}
                aria-label="Close"
                className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-muted-foreground transition hover:bg-sand hover:text-bark"
              >
                <X className="h-5 w-5" />
              </button>

              {taxiPopup === "ask" ? (
                <div className="text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold-deep">
                    <Car className="h-6 w-6" />
                  </span>
                  <h3 className="mt-3 font-display text-xl font-semibold text-bark">
                    Need a taxi or transfer?
                  </h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                    Reception arranges station &amp; bus-stand pickups, Coimbatore airport
                    transfers, sightseeing trips and full-day taxis — fares are paid directly to
                    the driver, never online.
                  </p>
                  <div className="mt-5 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setTaxiPopup("choose")}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark"
                    >
                      <Car className="h-4 w-4" /> Yes — show taxi options
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTaxis([]);
                        setTaxiPopup("closed");
                        setStep(3);
                      }}
                      className="inline-flex w-full items-center justify-center rounded-xl border border-border py-3 text-base font-semibold text-bark transition hover:bg-sand"
                    >
                      No thanks — take me to payment
                    </button>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    You can also arrange taxis later on WhatsApp — nothing is charged online.
                  </p>
                </div>
              ) : (
                <div>
                  <h3 className="font-display text-xl font-semibold text-bark">
                    Pick your taxi &amp; transfers
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Tick what you need — Reception confirms each fare on WhatsApp before the trip.
                  </p>
                  <div className="mt-4 space-y-2">
                    {TAXI_SERVICES.map((t) => {
                      const checked = taxis.includes(t.id);
                      return (
                        <label
                          key={t.id}
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition",
                            checked ? "border-ember bg-ember-soft/40" : "border-border bg-card hover:border-gold/50"
                          )}
                        >
                          <Checkbox
                            checked={checked}
                            onCheckedChange={(v) =>
                              setTaxis((prev) =>
                                v ? [...prev, t.id] : prev.filter((x) => x !== t.id)
                              )
                            }
                            className="mt-0.5"
                            aria-label={t.label}
                          />
                          <span>
                            <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-bark">
                              {t.label}
                              <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-deep">
                                {t.rate}
                              </span>
                            </span>
                            <span className="mt-0.5 block text-xs text-muted-foreground">{t.detail}</span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    Fares are paid directly to the driver (cash / UPI) at the property — never
                    added to your online payment.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTaxiPopup("closed");
                      setStep(3);
                    }}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark"
                  >
                    Continue to payment <ArrowRight className="h-4 w-4" />
                    {taxis.length > 0 && (
                      <span className="text-sm font-normal opacity-90">· {taxis.length} selected</span>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
