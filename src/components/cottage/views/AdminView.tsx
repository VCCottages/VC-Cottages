"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Lock, Loader2, LogOut, CalendarOff, CalendarCheck2, Inbox, BookOpen,
  IndianRupee, Users, X, RotateCcw, Ban, ListChecks, Wrench, CheckCheck, BadgeCheck, Hourglass,
  Camera, ExternalLink, Mail, Send, Eye, EyeOff, ShieldCheck, Download, Search, Filter,
  Phone, MessageSquare, RefreshCw, Smartphone, Bell, BellRing, Wifi, WifiOff, BarChart3,
  Calendar, EyeIcon, Menu, Star, ImagePlus
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TodaysOperations } from "../admin/TodaysOperations";
import { InteractiveCalendar } from "../admin/InteractiveCalendar";
import { AnalyticsTab } from "../admin/AnalyticsTab";
import { PushNotificationCard } from "../admin/PushNotificationCard";
import { BookingVoucherDialog } from "../admin/BookingVoucherDialog";
import { EmailTemplateManager } from "../admin/EmailTemplateManager";
import { ReviewsManager } from "../admin/ReviewsManager";
import { PropertyMediaManager } from "../admin/PropertyMediaManager";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import type { AdminBooking as Booking, BlockedDateRecord as Blocked } from "@/types/admin";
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
  const [showPasscode, setShowPasscode] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    // Check local storage or existing HttpOnly server-side cookie
    if (sessionStorage.getItem(PASSCODE_KEY)) {
      setAuthed(true);
    } else {
      fetch("/api/admin/auth")
        .then((r) => {
          if (r.ok) setAuthed(true);
        })
        .catch(() => {});
    }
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
            "Please check the host passcode and try again (locks for 10 minutes after 5 failed attempts).",
          variant: "destructive",
        });
      }
    } finally {
      setChecking(false);
    }
  }

  const handleLogout = async () => {
    try {
      await fetch("/api/admin/auth", { method: "DELETE" });
    } catch {}
    sessionStorage.removeItem(PASSCODE_KEY);
    setAuthed(false);
  };

  if (!authed) {
    return (
      <div className="anim-fade-up mx-auto flex w-full max-w-md min-w-0 flex-col items-center px-3 sm:px-4 py-16 sm:py-24">
        <div className="w-full rounded-2xl border border-border bg-card p-8 shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-bark text-cream">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-5 text-center font-display text-2xl font-semibold text-bark">
            Host Dashboard PWA
          </h1>
          <p className="mt-1.5 text-center text-sm text-muted-foreground">
            Manage bookings, live push alerts, calendar holds and guest inquiries.
          </p>
          <form onSubmit={login} className="mt-6 space-y-4">
            <div>
              <label htmlFor="host-passcode" className="sr-only">
                Host passcode
              </label>
              <div className="relative">
                <Input
                  id="host-passcode"
                  type={showPasscode ? "text" : "password"}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Host passcode"
                  required
                  aria-label="Host passcode"
                  autoComplete="current-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-bark transition"
                  aria-label={showPasscode ? "Hide passcode" : "Show passcode"}
                >
                  {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={checking}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3 text-base font-semibold text-primary-foreground transition hover:bg-ember-dark disabled:opacity-60"
            >
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {checking ? "Checking…" : "Unlock dashboard"}
            </button>
            <p className="text-center text-xs text-muted-foreground">
              For VC Cottages host only · Protected by rate limiting &amp; session security
            </p>
          </form>
        </div>
      </div>
    );
  }

  return <AdminDashboard onLogout={handleLogout} />;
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
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [isOnline, setIsOnline] = useState(true);
  const [activeTab, setActiveTab] = useState("bookings");
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  // Search & Filtering state
  const [searchQuery, setSearchQuery] = useState("");
  const [propertyFilter, setPropertyFilter] = useState<"ALL" | "ooty-royal-misty" | "vc-royal-blossom">("ALL");
  const [modeFilter, setModeFilter] = useState<"ALL" | "VILLA" | "ROOM">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CONFIRMED" | "CANCELLED">("ALL");
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | "VERIFIED" | "PENDING">("ALL");
  const [timeFilter, setTimeFilter] = useState<"ALL" | "UPCOMING" | "PAST">("ALL");

  function getBookingProperty(b: Booking) {
    const isBlossom =
      b.confirmationCode.startsWith("VC-RB-") ||
      (b.roomType?.toLowerCase().includes("royal blossom") ?? false) ||
      (b.specialRequests?.toLowerCase().includes("royal blossom") ?? false);
    return {
      id: isBlossom ? "vc-royal-blossom" : "ooty-royal-misty",
      name: isBlossom ? "VC Royal Blossom Villa" : "Ooty Royal Misty Retreat",
      badge: isBlossom ? "Royal Blossom" : "Royal Misty",
      isBlossom,
    };
  }

  // Selected Booking for Voucher Modal
  const [selectedVoucher, setSelectedVoucher] = useState<Booking | null>(null);

  // Cancellation Modal State
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("Guest requested cancellation");
  const [cancelling, setCancelling] = useState(false);

  // PWA and Push state
  const { isSubscribed, deviceCount } = usePushNotifications();
  const { canInstall, isStandalone, promptInstall } = usePwaInstall();

  // Network state listeners
  useEffect(() => {
    setIsOnline(navigator.onLine);
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const load = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setRefreshing(true);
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
      setLastRefreshed(new Date());
    } finally {
      setLoading(false);
      setRefreshing(false);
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
        load(true);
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
      load(true);
    }
  }

  async function verifyPayment(id: string) {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH", headers: hostHeaders(),
      body: JSON.stringify({ paymentStatus: "VERIFIED" }),
    });
    if (res.ok) {
      toast({ title: "Payment verified", description: "The UPI payment is marked as received." });
      load(true);
    }
  }

  async function addBlock(date: string, reason: string) {
    const res = await fetch("/api/blocked-dates", {
      method: "POST", headers: hostHeaders(),
      body: JSON.stringify({ date, reason: reason || "Owner hold" }),
    });
    const data = await res.json();
    if (res.ok) {
      toast({ title: "Date blocked", description: `${formatDateShort(date)} is now unavailable.` });
      load(true);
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
      load(true);
    }
  }

  async function markInquiry(id: string, status: string) {
    const res = await fetch(`/api/inquiries/${id}`, {
      method: "PATCH", headers: hostHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) load(true);
  }

  async function markConfigReq(id: string, status: string) {
    const res = await fetch(`/api/config-requests/${id}`, {
      method: "PATCH", headers: hostHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) load(true);
  }

  async function deleteConfigReq(id: string) {
    const res = await fetch(`/api/config-requests/${id}`, {
      method: "DELETE", headers: hostHeaders(),
    });
    if (res.ok) {
      toast({ title: "Request discarded" });
      load(true);
    }
  }

  // Export Bookings to CSV
  function exportCSV() {
    const headers = [
      "Confirmation Code",
      "Guest Name",
      "Phone",
      "Email",
      "Mode",
      "Room Type",
      "Check In",
      "Check Out",
      "Nights",
      "Guests",
      "Total Amount",
      "Amount Paid",
      "Amount Due",
      "Payment Plan",
      "Payment Status",
      "UPI UTR",
      "Booking Status",
      "Special Requests",
      "Created Date",
    ];

    const rows = filteredBookings.map((b) => [
      b.confirmationCode,
      `"${b.guestName.replace(/"/g, '""')}"`,
      `"${b.guestPhone}"`,
      `"${b.guestEmail}"`,
      b.mode,
      `"${b.roomType || ""}"`,
      b.checkIn,
      b.checkOut,
      b.nights,
      b.guests,
      b.totalAmount,
      b.amountPaid,
      b.amountDue,
      b.paymentPlan,
      b.paymentStatus,
      `"${b.upiRef || ""}"`,
      b.status,
      `"${(b.specialRequests || "").replace(/"/g, '""')}"`,
      b.createdAt,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `vc-cottages-bookings-${toISODate(new Date())}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Exported CSV", description: `${filteredBookings.length} booking records exported.` });
  }

  const todayISO = toISODate(new Date());

  // Filtered Bookings for the search / filter bar
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesName = b.guestName.toLowerCase().includes(q);
        const matchesCode = b.confirmationCode.toLowerCase().includes(q);
        const matchesPhone = b.guestPhone.includes(q);
        const matchesEmail = b.guestEmail.toLowerCase().includes(q);
        const matchesUtr = (b.upiRef ?? "").toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesPhone && !matchesEmail && !matchesUtr) {
          return false;
        }
      }

      // Property filter
      if (propertyFilter !== "ALL") {
        const prop = getBookingProperty(b);
        if (prop.id !== propertyFilter) return false;
      }

      // Mode filter
      if (modeFilter !== "ALL") {
        if (modeFilter === "VILLA" && b.mode !== "VILLA" && b.mode !== "villa") return false;
        if (modeFilter === "ROOM" && b.mode !== "ROOM" && b.mode !== "room") return false;
      }

      // Status filter
      if (statusFilter !== "ALL") {
        if (b.status !== statusFilter) return false;
      }

      // Payment filter
      if (paymentFilter !== "ALL") {
        if (paymentFilter === "VERIFIED" && b.paymentStatus !== "VERIFIED") return false;
        if (paymentFilter === "PENDING" && b.paymentStatus === "VERIFIED") return false;
      }

      // Timeframe filter
      if (timeFilter === "UPCOMING") {
        if (b.checkOut < todayISO || b.status !== "CONFIRMED") return false;
      } else if (timeFilter === "PAST") {
        if (b.checkOut >= todayISO) return false;
      }

      return true;
    });
  }, [bookings, searchQuery, propertyFilter, modeFilter, statusFilter, paymentFilter, timeFilter, todayISO]);

  const upcoming = bookings
    .filter((b) => b.status === "CONFIRMED" && b.checkOut >= todayISO)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn));
  const confirmedBookings = bookings.filter((b) => b.status === "CONFIRMED");
  const activeBookingsCount = bookings.filter((b) => b.status !== "CANCELLED").length;
  const verifiedRevenue = confirmedBookings
    .filter((b) => b.paymentStatus === "VERIFIED")
    .reduce((s, b) => s + b.amountPaid, 0);
  const pendingRevenue = confirmedBookings
    .filter((b) => b.paymentStatus !== "VERIFIED")
    .reduce((s, b) => s + b.amountPaid, 0);
  const revenue = confirmedBookings.reduce((s, b) => s + b.totalAmount, 0);
  const guestNights = confirmedBookings.reduce((s, b) => s + b.nights, 0);
  const newInquiries = inquiries.filter((i) => i.status === "NEW").length;
  const newConfigReqs = configReqs.filter((c) => c.status === "NEW").length;
  const pendingPayments = bookings.filter(
    (b) => b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED"
  ).length;

  const groupedTabs = useMemo(() => [
    {
      category: "Stays & Operations",
      items: [
        {
          id: "bookings",
          label: "Bookings",
          description: "Guest directory, check-ins, payments & vouchers",
          icon: <BookOpen className="h-4 w-4" />,
          badge: pendingPayments > 0 ? `${pendingPayments} to verify` : `${activeBookingsCount} active`,
          badgeColor: pendingPayments > 0 ? "bg-gold text-bark" : "bg-sand text-bark",
        },
        {
          id: "calendar",
          label: "Visual Calendar",
          description: "Occupancy grid, room status & owner hold dates",
          icon: <Calendar className="h-4 w-4" />,
          badge: blocked.length > 0 ? `${blocked.length} holds` : null,
          badgeColor: "bg-sand text-bark",
        },
      ],
    },
    {
      category: "Guest Communications",
      items: [
        {
          id: "inquiries",
          label: "Guest Inquiries",
          description: "Contact form messages from website visitors",
          icon: <Inbox className="h-4 w-4" />,
          badge: newInquiries > 0 ? `${newInquiries} new` : null,
          badgeColor: "bg-ember text-primary-foreground",
        },
        {
          id: "email",
          label: "Email & Auto-mail",
          description: "Edit live booking confirmations, receipts & review templates",
          icon: <Mail className="h-4 w-4 text-ember" />,
          badge: "SMTP Active",
          badgeColor: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
        },
      ],
    },
    {
      category: "Business & Alerts",
      items: [
        {
          id: "analytics",
          label: "Analytics & Revenue",
          description: "Gross revenue, average stay length & financial performance",
          icon: <BarChart3 className="h-4 w-4" />,
          badge: null,
          badgeColor: "",
        },
        {
          id: "push",
          label: "PWA & Push Alerts",
          description: "Instant booking push alerts & registered host devices",
          icon: isSubscribed ? <BellRing className="h-4 w-4 text-emerald-600" /> : <Bell className="h-4 w-4" />,
          badge: deviceCount > 0 ? `${deviceCount} device${deviceCount !== 1 ? "s" : ""}` : null,
          badgeColor: "bg-sand text-bark",
        },
      ],
    },
    {
      category: "Content & Website",
      items: [
        {
          id: "media",
          label: "Property Media",
          description: "Upload, view & remove photos for Royal Misty & Royal Blossom",
          icon: <ImagePlus className="h-4 w-4 text-emerald-600" />,
          badge: null,
          badgeColor: "",
        },
        {
          id: "uploads",
          label: "Guest Photos",
          description: "Photos uploaded to Cloudflare R2 gallery by guests",
          icon: <Camera className="h-4 w-4" />,
          badge: uploads.length > 0 ? `${uploads.length} photos` : null,
          badgeColor: "bg-sand text-bark",
        },
        {
          id: "requests",
          label: "Site Requests",
          description: "Website config change requests saved by owner",
          icon: <ListChecks className="h-4 w-4" />,
          badge: newConfigReqs > 0 ? `${newConfigReqs} new` : null,
          badgeColor: "bg-ember text-primary-foreground",
        },
      ],
    },
  ], [activeBookingsCount, blocked.length, pendingPayments, newInquiries, isSubscribed, deviceCount, uploads.length, newConfigReqs]);

  return (
    <div className="anim-fade-up mx-auto max-w-6xl px-3 sm:px-6 py-6 sm:py-8 space-y-6 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Top Bar: Title, PWA & Sync Status, Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-bark">Host Dashboard</h1>
            {isStandalone && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                <Smartphone className="h-3 w-3" /> PWA App
              </span>
            )}
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                isOnline ? "bg-emerald-500/15 text-emerald-700" : "bg-rose-500/15 text-rose-700"
              )}
            >
              {isOnline ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
              {isOnline ? "Online" : "Offline"}
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            VC Cottages Coonoor · {upcoming.length} upcoming stay{upcoming.length !== 1 ? "s" : ""} · Synced {lastRefreshed.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Side Menu Button */}
          <button
            type="button"
            onClick={() => setIsMenuOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-semibold text-cocoa transition hover:bg-sand hover:text-bark shadow-2xs"
            title="Open side menu for all tabs"
          >
            <Menu className="h-3.5 w-3.5 text-ember" />
            <span>All Tabs Menu</span>
            {(pendingPayments > 0 || newInquiries > 0 || newConfigReqs > 0) && (
              <span className="h-2 w-2 rounded-full bg-ember animate-pulse" />
            )}
          </button>

          {canInstall && !isStandalone && (
            <button
              onClick={promptInstall}
              className="inline-flex items-center gap-1.5 rounded-full bg-pine px-3.5 py-1.5 text-xs font-semibold text-cream shadow-xs transition hover:bg-pine/90"
            >
              <Download className="h-3.5 w-3.5" /> Install App
            </button>
          )}

          <button
            onClick={() => setActiveTab("media")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
              activeTab === "media"
                ? "border-emerald-600 bg-emerald-600 text-cream font-semibold shadow-xs"
                : "border-border bg-card text-cocoa hover:bg-sand hover:text-bark"
            )}
            title="Upload and manage property photos"
          >
            <ImagePlus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Media &amp; Photos</span>
          </button>

          <button
            onClick={() => setActiveTab("email")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
              activeTab === "email"
                ? "border-ember bg-ember text-cream font-semibold shadow-xs"
                : "border-border bg-card text-cocoa hover:bg-sand hover:text-bark"
            )}
            title="Edit automated email templates"
          >
            <Mail className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Mail Templates</span>
          </button>

          <button
            onClick={() => load(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-cocoa transition hover:bg-sand"
            title="Refresh dashboard data"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin text-ember")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-cocoa transition hover:bg-sand"
          >
            <LogOut className="h-3.5 w-3.5" /> Log out
          </button>
        </div>
      </div>

      {/* Front Desk Live Operations Bar (Arrivals, Departures, In-House) */}
      <TodaysOperations bookings={bookings} onSelectBooking={(b) => setSelectedVoucher(b)} />

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { icon: <BookOpen className="h-5 w-5 text-ember" />, label: "Active bookings", value: activeBookingsCount },
          {
            icon: <IndianRupee className="h-5 w-5 text-pine" />,
            label: pendingRevenue > 0 ? `Verified (₹${pendingRevenue.toLocaleString("en-IN")} pending)` : "Verified bank collections",
            value: formatINR(verifiedRevenue),
          },
          { icon: <Users className="h-5 w-5 text-gold-deep" />, label: "Guest nights hosted", value: guestNights },
          { icon: <Inbox className="h-5 w-5 text-cocoa" />, label: "Pending inquiries", value: newInquiries },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
            {s.icon}
            <p className="mt-3 font-display text-2xl font-bold text-bark">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Main Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4">
        <div className="w-full overflow-x-auto pb-1.5 scrollbar-none">
          <TabsList className="inline-flex h-auto min-h-11 items-center justify-start gap-1 rounded-2xl border border-border/80 bg-card p-1.5 shadow-2xs">
            <TabsTrigger
              value="bookings"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <BookOpen className="h-4 w-4" /> Bookings ({activeBookingsCount})
              {pendingPayments > 0 && (
                <span
                  className="ml-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-bold text-bark"
                  title="UPI payments waiting for verification"
                >
                  {pendingPayments}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="calendar"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <Calendar className="h-4 w-4" /> Visual Calendar
            </TabsTrigger>

            <TabsTrigger
              value="inquiries"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <Inbox className="h-4 w-4" /> Inquiries
              {newInquiries > 0 && (
                <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-ember text-[10px] font-bold text-primary-foreground">
                  {newInquiries}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="email"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <Mail className="h-4 w-4 text-ember" /> Email &amp; Auto-mail
            </TabsTrigger>

            <TabsTrigger
              value="reviews"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <Star className="h-4 w-4 fill-gold text-gold" /> Customer Reviews
            </TabsTrigger>

            <TabsTrigger
              value="analytics"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <BarChart3 className="h-4 w-4" /> Analytics &amp; Revenue
            </TabsTrigger>

            <TabsTrigger
              value="push"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              {isSubscribed ? <BellRing className="h-4 w-4 text-emerald-600" /> : <Bell className="h-4 w-4" />}
              PWA &amp; Push
              {deviceCount > 0 && (
                <span className="ml-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sand px-1 text-[10px] font-bold text-bark">
                  {deviceCount}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="media"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <ImagePlus className="h-4 w-4 text-emerald-600" /> Property Media
            </TabsTrigger>

            <TabsTrigger
              value="uploads"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <Camera className="h-4 w-4" /> Guest Photos
              {uploads.length > 0 && (
                <span className="ml-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-sand px-1 text-[10px] font-bold text-bark">
                  {uploads.length}
                </span>
              )}
            </TabsTrigger>

            <TabsTrigger
              value="requests"
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap transition-all data-[state=active]:bg-sand data-[state=active]:text-bark data-[state=active]:shadow-xs data-[state=active]:font-semibold text-muted-foreground hover:text-bark hover:bg-sand/50"
            >
              <ListChecks className="h-4 w-4" /> Site Requests
              {newConfigReqs > 0 && (
                <span className="ml-1 flex h-4 w-4 items-center justify-center rounded-full bg-ember text-[10px] font-bold text-primary-foreground">
                  {newConfigReqs}
                </span>
              )}
            </TabsTrigger>
          </TabsList>
        </div>

        {/* ── TAB 1: BOOKINGS ── */}
        <TabsContent value="bookings" className="mt-4 space-y-4">
          {/* Search and Filters Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
            <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0 w-full lg:w-auto">
              <div className="relative flex-1 min-w-[180px] w-full sm:max-w-sm">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search guest, code, phone, UTR..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs w-full"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-bark"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Filter pills */}
              <select
                value={propertyFilter}
                onChange={(e) => setPropertyFilter(e.target.value as any)}
                className="h-9 w-full sm:w-auto rounded-lg border border-input bg-background px-2.5 text-xs shadow-2xs font-medium"
              >
                <option value="ALL">All Properties</option>
                <option value="ooty-royal-misty">Royal Misty Retreat</option>
                <option value="vc-royal-blossom">Royal Blossom Villa</option>
              </select>

              <select
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value as any)}
                className="h-9 w-full sm:w-auto rounded-lg border border-input bg-background px-2.5 text-xs shadow-2xs"
              >
                <option value="ALL">All Dates</option>
                <option value="UPCOMING">Upcoming Only</option>
                <option value="PAST">Past Stays</option>
              </select>

              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value as any)}
                className="h-9 w-full sm:w-auto rounded-lg border border-input bg-background px-2.5 text-xs shadow-2xs"
              >
                <option value="ALL">All Modes</option>
                <option value="VILLA">Entire Villa</option>
                <option value="ROOM">Private Rooms</option>
              </select>

              <select
                value={paymentFilter}
                onChange={(e) => setPaymentFilter(e.target.value as any)}
                className="h-9 w-full sm:w-auto rounded-lg border border-input bg-background px-2.5 text-xs shadow-2xs"
              >
                <option value="ALL">All Payments</option>
                <option value="VERIFIED">Verified Only</option>
                <option value="PENDING">Pending Check</option>
              </select>
            </div>

            {/* Export CSV Button */}
            <button
              onClick={exportCSV}
              disabled={filteredBookings.length === 0}
              className="inline-flex w-full sm:w-auto justify-center items-center gap-1.5 rounded-lg border border-border bg-sand/60 px-3 py-2 text-xs font-semibold text-bark hover:bg-sand transition disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV ({filteredBookings.length})
            </button>
          </div>

          {loading ? (
            <div className="flex h-40 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredBookings.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-8 w-8" />}
              title="No bookings match your filters"
              text="Try adjusting your search query or reset filter options."
            />
          ) : (
            <>
              {/* Mobile View: Enhanced Booking Cards */}
              <div className="nice-scroll max-h-[44rem] space-y-3 overflow-y-auto pr-1 md:hidden">
                {filteredBookings.map((b) => (
                  <div
                    key={b.id}
                    className={cn(
                      "rounded-2xl border border-border bg-card p-4 transition shadow-2xs",
                      b.status === "CANCELLED" && "opacity-55 bg-muted/20"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setSelectedVoucher(b)}
                          className="font-mono text-xs font-bold text-ember underline underline-offset-2"
                        >
                          {b.confirmationCode}
                        </button>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] font-semibold border",
                            getBookingProperty(b).isBlossom
                              ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800"
                              : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800"
                          )}
                        >
                          {getBookingProperty(b).badge}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                          b.mode === "ROOM" ? "bg-gold/15 text-gold-deep" : "bg-pine-soft text-pine"
                        )}
                      >
                        {b.mode === "ROOM" ? "Room" : "Entire Villa"}
                      </span>
                    </div>

                    <div className="mt-2 flex items-start justify-between">
                      <div>
                        <p className="font-semibold text-bark text-sm">{b.guestName}</p>
                        <p className="text-xs text-muted-foreground">{b.guestPhone}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`tel:${b.guestPhone.replace(/[^\d+]/g, "")}`}
                          className="rounded-lg p-1.5 text-muted-foreground hover:bg-sand"
                          title="Call guest"
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href={`https://wa.me/${b.guestPhone.replace(/[^\d+]/g, "")}?text=${encodeURIComponent(`Hello ${b.guestName}, regarding your booking at VC Cottages (${b.confirmationCode}):`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg p-1.5 text-emerald-600 hover:bg-emerald-50"
                          title="WhatsApp guest"
                        >
                          <MessageSquare className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-cocoa">
                      {formatDateShort(b.checkIn)}
                      <span className="text-muted-foreground"> → </span>
                      {formatDateShort(b.checkOut)}
                      <span className="text-muted-foreground"> · {b.nights}N · {b.guests} pax</span>
                    </p>

                    {b.mode === "ROOM" && b.roomType && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{b.roomType}</p>
                    )}

                    <div className="mt-2 flex items-center justify-between border-t border-border pt-2">
                      <div>
                        <p className="text-xs font-bold text-bark">{formatINR(b.totalAmount)}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {b.paymentPlan === "ADVANCE" ? `Paid ${formatINR(b.amountPaid)} · due ${formatINR(b.amountDue)}` : "Paid in full"}
                        </p>
                      </div>

                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                          b.paymentStatus === "VERIFIED" ? "bg-pine-soft text-pine" : "bg-gold-soft text-gold-deep"
                        )}
                      >
                        {b.paymentStatus === "VERIFIED" ? <BadgeCheck className="h-3 w-3" /> : <Hourglass className="h-3 w-3" />}
                        {b.paymentStatus === "VERIFIED" ? "Verified" : "Pending check"}
                      </span>
                    </div>

                    {b.upiRef && (
                      <p className="mt-1.5 font-mono text-[10px] text-muted-foreground">
                        UTR: <strong className="text-bark">{b.upiRef}</strong>
                      </p>
                    )}

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2.5">
                      <button
                        onClick={() => setSelectedVoucher(b)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-bark hover:underline"
                      >
                        <EyeIcon className="h-3.5 w-3.5" /> Voucher
                      </button>

                      <div className="flex items-center gap-1.5">
                        {b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED" && (
                          <button
                            onClick={() => verifyPayment(b.id)}
                            className="rounded-lg border border-pine/40 px-2 py-1 text-xs font-medium text-pine hover:bg-pine-soft"
                          >
                            Verify
                          </button>
                        )}

                        {b.status === "CONFIRMED" ? (
                          <button
                            onClick={() => {
                              setCancelTarget(b);
                              setCancelReason("Guest requested cancellation");
                            }}
                            className="rounded-lg border border-destructive/40 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10"
                          >
                            Cancel
                          </button>
                        ) : (
                          <button
                            onClick={() => reinstateBooking(b.id)}
                            className="rounded-lg border border-pine/40 px-2 py-1 text-xs font-medium text-pine hover:bg-pine-soft"
                          >
                            Reinstate
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table View */}
              <div className="nice-scroll hidden max-h-[38rem] overflow-x-auto overflow-y-auto rounded-2xl border border-border md:block shadow-2xs">
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead className="sticky top-0 bg-sand text-xs uppercase tracking-wider text-cocoa z-10">
                    <tr>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Guest &amp; Contact</th>
                      <th className="px-4 py-3">Dates</th>
                      <th className="px-4 py-3">Stay</th>
                      <th className="px-4 py-3">Billing</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border bg-card">
                    {filteredBookings.map((b) => (
                      <tr key={b.id} className={cn("hover:bg-sand/20 transition", b.status === "CANCELLED" && "opacity-50 bg-muted/20")}>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => setSelectedVoucher(b)}
                            className="font-mono text-xs font-bold text-ember hover:underline"
                            title="Inspect full voucher"
                          >
                            {b.confirmationCode}
                          </button>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-semibold text-bark">{b.guestName}</p>
                          <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                            <span>{b.guestPhone}</span>
                            <a
                              href={`https://wa.me/${b.guestPhone.replace(/[^\d+]/g, "")}?text=${encodeURIComponent(`Hello ${b.guestName}, greetings from VC Cottages Coonoor!`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-600 hover:text-emerald-700"
                              title="Chat on WhatsApp"
                            >
                              <MessageSquare className="h-3 w-3" />
                            </a>
                            <a
                              href={`tel:${b.guestPhone.replace(/[^\d+]/g, "")}`}
                              className="text-bark hover:text-ember"
                              title="Call"
                            >
                              <Phone className="h-3 w-3" />
                            </a>
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-medium text-bark">
                            {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)}
                          </p>
                          <p className="text-xs text-muted-foreground">{b.nights}N · {b.guests} Guests</p>
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold border",
                                getBookingProperty(b).isBlossom
                                  ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300 dark:border-rose-800"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300 dark:border-emerald-800"
                              )}
                            >
                              {getBookingProperty(b).badge}
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                b.mode === "ROOM" ? "bg-gold/15 text-gold-deep" : "bg-pine-soft text-pine"
                              )}
                            >
                              {b.mode === "ROOM" ? "Room" : "Entire Villa"}
                            </span>
                          </div>
                          {b.mode === "ROOM" && b.roomType && (
                            <span className="mt-1 block text-[11px] text-muted-foreground truncate max-w-[170px]">
                              {b.roomType}
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <p className="font-bold text-bark">{formatINR(b.totalAmount)}</p>
                          <p className="text-xs text-muted-foreground">
                            {b.paymentPlan === "ADVANCE" ? `Paid ${formatINR(b.amountPaid)} · due ${formatINR(b.amountDue)}` : "Paid in full"}
                          </p>
                          {b.upiRef && (
                            <p className="font-mono text-[10px] text-cocoa">UTR {b.upiRef}</p>
                          )}
                          <span
                            className={cn(
                              "mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                              b.paymentStatus === "VERIFIED" ? "bg-pine-soft text-pine" : "bg-gold-soft text-gold-deep"
                            )}
                          >
                            {b.paymentStatus === "VERIFIED" ? <BadgeCheck className="h-3 w-3" /> : <Hourglass className="h-3 w-3" />}
                            {b.paymentStatus === "VERIFIED" ? "Verified" : "Pending check"}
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
                        </td>

                        <td className="px-4 py-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedVoucher(b)}
                              className="rounded-lg border border-border px-2 py-1 text-xs font-medium text-bark hover:bg-sand transition"
                              title="View voucher"
                            >
                              <EyeIcon className="h-3.5 w-3.5" />
                            </button>

                            {b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED" && (
                              <button
                                onClick={() => verifyPayment(b.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-pine/40 px-2 py-1 text-xs font-medium text-pine hover:bg-pine-soft transition"
                              >
                                <BadgeCheck className="h-3 w-3" /> Verify
                              </button>
                            )}

                            {b.status === "CONFIRMED" ? (
                              <button
                                onClick={() => {
                                  setCancelTarget(b);
                                  setCancelReason("Guest requested cancellation");
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-destructive/40 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 transition"
                              >
                                <X className="h-3 w-3" /> Cancel
                              </button>
                            ) : (
                              <button
                                onClick={() => reinstateBooking(b.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-pine/40 px-2 py-1 text-xs font-medium text-pine hover:bg-pine-soft transition"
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

        {/* ── TAB 2: VISUAL CALENDAR ── */}
        <TabsContent value="calendar" className="mt-4">
          <InteractiveCalendar
            bookings={bookings}
            blocked={blocked}
            onAddBlock={addBlock}
            onRemoveBlock={removeBlock}
            onSelectBooking={(b) => setSelectedVoucher(b)}
          />
        </TabsContent>

        {/* ── TAB 3: ANALYTICS & REVENUE ── */}
        <TabsContent value="analytics" className="mt-4">
          <AnalyticsTab bookings={bookings} />
        </TabsContent>

        {/* ── TAB 4: PWA & PUSH NOTIFICATIONS ── */}
        <TabsContent value="push" className="mt-4">
          <PushNotificationCard />
        </TabsContent>

        {/* ── TAB 5: INQUIRIES ── */}
        <TabsContent value="inquiries" className="mt-4">
          {inquiries.length === 0 ? (
            <EmptyState icon={<Inbox className="h-8 w-8" />} title="Inbox zero" text="Guest inquiries from the contact form will land here." />
          ) : (
            <div className="nice-scroll max-h-[36rem] space-y-3 overflow-y-auto pr-1">
              {inquiries.map((q) => (
                <div
                  key={q.id}
                  className={cn(
                    "rounded-2xl border bg-card p-5 shadow-2xs",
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
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {q.email} · {q.phone || "no phone"} ·{" "}
                        {new Date(q.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`https://wa.me/${q.phone.replace(/[^\d+]/g, "")}?text=${encodeURIComponent(`Hello ${q.name}, thanks for reaching out to VC Cottages:`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-sand"
                      >
                        <MessageSquare className="h-3 w-3" /> WhatsApp
                      </a>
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

        {/* ── TAB: EMAIL & AUTO-MAIL ── */}
        <TabsContent value="email" className="mt-4 space-y-6">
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
              Whenever a guest reserves a stay, verifies a UPI transfer, or cancels a booking, an authentic luxury branded HTML email with the gold crest logo is automatically dispatched from reception. Edit and update any template below; changes take effect immediately on live automated emails.
            </p>
          </div>

          {/* Interactive Email Templates Editor with Live Preview */}
          <EmailTemplateManager />
        </TabsContent>

        {/* ── TAB 6: SITE CONFIG REQUESTS ── */}
        <TabsContent value="requests" className="mt-4">
          <p className="mb-4 rounded-xl bg-sand/60 px-4 py-3 text-sm text-cocoa">
            Changes the owner saved on the{" "}
            <button onClick={() => setView("config")} className="font-semibold text-ember underline underline-offset-2">
              Website Configuration
            </button>{" "}
            page land here. Mark each one as you start / finish it.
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
                    "rounded-2xl border bg-card p-5 shadow-2xs",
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
                      <p className="text-xs text-muted-foreground mt-0.5">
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

        {/* ── TAB: PROPERTY MEDIA (ADD & REMOVE PROPERTY IMAGES) ── */}
        <TabsContent value="media" className="mt-4">
          <PropertyMediaManager hostHeaders={hostHeaders} />
        </TabsContent>

        {/* ── TAB 7: GUEST PHOTOS (Cloudflare R2) ── */}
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
                      <p className="font-semibold text-bark">{u.guestName || "Anonymous Guest"}</p>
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
                        day: "numeric", month: "short", year: "numeric",
                      })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── TAB: CUSTOMER REVIEWS & GOOGLE REFLECTION ── */}
        <TabsContent value="reviews" className="mt-4 space-y-4">
          <ReviewsManager hostHeaders={hostHeaders} />
        </TabsContent>
      </Tabs>

      {/* Booking Voucher Dialog */}
      <BookingVoucherDialog
        booking={selectedVoucher}
        open={!!selectedVoucher}
        onOpenChange={(open) => !open && setSelectedVoucher(null)}
        onVerifyPayment={(id) => verifyPayment(id)}
        onCancelClick={(b) => {
          setCancelTarget(b);
          setCancelReason("Guest requested cancellation");
        }}
      />

      {/* Host Cancellation Dialog with Reason */}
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

      {/* Side Menu Drawer for All Tabs */}
      <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <SheetContent
          side="left"
          className="w-[88vw] sm:max-w-md p-0 flex flex-col bg-card border-r border-border text-foreground"
        >
          {/* Drawer Header */}
          <SheetHeader className="p-5 border-b border-border bg-sand/30 text-left">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-bark text-gold shadow-xs shrink-0">
                <Menu className="h-5 w-5" />
              </div>
              <div>
                <SheetTitle className="font-display text-lg font-bold text-bark">
                  Host Dashboard
                </SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground mt-0.5">
                  VC Cottages Coonoor · All 8 Sections
                </SheetDescription>
              </div>
            </div>
          </SheetHeader>

          {/* Grouped Tabs Directory (Scrollable) */}
          <div className="flex-1 overflow-y-auto p-4 space-y-5 nice-scroll">
            {groupedTabs.map((group) => (
              <div key={group.category} className="space-y-1.5">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {group.category}
                </p>
                <div className="space-y-1">
                  {group.items.map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveTab(tab.id);
                          setIsMenuOpen(false);
                        }}
                        className={cn(
                          "w-full flex items-start gap-3 rounded-xl p-3 text-left transition-all",
                          isActive
                            ? "bg-sand border border-gold/40 shadow-2xs font-medium text-bark"
                            : "hover:bg-sand/40 border border-transparent text-cocoa hover:text-bark"
                        )}
                      >
                        <div
                          className={cn(
                            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition",
                            isActive
                              ? "bg-ember text-primary-foreground shadow-2xs"
                              : "bg-sand text-cocoa"
                          )}
                        >
                          {tab.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className={cn("text-xs sm:text-sm font-semibold", isActive ? "text-bark" : "text-cocoa")}>
                              {tab.label}
                            </span>
                            {tab.badge && (
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0",
                                  tab.badgeColor
                                )}
                              >
                                {tab.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                            {tab.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* Drawer Footer with Status & Actions */}
          <SheetFooter className="p-4 border-t border-border bg-sand/20 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Gmail SMTP Active
              </span>
              <span className="font-mono text-[11px] truncate max-w-[170px]">vccottageooty@gmail.com</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  load(true);
                  setIsMenuOpen(false);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-cocoa hover:bg-sand transition"
              >
                <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin text-ember")} />
                Refresh Data
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsMenuOpen(false);
                  onLogout();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-destructive hover:bg-destructive/10 transition"
              >
                <LogOut className="h-3.5 w-3.5" />
                Log out
              </button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>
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
