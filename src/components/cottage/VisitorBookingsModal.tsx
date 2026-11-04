"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { formatINR, formatDateShort, whatsappLink } from "@/lib/cottage";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  CalendarDays,
  Users,
  CheckCircle2,
  Hourglass,
  MessageCircle,
  Copy,
  Loader2,
  BedDouble,
  Home,
  RefreshCw,
  ExternalLink,
  XCircle,
  AlertTriangle,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";

type VisitorBooking = {
  id: string;
  confirmationCode: string;
  mode: string;
  roomType: string | null;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  totalAmount: number;
  paymentPlan: string;
  amountPaid: number;
  amountDue: number;
  paymentStatus: string;
  status: string;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  specialRequests: string | null;
  createdAt: string;
};

export default function VisitorBookingsModal({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { data: session } = useSession();
  const { toast } = useToast();
  const { setView } = useStore();
  const [bookings, setBookings] = useState<VisitorBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  async function fetchBookings() {
    if (!session?.user?.email) return;
    setLoading(true);
    try {
      const res = await fetch("/api/visitor/bookings");
      if (res.ok) {
        const data = await res.json();
        setBookings(data.bookings || []);
      } else {
        const err = await res.json().catch(() => ({}));
        toast({
          title: "Could not load bookings",
          description: err.error || "Please try again later.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Network error",
        description: "Failed to connect to the server.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (open && session?.user?.email) {
      fetchBookings();
    }
  }, [open, session?.user?.email]);

  function copyCode(code: string) {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast({
      title: "Copied!",
      description: `Confirmation code ${code} copied to clipboard.`,
    });
    setTimeout(() => setCopiedCode(null), 2500);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto sm:rounded-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="font-display text-2xl text-bark">
              My Reservations
            </DialogTitle>
            <button
              onClick={fetchBookings}
              disabled={loading}
              title="Refresh"
              className="rounded-full p-1.5 text-muted-foreground hover:bg-sand hover:text-bark disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
          <DialogDescription className="text-sm text-muted-foreground">
            Bookings made under {session?.user?.email}
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-ember" />
            <p className="mt-3 text-sm font-medium">Loading your bookings…</p>
          </div>
        ) : bookings.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-sand text-cocoa">
              <CalendarDays className="h-6 w-6" />
            </div>
            <h3 className="mt-3 font-display text-lg font-semibold text-bark">
              No reservations found
            </h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              You haven&apos;t booked a stay with this Google account yet. When you book
              using this email, your reservations will appear here.
            </p>
            <button
              onClick={() => {
                onOpenChange(false);
                setView("booking");
              }}
              className="mt-5 rounded-full bg-ember px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow transition hover:bg-ember-dark"
            >
              Book Your Stay
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((b) => {
              const isRoom = b.mode === "ROOM" || b.mode === "room";
              const isVerified = b.paymentStatus === "VERIFIED";

              return (
                <div
                  key={b.id}
                  className={`rounded-xl border p-4 shadow-sm transition hover:border-gold/50 ${
                    b.status === "CANCELLED"
                      ? "border-destructive/30 bg-card/75"
                      : "border-border bg-card"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/60 pb-3">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-sand text-bark">
                        {isRoom ? (
                          <BedDouble className="h-4 w-4" />
                        ) : (
                          <Home className="h-4 w-4" />
                        )}
                      </div>
                      <div>
                        <h4 className="font-display text-base font-semibold text-bark">
                          {isRoom ? b.roomType || "Private Bedroom" : "The Entire Villa"}
                        </h4>
                        <p className="text-xs text-muted-foreground">
                          Booked on {formatDateShort(b.createdAt.slice(0, 10))}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyCode(b.confirmationCode)}
                        className="inline-flex items-center gap-1 rounded-md bg-sand/80 px-2 py-1 font-mono text-xs font-semibold text-bark hover:bg-sand"
                        title="Click to copy confirmation code"
                      >
                        {b.confirmationCode}
                        {copiedCode === b.confirmationCode ? (
                          <CheckCircle2 className="h-3 w-3 text-pine" />
                        ) : (
                          <Copy className="h-3 w-3 text-muted-foreground" />
                        )}
                      </button>
                      {b.status === "CANCELLED" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-destructive/15 px-2.5 py-0.5 text-xs font-semibold text-destructive">
                          <XCircle className="h-3 w-3" />
                          Cancelled
                        </span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isVerified
                              ? "bg-pine/15 text-pine"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          }`}
                        >
                          {isVerified ? (
                            <>
                              <CheckCircle2 className="h-3 w-3" />
                              Confirmed
                            </>
                          ) : (
                            <>
                              <Hourglass className="h-3 w-3" />
                              Verifying Payment
                            </>
                          )}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div>
                      <span className="text-muted-foreground">Check-in</span>
                      <p className="font-semibold text-bark">
                        {formatDateShort(b.checkIn)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Check-out</span>
                      <p className="font-semibold text-bark">
                        {formatDateShort(b.checkOut)}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Stay</span>
                      <p className="font-semibold text-bark">
                        {b.nights} night{b.nights > 1 ? "s" : ""} · {b.guests} guest
                        {b.guests > 1 ? "s" : ""}
                      </p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Total</span>
                      <p className="font-semibold text-bark">
                        {formatINR(b.totalAmount)}
                      </p>
                    </div>
                  </div>

                  {b.status === "CANCELLED" ? (
                    <div className="mt-3 rounded-lg border border-destructive/25 bg-destructive/5 p-3 text-xs">
                      <div className="flex items-center gap-1.5 font-semibold text-destructive">
                        <AlertTriangle className="h-4 w-4 shrink-0" />
                        <span>This reservation was cancelled by the host</span>
                      </div>
                      {b.cancellationReason && (
                        <p className="mt-1.5 text-xs text-muted-foreground">
                          <strong className="text-bark">Reason:</strong> {b.cancellationReason}
                        </p>
                      )}
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Have questions regarding your cancellation or advance payment? Tap below to chat with the host.
                      </p>
                    </div>
                  ) : (
                    b.amountDue > 0 && (
                      <div className="mt-3 flex items-center justify-between rounded-lg bg-sand/60 px-3 py-2 text-xs text-cocoa">
                        <span>
                          Paid: <strong className="text-bark">{formatINR(b.amountPaid)}</strong> (
                          {b.paymentPlan === "ADVANCE" ? "25% advance" : "Full"})
                        </span>
                        <span>
                          Due at check-in:{" "}
                          <strong className="text-ember font-bold">
                            {formatINR(b.amountDue)}
                          </strong>
                        </span>
                      </div>
                    )
                  )}

                  <div className="mt-3 flex items-center justify-end gap-2 pt-2">
                    <a
                      href={whatsappLink(
                        b.status === "CANCELLED"
                          ? `Hi VC Cottages! My booking ${b.confirmationCode} (${formatDateShort(b.checkIn)} → ${formatDateShort(b.checkOut)}) was cancelled. Could you please assist me?`
                          : `Hi VC Cottages! Checking on my booking ${b.confirmationCode} (${formatDateShort(b.checkIn)} → ${formatDateShort(b.checkOut)}).`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-bark transition hover:bg-sand"
                    >
                      <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
                      {b.status === "CANCELLED" ? "Inquire about cancellation" : "Host on WhatsApp"}
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

