"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  getProperty,
  formatINR,
  addDays,
  todayIST,
  normalizeRoomSelections,
  serializeRoomSelectionsParam,
  totalSelectedRooms,
  type PropertyId,
  type BookingMode,
  type RoomSelectionItem,
} from "@/lib/cottage";
import { useStore } from "@/lib/store";
import { getDynamicRoomRate, getDynamicVillaIncludedGuests } from "@/lib/pricingEngine";
import {
  Calendar as CalendarIcon,
  User,
  Phone,
  Mail,
  Home,
  Bed,
  CreditCard,
  CheckCircle2,
  Loader2,
  Sparkles,
  Percent,
  PlusCircle,
  Hash,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { AdminBooking } from "@/types/admin";

export interface NewBookingPrefill {
  propertyId?: PropertyId;
  checkIn?: string;
  checkOut?: string;
  guestName?: string;
  guestPhone?: string;
  guestEmail?: string;
  specialRequests?: string;
  source?: string;
}

interface NewBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBookingCreated?: (booking: AdminBooking) => void;
  hostHeaders: () => HeadersInit;
  defaultPropertyId?: PropertyId;
  prefill?: NewBookingPrefill | null;
}

const OTA_SOURCES = new Set(["AIRBNB", "BOOKING_COM", "AGODA", "MAKEMYTRIP", "VRBO"]);

