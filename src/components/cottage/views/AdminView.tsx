"use client";

import { useCallback, useEffect, useState } from "react";
import { formatINR, formatDateShort, toISODate } from "@/lib/cottage";
import { useStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Lock, Loader2, LogOut, CalendarOff, CalendarCheck2, Inbox, BookOpen,
  IndianRupee, Users, X, RotateCcw, Ban, ListChecks, Wrench, CheckCheck, BadgeCheck, Hourglass,
  Camera, ExternalLink, Mail, Send, Eye, ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Booking = {
  id: string; confirmationCode: string; mode: string; roomType: string | null;
  guestName: string; guestEmail: string;
  guestPhone: string; checkIn: string; checkOut: string; nights: number;
  guests: number; totalAmount: number; paymentPlan: string; amountPaid: number; amountDue: number;
  upiRef: string | null; paymentStatus: string;
  status: string;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  specialRequests: string | null;
  createdAt: string;
};
type Blocked = { id: string; date: string; reason: string | null };
type Inquiry = {
  id: string; name: string; email: string; phone: string;
  message: string; status: string; createdAt: string;
};
type ConfigReq = {
  id: string; itemKey: string; section: string; label: string;
  currentValue: string; requestedValue: string;
  clientName: string; clientContact: string; status: string; createdAt: string;
};
type UploadItem = {
  id: string; url: string; caption: string | null;
  guestName: string | null; createdAt: string;
};

const PASSCODE_KEY = "orm-admin-passcode";

// Host API calls carry the passcode in a header — checked server-side on every
// admin endpoint (timing-safe compare). Kept in sessionStorage for the tab only.
function hostHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    "x-host-passcode":
      typeof window !== "undefined" ? sessionStorage.getItem(PASSCODE_KEY) ?? "" : "",
  };
}

