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
  toISODate,
  todayIST,
  type PropertyId,
  type BookingMode,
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
  FileText,
  Percent,
  PlusCircle,
  Clock,
  Send,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { AdminBooking } from "@/types/admin";

interface NewBookingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBookingCreated?: (booking: AdminBooking) => void;
  hostHeaders: () => HeadersInit;
  defaultPropertyId?: PropertyId;
  defaultCheckIn?: string;
  defaultCheckOut?: string;
}

export function NewBookingModal({
  open,
  onOpenChange,
  onBookingCreated,
  hostHeaders,
  defaultPropertyId = "ooty-royal-misty",
  defaultCheckIn,
  defaultCheckOut,
}: NewBookingModalProps) {
  const { toast } = useToast();
  const { pricingConfig } = useStore();

  const todayStr = useMemo(() => todayIST(), []);
  const tomorrowStr = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return toISODate(d);
  }, []);

  const [propertyId, setPropertyId] = useState<PropertyId>(defaultPropertyId);
  const [mode, setMode] = useState<BookingMode>("villa");
  const [roomTypeId, setRoomTypeId] = useState<string>("");
  const [checkIn, setCheckIn] = useState<string>(defaultCheckIn || todayStr);
  const [checkOut, setCheckOut] = useState<string>(defaultCheckOut || tomorrowStr);
  const [guests, setGuests] = useState<number>(() =>
    getDynamicVillaIncludedGuests(defaultPropertyId, pricingConfig)
  );

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");

  const [source, setSource] = useState<string>("WALK_IN");
  const [paymentPlan, setPaymentPlan] = useState<"FULL" | "ADVANCE">("FULL");
  const [paymentStatus, setPaymentStatus] = useState<"VERIFIED" | "PENDING">("VERIFIED");
  const [paymentModeNote, setPaymentModeNote] = useState("Cash on arrival");

  // Custom host price override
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

  const property = useMemo(() => getProperty(propertyId), [propertyId]);

  // Set initial room type when switching to room mode or property
  useEffect(() => {
    if (mode === "room") {
      const roomTypes = property.roomTypes;
      if (roomTypes && roomTypes.length > 0 && !roomTypes.some((r) => r.id === roomTypeId)) {
        setRoomTypeId(roomTypes[0].id);
      }
    }
  }, [mode, property, roomTypeId]);

  // Fetch or calculate authoritative price quote whenever dates/mode/guests change
  useEffect(() => {
    if (!checkIn || !checkOut || checkIn >= checkOut) {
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
    if (mode === "room" && roomTypeId) {
      query.set("roomTypeId", roomTypeId);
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
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setQuoteLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [propertyId, checkIn, checkOut, guests, mode, roomTypeId, overridePrice, paymentPlan]);

  const effectiveTotal = overridePrice
    ? Number(customTotal) || 0
    : quoteData?.totalAmount || 0;

  const effectivePaid = overridePrice
    ? Number(customPaid) || 0
    : paymentPlan === "ADVANCE"
    ? quoteData?.advanceAmount || 0
    : effectiveTotal;

  const effectiveDue = Math.max(0, effectiveTotal - effectivePaid);

  async function handleCreateBooking(e: React.FormEvent) {
    e.preventDefault();

    if (!guestName.trim()) {
      toast({ title: "Guest name is required", variant: "destructive" });
      return;
    }
    if (!guestPhone.trim() || guestPhone.replace(/[^\d]/g, "").length < 8) {
      toast({ title: "Valid guest phone number is required", variant: "destructive" });
      return;
    }
    if (checkIn >= checkOut) {
      toast({ title: "Check-out date must be after check-in", variant: "destructive" });
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, any> = {
        propertyId,
        mode,
        checkIn,
        checkOut,
        guests: Number(guests),
        guestName: guestName.trim(),
        guestPhone: guestPhone.trim(),
        guestEmail: guestEmail.trim() || undefined,
        specialRequests: specialRequests.trim() || undefined,
        paymentPlan,
        paymentStatus,
        source,
        skipEmail: !sendEmail || !guestEmail.trim(),
        upiRef: paymentModeNote.trim() || "HOST-DESK",
      };

      if (mode === "room") {
        payload.roomTypeId = roomTypeId;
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
        title: "Reservation Created Successfully!",
        description: `Code: ${data.booking?.confirmationCode || "Confirmed"} · ${guestName} (${property.shortName})`,
      });

      if (onBookingCreated && data.booking) {
        onBookingCreated(data.booking);
      }

      onOpenChange(false);
      // Reset form
      setGuestName("");
      setGuestPhone("");
      setGuestEmail("");
      setSpecialRequests("");
      setOverridePrice(false);
    } catch (err: any) {
      toast({
        title: "Network error",
        description: err?.message || "Failed to submit booking.",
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
                <DialogTitle className="font-display text-xl font-bold text-bark">
                  New Direct / Walk-In Reservation
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Host desk booking · Instantly holds dates and syncs across calendars
                </DialogDescription>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-3.5 w-3.5" /> Direct Host Entry
            </span>
          </div>
        </DialogHeader>

        <form onSubmit={handleCreateBooking} className="p-6 space-y-6">
          {/* Section 1: Property & Stay Mode */}
          <div className="space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Home className="h-3.5 w-3.5 text-ember" /> 1. Property &amp; Accommodation
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Property Choice */}
              <div
                onClick={() => {
                  setPropertyId("ooty-royal-misty");
                  if (mode === "villa") {
                    setGuests(getDynamicVillaIncludedGuests("ooty-royal-misty", pricingConfig));
                  }
                }}
                className={cn(
                  "cursor-pointer rounded-xl border p-3.5 transition flex items-center gap-3",
                  propertyId === "ooty-royal-misty"
                    ? "border-ember bg-ember/5 ring-1 ring-ember"
                    : "border-border bg-card hover:bg-sand/30"
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 shrink-0">
                  <Home className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-bark">VC Royal Misty</p>
                  <p className="text-[11px] text-muted-foreground">3 BHK Retreat · Coonoor</p>
                </div>
              </div>

              <div
                onClick={() => {
                  setPropertyId("vc-royal-blossom");
                  if (mode === "villa") {
                    setGuests(getDynamicVillaIncludedGuests("vc-royal-blossom", pricingConfig));
                  }
                }}
                className={cn(
                  "cursor-pointer rounded-xl border p-3.5 transition flex items-center gap-3",
                  propertyId === "vc-royal-blossom"
                    ? "border-ember bg-ember/5 ring-1 ring-ember"
                    : "border-border bg-card hover:bg-sand/30"
                )}
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-500/10 text-rose-700 dark:text-rose-300 shrink-0">
                  <Home className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-bark">VC Royal Blossom</p>
                  <p className="text-[11px] text-muted-foreground">3 BHK Luxury Villa · Coonoor</p>
                </div>
              </div>
            </div>

            {/* Mode & Room Type */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs font-semibold text-cocoa">Stay Mode</Label>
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
                        : "border-border bg-background text-cocoa hover:bg-sand"
                    )}
                  >
                    <Home className="h-3.5 w-3.5" /> Entire Villa
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("room");
                      setGuests(2);
                    }}
                    className={cn(
                      "flex items-center justify-center gap-1.5 rounded-lg border py-2 text-xs font-semibold transition",
                      mode === "room"
                        ? "border-ember bg-ember text-primary-foreground"
                        : "border-border bg-background text-cocoa hover:bg-sand"
                    )}
                  >
                    <Bed className="h-3.5 w-3.5" /> Bedroom Only
                  </button>
                </div>
              </div>

              {mode === "room" && (
                <div>
                  <Label htmlFor="room-type-select" className="text-xs font-semibold text-cocoa">
                    Select Bedroom
                  </Label>
                  <select
                    id="room-type-select"
                    value={roomTypeId}
                    onChange={(e) => setRoomTypeId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium shadow-2xs"
                  >
                    {property.roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.label} ({formatINR(getDynamicRoomRate(propertyId, rt.id, pricingConfig))}/night)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Dates & Guests */}
          <div className="space-y-4 pt-2 border-t border-border">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <CalendarIcon className="h-3.5 w-3.5 text-ember" /> 2. Dates &amp; Occupancy
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="checkin-date" className="text-xs font-semibold text-cocoa">
                  Check-In Date
                </Label>
                <Input
                  id="checkin-date"
                  type="date"
                  value={checkIn}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="mt-1.5 text-xs font-medium"
                  required
                />
              </div>

              <div>
                <Label htmlFor="checkout-date" className="text-xs font-semibold text-cocoa">
                  Check-Out Date
                </Label>
                <Input
                  id="checkout-date"
                  type="date"
                  value={checkOut}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="mt-1.5 text-xs font-medium"
                  required
                />
              </div>

              <div>
                <Label htmlFor="guests-count" className="text-xs font-semibold text-cocoa">
                  Total Adults
                </Label>
                <Input
                  id="guests-count"
                  type="number"
                  min={1}
                  max={
                    mode === "villa"
                      ? pricingConfig[propertyId]?.villaMaxGuests ?? property.maxGuests
                      : pricingConfig[propertyId]?.roomMaxGuests ?? property.pricing.roomMaxGuests
                  }
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value) || 1)}
                  className="mt-1.5 text-xs font-medium"
                  required
                />
              </div>
            </div>
          </div>

          {/* Section 3: Guest Contact Details */}
          <div className="space-y-4 pt-2 border-t border-border">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-ember" /> 3. Guest Information
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="guest-name" className="text-xs font-semibold text-cocoa">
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
                <Label htmlFor="guest-phone" className="text-xs font-semibold text-cocoa">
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
                <Label htmlFor="guest-email" className="text-xs font-semibold text-cocoa">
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
                <Label htmlFor="booking-source" className="text-xs font-semibold text-cocoa">
                  Booking Source
                </Label>
                <select
                  id="booking-source"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium shadow-2xs"
                >
                  <option value="WALK_IN">Walk-In (Front Desk)</option>
                  <option value="PHONE">Direct Phone Call</option>
                  <option value="WHATSAPP">WhatsApp Direct</option>
                  <option value="DIRECT">Direct Website</option>
                  <option value="AIRBNB">Airbnb (Manual Sync)</option>
                  <option value="BOOKING_COM">Booking.com (Manual Sync)</option>
                  <option value="OFFLINE">Corporate / Travel Agent</option>
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="special-requests" className="text-xs font-semibold text-cocoa">
                Host Notes &amp; Special Requests
              </Label>
              <Textarea
                id="special-requests"
                rows={2}
                placeholder="e.g. Vegetarian breakfast requested, early check-in at 12 PM, extra bonfire arrangement"
                value={specialRequests}
                onChange={(e) => setSpecialRequests(e.target.value)}
                className="mt-1.5 text-xs"
              />
            </div>
          </div>

          {/* Section 4: Billing & Payment */}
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

            {/* Price Preview Card */}
            <div className="rounded-xl border border-border bg-sand/30 p-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-[11px] text-muted-foreground block">Stay Duration</span>
                  <span className="text-sm font-bold text-bark">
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
                    <span className="text-sm font-bold text-bark">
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

            {/* Payment Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label htmlFor="payment-plan" className="text-xs font-semibold text-cocoa">
                  Payment Agreement
                </Label>
                <select
                  id="payment-plan"
                  value={paymentPlan}
                  onChange={(e) => setPaymentPlan(e.target.value as any)}
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium shadow-2xs"
                >
                  <option value="FULL">Paid in Full (100%)</option>
                  <option value="ADVANCE">Advance Deposit (Balance at Check-in)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="payment-status" className="text-xs font-semibold text-cocoa">
                  Verification Status
                </Label>
                <select
                  id="payment-status"
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as any)}
                  className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-xs font-medium shadow-2xs"
                >
                  <option value="VERIFIED">Verified (Received in Bank / Cash)</option>
                  <option value="PENDING">Pending Check (Collect Later)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="payment-note" className="text-xs font-semibold text-cocoa">
                  Payment Method / UTR Note
                </Label>
                <Input
                  id="payment-note"
                  placeholder="Cash / GPay / UTR number"
                  value={paymentModeNote}
                  onChange={(e) => setPaymentModeNote(e.target.value)}
                  className="mt-1.5 text-xs"
                />
              </div>
            </div>

            {/* Email Checkbox */}
            {guestEmail.trim() && (
              <label className="flex items-center gap-2 text-xs text-cocoa cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={sendEmail}
                  onChange={(e) => setSendEmail(e.target.checked)}
                  className="rounded border-border text-ember focus:ring-ember h-4 w-4"
                />
                <span>Send luxury HTML booking confirmation email to <strong className="font-mono">{guestEmail}</strong></span>
              </label>
            )}
          </div>

          <DialogFooter className="p-4 sm:p-0 pt-4 border-t border-border gap-2 sm:justify-end flex flex-row items-center justify-end">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
              className="rounded-xl border border-border bg-card px-4 py-2.5 text-xs font-semibold text-foreground hover:bg-sand/40 dark:hover:bg-sand/20 transition cursor-pointer"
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
