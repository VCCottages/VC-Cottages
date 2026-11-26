"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatINR, formatDateShort } from "@/lib/cottage";
import { Phone, MessageSquare, Mail, Printer, CheckCircle2, Clock, XCircle, Share2, Copy, Check } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { PlatformBadge } from "./PlatformBadge";
import type { AdminBooking } from "@/types/admin";

interface BookingVoucherDialogProps {
  booking: AdminBooking | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerifyPayment?: (id: string) => void;
  onCancelClick?: (booking: AdminBooking) => void;
}

export function BookingVoucherDialog({
  booking,
  open,
  onOpenChange,
  onVerifyPayment,
  onCancelClick,
}: BookingVoucherDialogProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  if (!booking) return null;

  const cleanPhone = booking.guestPhone.replace(/[^\d+]/g, "");

  const handleCopyCode = () => {
    navigator.clipboard.writeText(booking.confirmationCode);
    setCopied(true);
    toast({ title: "Copied code to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  const getWhatsAppLink = () => {
    const text = encodeURIComponent(
      `Hello ${booking.guestName}, greetings from VC Cottages, Coonoor!\n\nRegarding your stay booking (Code: ${booking.confirmationCode}):\nDates: ${formatDateShort(booking.checkIn)} to ${formatDateShort(booking.checkOut)} (${booking.nights} nights)\nStay: ${booking.mode === "VILLA" ? "Entire Stone Villa" : booking.roomType || "Private Room"}\nAdults: ${booking.guests} pax\n\nPlease let us know your estimated arrival time so we can have your rooms prepared warmly. Have a safe journey to the Nilgiris!`
    );
    return `https://wa.me/${cleanPhone}?text=${text}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-border pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img src="/images/logo/vc-logo.svg" alt="VC Cottages" className="h-10 w-auto" />
              <div>
                <DialogTitle className="font-display text-xl text-foreground">Reservation Voucher</DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  VC Cottages · Bengal 7 Acre, Coonoor, Nilgiris
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <PlatformBadge source={booking.source} />
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-bold",
                  booking.status === "CONFIRMED" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-rose-500/15 text-rose-700"
                )}
              >
                {booking.status}
              </span>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Top Banner: Guest & Code */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-sand/40 dark:bg-sand/10 p-4 border border-border">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Confirmation Code</span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-xl font-bold text-ember">{booking.confirmationCode}</span>
                <button
                  onClick={handleCopyCode}
                  className="rounded-md p-1 text-muted-foreground hover:bg-sand transition"
                  title="Copy code"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Quick Contact Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`tel:${cleanPhone}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-sand transition"
              >
                <Phone className="h-3.5 w-3.5" /> Call
              </a>
              <a
                href={getWhatsAppLink()}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
              >
                <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
              </a>
              <a
                href={`mailto:${booking.guestEmail}`}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-sand transition"
              >
                <Mail className="h-3.5 w-3.5" /> Email
              </a>
            </div>
          </div>

          {/* Guest and Stay Details Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground/80 dark:text-slate-300">Guest Information</h4>
              <p className="text-sm font-semibold text-foreground">{booking.guestName}</p>
              <p className="text-xs text-muted-foreground">{booking.guestPhone}</p>
              <p className="text-xs text-muted-foreground">{booking.guestEmail}</p>
              <p className="text-[11px] text-muted-foreground pt-1">
                Booked on: {new Date(booking.createdAt).toLocaleDateString("en-IN", {
                  day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
                })}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-foreground/80 dark:text-slate-300">Stay Details</h4>
              <p className="text-sm font-semibold text-foreground">
                {formatDateShort(booking.checkIn)} → {formatDateShort(booking.checkOut)}
              </p>
              <p className="text-xs text-muted-foreground">
                {booking.nights} Night{booking.nights !== 1 ? "s" : ""} · {booking.guests} Adult{booking.guests !== 1 ? "s" : ""}
              </p>
              <p className="text-xs font-medium text-foreground">
                Accommodation: <strong className="font-semibold text-ember">
                  {booking.mode === "VILLA" ? "Entire Villa (5 Bedrooms)" : booking.roomType || "Private Bedroom"}
                </strong>
              </p>
              {booking.externalBookingId && (
                <p className="text-xs font-mono text-muted-foreground pt-0.5">
                  Channel Ref: <strong className="text-foreground">{booking.externalBookingId}</strong>
                </p>
              )}
            </div>
          </div>

          {/* Financial Breakdown Card */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground/80 dark:text-slate-300">Billing &amp; Payment</h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Total Stay Charges</span>
                <span className="font-bold text-foreground text-sm">{formatINR(booking.totalAmount)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">GST &amp; Taxes</span>
                <span className="text-muted-foreground font-medium">Included · GSTIN: 33ABPCT7538Q1ZL</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">
                  {booking.paymentStatus === "VERIFIED" ? "Amount Verified (UPI)" : "Amount Declared via UPI"}
                </span>
                <span className={cn("font-semibold", booking.paymentStatus === "VERIFIED" ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400")}>
                  {formatINR(booking.amountPaid)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Balance Due at Check-in</span>
                <span className={cn("font-bold text-sm", booking.amountDue > 0 ? "text-amber-700 dark:text-amber-400" : "text-emerald-700 dark:text-emerald-400")}>
                  {formatINR(booking.amountDue)}
                </span>
              </div>
              {booking.upiRef && (
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">UPI Reference (UTR)</span>
                  <span className="font-mono font-semibold text-foreground">{booking.upiRef}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="text-xs text-muted-foreground">Payment Status:</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  booking.paymentStatus === "VERIFIED" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                )}
              >
                {booking.paymentStatus === "VERIFIED" ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verified by Reception
                  </>
                ) : (
                  <>
                    <Clock className="h-3.5 w-3.5" /> Awaiting Verification
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Special Requests or Cancellation Notice */}
          {booking.specialRequests && (
            <div className="rounded-xl bg-sand/60 dark:bg-sand/15 p-3.5 text-xs">
              <span className="font-bold text-foreground block mb-1">Guest Special Requests:</span>
              <p className="text-foreground/80 dark:text-slate-300 leading-relaxed">{booking.specialRequests}</p>
            </div>
          )}

          {booking.status === "CANCELLED" && (
            <div className="rounded-xl bg-rose-500/10 p-3.5 text-xs text-rose-900 dark:text-rose-200 border border-rose-500/20">
              <span className="font-bold block mb-1">Cancellation Reason:</span>
              <p>{booking.cancellationReason || "Cancelled by host"}</p>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:justify-between border-t border-border pt-4">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-sand transition"
          >
            <Printer className="h-4 w-4" /> Print / Save Voucher
          </button>

          <div className="flex items-center gap-2">
            {booking.status === "CONFIRMED" && booking.paymentStatus !== "VERIFIED" && onVerifyPayment && (
              <button
                type="button"
                onClick={() => {
                  onVerifyPayment(booking.id);
                  onOpenChange(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Mark Payment Verified
              </button>
            )}

            {booking.status === "CONFIRMED" && onCancelClick && (
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onCancelClick(booking);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 text-rose-700 px-3.5 py-2 text-xs font-semibold hover:bg-rose-50 transition"
              >
                Cancel Booking
              </button>
            )}

            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand transition"
            >
              Close
            </button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