export default function AdminView() {
  const { toast } = useToast();
  const [authed, setAuthed] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setAuthed(!!sessionStorage.getItem(PASSCODE_KEY));
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (res.ok) {
        sessionStorage.setItem(PASSCODE_KEY, passcode);
        setAuthed(true);
      } else {
        const data = await res.json().catch(() => ({}));
        toast({
          title: res.status === 429 ? "Too many attempts" : "Wrong passcode",
          description:
            data.error ??
            "Please check the host passcode and try again (it locks for 10 minutes after 6 failed attempts).",
          variant: "destructive",
        });
      }
    } finally {
      setChecking(false);
    }
  }

  if (!authed) {
    return (
      <div className="anim-fade-up mx-auto flex max-w-md flex-col items-center px-4 py-24">
        <div className="w-full rounded-2xl border border-border bg-card p-8 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-bark text-cream">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 text-center font-display text-2xl font-semibold text-bark">
            Host Dashboard
          </h1>
          <p className="mt-1.5 text-center text-sm text-muted-foreground">
            Manage bookings, block dates and read inquiries.
          </p>
          <form onSubmit={login} className="mt-6 space-y-4">
            <Input
              type="password" value={passcode} onChange={(e) => setPasscode(e.target.value)}
              placeholder="Host passcode" required aria-label="Host passcode"
            />
            <button
              type="submit" disabled={checking}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3 text-base font-semibold text-primary-foreground transition hover:bg-ember-dark disabled:opacity-60"
            >
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {checking ? "Checking…" : "Unlock dashboard"}
            </button>
            <p className="text-center text-xs text-muted-foreground">
              For the cottage host only · protected by rate limiting
            </p>
          </form>
        </div>
      </div>
    );
  }

  return <AdminDashboard onLogout={() => { sessionStorage.removeItem(PASSCODE_KEY); setAuthed(false); }} />;
}

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const { toast } = useToast();
  const setView = useStore((s) => s.setView);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blocked, setBlocked] = useState<Blocked[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [configReqs, setConfigReqs] = useState<ConfigReq[]>([]);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [blockDate, setBlockDate] = useState("");
  const [blockReason, setBlockReason] = useState("");
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("Guest requested cancellation");
  const [cancelling, setCancelling] = useState(false);
  const [testEmailTarget, setTestEmailTarget] = useState("vccottageooty@gmail.com");
  const [testEmailType, setTestEmailType] = useState<"booking" | "payment" | "cancellation">("booking");
  const [sendingTestEmail, setSendingTestEmail] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [b, bl, iq, cr, up] = await Promise.all([
        fetch("/api/bookings", { headers: hostHeaders() }),
        fetch("/api/blocked-dates", { headers: hostHeaders() }),
        fetch("/api/inquiries", { headers: hostHeaders() }),
        fetch("/api/config-requests", { headers: hostHeaders() }),
        fetch("/api/upload"),
      ]);
      if ([b, bl, iq, cr].some((r) => r.status === 401)) {
        onLogout();
        toast({
          title: "Session expired",
          description: "Please sign in again to view the dashboard.",
          variant: "destructive",
        });
        return;
      }
      const [bd, bld, iqd, crd, upd] = await Promise.all([
        b.json(),
        bl.json(),
        iq.json(),
        cr.json(),
        up.json().catch(() => ({ uploads: [] })),
      ]);
      setBookings(bd.bookings ?? []);
      setBlocked(bld.blocked ?? []);
      setInquiries(iqd.inquiries ?? []);
      setConfigReqs(crd.requests ?? []);
      setUploads(upd.uploads ?? []);
    } finally {
      setLoading(false);
    }
  }, [onLogout, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function submitCancellation() {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await fetch(`/api/bookings/${cancelTarget.id}`, {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({
          status: "CANCELLED",
          cancellationReason: cancelReason.trim() || "Cancelled by host",
        }),
      });
      if (res.ok) {
        toast({
          title: "Booking cancelled",
          description: "Dates freed and update email sent to guest.",
        });
        setCancelTarget(null);
        setCancelReason("Guest requested cancellation");
        load();
      } else {
        toast({ title: "Failed to cancel booking", variant: "destructive" });
      }
    } catch {
      toast({ title: "Failed to cancel booking", variant: "destructive" });
    } finally {
      setCancelling(false);
    }
  }

  async function reinstateBooking(id: string) {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH", headers: hostHeaders(),
      body: JSON.stringify({ status: "CONFIRMED" }),
    });
    if (res.ok) {
      toast({ title: "Booking reinstated" });
      load();
    }
  }

  async function verifyPayment(id: string) {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH", headers: hostHeaders(),
      body: JSON.stringify({ paymentStatus: "VERIFIED" }),
    });
    if (res.ok) {
      toast({ title: "Payment verified", description: "The UPI payment is marked as received." });
      load();
    }
  }

  async function addBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!blockDate) return;
    const res = await fetch("/api/blocked-dates", {
      method: "POST", headers: hostHeaders(),
      body: JSON.stringify({ date: blockDate, reason: blockReason || "Owner hold" }),
    });
    const data = await res.json();
    if (res.ok) {
      toast({ title: "Date blocked", description: `${formatDateShort(blockDate)} is now unavailable.` });
      setBlockDate(""); setBlockReason("");
      load();
    } else {
      toast({ title: "Couldn't block date", description: data.error, variant: "destructive" });
    }
  }

  async function removeBlock(date: string) {
    const res = await fetch(`/api/blocked-dates?date=${date}`, {
      method: "DELETE", headers: hostHeaders(),
    });
    if (res.ok) {
      toast({ title: "Date unblocked" });
      load();
    }
  }

  async function markInquiry(id: string, status: string) {
    const res = await fetch(`/api/inquiries/${id}`, {
      method: "PATCH", headers: hostHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) load();
  }

  async function markConfigReq(id: string, status: string) {
    const res = await fetch(`/api/config-requests/${id}`, {
      method: "PATCH", headers: hostHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) load();
  }

  async function deleteConfigReq(id: string) {
    const res = await fetch(`/api/config-requests/${id}`, {
      method: "DELETE", headers: hostHeaders(),
    });
    if (res.ok) {
      toast({ title: "Request discarded" });
      load();
    }
  }

  async function handleSendTestEmail(e: React.FormEvent) {
    e.preventDefault();
    setSendingTestEmail(true);
    try {
      const res = await fetch("/api/admin/email/send-test", {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify({
          type: testEmailType,
          email: testEmailTarget,
          guestName: "Host Admin Test",
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Test email dispatched!",
          description: `Sent ${testEmailType} template to ${testEmailTarget}. Check your inbox.`,
        });
      } else {
        toast({
          title: "Failed to send email",
          description: data.error || "Please verify your SMTP settings in .env.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Network error",
        description: "Could not connect to the server.",
        variant: "destructive",
      });
    } finally {
      setSendingTestEmail(false);
    }
  }

  const todayISO = toISODate(new Date());
  const upcoming = bookings
    .filter((b) => b.status === "CONFIRMED" && b.checkOut >= todayISO)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const revenue = bookings.filter((b) => b.status === "CONFIRMED").reduce((s, b) => s + b.totalAmount, 0);
  const guestNights = bookings
    .filter((b) => b.status === "CONFIRMED")
    .reduce((s, b) => s + b.nights, 0);
  const newInquiries = inquiries.filter((i) => i.status === "NEW").length;
  const newConfigReqs = configReqs.filter((c) => c.status === "NEW").length;
  const pendingPayments = bookings.filter(
    (b) => b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED"
  ).length;

  return (
    <div className="anim-fade-up mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-semibold text-bark">Host Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            VC Cottages · {upcoming.length} upcoming stay{upcoming.length !== 1 ? "s" : ""}
          </p>
        </div>
        <button
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-medium text-cocoa transition hover:bg-sand"
        >
          <LogOut className="h-4 w-4" /> Log out
        </button>
      </div>

      {/* Stats */}
      <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: <BookOpen className="h-5 w-5 text-ember" />, label: "Total bookings", value: bookings.filter((b) => b.status === "CONFIRMED").length },
          { icon: <IndianRupee className="h-5 w-5 text-pine" />, label: "Confirmed revenue", value: formatINR(revenue) },
          { icon: <Users className="h-5 w-5 text-gold" />, label: "Guest nights", value: guestNights },
          { icon: <Inbox className="h-5 w-5 text-cocoa" />, label: "New inquiries", value: newInquiries },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-5">
            {s.icon}
            <p className="mt-3 font-display text-2xl font-bold text-bark">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Tabs defaultValue="bookings" className="mt-8">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-x-1 gap-y-1 bg-sand p-1 sm:h-9 sm:w-fit sm:flex-nowrap sm:justify-center sm:gap-0 sm:p-[3px]">
          <TabsTrigger value="bookings" className="gap-1.5">
            <BookOpen className="h-4 w-4" /> Bookings
            {pendingPayments > 0 && (
              <span
                className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-bold text-bark"
                title="UPI payments waiting for verification"
              >
                {pendingPayments}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="calendar" className="gap-1.5">
            <CalendarOff className="h-4 w-4" /> Block dates
          </TabsTrigger>
          <TabsTrigger value="inquiries" className="gap-1.5">
            <Inbox className="h-4 w-4" /> Inquiries
            {newInquiries > 0 && (
              <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-ember text-[11px] font-bold text-primary-foreground">
                {newInquiries}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="requests" className="gap-1.5">
            <ListChecks className="h-4 w-4" /> Site requests
            {newConfigReqs > 0 && (
              <span className="ml-1 flex h-5 w-5 items-center justify-center rounded-full bg-ember text-[11px] font-bold text-primary-foreground">
                {newConfigReqs}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="uploads" className="gap-1.5">
            <Camera className="h-4 w-4" /> Guest Photos
            {uploads.length > 0 && (
              <span className="ml-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-sand px-1.5 text-[11px] font-bold text-bark">
                {uploads.length}
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="email" className="gap-1.5">
            <Mail className="h-4 w-4" /> Email &amp; Auto-mail
          </TabsTrigger>
        </TabsList>

        {/* Bookings tab */}
        <TabsContent value="bookings" className="mt-4">
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : bookings.length === 0 ? (
            <EmptyState icon={<BookOpen className="h-8 w-8" />} title="No bookings yet" text="New bookings will appear here instantly." />
          ) : (
            <>
              {/* Mobile: stacked cards */}
              <div className="nice-scroll max-h-[44rem] space-y-3 overflow-y-auto pr-1 md:hidden">
                {bookings.map((b) => (
                  <div
                    key={b.id}
                    className={cn("rounded-2xl border border-border bg-card p-4", b.status === "CANCELLED" && "opacity-50")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-ember">{b.confirmationCode}</span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                          b.mode === "ROOM" ? "bg-gold/15 text-gold-deep" : "bg-pine-soft text-pine"
                        )}
                      >
                        {b.mode === "ROOM" ? "Room" : "Villa"}
                      </span>
                    </div>
                    <p className="mt-1.5 font-medium text-bark">{b.guestName}</p>
                    <p className="text-xs text-muted-foreground">{b.guestPhone}</p>
                    <p className="mt-2 text-sm text-cocoa">
                      {formatDateShort(b.checkIn)}
                      <span className="text-muted-foreground"> → </span>
                      {formatDateShort(b.checkOut)}
                      <span className="text-muted-foreground"> · {b.nights}N · {b.guests} pax</span>
                    </p>
                    {b.mode === "ROOM" && b.roomType && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{b.roomType}</p>
                    )}
                    {b.specialRequests && (
                      <p className="mt-1.5 rounded-lg bg-sand/60 px-2.5 py-1.5 text-xs text-cocoa">
                        <span className="font-semibold text-bark">Requests: </span>
                        {b.specialRequests}
                      </p>
                    )}
                    <p className="mt-2 text-sm font-semibold text-bark">
                      {formatINR(b.totalAmount)}
                      <span className="ml-2 text-xs font-normal text-muted-foreground">
                        {b.paymentPlan === "ADVANCE"
                          ? `Paid ${formatINR(b.amountPaid)} · due ${formatINR(b.amountDue)}`
                          : "Paid in full"}
                      </span>
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {b.upiRef && (
                        <span
                          className="rounded-md bg-sand/70 px-2 py-1 font-mono text-[11px] text-cocoa"
                          title="UPI reference (UTR)"
                        >
                          UTR {b.upiRef}
                        </span>
                      )}
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                          b.paymentStatus === "VERIFIED" ? "bg-pine-soft text-pine" : "bg-gold-soft text-gold-deep"
                        )}
                      >
                        {b.paymentStatus === "VERIFIED" ? (
                          <>
                            <BadgeCheck className="h-3 w-3" /> Payment verified
                          </>
                        ) : (
                          <>
                            <Hourglass className="h-3 w-3" /> Payment pending check
                          </>
                        )}
                      </span>
                    </div>
                    {b.status === "CANCELLED" && b.cancellationReason && (
                      <div className="mt-2 rounded-lg bg-destructive/10 p-2 text-xs text-destructive">
                        <strong>Reason:</strong> {b.cancellationReason}
                      </div>
                    )}
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-3">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-1 text-xs font-semibold",
                          b.status === "CONFIRMED" ? "bg-pine-soft text-pine" : "bg-destructive/10 text-destructive"
                        )}
                      >
                        {b.status}
                      </span>
                      <span className="flex items-center gap-1.5">
                        {b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED" && (
                          <button
                            onClick={() => verifyPayment(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-pine/40 px-2.5 py-1.5 text-xs font-medium text-pine transition hover:bg-pine-soft"
                          >
                            <BadgeCheck className="h-3 w-3" /> Mark verified
                          </button>
                        )}
                        {b.status === "CONFIRMED" ? (
                          <button
                            onClick={() => {
                              setCancelTarget(b);
                              setCancelReason("Guest requested cancellation");
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-destructive/40 px-2.5 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive/10"
                          >
                            <X className="h-3 w-3" /> Cancel
                          </button>
                        ) : (
                          <button
                            onClick={() => reinstateBooking(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-pine/40 px-2.5 py-1.5 text-xs font-medium text-pine transition hover:bg-pine-soft"
                          >
                            <RotateCcw className="h-3 w-3" /> Reinstate
                          </button>
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop: table */}
              <div className="nice-scroll hidden max-h-[36rem] overflow-x-auto overflow-y-auto rounded-2xl border border-border md:block">
                <table className="w-full min-w-[880px] text-left text-sm">
                <thead className="sticky top-0 bg-sand text-xs uppercase tracking-wider text-cocoa">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Guest</th>
                    <th className="px-4 py-3">Dates</th>
                    <th className="px-4 py-3">Nights</th>
                    <th className="px-4 py-3">Room / Villa</th>
                    <th className="px-4 py-3">Pax</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border bg-card">
                  {bookings.map((b) => (
                    <tr key={b.id} className={cn(b.status === "CANCELLED" && "opacity-50")}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-ember">{b.confirmationCode}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-bark">{b.guestName}</p>
                        <p className="text-xs text-muted-foreground">{b.guestPhone}</p>
                        {b.specialRequests && (
                          <p className="mt-1 max-w-[16rem] text-xs text-cocoa" title={b.specialRequests}>
                            <span className="font-semibold">Req:</span> {b.specialRequests}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {formatDateShort(b.checkIn)}
                        <span className="text-muted-foreground"> → </span>
                        {formatDateShort(b.checkOut)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-bark">{b.nights}</td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-semibold",
                            b.mode === "ROOM" ? "bg-gold/15 text-gold-deep" : "bg-pine-soft text-pine"
                          )}
                        >
                          {b.mode === "ROOM" ? "Room" : "Villa"}
                        </span>
                        {b.mode === "ROOM" && b.roomType && (
                          <span className="mt-1 block text-[11px] text-muted-foreground">{b.roomType}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">{b.guests}</td>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{formatINR(b.totalAmount)}</p>
                        <p className="text-xs text-muted-foreground">
                          {b.paymentPlan === "ADVANCE"
                            ? `Paid ${formatINR(b.amountPaid)} · due ${formatINR(b.amountDue)}`
                            : "Paid in full"}
                        </p>
                        {b.upiRef && (
                          <p className="mt-0.5 font-mono text-[11px] text-cocoa" title="UPI reference (UTR)">
                            UTR {b.upiRef}
                          </p>
                        )}
                        <span
                          className={cn(
                            "mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                            b.paymentStatus === "VERIFIED" ? "bg-pine-soft text-pine" : "bg-gold-soft text-gold-deep"
                          )}
                        >
                          {b.paymentStatus === "VERIFIED" ? (
                            <>
                              <BadgeCheck className="h-3 w-3" /> Payment verified
                            </>
                          ) : (
                            <>
                              <Hourglass className="h-3 w-3" /> Pending check
                            </>
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-1 text-xs font-semibold",
                            b.status === "CONFIRMED" ? "bg-pine-soft text-pine" : "bg-destructive/10 text-destructive"
                          )}
                        >
                          {b.status}
                        </span>
                        {b.status === "CANCELLED" && b.cancellationReason && (
                          <span
                            className="mt-1 block max-w-[140px] truncate text-[11px] text-destructive italic"
                            title={b.cancellationReason}
                          >
                            Reason: {b.cancellationReason}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED" && (
                            <button
                              onClick={() => verifyPayment(b.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-pine/40 px-2.5 py-1.5 text-xs font-medium text-pine transition hover:bg-pine-soft"
                            >
                              <BadgeCheck className="h-3 w-3" /> Mark verified
                            </button>
                          )}
                          {b.status === "CONFIRMED" ? (
                            <button
                              onClick={() => {
                                setCancelTarget(b);
                                setCancelReason("Guest requested cancellation");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-destructive/40 px-2.5 py-1.5 text-xs font-medium text-destructive transition hover:bg-destructive/10"
                            >
                              <X className="h-3 w-3" /> Cancel
                            </button>
                          ) : (
                            <button
                              onClick={() => reinstateBooking(b.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-pine/40 px-2.5 py-1.5 text-xs font-medium text-pine transition hover:bg-pine-soft"
                            >
                              <RotateCcw className="h-3 w-3" /> Reinstate
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
                </table>
              </div>
            </>
          )}
        </TabsContent>

        {/* Block dates tab */}
        <TabsContent value="calendar" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-card p-6">
              <h3 className="font-display text-lg font-semibold text-bark">Block a date</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Owner stays, maintenance, buffer days — guests can&apos;t book blocked dates.
              </p>
              <form onSubmit={addBlock} className="mt-5 space-y-3">
                <Input
                  type="date" value={blockDate} required
                  min={todayISO}
                  onChange={(e) => setBlockDate(e.target.value)}
                  aria-label="Date to block"
                />
                <Input
                  value={blockReason} onChange={(e) => setBlockReason(e.target.value)}
                  placeholder="Reason (optional) — e.g. owner weekend"
                  aria-label="Reason"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-xl bg-bark px-6 py-2.5 text-sm font-semibold text-cream transition hover:bg-bark/90"
                >
                  <Ban className="h-4 w-4" /> Block date
                </button>
              </form>
            </div>
            <div className="rounded-2xl border border-border bg-card p-6">
              <h3 className="font-display text-lg font-semibold text-bark">
                Blocked dates ({blocked.length})
              </h3>
              {blocked.length === 0 ? (
                <p className="mt-3 text-sm text-muted-foreground">Nothing blocked — calendar fully open.</p>
              ) : (
                <ul className="nice-scroll mt-4 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {blocked
                    .slice()
                    .sort((a, b) => a.date.localeCompare(b.date))
                    .map((d) => (
                      <li
                        key={d.id}
                        className="flex items-center justify-between rounded-xl bg-sand/60 px-4 py-2.5"
                      >
                        <span className="text-sm">
                          <span className="font-semibold text-bark">{formatDateShort(d.date)}</span>
                          <span className="ml-2 text-xs text-muted-foreground">{d.reason ?? "Owner hold"}</span>
                        </span>
                        <button
                          onClick={() => removeBlock(d.date)}
                          className="rounded-lg p-1.5 text-destructive transition hover:bg-destructive/10"
                          aria-label={`Unblock ${d.date}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                </ul>
              )}
              <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarCheck2 className="h-3.5 w-3.5" /> Confirmed bookings also block their nights automatically.
              </p>
            </div>
          </div>
        </TabsContent>

        {/* Inquiries tab */}
        <TabsContent value="inquiries" className="mt-4">
          {inquiries.length === 0 ? (
            <EmptyState icon={<Inbox className="h-8 w-8" />} title="Inbox zero" text="Guest inquiries from the contact form will land here." />
          ) : (
            <div className="nice-scroll max-h-[36rem] space-y-3 overflow-y-auto pr-1">
              {inquiries.map((q) => (
                <div
                  key={q.id}
                  className={cn(
                    "rounded-2xl border bg-card p-5",
                    q.status === "NEW" ? "border-ember/40 shadow-sm" : "border-border"
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-bark">
                        {q.name}
                        {q.status === "NEW" && (
                          <span className="ml-2 rounded-full bg-ember px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                            New
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {q.email} · {q.phone || "no phone"} ·{" "}
                        {new Date(q.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {q.status === "NEW" && (
                        <button
                          onClick={() => markInquiry(q.id, "READ")}
                          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-cocoa transition hover:bg-sand"
                        >
                          Mark read
                        </button>
                      )}
                      {q.status !== "RESOLVED" && (
                        <button
                          onClick={() => markInquiry(q.id, "RESOLVED")}
                          className="rounded-lg border border-pine/40 px-3 py-1.5 text-xs font-medium text-pine transition hover:bg-pine-soft"
                        >
                          Resolve
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-cocoa">{q.message}</p>
                </div>
              ))}
            </div>
          )}
        </TabsContent>
        {/* Site configuration requests tab */}
        <TabsContent value="requests" className="mt-4">
          <p className="mb-4 rounded-xl bg-sand/60 px-4 py-3 text-sm text-cocoa">
            Changes the owner saved on the{" "}
            <button onClick={() => setView("config")} className="font-semibold text-ember underline underline-offset-2">
              Website Configuration
            </button>{" "}
            page land here. Mark each one as you start / finish it — nothing on the guest-facing
            site changes until these are confirmed.
          </p>
          {configReqs.length === 0 ? (
            <EmptyState
              icon={<ListChecks className="h-8 w-8" />}
              title="No configuration requests yet"
              text="When the owner saves changes on the Website Configuration page, they appear here."
            />
          ) : (
            <div className="nice-scroll max-h-[36rem] space-y-3 overflow-y-auto pr-1">
              {configReqs.map((c) => (
                <div
                  key={c.id}
                  className={cn(
                    "rounded-2xl border bg-card p-5",
                    c.status === "NEW" ? "border-ember/40 shadow-sm" : "border-border"
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-bark">
                        {c.label}
                        <span className="ml-2 rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cocoa">
                          {c.section}
                        </span>
                        {c.status === "NEW" && (
                          <span className="ml-2 rounded-full bg-ember px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                            New
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {c.clientName} · {c.clientContact} ·{" "}
                        {new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <div className="flex gap-2">
                      {c.status === "NEW" && (
                        <button
                          onClick={() => markConfigReq(c.id, "IN_PROGRESS")}
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-cocoa transition hover:bg-sand"
                        >
                          <Wrench className="h-3 w-3" /> Start
                        </button>
                      )}
                      {c.status !== "DONE" && (
                        <button
                          onClick={() => markConfigReq(c.id, "DONE")}
                          className="inline-flex items-center gap-1 rounded-lg border border-pine/40 px-3 py-1.5 text-xs font-medium text-pine transition hover:bg-pine-soft"
                        >
                          <CheckCheck className="h-3 w-3" /> Done
                        </button>
                      )}
                      <button
                        onClick={() => deleteConfigReq(c.id)}
                        className="rounded-lg p-1.5 text-destructive transition hover:bg-destructive/10"
                        aria-label="Discard request"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <p className="rounded-lg bg-sand/60 px-3 py-2 text-xs leading-relaxed text-cocoa">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Currently</span>
                      {c.currentValue}
                    </p>
                    <p className="rounded-lg bg-ember-soft/40 px-3 py-2 text-xs leading-relaxed text-bark">
                      <span className="block text-[10px] font-bold uppercase tracking-wider text-ember">Change to</span>
                      {c.requestedValue}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Guest Photos tab (Cloudflare R2) */}
        <TabsContent value="uploads" className="mt-4">
          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : uploads.length === 0 ? (
            <EmptyState
              icon={<Camera className="h-8 w-8" />}
              title="No guest uploads yet"
              text="Photos uploaded by visitors on the gallery page will appear here."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {uploads.map((u) => (
                <div
                  key={u.id}
                  className="group overflow-hidden rounded-xl border border-border bg-card shadow-sm transition hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-sand/40">
                    <img
                      src={u.url}
                      alt={u.caption || "Guest upload"}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-bark">
                        {u.guestName || "Anonymous Guest"}
                      </p>
                      <a
                        href={u.url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg p-1 text-muted-foreground hover:bg-sand hover:text-bark"
                        title="View full image"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                    {u.caption && (
                      <p className="mt-1 text-xs text-cocoa italic">&ldquo;{u.caption}&rdquo;</p>
                    )}
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      {new Date(u.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Email & Auto-mail tab */}
        <TabsContent value="email" className="mt-4 space-y-6">
          {/* Status banner */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-semibold text-bark">Automated Email Engine (SMTP)</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Connected to Gmail SMTP · Authenticated as <strong className="font-mono text-bark">vccottageooty@gmail.com</strong>
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <BadgeCheck className="h-3.5 w-3.5" /> Engine Active &amp; Ready
              </span>
            </div>
            <p className="mt-4 text-xs text-muted-foreground leading-relaxed">
              Whenever a guest reserves a stay, verifies a UPI transfer, or cancels a booking, an authentic luxury branded HTML email with the gold crest logo is automatically dispatched from reception. New booking &amp; contact inquiries also trigger instant alerts to host email.
            </p>
          </div>

          {/* Template Previews Grid */}
          <div>
            <h4 className="font-display text-base font-semibold text-bark mb-3">Live Template Previews</h4>
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between shadow-xs">
                <div>
                  <span className="inline-block rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    Booking Placed
                  </span>
                  <h5 className="mt-2 text-sm font-semibold text-bark">Reservation Received</h5>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Sent instantly to the guest when they complete the checkout form on the site.
                  </p>
                </div>
                <a
                  href="/api/admin/email/preview?type=booking"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs font-semibold text-bark hover:bg-secondary transition"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview Template <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between shadow-xs">
                <div>
                  <span className="inline-block rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                    Payment Verified
                  </span>
                  <h5 className="mt-2 text-sm font-semibold text-bark">Official Payment Receipt</h5>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Sent automatically when Reception clicks &ldquo;Verify payment&rdquo; in the bookings table.
                  </p>
                </div>
                <a
                  href="/api/admin/email/preview?type=payment"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs font-semibold text-bark hover:bg-secondary transition"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview Template <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </div>

              <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between shadow-xs">
                <div>
                  <span className="inline-block rounded-full bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    Cancellation Notice
                  </span>
                  <h5 className="mt-2 text-sm font-semibold text-bark">Reservation Cancelled</h5>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Includes the host&apos;s custom reason and refund instructions for advance payments.
                  </p>
                </div>
                <a
                  href="/api/admin/email/preview?type=cancellation"
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-secondary/60 px-3 py-2 text-xs font-semibold text-bark hover:bg-secondary transition"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview Template <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </div>
            </div>
          </div>

          {/* Test Email Dispatcher */}
          <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
            <h4 className="font-display text-base font-semibold text-bark">Send a Live Test Email</h4>
            <p className="text-xs text-muted-foreground mt-0.5">
              Verify your SMTP connection and test how the luxury design renders in your personal inbox (Gmail, Apple Mail, Outlook).
            </p>

            <form onSubmit={handleSendTestEmail} className="mt-4 grid gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="testEmailType" className="text-xs font-semibold text-bark">
                  Email Template
                </Label>
                <select
                  id="testEmailType"
                  value={testEmailType}
                  onChange={(e) => setTestEmailType(e.target.value as any)}
                  className="mt-1.5 h-10 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-xs focus:outline-none focus:ring-1 focus:ring-ring"
                >
                  <option value="booking">Reservation Confirmed</option>
                  <option value="payment">Payment Verified Receipt</option>
                  <option value="cancellation">Cancellation Notice</option>
                </select>
              </div>

              <div>
                <Label htmlFor="testEmailTarget" className="text-xs font-semibold text-bark">
                  Recipient Email
                </Label>
                <Input
                  id="testEmailTarget"
                  type="email"
                  value={testEmailTarget}
                  onChange={(e) => setTestEmailTarget(e.target.value)}
                  placeholder="name@gmail.com"
                  className="mt-1.5"
                  required
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={sendingTestEmail}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-bark px-4 text-xs font-semibold text-cream shadow-sm hover:bg-bark/90 disabled:opacity-50 transition"
                >
                  {sendingTestEmail ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Dispatching...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" /> Dispatch Test Email
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </TabsContent>
      </Tabs>

      {/* ── Host Cancellation Dialog with Reason ── */}
      <Dialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-xl text-bark">Cancel Reservation</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {cancelTarget && (
                <span>
                  Guest: <strong className="text-bark">{cancelTarget.guestName}</strong> ({cancelTarget.confirmationCode}) · {formatDateShort(cancelTarget.checkIn)} → {formatDateShort(cancelTarget.checkOut)}
                </span>
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2">
            <div>
              <Label htmlFor="cancel-reason" className="text-xs font-semibold text-cocoa">
                Reason for cancellation (included in customer update email)
              </Label>
              <Textarea
                id="cancel-reason"
                rows={3}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="e.g. Guest requested cancellation / Maintenance / Weather"
                className="mt-1.5"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-muted-foreground">Quick reason presets:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  "Guest requested cancellation",
                  "Dates unavailable / Maintenance",
                  "Payment not received",
                  "Weather / Travel disruption",
                  "Rescheduled to different dates",
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setCancelReason(preset)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 text-[11px] transition",
                      cancelReason === preset
                        ? "border-ember bg-ember/10 font-semibold text-ember"
                        : "border-border text-muted-foreground hover:bg-sand hover:text-bark"
                    )}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <p className="rounded-lg bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-900 dark:text-amber-200">
              Cancelling will free up the dates on the availability calendar and dispatch an automatic update email to <strong className="font-mono">{cancelTarget?.guestEmail}</strong>.
            </p>
          </div>

          <DialogFooter className="gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
              className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-bark hover:bg-sand"
            >
              Keep Reservation
            </button>
            <button
              type="button"
              onClick={submitCancellation}
              disabled={cancelling}
              className="inline-flex items-center gap-1.5 rounded-xl bg-destructive px-4 py-2 text-xs font-semibold text-destructive-foreground transition hover:bg-destructive/90 disabled:opacity-50"
            >
              {cancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Confirm Cancellation</span>
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EmptyState({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-sand text-cocoa">
        {icon}
      </span>
      <h3 className="mt-4 font-display text-lg font-semibold text-bark">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
