"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Save, CheckCircle2, IndianRupee, Calendar, User } from "lucide-react";
import {
  formatINR,
  formatRoomTypeSummary,
  getProperty,
  nightsBetween,
  normalizeRoomSelections,
  parseBookingRoomAllocations,
  totalSelectedRooms,
  type PropertyId,
  type RoomSelectionItem,
} from "@/lib/cottage";
import { useToast } from "@/hooks/use-toast";
import type { AdminBooking } from "@/types/admin";

interface EditBookingDialogProps {
  booking: AdminBooking | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  hostHeaders: () => HeadersInit;
  onSaved: (updated: AdminBooking) => void;
}

export function EditBookingDialog({
  booking,
  open,
  onOpenChange,
  hostHeaders,
  onSaved,
}: EditBookingDialogProps) {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);

  const [propertyId, setPropertyId] = useState<PropertyId>("ooty-royal-misty");
  const [mode, setMode] = useState<"VILLA" | "ROOM">("VILLA");
  const [roomType, setRoomType] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);

  const [guestName, setGuestName] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [source, setSource] = useState("DIRECT");
  const [externalBookingId, setExternalBookingId] = useState("");
  const [channelCommission, setChannelCommission] = useState("0");

  const [totalAmount, setTotalAmount] = useState("0");
  const [amountPaid, setAmountPaid] = useState("0");
  const [paymentStatus, setPaymentStatus] = useState<"VERIFIED" | "PENDING">("PENDING");
  const [upiRef, setUpiRef] = useState("");
  const [specialRequests, setSpecialRequests] = useState("");
  const [internalNotes, setInternalNotes] = useState("");

  useEffect(() => {
    if (!booking || !open) return;
    const inferredProp: PropertyId =
      booking.propertyId === "vc-royal-blossom" ||
      booking.confirmationCode.startsWith("VC-RB-") ||
      (booking.roomType?.toLowerCase().includes("royal blossom") ?? false)
        ? "vc-royal-blossom"
        : "ooty-royal-misty";

    setPropertyId(inferredProp);
    setMode(booking.mode === "ROOM" ? "ROOM" : "VILLA");
    setRoomType(booking.roomType || "");
    setCheckIn(booking.checkIn);
    setCheckOut(booking.checkOut);
    setGuests(booking.guests);
    setGuestName(booking.guestName);
    setGuestPhone(booking.guestPhone);
    setGuestEmail(booking.guestEmail);
    setSource(booking.source || "DIRECT");
    setExternalBookingId(booking.externalBookingId || "");
    setChannelCommission(String(booking.channelCommission || 0));
    setTotalAmount(String(booking.totalAmount));
    setAmountPaid(String(booking.amountPaid));
    setPaymentStatus(booking.paymentStatus === "VERIFIED" ? "VERIFIED" : "PENDING");
    setUpiRef(booking.upiRef || "");
    setSpecialRequests(booking.specialRequests || "");
    setInternalNotes(booking.internalNotes || "");
  }, [booking, open]);

  const prop = useMemo(() => getProperty(propertyId), [propertyId]);
  const numTotal = Math.max(0, Math.round(Number(totalAmount) || 0));
  const numPaid = Math.max(0, Math.round(Number(amountPaid) || 0));
  const numDue = Math.max(0, numTotal - numPaid);
  const nights = checkIn && checkOut && checkIn < checkOut ? nightsBetween(checkIn, checkOut) : booking?.nights ?? 1;

  if (!booking) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!booking) return;

    if (checkIn >= checkOut) {
      toast({ title: "Check-out must be after check-in", variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({
          propertyId,
          mode,
          roomType: mode === "ROOM" ? roomType || `${prop.roomTypes[0]?.label} · ${prop.shortName}` : `Entire Villa · ${prop.name}`,
          checkIn,
          checkOut,
          guests: Number(guests) || 1,
          guestName: guestName.trim(),
          guestPhone: guestPhone.trim(),
          guestEmail: guestEmail.trim(),
          source,
          externalBookingId: externalBookingId.trim() || null,
          channelCommission: Math.max(0, Math.round(Number(channelCommission) || 0)),
          totalAmount: numTotal,
          amountPaid: numPaid,
          amountDue: numDue,
          paymentStatus,
          upiRef: upiRef.trim() || null,
          specialRequests: specialRequests.trim() || null,
          internalNotes: internalNotes.trim() || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Could not save changes",
          description: data.error || "Please check dates or conflicts.",
          variant: "destructive",
        });
        return;
      }

      toast({
        title: "Reservation Updated",
        description: `${booking.confirmationCode} saved cleanly.`,
      });
      onSaved(data.booking);
      onOpenChange(false);
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto sm:rounded-2xl border-border bg-card shadow-2xl">
        <DialogHeader className="border-b border-border pb-4">
          <DialogTitle className="font-display text-xl font-bold text-foreground">
            Edit Reservation · <span className="font-mono text-ember">{booking.confirmationCode}</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Update guest details, reschedule dates (auto-checks availability), collect balance due, or record staff notes.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 py-2 text-xs">
          {/* Guest Details */}
          <div className="space-y-3">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-ember" /> Guest &amp; Source
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Guest Name *</Label>
                <Input value={guestName} onChange={(e) => setGuestName(e.target.value)} required className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <Label className="text-xs">Phone *</Label>
                <Input value={guestPhone} onChange={(e) => setGuestPhone(e.target.value)} required className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <Label className="text-xs">Email</Label>
                <Input type="email" value={guestEmail} onChange={(e) => setGuestEmail(e.target.value)} className="mt-1 h-9 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Source</Label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="mt-1 w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
                >
                  <option value="DIRECT">Direct Website</option>
                  <option value="WALK_IN">Walk-In</option>
                  <option value="PHONE">Phone</option>
                  <option value="WHATSAPP">WhatsApp</option>
                  <option value="AIRBNB">Airbnb</option>
                  <option value="BOOKING_COM">Booking.com</option>
                  <option value="AGODA">Agoda</option>
                  <option value="MAKEMYTRIP">MakeMyTrip</option>
                  <option value="VRBO">Vrbo</option>
                  <option value="OFFLINE">Corporate / Agent</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">External OTA Ref</Label>
                <Input value={externalBookingId} onChange={(e) => setExternalBookingId(e.target.value)} placeholder="Optional OTA ID" className="mt-1 h-9 text-xs font-mono" />
              </div>
              <div>
                <Label className="text-xs">OTA Commission (₹)</Label>
                <Input type="number" min={0} value={channelCommission} onChange={(e) => setChannelCommission(e.target.value)} className="mt-1 h-9 text-xs font-mono" />
              </div>
            </div>
          </div>

          {/* Dates & Property */}
          <div className="space-y-3 border-t border-border pt-4">
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-ember" /> Property, Dates &amp; Stay ({nights} Night{nights !== 1 ? "s" : ""})
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Property</Label>
                <select
                  value={propertyId}
                  onChange={(e) => setPropertyId(e.target.value as PropertyId)}
                  className="mt-1 w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
                >
                  <option value="ooty-royal-misty">VC Royal Misty Retreat</option>
                  <option value="vc-royal-blossom">VC Royal Blossom Villa</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Mode</Label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as "VILLA" | "ROOM")}
                  className="mt-1 w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium"
                >
                  <option value="VILLA">Entire Villa</option>
                  <option value="ROOM">Private Room</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Adults</Label>
                <Input type="number" min={1} max={25} value={guests} onChange={(e) => setGuests(Number(e.target.value) || 1)} className="mt-1 h-9 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Check-in</Label>
                <Input type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} required className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <Label className="text-xs">Check-out</Label>
                <Input type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} required className="mt-1 h-9 text-xs" />
              </div>
              {mode === "ROOM" && (
                <div className="sm:col-span-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label className="text-xs">Rooms Allocated &amp; Label</Label>
                    <span className="text-[11px] text-muted-foreground">
                      {parseBookingRoomAllocations(roomType, propertyId).totalRooms} bedroom(s)
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {prop.roomTypes.map((rt) => {
                      const alloc = parseBookingRoomAllocations(roomType, propertyId);
                      const qty = alloc.countsByRoomTypeId[rt.id] ?? 0;
                      const adjustQty = (delta: number) => {
                        const nextCounts = { ...alloc.countsByRoomTypeId };
                        const nextQty = Math.max(0, Math.min(rt.count, qty + delta));
                        if (nextQty === 0) delete nextCounts[rt.id];
                        else nextCounts[rt.id] = nextQty;
                        const sels: RoomSelectionItem[] = normalizeRoomSelections(
                          Object.entries(nextCounts).map(([id, quantity]) => ({ roomTypeId: id, quantity })),
                          propertyId
                        );
                        if (totalSelectedRooms(sels) < 1) return;
                        setRoomType(formatRoomTypeSummary(sels, propertyId));
                      };
                      return (
                        <div
                          key={rt.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-input bg-background px-2.5 py-1.5"
                        >
                          <span className="truncate text-[11px] font-medium text-foreground">{rt.label}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustQty(-1)}
                              disabled={qty <= 0 || alloc.totalRooms <= 1}
                              className="h-5 w-5 rounded border border-border text-xs font-bold hover:bg-sand disabled:opacity-30"
                            >
                              −
                            </button>
                            <span className="w-4 text-center text-xs font-bold tabular-nums">{qty}</span>
                            <button
                              type="button"
                              onClick={() => adjustQty(1)}
                              disabled={qty >= rt.count}
                              className="h-5 w-5 rounded border border-border text-xs font-bold hover:bg-sand disabled:opacity-30"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <Input
                    value={roomType}
                    onChange={(e) => setRoomType(e.target.value)}
                    placeholder="e.g. 2 × Deluxe Double Room · Royal Misty Retreat"
                    className="h-9 text-xs"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Financials & Settlement */}
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <IndianRupee className="h-3.5 w-3.5 text-ember" /> Payment &amp; Balance Settlement
              </h4>
              {numDue > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setAmountPaid(String(numTotal));
                    setPaymentStatus("VERIFIED");
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/15 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/25 transition"
                >
                  <CheckCircle2 className="h-3 w-3" /> Collect Full Balance ({formatINR(numDue)})
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <Label className="text-xs">Total Stay (₹)</Label>
                <Input type="number" min={0} value={totalAmount} onChange={(e) => setTotalAmount(e.target.value)} className="mt-1 h-9 text-xs font-bold tabular-nums" />
              </div>
              <div>
                <Label className="text-xs">Amount Collected (₹)</Label>
                <Input type="number" min={0} value={amountPaid} onChange={(e) => setAmountPaid(e.target.value)} className="mt-1 h-9 text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums" />
              </div>
              <div>
                <Label className="text-xs">Balance Due</Label>
                <div className="mt-1 flex h-9 items-center rounded-lg border border-border bg-muted/40 px-3 text-xs font-bold tabular-nums">
                  {formatINR(numDue)}
                </div>
              </div>
              <div>
                <Label className="text-xs">Payment Status</Label>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value as "VERIFIED" | "PENDING")}
                  className="mt-1 w-full h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-semibold"
                >
                  <option value="VERIFIED">Verified</option>
                  <option value="PENDING">Pending Check</option>
                </select>
              </div>
            </div>

            <div>
              <Label className="text-xs">UPI UTR / Receipt Note</Label>
              <Input value={upiRef} onChange={(e) => setUpiRef(e.target.value)} placeholder="UTR number or Cash / GPay collected at check-in" className="mt-1 h-9 text-xs font-mono" />
            </div>
          </div>

          {/* Notes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-border pt-4">
            <div>
              <Label className="text-xs">Guest Special Requests</Label>
              <Textarea rows={2} value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} className="mt-1 text-xs" />
            </div>
            <div>
              <Label className="text-xs">Internal Host / Staff Notes</Label>
              <Textarea rows={2} value={internalNotes} onChange={(e) => setInternalNotes(e.target.value)} placeholder="Private operational or payout notes..." className="mt-1 text-xs" />
            </div>
          </div>

          <DialogFooter className="gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={saving}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-bold text-white shadow-md transition disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              <span>Save Reservation</span>
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