export function NewBookingModal({
  open,
  onOpenChange,
  onBookingCreated,
  hostHeaders,
  defaultPropertyId = "ooty-royal-misty",
  prefill,
}: NewBookingModalProps) {
  const { toast } = useToast();
  const { pricingConfig } = useStore();

  const todayStr = useMemo(() => todayIST(), []);
  const tomorrowStr = useMemo(() => addDays(todayStr, 1), [todayStr]);

  const [propertyId, setPropertyId] = useState<PropertyId>(defaultPropertyId);
  const [mode, setMode] = useState<BookingMode>("villa");
  const [roomSelections, setRoomSelections] = useState<RoomSelectionItem[]>(() => {
    const first = getProperty(defaultPropertyId).roomTypes[0];
    return first ? [{ roomTypeId: first.id, quantity: 1 }] : [];
  });
  const [checkIn, setCheckIn] = useState<string>(todayStr);
  const [checkOut, setCheckOut] = useState<string>(tomorrowStr);
  const [guests, setGuests] = useState<number>(() =>
    getDynamicVillaIncludedGuests(defaultPropertyId, pricingConfig)
  );

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  const [source, setSource] = useState<string>("WALK_IN");
  const [externalBookingId, setExternalBookingId] = useState("");
  const [channelCommission, setChannelCommission] = useState("");
  const [paymentPlan, setPaymentPlan] = useState<"FULL" | "ADVANCE">("FULL");
  const [paymentStatus, setPaymentStatus] = useState<"VERIFIED" | "PENDING">("VERIFIED");
  const [paymentModeNote, setPaymentModeNote] = useState("Cash on arrival");

  const [overridePrice, setOverridePrice] = useState(false);
  const [customTotal, setCustomTotal] = useState<string>("");
  const [customPaid, setCustomPaid] = useState<string>("");

  const [sendEmail, setSendEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteData, setQuoteData] = useState<{
    baseAmount: number;
    extraGuestFee: number;
    totalAmount: number;
    advanceAmount: number;
    nights: number;
  } | null>(null);

  // Sync defaults & prefill whenever modal opens
  useEffect(() => {
    if (!open) return;
    const nextProp = prefill?.propertyId ?? defaultPropertyId;
    setPropertyId(nextProp);
    setCheckIn(prefill?.checkIn || todayStr);
    setCheckOut(prefill?.checkOut || (prefill?.checkIn ? addDays(prefill.checkIn, 1) : tomorrowStr));
    if (prefill?.guestName !== undefined) setGuestName(prefill.guestName);
    if (prefill?.guestPhone !== undefined) setGuestPhone(prefill.guestPhone === "not provided" ? "" : prefill.guestPhone);
    if (prefill?.guestEmail !== undefined) setGuestEmail(prefill.guestEmail);
    if (prefill?.specialRequests !== undefined) setSpecialRequests(prefill.specialRequests);
    if (prefill?.source !== undefined) setSource(prefill.source);
    setGuests(
      mode === "villa" ? getDynamicVillaIncludedGuests(nextProp, pricingConfig) : 2
    );
  }, [open, defaultPropertyId, prefill, todayStr, tomorrowStr]);

  const property = useMemo(() => getProperty(propertyId), [propertyId]);

  useEffect(() => {
    if (mode === "room") {
      const normalized = normalizeRoomSelections(roomSelections, propertyId);
      if (normalized.length === 0 && property.roomTypes[0]) {
        setRoomSelections([{ roomTypeId: property.roomTypes[0].id, quantity: 1 }]);
      }
    }
  }, [mode, propertyId, property.roomTypes, roomSelections]);

  const totalRoomsSelected = useMemo(
    () => (mode === "room" ? Math.max(1, totalSelectedRooms(roomSelections)) : property.bedrooms),
    [mode, roomSelections, property.bedrooms]
  );

  useEffect(() => {
    if (!open || !checkIn || !checkOut || checkIn >= checkOut) {
      setQuoteData(null);
      return;
    }

    let isMounted = true;
    setQuoteLoading(true);

    const query = new URLSearchParams({
      propertyId,
      checkIn,
      checkOut,
      guests: String(guests),
      mode,
    });
    if (mode === "room") {
      const serialized = serializeRoomSelectionsParam(roomSelections, propertyId);
      if (serialized) query.set("rooms", serialized);
      if (roomSelections[0]?.roomTypeId) query.set("roomTypeId", roomSelections[0].roomTypeId);
    }

    fetch(`/api/pricing?${query.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!isMounted) return;
        if (data && data.totalAmount) {
          setQuoteData({
            baseAmount: data.baseAmount,
            extraGuestFee: data.extraGuestFee || 0,
            totalAmount: data.totalAmount,
            advanceAmount: data.advanceAmount || Math.round(data.totalAmount * 0.25),
            nights: data.nights || 1,
          });
          if (!overridePrice) {
            setCustomTotal(String(data.totalAmount));
            setCustomPaid(paymentPlan === "ADVANCE" ? String(data.advanceAmount) : String(data.totalAmount));
          }
        } else {
          setQuoteData(null);
        }
      })
      .catch(() => { })
      .finally(() => {
        if (isMounted) setQuoteLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [open, propertyId, checkIn, checkOut, guests, mode, roomSelections, overridePrice, paymentPlan]);

  const effectiveTotal = overridePrice
    ? Number(customTotal) || 0
    : quoteData?.totalAmount || 0;

  const effectivePaid = overridePrice
    ? Number(customPaid) || 0
    : paymentPlan === "ADVANCE"
      ? quoteData?.advanceAmount || 0
      : effectiveTotal;

  const effectiveDue = Math.max(0, effectiveTotal - effectivePaid);
  const isOtaSource = OTA_SOURCES.has(source);

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();

    if (!guestName.trim() || guestName.trim().length < 2) {
      toast({ title: "Guest name is required (min 2 characters)", variant: "destructive" });
      return;
    }
    if (!guestPhone.trim() || guestPhone.replace(/[^\d]/g, "").length < 8) {
      toast({ title: "Valid guest phone number is required", variant: "destructive" });
      return;
    }
    if (!checkIn || !checkOut || checkIn >= checkOut) {
      toast({ title: "Check-out date must be after check-in", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        propertyId,
        mode,
        checkIn,
        checkOut,
        guests: Number(guests),
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        guestEmail: guestEmail.trim() || undefined,
        specialRequests: specialRequests.trim() || undefined,
        internalNotes: internalNotes.trim() || undefined,
        paymentPlan,
        paymentStatus,
        source,
        externalBookingId: isOtaSource && externalBookingId.trim() ? externalBookingId.trim() : undefined,
        channelCommission: isOtaSource && channelCommission ? Number(channelCommission) || 0 : undefined,
        skipEmail: !sendEmail || !guestEmail.trim(),
        upiRef: paymentModeNote.trim() || "HOST-DESK",
      };

      if (mode === "room") {
        const normalized = normalizeRoomSelections(roomSelections, propertyId);
        payload.roomSelections = normalized;
        payload.roomTypeId = normalized[0]?.roomTypeId;
      }

      if (overridePrice) {
        payload.customTotalAmount = effectiveTotal;
        payload.amountPaid = effectivePaid;
        payload.customBaseAmount = effectiveTotal;
        payload.customExtraFee = 0;
      } else {
        payload.amountPaid = effectivePaid;
      }

      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Reservation failed",
          description: data.error || "Could not create booking.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Reservation Created",
        description: `Code: ${data.booking?.confirmationCode || "Confirmed"} · ${guestName} (${property.shortName})`,
      });

      if (onBookingCreated && data.booking) {
        onBookingCreated(data.booking);
      }

      onOpenChange(false);
      setGuestName("");
      setGuestPhone("");
      setGuestEmail("");
      setSpecialRequests("");
      setInternalNotes("");
      setExternalBookingId("");
      setChannelCommission("");
      setOverridePrice(false);
    } catch (err: unknown) {
      toast({
        title: "Network error",
        description: (err as Error)?.message || "Failed to submit booking.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto p-0 sm:rounded-2xl border-border bg-card text-foreground shadow-2xl">
        <DialogHeader className="p-6 pb-4 border-b border-border bg-sand/30">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ember text-primary-foreground shadow-xs">
                <PlusCircle className="h-5 w-5" />
              </div>
              <div>
                <DialogTitle className="font-display text-xl font-bold text-foreground">
                  New Direct / Manual Reservation
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Host desk entry · Instantly reserves inventory and updates iCal feeds
                </DialogDescription>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" /> Desk Entry
            </span>
          </div>
        </DialogHeader>

        <form onSubmit={handleCreateBooking} className="p-6 space-y-6">
          {/* 1. Property & Accommodation */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Home className="h-3.5 w-3.5 text-ember" /> 1. Property &amp; Accommodation
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setPropertyId("ooty-royal-misty");
                  if (mode === "villa") {
                    setGuests(getDynamicVillaIncludedGuests("ooty-royal-misty", pricingConfig));
                  }
                }}
                className={cn(
                  "text-left rounded-xl border p-3.5 transition flex items-center gap-3",
                  propertyId === "ooty-royal-misty"
                    ? "border-ember bg-ember/5 ring-1 ring-ember"
                    : "border-border bg-card hover:bg-sand/30"
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shrink-0">
                  <Home className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">VC Royal Misty Retreat</p>
                  <p className="text-[11px] text-muted-foreground">5 Bedrooms · Coonoor</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPropertyId("vc-royal-blossom");
                  if (mode === "villa") {
                    setGuests(getDynamicVillaIncludedGuests("vc-royal-blossom", pricingConfig));
                  }
                }}
                className={cn(
                  "text-left rounded-xl border p-3.5 transition flex items-center gap-3",
                  propertyId === "vc-royal-blossom"
                    ? "border-ember bg-ember/5 ring-1 ring-ember"
                    : "border-border bg-card hover:bg-sand/30"
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300 shrink-0">
                  <Home className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">VC Royal Blossom Villa</p>
                  <p className="text-[11px] text-muted-foreground">4 Bedrooms · Coonoor</p>
                </div>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold text-muted-foreground">Stay Mode</Label>
                <div className="grid grid-cols-2 gap-2 mt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMode("villa");
                      setGuests(getDynamicVillaIncludedGuests(propertyId, pricingConfig));
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition",
                      mode === "villa"
                        ? "border-ember bg-ember text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-sand"
                    )}
                  >
                    <Home className="h-3.5 w-3.5" /> Entire Villa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("room");
                      const count = Math.max(1, totalSelectedRooms(roomSelections));
                      setGuests(2 * count);
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition",
                      mode === "room"
                        ? "border-ember bg-ember text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-sand"
                    )}
                  >
                    <Bed className="h-3.5 w-3.5" /> Private Rooms
                  </button>
                </div>
              </div>

              {mode === "room" && (
                <div>
                  <Label className="text-xs font-semibold text-muted-foreground">
                    Select Rooms ({totalRoomsSelected} selected)
                  </Label>
                  <div className="mt-1.5 space-y-1.5">
                    {property.roomTypes.map((rt) => {
                      const qty = roomSelections.find((s) => s.roomTypeId === rt.id)?.quantity ?? 0;
                      const updateQty = (delta: number) => {
                        const map = new Map(roomSelections.map((s) => [s.roomTypeId, s.quantity]));
                        const nextQty = Math.max(0, Math.min(rt.count, qty + delta));
                        if (nextQty === 0) map.delete(rt.id);
                        else map.set(rt.id, nextQty);
                        const nextSels = normalizeRoomSelections(
                          Array.from(map.entries()).map(([id, quantity]) => ({ roomTypeId: id, quantity })),
                          propertyId
                        );
                        if (totalSelectedRooms(nextSels) < 1) return;
                        setRoomSelections(nextSels);
                        const nextCount = totalSelectedRooms(nextSels);
                        const maxG = (pricingConfig[propertyId]?.roomMaxGuests ?? property.pricing.roomMaxGuests) * nextCount;
                        if (guests > maxG) setGuests(maxG);
                      };
                      return (
                        <div
                          key={rt.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-input bg-background px-3 py-1.5 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-foreground truncate">{rt.label}</p>
                            <p className="text-[10px] text-muted-foreground">
                              {formatINR(getDynamicRoomRate(propertyId, rt.id, pricingConfig))}/night · {rt.count} max
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateQty(-1)}
                              disabled={qty <= 0 || totalRoomsSelected <= 1}
                              className="h-6 w-6 rounded border border-border font-bold hover:bg-sand disabled:opacity-30"
                            >
                              −
                            </button>
                            <span className="w-4 text-center font-bold tabular-nums">{qty}</span>
                            <button
                              type="button"
                              onClick={() => updateQty(1)}
                              disabled={qty >= rt.count}
                              className="h-6 w-6 rounded border border-border font-bold hover:bg-sand disabled:opacity-30"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. Dates & Occupancy */}
          <div className="space-y-4 pt-2 border-t border-border">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5 text-ember" /> 2. Dates &amp; Occupancy
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="checkin-date" className="text-xs font-semibold text-muted-foreground">
                  Check-In Date
                </Label>
                <Input
                  id="checkin-date"
                  type="date"
                  value={checkIn}
                  onChange={(e) => {
                    const v = e.target.value;
                    setCheckIn(v);
                    if (v >= checkOut) setCheckOut(addDays(v, 1));
                  }}
                  className="mt-1.5 text-xs font-medium"
                  required
                />
              </div>

              <div>
                <Label htmlFor="checkout-date" className="text-xs font-semibold text-muted-foreground">
                  Check-Out Date
                </Label>
                <Input
                  id="checkout-date"
                  type="date"
                  value={checkOut}
                  min={addDays(checkIn, 1)}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="mt-1.5 text-xs font-medium"
                  required
                />
              </div>

              <div>
                <Label htmlFor="guests-count" className="text-xs font-semibold text-muted-foreground">
                  Total Adults
                </Label>
                <Input
                  id="guests-count"
                  type="number"
                  min={1}
                  max={
                    mode === "villa"
                      ? pricingConfig[propertyId]?.villaMaxGuests ?? property.maxGuests
                      : (pricingConfig[propertyId]?.roomMaxGuests ?? property.pricing.roomMaxGuests) * totalRoomsSelected
                  }
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value) || 1)}
                  className="mt-1.5 text-xs font-medium"
                  required
                />
              </div>
            </div>
          </div>

          {/* 3. Guest Information */}
          <div className="space-y-4 pt-2 border-t border-border">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-ember" /> 3. Guest Information
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="guest-name" className="text-xs font-semibold text-muted-foreground">
                  Full Name *
                </Label>
                <div className="relative mt-1.5">
                  <User className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="guest-name"
                    placeholder="e.g. Ramesh Kumar"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="pl-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="guest-phone" className="text-xs font-semibold text-muted-foreground">
                  WhatsApp / Phone *
                </Label>
                <div className="relative mt-1.5">
                  <Phone className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="guest-phone"
                    placeholder="+91 98765 43210"
                    value={guestPhone}
                    onChange={(e) => setGuestPhone(e.target.value)}
                    className="pl-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="guest-email" className="text-xs font-semibold text-muted-foreground">
                  Email Address (Optional)
                </Label>
                <div className="relative mt-1.5">
                  <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="guest-email"
                    type="email"
                    placeholder="guest@example.com"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="pl-9 text-xs"
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="booking-source" className="text-xs font-semibold text-muted-foreground">
                  Booking Source
                </Label>
                <select
                  id="booking-source"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="mt-1.5 w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium shadow-2xs"
                >
                  <option value="WALK_IN">Walk-In (Front Desk)</option>
                  <option value="PHONE">Direct Phone Call</option>
                  <option value="WHATSAPP">WhatsApp Direct</option>
                  <option value="DIRECT">Direct Website</option>
                  <option value="AIRBNB">Airbnb (Manual Entry)</option>
                  <option value="BOOKING_COM">Booking.com (Manual Entry)</option>
                  <option value="AGODA">Agoda (Manual Entry)</option>
                  <option value="MAKEMYTRIP">MakeMyTrip / Goibibo</option>
                  <option value="VRBO">Vrbo / Expedia</option>
                  <option value="OFFLINE">Corporate / Travel Agent</option>
                </select>
              </div>
            </div>

            {isOtaSource && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
                <div>
                  <Label htmlFor="ext-booking-id" className="text-xs font-semibold text-muted-foreground">
                    OTA Reservation ID
                  </Label>
                  <div className="relative mt-1">
                    <Hash className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      id="ext-booking-id"
                      placeholder="e.g. HM89A7X2 or 4521899012"
                      value={externalBookingId}
                      onChange={(e) => setExternalBookingId(e.target.value)}
                      className="pl-8 h-8 text-xs font-mono"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="ota-comm" className="text-xs font-semibold text-muted-foreground">
                    OTA Commission (₹)
                  </Label>
                  <Input
                    id="ota-comm"
                    type="number"
                    min={0}
                    placeholder="e.g. 2400"
                    value={channelCommission}
                    onChange={(e) => setChannelCommission(e.target.value)}
                    className="mt-1 h-8 text-xs font-mono"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="special-requests" className="text-xs font-semibold text-muted-foreground">
                  Guest Requests (Visible on Voucher)
                </Label>
                <Textarea
                  id="special-requests"
                  rows={2}
                  placeholder="e.g. Early check-in, veg breakfast, bonfire"
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  className="mt-1.5 text-xs"
                />
              </div>
              <div>
                <Label htmlFor="internal-notes" className="text-xs font-semibold text-muted-foreground">
                  Internal Host Notes (Staff Only)
                </Label>
                <Textarea
                  id="internal-notes"
                  rows={2}
                  placeholder="e.g. Driver room allocated, negotiated rate"
                  value={internalNotes}
                  onChange={(e) => setInternalNotes(e.target.value)}
                  className="mt-1.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* 4. Billing & Payment */}
          <div className="space-y-4 pt-2 border-t border-border">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <CreditCard className="h-3.5 w-3.5 text-ember" /> 4. Billing &amp; Payment Status
              </h4>

              <button
                type="button"
                onClick={() => setOverridePrice(!overridePrice)}
                className="text-xs font-semibold text-ember hover:underline flex items-center gap-1"
              >
                <Percent className="h-3.5 w-3.5" />
                {overridePrice ? "Use Standard Auto-Pricing" : "Custom Host Price Override"}
              </button>
            </div>

            <div className="rounded-xl border border-border bg-sand/30 p-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                <div>
                  <span className="text-[11px] text-muted-foreground block">Stay Duration</span>
                  <span className="text-sm font-bold text-foreground">
                    {quoteData?.nights || 1} Night{(quoteData?.nights || 1) !== 1 ? "s" : ""}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] text-muted-foreground block">Total Amount</span>
                  {overridePrice ? (
                    <Input
                      type="number"
                      value={customTotal}
                      onChange={(e) => setCustomTotal(e.target.value)}
                      className="h-8 text-xs font-bold w-28 mt-0.5"
                    />
                  ) : (
                    <span className="text-sm font-bold text-foreground">
                      {quoteLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin inline" />
                      ) : (
                        formatINR(effectiveTotal)
                      )}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-[11px] text-muted-foreground block">Amount Collected</span>
                  {overridePrice ? (
                    <Input
                      type="number"
                      value={customPaid}
                      onChange={(e) => setCustomPaid(e.target.value)}
                      className="h-8 text-xs font-bold w-28 mt-0.5"
                    />
                  ) : (
                    <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {formatINR(effectivePaid)}
                    </span>
                  )}
                </div>

                <div>
                  <span className="text-[11px] text-muted-foreground block">Balance Due</span>
                  <span className={cn("text-sm font-bold", effectiveDue > 0 ? "text-amber-700 dark:text-amber-300" : "text-emerald-600 dark:text-emerald-400")}>
                    {formatINR(effectiveDue)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="payment-plan" className="text-xs font-semibold text-muted-foreground">
                  Payment Agreement
                </Label>
                <select
                  id="payment-plan"
                  value={paymentPlan}
                  onChange={(e) => setPaymentPlan(e.target.value as "FULL" | "ADVANCE")}
                  className="mt-1.5 w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium shadow-2xs"
                >
                  <option value="FULL">Paid in Full (100%)</option>
                  <option value="ADVANCE">Advance Deposit (Balance at Check-in)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="payment-status" className="text-xs font-semibold text-muted-foreground">
                  Verification Status
                </Label>
                <select
                  id="payment-status"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as "VERIFIED" | "PENDING")}
                  className="mt-1.5 w-full h-9 rounded-lg border border-input bg-background px-3 text-xs font-medium shadow-2xs"
                >
                  <option value="VERIFIED">Verified (Received in Bank / Cash)</option>
                  <option value="PENDING">Pending Check (Collect Later)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="payment-note" className="text-xs font-semibold text-muted-foreground">
                  Payment Method / UTR Note
                </Label>
                <Input
                  id="payment-note"
                  placeholder="Cash / GPay / UTR number"
                  value={paymentModeNote}
                  onChange={(e) => setPaymentModeNote(e.target.value)}
                  className="mt-1.5 h-9 text-xs"
                />
              </div>
            </div>

            {guestEmail.trim() && (
              <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="rounded border-border text-ember focus:ring-ember h-4 w-4"
                />
                <span>
                  Send booking confirmation email to <strong className="font-mono text-foreground">{guestEmail}</strong>
                </span>
              </label>
            )}
          </div>

          <DialogFooter className="p-4 sm:p-0 pt-4 border-t border-border gap-2 sm:justify-end flex flex-row items-center justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-sand/40 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 px-5 py-2.5 text-xs font-bold text-white shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              <span>{submitting ? "Confirming Stay…" : "Confirm Reservation"}</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
