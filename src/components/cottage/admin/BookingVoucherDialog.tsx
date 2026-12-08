"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { formatINR, formatDateShort, COTTAGE, getProperty } from "@/lib/cottage";
import {
  Phone,
  MessageSquare,
  Mail,
  Printer,
  CheckCircle2,
  Clock,
  Copy,
  Check,
  Edit3,
  Star,
  Loader2,
  LogIn,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { getOtaExtranet, isOtaBooking, openExtranetPortal } from "@/lib/adminHelpers";
import { PlatformBadge } from "./PlatformBadge";
import type { AdminBooking } from "@/types/admin";

interface BookingVoucherDialogProps {
  booking: AdminBooking | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerifyPayment?: (id: string) => void;
  onCancelClick?: (booking: AdminBooking) => void;
  onEditClick?: (booking: AdminBooking) => void;
  onQuickWhatsApp?: (booking: AdminBooking) => void;
  onSendReviewEmail?: (booking: AdminBooking) => Promise<void>;
  onToggleCheckInOut?: (booking: AdminBooking, action: "checkin" | "checkout") => Promise<void>;
}

export function BookingVoucherDialog({
  booking,
  open,
  onOpenChange,
  onVerifyPayment,
  onCancelClick,
  onEditClick,
  onQuickWhatsApp,
  onSendReviewEmail,
  onToggleCheckInOut,
}: BookingVoucherDialogProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const [sendingReview, setSendingReview] = useState(false);
  const [updatingStayState, setUpdatingStayState] = useState(false);

  if (!booking) return null;

  const cleanPhone = booking.guestPhone.replace(/[^\d+]/g, "");
  const prop = getProperty(booking.propertyId);
  const otaExtranet = isOtaBooking(booking) ? getOtaExtranet(booking.source) : null;

  const handleOpenInOta = () => {
    if (!otaExtranet) return;
    const searchToken = booking.externalBookingId || booking.guestName;
    if (searchToken) {
      navigator.clipboard?.writeText(searchToken).catch(() => {});
    }
    openExtranetPortal(otaExtranet.reservationsUrl, "window");
    toast({
      title: `Opening ${otaExtranet.portalName}`,
      description: searchToken
        ? `Copied "${searchToken}" so you can find or cancel it quickly.`
        : "Manage or cancel this booking in the OTA Extranet window.",
    });
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(booking.confirmationCode);
    setCopied(true);
    toast({ title: "Copied code to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    document.body.classList.add("printing-voucher");
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.body.classList.remove("printing-voucher");
      }, 300);
    }, 50);
  };

  const handleReviewEmail = async () => {
    if (!onSendReviewEmail) return;
    setSendingReview(true);
    try {
      await onSendReviewEmail(booking);
    } finally {
      setSendingReview(false);
    }
  };

  const handleCheckAction = async (action: "checkin" | "checkout") => {
    if (!onToggleCheckInOut) return;
    setUpdatingStayState(true);
    try {
      await onToggleCheckInOut(booking, action);
    } finally {
      setUpdatingStayState(false);
    }
  };

  const createdDateStr = booking.createdAt
    ? new Date(booking.createdAt).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "Just now";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-voucher-print-portal="true"
        className="max-w-2xl max-h-[90vh] overflow-y-auto print:max-h-none print:overflow-visible"
      >
        <DialogHeader className="border-b border-border pb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <img src="/images/logo/vc-logo.svg" alt="VC Cottages" className="h-10 w-auto" />
              <div>
                <DialogTitle className="font-display text-xl text-foreground">
                  Reservation Voucher
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground">
                  {prop.name} · {prop.location}
                </DialogDescription>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap justify-end">
              <PlatformBadge source={booking.source} />
              <span
                className={cn(
                  "rounded-full px-3 py-1 text-xs font-bold",
                  booking.status === "CONFIRMED"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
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
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Confirmation Code
              </span>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="font-mono text-xl font-bold text-ember">{booking.confirmationCode}</span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="no-print rounded-md p-1 text-muted-foreground hover:bg-sand transition"
                  title="Copy code"
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Quick Contact Buttons */}
            <div className="no-print flex flex-wrap items-center gap-2">
              {otaExtranet && (
                <button
                  type="button"
                  onClick={handleOpenInOta}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-ember/40 bg-ember/10 px-3 py-2 text-xs font-semibold text-ember hover:bg-ember/20 transition"
                  title={`Open in ${otaExtranet.portalName}`}
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open in {otaExtranet.shortName}
                </button>
              )}
              {cleanPhone.length >= 6 && (
                <>
                  <a
                    href={`tel:${cleanPhone}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-sand transition"
                  >
                    <Phone className="h-3.5 w-3.5" /> Call
                  </a>
                  {onQuickWhatsApp && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        onQuickWhatsApp(booking);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                    </button>
                  )}
                </>
              )}
              {booking.guestEmail && !booking.guestEmail.endsWith("@direct.vccottages.com") && (
                <a
                  href={`mailto:${booking.guestEmail}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-2 text-xs font-semibold text-foreground hover:bg-sand transition"
                >
                  <Mail className="h-3.5 w-3.5" /> Email
                </a>
              )}
            </div>
          </div>

          {/* Front Desk Stay Status Strip */}
          {booking.status === "CONFIRMED" && onToggleCheckInOut && (
            <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-muted/30 px-4 py-2.5 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-foreground">Front Desk Status:</span>
                {booking.checkedOutAt ? (
                  <span className="rounded-full bg-slate-500/15 px-2.5 py-0.5 text-[11px] font-bold text-foreground">
                    Checked Out
                  </span>
                ) : booking.checkedInAt ? (
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    Checked In (In-House)
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    Awaiting Arrival
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={updatingStayState}
                  onClick={() => handleCheckAction("checkin")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition",
                    booking.checkedInAt
                      ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-border bg-background hover:bg-sand"
                  )}
                >
                  <LogIn className="h-3 w-3" />
                  {booking.checkedInAt ? "Checked In ✓" : "Mark Checked In"}
                </button>
                <button
                  type="button"
                  disabled={updatingStayState}
                  onClick={() => handleCheckAction("checkout")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition",
                    booking.checkedOutAt
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                      : "border-border bg-background hover:bg-sand"
                  )}
                >
                  <LogOut className="h-3 w-3" />
                  {booking.checkedOutAt ? "Checked Out ✓" : "Mark Checked Out"}
                </button>
              </div>
            </div>
          )}

          {/* Guest & Stay Details Grid */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Guest Information
              </h4>
              <p className="text-sm font-semibold text-foreground">{booking.guestName}</p>
              <p className="text-xs text-muted-foreground">{booking.guestPhone}</p>
              <p className="text-xs text-muted-foreground">{booking.guestEmail}</p>
              <p className="text-[11px] text-muted-foreground pt-1">Booked on: {createdDateStr}</p>
            </div>

            <div className="rounded-xl border border-border bg-card p-4 space-y-1.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Stay Details
              </h4>
              <p className="text-sm font-semibold text-foreground tabular-nums">
                {formatDateShort(booking.checkIn)} → {formatDateShort(booking.checkOut)}
              </p>
              <p className="text-xs text-muted-foreground">
                {booking.nights} Night{booking.nights !== 1 ? "s" : ""} · {booking.guests} Adult
                {booking.guests !== 1 ? "s" : ""}
              </p>
              <p className="text-xs font-medium text-foreground">
                Accommodation:{" "}
                <strong className="font-semibold text-ember">
                  {booking.mode === "VILLA"
                    ? `Entire Villa (${prop.bedrooms} Bedrooms)`
                    : booking.roomType || "Private Bedroom"}
                </strong>
              </p>
              {booking.externalBookingId && (
                <p className="text-xs font-mono text-muted-foreground pt-0.5 flex items-center gap-1.5">
                  <span>
                    Channel Ref: <strong className="text-foreground">{booking.externalBookingId}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(booking.externalBookingId || "");
                      toast({ title: "Copied external reference" });
                    }}
                    className="no-print rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-sand transition"
                    title="Copy external reference"
                  >
                    <Copy className="h-3 w-3" />
                  </button>
                </p>
              )}
            </div>
          </div>

          {/* Financial Breakdown Card */}
          <div className="rounded-xl border border-border bg-card p-4 space-y-3 tabular-nums">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Billing &amp; Payment
            </h4>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Total Stay Charges</span>
                <span className="font-bold text-foreground text-sm">{formatINR(booking.totalAmount)}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">GST &amp; Taxes</span>
                <span className="text-muted-foreground font-medium">
                  Included · GSTIN: {COTTAGE.gstin}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">
                  {booking.paymentStatus === "VERIFIED"
                    ? "Amount Verified / Collected"
                    : "Amount Declared via UPI"}
                </span>
                <span
                  className={cn(
                    "font-semibold",
                    booking.paymentStatus === "VERIFIED"
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-amber-700 dark:text-amber-400"
                  )}
                >
                  {formatINR(booking.amountPaid)}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-border/60">
                <span className="text-muted-foreground">Balance Due at Check-in</span>
                <span
                  className={cn(
                    "font-bold text-sm",
                    booking.amountDue > 0
                      ? "text-amber-700 dark:text-amber-400"
                      : "text-emerald-700 dark:text-emerald-400"
                  )}
                >
                  {formatINR(booking.amountDue)}
                </span>
              </div>
              {booking.upiRef && (
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">UPI Reference / Payment Note</span>
                  <span className="font-mono font-semibold text-foreground">{booking.upiRef}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="text-xs text-muted-foreground">Payment Status:</span>
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                  booking.paymentStatus === "VERIFIED"
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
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

          {booking.specialRequests && (
            <div className="rounded-xl bg-sand/60 dark:bg-sand/15 p-3.5 text-xs">
              <span className="font-bold text-foreground block mb-1">Guest Special Requests:</span>
              <p className="text-muted-foreground leading-relaxed">{booking.specialRequests}</p>
            </div>
          )}

          {booking.internalNotes && (
            <div className="no-print rounded-xl border border-border bg-muted/30 p-3.5 text-xs">
              <span className="font-bold text-foreground block mb-1">Internal Staff Notes:</span>
              <p className="text-muted-foreground leading-relaxed">{booking.internalNotes}</p>
            </div>
          )}

          {booking.status === "CANCELLED" && (
            <div className="rounded-xl bg-rose-500/10 p-3.5 text-xs text-rose-900 dark:text-rose-200 border border-rose-500/20">
              <span className="font-bold block mb-1">Cancellation Reason:</span>
              <p>{booking.cancellationReason || "Cancelled by host"}</p>
            </div>
          )}
        </div>

        <DialogFooter className="no-print gap-2 sm:justify-between border-t border-border pt-4 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-sand transition"
            >
              <Printer className="h-4 w-4" /> Print Voucher
            </button>

            {onEditClick && booking.id && (
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onEditClick(booking);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-xs font-semibold text-foreground hover:bg-sand transition"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit / Collect Balance
              </button>
            )}

            {onSendReviewEmail &&
              booking.status === "CONFIRMED" &&
              booking.guestEmail &&
              !booking.guestEmail.endsWith("@direct.vccottages.com") &&
              booking.guestEmail !== "ota-sync@vccottages.com" && (
                <button
                  type="button"
                  disabled={sendingReview}
                  onClick={handleReviewEmail}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 bg-gold/10 px-3 py-2 text-xs font-semibold text-foreground hover:bg-gold/20 transition disabled:opacity-50"
                >
                  {sendingReview ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Star className="h-3.5 w-3.5 text-gold" />
                  )}
                  {booking.reviewEmailSentAt ? "Resend Review Invite" : "Send Review Invite"}
                </button>
              )}
          </div>

          <div className="flex items-center gap-2">
            {booking.status === "CONFIRMED" && booking.paymentStatus !== "VERIFIED" && onVerifyPayment && booking.id && (
              <button
                type="button"
                onClick={() => {
                  onVerifyPayment(booking.id);
                  onOpenChange(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Verify Payment
              </button>
            )}

            {booking.status === "CONFIRMED" && onCancelClick && booking.id && (
              <button
                type="button"
                onClick={() => {
                  onOpenChange(false);
                  onCancelClick(booking);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 text-rose-700 dark:text-rose-300 px-3.5 py-2 text-xs font-semibold hover:bg-rose-500/10 transition"
              >
                Cancel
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
