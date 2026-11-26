"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatINR, formatDateShort, toISODate, todayIST, type PropertyId } from "@/lib/cottage";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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
  Calendar, EyeIcon, Menu, Star, ImagePlus, Globe, PlusCircle, Radio, Clock, Sun, Moon,
  ChevronLeft, ChevronRight, Check, ArrowRight, Sparkles, Building2, PanelLeftClose, PanelLeft,
  CheckCircle2, AlertCircle, FileSpreadsheet, Compass
} from "lucide-react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import { TodaysOperations } from "../admin/TodaysOperations";
import { InteractiveCalendar } from "../admin/InteractiveCalendar";
import { AnalyticsTab } from "../admin/AnalyticsTab";
import { ChannelsTab } from "../admin/ChannelsTab";
import { OtaListingHelperTab } from "../admin/OtaListingHelperTab";
import { PushNotificationCard } from "../admin/PushNotificationCard";
import { BookingVoucherDialog } from "../admin/BookingVoucherDialog";
import { EmailTemplateManager } from "../admin/EmailTemplateManager";
import { ReviewsManager } from "../admin/ReviewsManager";
import { PropertyMediaManager } from "../admin/PropertyMediaManager";
import RatesPricingTab from "../admin/RatesPricingTab";
import { NewBookingModal } from "../admin/NewBookingModal";
import { AdminCommandPalette } from "../admin/AdminCommandPalette";
import { FrontDeskQuickWhatsApp } from "../admin/FrontDeskQuickWhatsApp";
import { PwaStatusBanner } from "../admin/PwaStatusBanner";
import { PlatformBadge } from "../admin/PlatformBadge";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import type { AdminBooking as Booking, BlockedDateRecord as Blocked } from "@/types/admin";

type Inquiry = {
  id: string; name: string; email: string; phone: string;
  message: string; status: string; createdAt: string;
};
type UploadItem = {
  id: string; url: string; caption: string | null;
  guestName: string | null; createdAt: string;
};

const LEGACY_PASSCODE_KEY = "orm-admin-passcode";

function hostHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
  };
}

export default function AdminView() {
  const { toast } = useToast();
  const [authed, setAuthed] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [showPasscode, setShowPasscode] = useState(false);
  const [checking, setChecking] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    // Clear any legacy plaintext passcode stored by earlier builds;
    // rely solely on the HttpOnly signed session cookie.
    try {
      sessionStorage.removeItem(LEGACY_PASSCODE_KEY);
      localStorage.removeItem(LEGACY_PASSCODE_KEY);
    } catch {}

    fetch("/api/admin/auth")
      .then((r) => {
        if (r.ok) setAuthed(true);
      })
      .catch(() => {});
  }, []);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setChecking(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      if (res.ok) {
        setPasscode("");
        setAuthed(true);
      } else {
        const data = await res.json().catch(() => ({}));
        const msg =
          data.error ??
          "Wrong passcode. Please try again (locks for 15 minutes after 5 failed attempts).";
        setLoginError(msg);
        toast({
          title: res.status === 429 ? "Too many attempts" : "Wrong passcode",
          description: msg,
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
    try {
      sessionStorage.removeItem(LEGACY_PASSCODE_KEY);
      localStorage.removeItem(LEGACY_PASSCODE_KEY);
    } catch {}
    setAuthed(false);
  };

  if (!authed) {
    return (
      <div className="anim-fade-up min-h-screen flex items-center justify-center p-4 bg-gradient-to-b from-background to-sand/20">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card p-8 shadow-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-bark text-gold shadow-md">
            <Lock className="h-7 w-7" />
          </div>
          <div className="mt-6 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sand px-3 py-1 text-[11px] font-semibold text-cocoa">
              <Sparkles className="h-3 w-3 text-gold" /> FrontDesk Pro PMS
            </span>
            <h1 className="mt-2 font-display text-2xl sm:text-3xl font-bold text-bark">
              VC Cottages Suite
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Executive host portal · Coonoor Hilltop Sanctuaries
            </p>
          </div>

          <form onSubmit={login} className="mt-7 space-y-4">
            <div>
              <Label htmlFor="host-passcode" className="text-xs font-semibold text-cocoa">
                Host Access Passcode
              </Label>
              <div className="relative mt-1.5">
                <Input
                  id="host-passcode"
                  type={showPasscode ? "text" : "password"}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter host PIN"
                  required
                  autoFocus
                  autoComplete="current-password"
                  className="pr-10 h-11 text-sm rounded-xl font-medium"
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
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3.5 text-sm font-bold text-primary-foreground shadow-md transition hover:bg-ember-dark disabled:opacity-60"
            >
              {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {checking ? "Verifying Host Session…" : "Unlock Software Suite"}
            </button>

            {loginError && (
              <p
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-center text-xs font-medium text-destructive"
              >
                {loginError}
              </p>
            )}

            <div className="pt-2 text-center">
              <a
                href="/"
                className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-bark transition"
              >
                <ArrowRight className="h-3.5 w-3.5 rotate-180" /> Back to Guest Website
              </a>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return <AdminDashboard onLogout={handleLogout} />;
}

function AdminDashboard({ onLogout }: { onLogout: () => void }) {
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();

  // Primary Data State
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [blocked, setBlocked] = useState<Blocked[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [uploads, setUploads] = useState<UploadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [isOnline, setIsOnline] = useState(true);

  // Active section tab & modals state
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedVoucher, setSelectedVoucher] = useState<Booking | null>(null);
  const [whatsAppTarget, setWhatsAppTarget] = useState<Booking | null>(null);
  const [showNewBookingModal, setShowNewBookingModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);

  // Global property context filter
  const [globalProperty, setGlobalProperty] = useState<"ALL" | PropertyId>("ALL");

  // Sidebar Layout State
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Live IST Clock display
  const [currentTimeStr, setCurrentTimeStr] = useState("");
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: true,
          timeZone: "Asia/Kolkata",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Handle URL hash from PWA shortcuts (#new, #bookings, etc.)
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const hash = window.location.hash.replace("#", "");
      if (hash === "new") {
        setShowNewBookingModal(true);
      } else if (
        ["overview", "bookings", "calendar", "pricing", "channels", "ota-helper", "analytics", "inquiries", "reviews", "email", "media", "uploads", "push"].includes(hash)
      ) {
        setActiveTab(hash);
      }
    }
  }, []);

  // Search & Filtering state for bookings directory
  const [searchQuery, setSearchQuery] = useState("");
  const [propertyFilter, setPropertyFilter] = useState<"ALL" | "ooty-royal-misty" | "vc-royal-blossom">("ALL");
  const [modeFilter, setModeFilter] = useState<"ALL" | "VILLA" | "ROOM">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CONFIRMED" | "CANCELLED">("ALL");
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | "VERIFIED" | "PENDING">("ALL");
  const [timeFilter, setTimeFilter] = useState<"ALL" | "UPCOMING" | "TODAY" | "PAST">("ALL");
  const [sourceFilter, setSourceFilter] = useState<"ALL" | "DIRECT" | "AIRBNB" | "BOOKING_COM" | "WALK_IN" | "PHONE">("ALL");

  // Table view density
  const [tableDensity, setTableDensity] = useState<"comfortable" | "compact">("comfortable");

  // Bulk selection of bookings
  const [selectedBookingIds, setSelectedBookingIds] = useState<Set<string>>(new Set());

  // Cancellation Modal State
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelReason, setCancelReason] = useState("Guest requested cancellation");
  const [cancelling, setCancelling] = useState(false);

  // PWA and Push state
  const { isSubscribed, deviceCount } = usePushNotifications();
  const { canInstall, isStandalone, promptInstall } = usePwaInstall();

  // Helper to get property descriptor
  function getBookingProperty(b: Booking) {
    if (b.propertyId) {
      const isBlossom = b.propertyId === "vc-royal-blossom";
      return {
        id: isBlossom ? "vc-royal-blossom" : "ooty-royal-misty",
        name: isBlossom ? "VC Royal Blossom Villa" : "Ooty Royal Misty Retreat",
        badge: isBlossom ? "Royal Blossom" : "Royal Misty",
        isBlossom,
      };
    }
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

  // Keyboard shortcut for 'N' (New Reservation)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) {
        return;
      }
      if (e.key === "n" || e.key === "N") {
        e.preventDefault();
        setShowNewBookingModal(true);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const load = useCallback(async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    setRefreshing(true);
    try {
      const [b, bl, iq, up] = await Promise.all([
        fetch("/api/bookings", { headers: hostHeaders() }),
        fetch("/api/blocked-dates", { headers: hostHeaders() }),
        fetch("/api/inquiries", { headers: hostHeaders() }),
        fetch("/api/upload"),
      ]);
      if ([b, bl, iq].some((r) => r.status === 401)) {
        onLogout();
        toast({
          title: "Session expired",
          description: "Please sign in again to view the dashboard.",
          variant: "destructive",
        });
        return;
      }
      const [bd, bld, iqd, upd] = await Promise.all([
        b.json(),
        bl.json(),
        iq.json(),
        up.json().catch(() => ({ uploads: [] })),
      ]);
      setBookings(bd.bookings ?? []);
      setBlocked(bld.blocked ?? []);
      setInquiries(iqd.inquiries ?? []);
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

  // Actions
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
      method: "PATCH",
      headers: hostHeaders(),
      body: JSON.stringify({ status: "CONFIRMED" }),
    });
    if (res.ok) {
      toast({ title: "Booking reinstated", description: "Status restored to Confirmed." });
      load(true);
    }
  }

  async function verifyPayment(id: string) {
    const res = await fetch(`/api/bookings/${id}`, {
      method: "PATCH",
      headers: hostHeaders(),
      body: JSON.stringify({ paymentStatus: "VERIFIED" }),
    });
    if (res.ok) {
      toast({ title: "Payment verified", description: "Payment status updated to VERIFIED." });
      load(true);
    }
  }

  // Bulk Payment Verification
  async function verifySelectedPayments() {
    if (selectedBookingIds.size === 0) return;
    const ids = Array.from(selectedBookingIds);
    let successCount = 0;
    for (const id of ids) {
      const res = await fetch(`/api/bookings/${id}`, {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({ paymentStatus: "VERIFIED" }),
      });
      if (res.ok) successCount++;
    }
    toast({
      title: "Batch Verification Complete",
      description: `${successCount} booking(s) verified.`,
    });
    setSelectedBookingIds(new Set());
    load(true);
  }

  async function addBlock(date: string, reason: string) {
    const res = await fetch("/api/blocked-dates", {
      method: "POST",
      headers: hostHeaders(),
      body: JSON.stringify({ date, reason: reason || "Owner hold" }),
    });
    const data = await res.json();
    if (res.ok) {
      toast({ title: "Date blocked", description: `${formatDateShort(date)} is now held.` });
      load(true);
    } else {
      toast({ title: "Couldn't block date", description: data.error, variant: "destructive" });
    }
  }

  async function removeBlock(date: string) {
    const res = await fetch(`/api/blocked-dates?date=${date}`, {
      method: "DELETE",
      headers: hostHeaders(),
    });
    if (res.ok) {
      toast({ title: "Date unblocked", description: `${formatDateShort(date)} is now open.` });
      load(true);
    }
  }

  async function markInquiry(id: string, status: string) {
    const res = await fetch(`/api/inquiries/${id}`, {
      method: "PATCH",
      headers: hostHeaders(),
      body: JSON.stringify({ status }),
    });
    if (res.ok) load(true);
  }

  // Export Bookings to CSV
  function exportCSV(customList?: Booking[]) {
    const list = customList || filteredBookings;
    const headers = [
      "Confirmation Code",
      "Property",
      "Guest Name",
      "Phone",
      "Email",
      "Mode",
      "Room Type",
      "Check In",
      "Check Out",
      "Nights",
      "Adults",
      "Total Amount",
      "Amount Paid",
      "Amount Due",
      "Payment Plan",
      "Payment Status",
      "UPI UTR",
      "Source",
      "Booking Status",
      "Special Requests",
      "Created Date",
    ];

    const rows = list.map((b) => [
      b.confirmationCode,
      `"${getBookingProperty(b).name}"`,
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
      b.source || "DIRECT",
      b.status,
      `"${(b.specialRequests || "").replace(/"/g, '""')}"`,
      b.createdAt,
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `vc-cottages-reservations-${toISODate(new Date())}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast({ title: "Exported CSV", description: `${list.length} reservation records exported.` });
  }

  const todayISO = toISODate(new Date());

  // Filter Bookings by both global property context and table filters
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // Global Property Context filter
      if (globalProperty !== "ALL") {
        const prop = getBookingProperty(b);
        if (prop.id !== globalProperty) return false;
      }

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

      // Table Property filter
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

      // Source filter
      if (sourceFilter !== "ALL") {
        if ((b.source || "DIRECT") !== sourceFilter) return false;
      }

      // Timeframe filter
      if (timeFilter === "UPCOMING") {
        if (b.checkOut < todayISO || b.status !== "CONFIRMED") return false;
      } else if (timeFilter === "TODAY") {
        if (b.checkIn !== todayISO && b.checkOut !== todayISO) return false;
      } else if (timeFilter === "PAST") {
        if (b.checkOut >= todayISO) return false;
      }

      return true;
    });
  }, [
    bookings,
    globalProperty,
    searchQuery,
    propertyFilter,
    modeFilter,
    statusFilter,
    paymentFilter,
    sourceFilter,
    timeFilter,
    todayISO,
  ]);

  // Key KPI metrics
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
  const guestNights = confirmedBookings.reduce((s, b) => s + b.nights, 0);
  const newInquiries = inquiries.filter((i) => i.status === "NEW").length;
  const pendingPayments = bookings.filter(
    (b) => b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED"
  ).length;

  // Front Desk Today Counts
  const arrivalsCount = bookings.filter((b) => b.status === "CONFIRMED" && b.checkIn === todayISO).length;
  const departuresCount = bookings.filter((b) => b.status === "CONFIRMED" && b.checkOut === todayISO).length;

  // Navigation Items Structure
  const navigationGroups = useMemo(
    () => [
      {
        category: "Operations",
        items: [
          {
            id: "overview",
            label: "Front Desk Overview",
            badge: arrivalsCount > 0 ? `${arrivalsCount} in` : null,
            badgeColor: "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 font-bold",
            icon: <Clock className="h-4 w-4" />,
          },
          {
            id: "bookings",
            label: "All Reservations",
            badge: pendingPayments > 0 ? `${pendingPayments} check` : `${activeBookingsCount}`,
            badgeColor: pendingPayments > 0 ? "bg-amber-500/20 text-amber-800 dark:text-amber-300 font-bold" : "bg-sand text-bark",
            icon: <BookOpen className="h-4 w-4" />,
          },
          {
            id: "calendar",
            label: "Visual Calendar & Holds",
            badge: blocked.length > 0 ? `${blocked.length} holds` : null,
            badgeColor: "bg-sand text-bark",
            icon: <Calendar className="h-4 w-4" />,
          },
        ],
      },
      {
        category: "Revenue & Distribution",
        items: [
          {
            id: "pricing",
            label: "Rates & Dynamic Pricing",
            badge: null,
            badgeColor: "",
            icon: <IndianRupee className="h-4 w-4 text-gold" />,
          },
          {
            id: "channels",
            label: "OTA Channel Manager",
            badge: "iCal",
            badgeColor: "bg-rose-500/10 text-rose-700 dark:text-rose-300",
            icon: <Radio className="h-4 w-4 text-rose-500" />,
          },
          {
            id: "ota-helper",
            label: "OTA Listing Helper",
            badge: "Kit",
            badgeColor: "bg-gold/15 text-bark dark:text-gold font-bold",
            icon: <Globe className="h-4 w-4 text-gold" />,
          },
          {
            id: "analytics",
            label: "Financial Analytics",
            badge: null,
            badgeColor: "",
            icon: <BarChart3 className="h-4 w-4" />,
          },
        ],
      },
      {
        category: "Guest & Communications",
        items: [
          {
            id: "inquiries",
            label: "Guest Inquiries",
            badge: newInquiries > 0 ? `${newInquiries} new` : null,
            badgeColor: "bg-ember text-primary-foreground font-bold animate-pulse",
            icon: <Inbox className="h-4 w-4" />,
          },
          {
            id: "reviews",
            label: "Reviews & Reputation",
            badge: null,
            badgeColor: "",
            icon: <Star className="h-4 w-4 text-gold-deep" />,
          },
          {
            id: "email",
            label: "Automated Email Engine",
            badge: "SMTP",
            badgeColor: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-mono",
            icon: <Mail className="h-4 w-4" />,
          },
        ],
      },
      {
        category: "Assets & System",
        items: [
          {
            id: "media",
            label: "Property Photos & Media",
            badge: null,
            badgeColor: "",
            icon: <ImagePlus className="h-4 w-4" />,
          },
          {
            id: "uploads",
            label: "Guest Moments (R2)",
            badge: uploads.length > 0 ? `${uploads.length}` : null,
            badgeColor: "bg-sand text-bark",
            icon: <Camera className="h-4 w-4" />,
          },
          {
            id: "push",
            label: "Push Alerts & PWA",
            badge: isSubscribed ? "Active" : null,
            badgeColor: "bg-emerald-500/20 text-emerald-800 dark:text-emerald-300",
            icon: <Bell className="h-4 w-4" />,
          },
        ],
      },
    ],
    [activeBookingsCount, arrivalsCount, pendingPayments, blocked.length, newInquiries, uploads.length, isSubscribed]
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background font-sans">
      {/* ─── DESKTOP PERSISTENT SIDEBAR ─── */}
      <aside
        className={cn(
          "hidden md:flex flex-col border-r border-border bg-card transition-all duration-200 z-20 shrink-0",
          isSidebarCollapsed ? "w-20" : "w-72"
        )}
      >
        {/* Sidebar Header Brand */}
        <div className="flex h-16 items-center justify-between border-b border-border px-4 bg-sand/20">
          {!isSidebarCollapsed && (
            <div className="flex items-center gap-2.5 overflow-hidden">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-bark text-gold shadow-xs shrink-0 font-display font-bold text-sm">
                VC
              </div>
              <div className="min-w-0">
                <span className="font-display font-bold text-sm text-bark dark:text-cream truncate block">
                  VC Cottages
                </span>
                <span className="text-[10px] font-mono font-semibold text-muted-foreground dark:text-gold/80 block -mt-0.5">
                  FrontDesk OS v2.5
                </span>
              </div>
            </div>
          )}

          {isSidebarCollapsed && (
            <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-bark text-gold shadow-xs font-display font-bold text-sm">
              VC
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-sand hover:text-bark dark:hover:text-cream transition"
            title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {isSidebarCollapsed ? <PanelLeft className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>

        {/* Command Search Quick Button in Sidebar */}
        <div className="p-3">
          <button
            type="button"
            onClick={() => setShowCommandPalette(true)}
            className={cn(
              "flex w-full items-center gap-2 rounded-xl border border-border bg-sand/30 dark:bg-sand/10 py-2 text-xs font-medium text-muted-foreground dark:text-slate-300 hover:bg-sand/60 dark:hover:bg-sand/20 hover:text-bark dark:hover:text-cream transition shadow-2xs",
              isSidebarCollapsed ? "justify-center px-2" : "px-3 justify-between"
            )}
            title="Open Command Palette (⌘K)"
          >
            <div className="flex items-center gap-2">
              <Search className="h-3.5 w-3.5 text-cocoa dark:text-slate-400 shrink-0" />
              {!isSidebarCollapsed && <span className="truncate">Search or jump...</span>}
            </div>
            {!isSidebarCollapsed && (
              <span className="font-mono text-[10px] bg-background/80 px-1.5 py-0.5 rounded border border-border/80 text-foreground">
                ⌘K
              </span>
            )}
          </button>
        </div>

        {/* Navigation Links (Grouped) */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-5 nice-scroll">
          {navigationGroups.map((group) => (
            <div key={group.category} className="space-y-1">
              {!isSidebarCollapsed && (
                <p className="px-2.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground dark:text-gold/90">
                  {group.category}
                </p>
              )}
              {isSidebarCollapsed && (
                <div className="h-px bg-border/60 my-2 mx-1" />
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={cn(
                        "group flex w-full items-center rounded-xl transition-all",
                        isSidebarCollapsed ? "justify-center p-2.5" : "gap-3 px-3 py-2 text-left",
                        isActive
                          ? "bg-sand text-bark dark:bg-forest-light/60 dark:text-gold font-semibold shadow-2xs border border-border"
                          : "text-muted-foreground dark:text-slate-200 hover:bg-sand/40 dark:hover:bg-sand/20 hover:text-bark dark:hover:text-white border border-transparent"
                      )}
                      title={item.label}
                    >
                      <span className={cn("shrink-0 transition", isActive ? "text-ember dark:text-gold" : "text-muted-foreground dark:text-slate-400 group-hover:text-bark dark:group-hover:text-white")}>
                        {item.icon}
                      </span>
                      {!isSidebarCollapsed && (
                        <span className="flex-1 truncate text-xs font-medium">
                          {item.label}
                        </span>
                      )}
                      {!isSidebarCollapsed && item.badge && (
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10px] shrink-0",
                            item.badgeColor
                          )}
                        >
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar Footer User & Controls */}
        <div className="border-t border-border p-3 space-y-2 bg-sand/10">
          {!isSidebarCollapsed && (
            <div className="flex items-center justify-between px-2 text-[11px] text-muted-foreground dark:text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className={cn("h-2 w-2 rounded-full", isOnline ? "bg-emerald-500" : "bg-amber-500 animate-pulse")} />
                {isOnline ? "Host Suite Live" : "Offline"}
              </span>
              <span className="font-mono text-[10px] text-cocoa dark:text-slate-400">{currentTimeStr}</span>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => window.open("/", "_blank")}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card py-2 text-xs font-semibold text-bark hover:bg-sand transition shadow-2xs"
              title="Open visitor website"
            >
              <Globe className="h-3.5 w-3.5 text-ember" />
              {!isSidebarCollapsed && <span>Guest Site</span>}
            </button>

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-card text-cocoa hover:bg-sand hover:text-bark transition shadow-2xs shrink-0"
              title="Toggle theme"
            >
              {theme === "dark" ? <Sun className="h-3.5 w-3.5 text-gold" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-card text-destructive hover:bg-destructive/10 transition shadow-2xs shrink-0"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* ─── MOBILE DRAWER (RESPONSIVE MENU) ─── */}
      <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
        <SheetContent side="left" className="w-[85vw] max-w-sm p-0 flex flex-col bg-card border-r border-border text-foreground">
          <SheetHeader className="p-4 border-b border-border bg-sand/30 text-left flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-bark text-gold shadow-xs font-display font-bold">
                VC
              </div>
              <div>
                <SheetTitle className="font-display text-base font-bold text-bark">VC Cottages</SheetTitle>
                <SheetDescription className="text-xs text-muted-foreground">FrontDesk Pro Suite</SheetDescription>
              </div>
            </div>
          </SheetHeader>

          <div className="flex-1 overflow-y-auto p-3 space-y-4 nice-scroll">
            {navigationGroups.map((group) => (
              <div key={group.category} className="space-y-1">
                <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  {group.category}
                </p>
                <div className="space-y-0.5">
                  {group.items.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setIsMobileMenuOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs transition",
                        activeTab === item.id
                          ? "bg-sand font-bold text-bark border border-border"
                          : "text-muted-foreground hover:bg-sand/30"
                      )}
                    >
                      <span className={cn(activeTab === item.id ? "text-ember" : "text-cocoa")}>{item.icon}</span>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge && (
                        <span className={cn("rounded-full px-2 py-0.5 text-[10px]", item.badgeColor)}>
                          {item.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <SheetFooter className="p-3 border-t border-border bg-sand/20 flex flex-row items-center justify-between">
            <button
              onClick={() => {
                setIsMobileMenuOpen(false);
                onLogout();
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-destructive"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
            <span className="font-mono text-[11px] text-muted-foreground">{currentTimeStr}</span>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* ─── MAIN APPLICATION VIEWPORT ─── */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Software Application Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur-md">
          {/* Left: Mobile Toggle + Global Property Filter Switcher */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(true)}
              className="md:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-background text-bark shadow-2xs"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Global Property Selector Pill */}
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-ember hidden sm:inline shrink-0" />
              <select
                value={globalProperty}
                onChange={(e) => setGlobalProperty(e.target.value as any)}
                className="h-9 rounded-xl border border-border bg-sand/30 dark:bg-card px-3 text-xs font-bold text-bark dark:text-foreground shadow-2xs hover:bg-sand/50 dark:hover:bg-card/80 transition cursor-pointer"
                title="Filter entire dashboard by property"
              >
                <option value="ALL">All Properties (2 Villas)</option>
                <option value="ooty-royal-misty">Ooty Royal Misty Retreat</option>
                <option value="vc-royal-blossom">VC Royal Blossom Villa</option>
              </select>
            </div>
          </div>

          {/* Center: Command Palette Trigger Bar (Desktop) */}
          <div className="hidden lg:flex items-center flex-1 max-w-md mx-4">
            <button
              type="button"
              onClick={() => setShowCommandPalette(true)}
              className="flex w-full items-center justify-between rounded-xl border border-border bg-sand/20 dark:bg-sand/10 px-3.5 py-1.5 text-xs text-muted-foreground dark:text-slate-300 hover:bg-sand/40 dark:hover:bg-sand/20 hover:text-bark dark:hover:text-foreground transition shadow-2xs"
            >
              <div className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5 text-cocoa" />
                <span>Search guest, phone, confirmation code, or press ⌘K...</span>
              </div>
              <span className="font-mono text-[10px] bg-background/80 border border-border px-1.5 py-0.5 rounded font-semibold">
                ⌘K
              </span>
            </button>
          </div>

          {/* Right: Quick Action Buttons & Host Profile */}
          <div className="flex items-center gap-2">
            {/* Primary Action: New Direct Reservation Button */}
            <button
              type="button"
              onClick={() => setShowNewBookingModal(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ember px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-sm hover:bg-ember-dark transition active:scale-95"
              title="Add a manual walk-in or phone reservation (Shortcut: N)"
            >
              <PlusCircle className="h-4 w-4" />
              <span className="hidden sm:inline">New Reservation</span>
              <span className="sm:hidden">New</span>
            </button>

            {/* Front Desk Notifications Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-cocoa hover:bg-sand hover:text-bark transition shadow-2xs"
                  title="Front Desk Alerts"
                >
                  <Bell className="h-4 w-4" />
                  {(pendingPayments > 0 || newInquiries > 0) && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-ember px-1 text-[9px] font-bold text-white shadow-xs">
                      {pendingPayments + newInquiries}
                    </span>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 p-2 sm:rounded-2xl border-border bg-card shadow-xl">
                <DropdownMenuLabel className="text-xs font-bold text-bark flex items-center justify-between pb-2">
                  <span>Front Desk Alerts</span>
                  <span className="text-[10px] font-mono text-muted-foreground">Live Desk</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                {pendingPayments === 0 && newInquiries === 0 ? (
                  <div className="py-6 text-center text-xs text-muted-foreground">
                    <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-600 mb-1" />
                    All front desk items are up to date!
                  </div>
                ) : (
                  <div className="space-y-1.5 py-1">
                    {pendingPayments > 0 && (
                      <DropdownMenuItem
                        onClick={() => setActiveTab("bookings")}
                        className="flex items-start gap-2.5 p-2 rounded-xl cursor-pointer hover:bg-sand/60"
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-amber-800 dark:text-amber-200 shrink-0 mt-0.5">
                          <Hourglass className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-bark">{pendingPayments} UPI payment(s) to verify</p>
                          <p className="text-[11px] text-muted-foreground">Review incoming guest UTR transfers</p>
                        </div>
                      </DropdownMenuItem>
                    )}

                    {newInquiries > 0 && (
                      <DropdownMenuItem
                        onClick={() => setActiveTab("inquiries")}
                        className="flex items-start gap-2.5 p-2 rounded-xl cursor-pointer hover:bg-sand/60"
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ember/20 text-ember shrink-0 mt-0.5">
                          <Inbox className="h-3.5 w-3.5" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-bark">{newInquiries} new website inquiry message(s)</p>
                          <p className="text-[11px] text-muted-foreground">Guests awaiting response via WhatsApp / call</p>
                        </div>
                      </DropdownMenuItem>
                    )}
                  </div>
                )}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* PWA Install Button */}
            {canInstall && !isStandalone && (
              <button
                type="button"
                onClick={promptInstall}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-emerald-500/20 transition"
                title="Install PWA software"
              >
                <Download className="h-3.5 w-3.5" /> Install App
              </button>
            )}

            {/* Refresh Live Data */}
            <button
              type="button"
              onClick={() => load(true)}
              disabled={refreshing}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-cocoa hover:bg-sand hover:text-bark transition shadow-2xs"
              title="Refresh dashboard data"
            >
              <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin text-ember")} />
            </button>
          </div>
        </header>

        {/* Scrollable Main Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6 nice-scroll">
          {/* PWA & Connectivity Status Strip */}
          <PwaStatusBanner hostHeaders={hostHeaders} />

          {/* ════ SECTION: OVERVIEW / FRONT DESK ════ */}
          {activeTab === "overview" && (
            <div className="space-y-6 anim-fade-in">
              {/* Front Desk Live Operations Bar (Arrivals, Departures, In-House) */}
              <TodaysOperations
                bookings={filteredBookings}
                onSelectBooking={(b) => setSelectedVoucher(b)}
                onQuickWhatsApp={(b) => setWhatsAppTarget(b)}
              />

              {/* Financial & Operational KPI Cards */}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  {
                    icon: <BookOpen className="h-5 w-5 text-ember" />,
                    label: "Active Bookings",
                    value: activeBookingsCount,
                    sub: `${upcoming.length} upcoming`,
                  },
                  {
                    icon: <IndianRupee className="h-5 w-5 text-pine" />,
                    label: "Verified Collections",
                    value: formatINR(verifiedRevenue),
                    sub: pendingRevenue > 0 ? `₹${pendingRevenue.toLocaleString("en-IN")} pending check` : "All payments verified",
                  },
                  {
                    icon: <Users className="h-5 w-5 text-gold-deep" />,
                    label: "Guest Nights Hosted",
                    value: guestNights,
                    sub: `${confirmedBookings.reduce((s, b) => s + b.guests, 0)} total visitors`,
                  },
                  {
                    icon: <Inbox className="h-5 w-5 text-cocoa" />,
                    label: "Pending Inquiries",
                    value: newInquiries,
                    sub: `${inquiries.length} total messages`,
                  },
                ].map((s) => (
                  <div key={s.label} className="rounded-2xl border border-border bg-card p-5 shadow-2xs">
                    <div className="flex items-center justify-between">
                      {s.icon}
                      <span className="text-[10px] font-mono text-muted-foreground font-semibold">Live Metric</span>
                    </div>
                    <p className="mt-3 font-display text-2xl font-bold text-bark">{s.value}</p>
                    <p className="text-xs font-semibold text-cocoa mt-0.5">{s.label}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{s.sub}</p>
                  </div>
                ))}
              </div>

              {/* Quick Actions Shortcuts Dock */}
              <div className="rounded-2xl border border-border bg-sand/30 p-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-ember" /> Quick Desk Actions
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <button
                    onClick={() => setShowNewBookingModal(true)}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-left hover:bg-sand transition shadow-2xs"
                  >
                    <PlusCircle className="h-4 w-4 text-ember shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-bark">Walk-In Booking</p>
                      <p className="text-[10px] text-muted-foreground">Add direct phone stay</p>
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveTab("calendar")}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-left hover:bg-sand transition shadow-2xs"
                  >
                    <Calendar className="h-4 w-4 text-cocoa shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-bark">Hold Dates</p>
                      <p className="text-[10px] text-muted-foreground">Block calendar range</p>
                    </div>
                  </button>

                  <button
                    onClick={() => exportCSV()}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-left hover:bg-sand transition shadow-2xs"
                  >
                    <FileSpreadsheet className="h-4 w-4 text-emerald-600 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-bark">Export Report</p>
                      <p className="text-[10px] text-muted-foreground">Download bookings CSV</p>
                    </div>
                  </button>

                  <button
                    onClick={() => setActiveTab("channels")}
                    className="flex items-center gap-2.5 rounded-xl border border-border bg-card p-3 text-left hover:bg-sand transition shadow-2xs"
                  >
                    <Radio className="h-4 w-4 text-rose-500 shrink-0" />
                    <div>
                      <p className="text-xs font-bold text-bark">Sync Channels</p>
                      <p className="text-[10px] text-muted-foreground">Poll Airbnb &amp; OTAs</p>
                    </div>
                  </button>
                </div>
              </div>

              {/* Recent Active Bookings Snapshot */}
              <div className="rounded-2xl border border-border bg-card p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h4 className="font-display text-base font-bold text-bark">Upcoming Stays Snapshot</h4>
                  <button
                    onClick={() => setActiveTab("bookings")}
                    className="text-xs font-semibold text-ember hover:underline flex items-center gap-1"
                  >
                    <span>View All ({activeBookingsCount})</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-border/60">
                  {upcoming.slice(0, 5).map((b) => (
                    <div key={b.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          onClick={() => setSelectedVoucher(b)}
                          className="font-mono text-xs font-bold text-ember hover:underline shrink-0"
                        >
                          {b.confirmationCode}
                        </button>
                        <div className="min-w-0">
                          <p className="font-semibold text-bark truncate">{b.guestName}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)} · {getBookingProperty(b).badge}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-bold text-bark">{formatINR(b.totalAmount)}</span>
                        <button
                          onClick={() => setSelectedVoucher(b)}
                          className="rounded-lg border border-border bg-sand/40 px-2 py-1 text-[11px] font-semibold text-bark hover:bg-sand"
                        >
                          Voucher
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ════ SECTION: ALL RESERVATIONS ════ */}
          {activeTab === "bookings" && (
            <div className="space-y-4 anim-fade-in">
              {/* Search and Filters Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs">
                <div className="flex flex-1 flex-wrap items-center gap-2.5 min-w-0 w-full lg:w-auto">
                  <div className="relative flex-1 min-w-[200px] w-full sm:max-w-sm">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      type="text"
                      placeholder="Search guest, code, phone, UTR..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 h-9 text-xs w-full rounded-xl"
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

                  {/* Filter Pills */}
                  <select
                    value={propertyFilter}
                    onChange={(e) => setPropertyFilter(e.target.value as any)}
                    className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-semibold shadow-2xs"
                  >
                    <option value="ALL">All Properties</option>
                    <option value="ooty-royal-misty">Royal Misty</option>
                    <option value="vc-royal-blossom">Royal Blossom</option>
                  </select>

                  <select
                    value={timeFilter}
                    onChange={(e) => setTimeFilter(e.target.value as any)}
                    className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium shadow-2xs"
                  >
                    <option value="ALL">All Dates</option>
                    <option value="UPCOMING">Upcoming Stays</option>
                    <option value="TODAY">Arriving / Departing Today</option>
                    <option value="PAST">Past Stays</option>
                  </select>

                  <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value as any)}
                    className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium shadow-2xs"
                  >
                    <option value="ALL">All Payments</option>
                    <option value="VERIFIED">Verified Only</option>
                    <option value="PENDING">Pending Check</option>
                  </select>

                  <select
                    value={sourceFilter}
                    onChange={(e) => setSourceFilter(e.target.value as any)}
                    className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium shadow-2xs"
                  >
                    <option value="ALL">All Sources</option>
                    <option value="DIRECT">Direct Website</option>
                    <option value="WALK_IN">Walk-In</option>
                    <option value="PHONE">Phone / WhatsApp</option>
                    <option value="AIRBNB">Airbnb</option>
                    <option value="BOOKING_COM">Booking.com</option>
                  </select>
                </div>

                {/* Right controls: Density + Export */}
                <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                  <button
                    onClick={() => setTableDensity(tableDensity === "comfortable" ? "compact" : "comfortable")}
                    className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-border bg-sand/40 px-2.5 py-1.5 text-xs font-medium text-bark hover:bg-sand"
                    title="Toggle row density"
                  >
                    <ListChecks className="h-3.5 w-3.5" />
                    <span>{tableDensity === "comfortable" ? "Compact" : "Comfortable"}</span>
                  </button>

                  <button
                    onClick={() => exportCSV()}
                    disabled={filteredBookings.length === 0}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-sand/60 px-3 py-1.5 text-xs font-bold text-bark hover:bg-sand transition disabled:opacity-50 shadow-2xs"
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV ({filteredBookings.length})
                  </button>
                </div>
              </div>

              {/* Bulk Actions Floating Bar when rows selected */}
              {selectedBookingIds.size > 0 && (
                <div className="flex items-center justify-between rounded-xl bg-bark p-3 text-cream shadow-md">
                  <span className="text-xs font-semibold">
                    {selectedBookingIds.size} reservation{selectedBookingIds.size > 1 ? "s" : ""} selected
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={verifySelectedPayments}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <BadgeCheck className="h-3.5 w-3.5" /> Verify Payments
                    </button>
                    <button
                      onClick={() => {
                        const subset = bookings.filter((b) => selectedBookingIds.has(b.id));
                        exportCSV(subset);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-cream/20 px-3 py-1 text-xs font-semibold text-cream hover:bg-cream/30"
                    >
                      <Download className="h-3.5 w-3.5" /> Export Selected
                    </button>
                    <button
                      onClick={() => setSelectedBookingIds(new Set())}
                      className="text-xs text-cream/70 hover:text-cream ml-1"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {loading ? (
                <div className="flex h-48 items-center justify-center">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : filteredBookings.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="h-8 w-8" />}
                  title="No bookings match your filters"
                  text="Try adjusting your search query, property selector, or reset filter options."
                />
              ) : (
                <>
                  {/* Desktop Table View */}
                  <div className="nice-scroll hidden max-h-[42rem] overflow-x-auto overflow-y-auto rounded-2xl border border-border md:block shadow-xs">
                    <table className="w-full min-w-[940px] text-left text-sm">
                      <thead className="sticky top-0 bg-sand/90 text-xs uppercase tracking-wider text-cocoa z-10 backdrop-blur-xs">
                        <tr>
                          <th className="px-3 py-3 w-10 text-center">
                            <input
                              type="checkbox"
                              checked={selectedBookingIds.size === filteredBookings.length && filteredBookings.length > 0}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedBookingIds(new Set(filteredBookings.map((b) => b.id)));
                                } else {
                                  setSelectedBookingIds(new Set());
                                }
                              }}
                              className="rounded border-border text-ember focus:ring-ember"
                            />
                          </th>
                          <th className="px-4 py-3">Code &amp; Property</th>
                          <th className="px-4 py-3">Guest &amp; Contact</th>
                          <th className="px-4 py-3">Stay Dates</th>
                          <th className="px-4 py-3">Mode &amp; Room</th>
                          <th className="px-4 py-3">Billing</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border bg-card">
                        {filteredBookings.map((b) => {
                          const isSelected = selectedBookingIds.has(b.id);
                          return (
                            <tr
                              key={b.id}
                              className={cn(
                                "hover:bg-sand/20 transition",
                                b.status === "CANCELLED" && "opacity-50 bg-muted/20",
                                isSelected && "bg-sand/30"
                              )}
                            >
                              <td className="px-3 py-2.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={(e) => {
                                    const next = new Set(selectedBookingIds);
                                    if (e.target.checked) next.add(b.id);
                                    else next.delete(b.id);
                                    setSelectedBookingIds(next);
                                  }}
                                  className="rounded border-border text-ember focus:ring-ember"
                                />
                              </td>

                              <td className={cn("px-4", tableDensity === "compact" ? "py-2" : "py-3")}>
                                <button
                                  onClick={() => setSelectedVoucher(b)}
                                  className="font-mono text-xs font-bold text-ember hover:underline block"
                                  title="Inspect full voucher"
                                >
                                  {b.confirmationCode}
                                </button>
                                <span
                                  className={cn(
                                    "inline-block mt-0.5 rounded px-1.5 py-0.5 text-[9px] font-bold border",
                                    getBookingProperty(b).isBlossom
                                      ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800"
                                      : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800"
                                  )}
                                >
                                  {getBookingProperty(b).badge}
                                </span>
                                <PlatformBadge source={b.source} className="ml-1.5 align-middle" />
                              </td>

                              <td className={cn("px-4", tableDensity === "compact" ? "py-2" : "py-3")}>
                                <p className="font-semibold text-bark text-xs">{b.guestName}</p>
                                <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted-foreground">
                                  <span>{b.guestPhone}</span>
                                  <div className="flex items-center gap-1">
                                    <a
                                      href={`tel:${b.guestPhone.replace(/[^\d+]/g, "")}`}
                                      className="text-muted-foreground hover:text-bark p-0.5"
                                      title="Call guest"
                                    >
                                      <Phone className="h-2.5 w-2.5" />
                                    </a>
                                    <button
                                      type="button"
                                      onClick={() => setWhatsAppTarget(b)}
                                      className="text-emerald-600 hover:text-emerald-700 p-0.5"
                                      title="WhatsApp guest"
                                    >
                                      <MessageSquare className="h-2.5 w-2.5" />
                                    </button>
                                  </div>
                                </div>
                              </td>

                              <td className={cn("px-4", tableDensity === "compact" ? "py-2" : "py-3")}>
                                <p className="text-xs font-medium text-bark">
                                  {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {b.nights}N stay · {b.guests} Adults
                                </p>
                              </td>

                              <td className={cn("px-4", tableDensity === "compact" ? "py-2" : "py-3")}>
                                <span
                                  className={cn(
                                    "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                    b.mode === "ROOM" ? "bg-gold/15 text-gold-deep" : "bg-pine-soft text-pine"
                                  )}
                                >
                                  {b.mode === "ROOM" ? "Room" : "Entire Villa"}
                                </span>
                                {b.roomType && b.mode === "ROOM" && (
                                  <p className="text-[10px] text-muted-foreground mt-0.5 truncate max-w-[140px]">
                                    {b.roomType}
                                  </p>
                                )}
                              </td>

                              <td className={cn("px-4", tableDensity === "compact" ? "py-2" : "py-3")}>
                                <p className="font-bold text-xs text-bark">{formatINR(b.totalAmount)}</p>
                                <p className="text-[10px] text-muted-foreground">
                                  {b.paymentPlan === "ADVANCE"
                                    ? `Paid ${formatINR(b.amountPaid)} · due ${formatINR(b.amountDue)}`
                                    : "Paid in full"}
                                </p>
                                {b.upiRef && (
                                  <p className="text-[9px] font-mono text-muted-foreground truncate max-w-[120px]">
                                    UTR: {b.upiRef}
                                  </p>
                                )}
                              </td>

                              <td className={cn("px-4", tableDensity === "compact" ? "py-2" : "py-3")}>
                                <div className="space-y-1">
                                  <span
                                    className={cn(
                                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                      b.paymentStatus === "VERIFIED"
                                        ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                                        : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                                    )}
                                  >
                                    {b.paymentStatus === "VERIFIED" ? (
                                      <BadgeCheck className="h-3 w-3" />
                                    ) : (
                                      <Hourglass className="h-3 w-3" />
                                    )}
                                    {b.paymentStatus === "VERIFIED" ? "Verified" : "Pending Check"}
                                  </span>

                                  {b.status === "CANCELLED" && (
                                    <span className="block text-[9px] font-bold text-destructive uppercase">
                                      Cancelled
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className={cn("px-4 text-right", tableDensity === "compact" ? "py-2" : "py-3")}>
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => setSelectedVoucher(b)}
                                    className="rounded-lg border border-border bg-card px-2 py-1 text-xs font-semibold text-bark hover:bg-sand transition"
                                    title="View voucher"
                                  >
                                    Voucher
                                  </button>

                                  {b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED" && (
                                    <button
                                      onClick={() => verifyPayment(b.id)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700 transition"
                                      title="Mark payment verified"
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
                                      className="rounded-lg border border-destructive/30 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 transition"
                                      title="Cancel stay"
                                    >
                                      Cancel
                                    </button>
                                  ) : (
                                    <button
                                      onClick={() => reinstateBooking(b.id)}
                                      className="rounded-lg border border-pine/40 px-2 py-1 text-xs font-medium text-pine hover:bg-pine-soft transition"
                                      title="Reinstate stay"
                                    >
                                      Reinstate
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards View */}
                  <div className="nice-scroll space-y-3 overflow-y-auto md:hidden">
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
                              className="font-mono text-xs font-bold text-ember underline"
                            >
                              {b.confirmationCode}
                            </button>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold border",
                                getBookingProperty(b).isBlossom
                                  ? "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300"
                                  : "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300"
                              )}
                            >
                              {getBookingProperty(b).badge}
                            </span>
                          </div>
                          <span className="text-xs font-bold text-bark">{formatINR(b.totalAmount)}</span>
                        </div>

                        <div className="mt-2.5 flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-bark text-sm">{b.guestName}</p>
                            <p className="text-xs text-muted-foreground">{b.guestPhone}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setWhatsAppTarget(b)}
                              className="rounded-lg p-1.5 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/30"
                              title="WhatsApp"
                            >
                              <MessageSquare className="h-4 w-4" />
                            </button>
                            <a
                              href={`tel:${b.guestPhone.replace(/[^\d+]/g, "")}`}
                              className="rounded-lg p-1.5 text-muted-foreground bg-sand/60"
                              title="Call"
                            >
                              <Phone className="h-4 w-4" />
                            </a>
                          </div>
                        </div>

                        <p className="mt-2 text-xs text-cocoa">
                          {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)} · {b.nights}N · {b.guests} pax
                        </p>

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
                                className="rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white"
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
                                className="rounded-lg border border-destructive/30 px-2 py-1 text-xs font-medium text-destructive"
                              >
                                Cancel
                              </button>
                            ) : (
                              <button
                                onClick={() => reinstateBooking(b.id)}
                                className="rounded-lg border border-pine/40 px-2 py-1 text-xs font-medium text-pine"
                              >
                                Reinstate
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* ════ SECTION: VISUAL CALENDAR & OWNER HOLDS ════ */}
          {activeTab === "calendar" && (
            <div className="space-y-4 anim-fade-in">
              <InteractiveCalendar
                bookings={bookings}
                blocked={blocked}
                onAddBlock={addBlock}
                onRemoveBlock={removeBlock}
                onSelectBooking={(b) => setSelectedVoucher(b)}
                onRefreshNeeded={() => load(true)}
              />
            </div>
          )}

          {/* ════ SECTION: RATES & DYNAMIC PRICING ════ */}
          {activeTab === "pricing" && (
            <div className="space-y-4 anim-fade-in">
              <RatesPricingTab hostHeaders={hostHeaders} onRefreshNeeded={() => load(true)} />
            </div>
          )}

          {/* ════ SECTION: CHANNELS & OTA SYNC ════ */}
          {activeTab === "channels" && (
            <div className="space-y-4 anim-fade-in">
              <ChannelsTab
                bookings={bookings}
                onRefreshBookings={() => load(true)}
                hostHeaders={hostHeaders}
                onOpenOtaHelper={() => setActiveTab("ota-helper")}
              />
            </div>
          )}

          {/* ════ SECTION: OTA LISTING & MARKUP HELPER ════ */}
          {activeTab === "ota-helper" && (
            <div className="space-y-4 anim-fade-in">
              <OtaListingHelperTab
                hostHeaders={hostHeaders}
                onNavigateTab={(tabId) => setActiveTab(tabId)}
              />
            </div>
          )}

          {/* ════ SECTION: FINANCIAL ANALYTICS ════ */}
          {activeTab === "analytics" && (
            <div className="space-y-4 anim-fade-in">
              <AnalyticsTab bookings={bookings} />
            </div>
          )}

          {/* ════ SECTION: GUEST INQUIRIES ════ */}
          {activeTab === "inquiries" && (
            <div className="space-y-4 anim-fade-in">
              {inquiries.length === 0 ? (
                <EmptyState icon={<Inbox className="h-8 w-8" />} title="Inbox zero" text="Guest inquiries from the contact form will land here." />
              ) : (
                <div className="nice-scroll max-h-[44rem] space-y-3 overflow-y-auto pr-1">
                  {inquiries.map((q) => (
                    <div
                      key={q.id}
                      className={cn(
                        "rounded-2xl border bg-card p-5 shadow-2xs",
                        q.status === "NEW" ? "border-ember/60 shadow-sm" : "border-border"
                      )}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-bark text-sm">
                            {q.name}
                            {q.status === "NEW" && (
                              <span className="ml-2 rounded-full bg-ember px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                                New
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {q.email} · {q.phone || "no phone"} ·{" "}
                            {new Date(q.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <a
                            href={`https://wa.me/${q.phone.replace(/[^\d+]/g, "")}?text=${encodeURIComponent(`Hello ${q.name}, thanks for reaching out to VC Cottages Coonoor:`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                          >
                            <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                          </a>
                          {q.status === "NEW" && (
                            <button
                              onClick={() => markInquiry(q.id, "READ")}
                              className="rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-cocoa transition hover:bg-sand"
                            >
                              Mark Read
                            </button>
                          )}
                          {q.status !== "RESOLVED" && (
                            <button
                              onClick={() => markInquiry(q.id, "RESOLVED")}
                              className="rounded-xl border border-pine/40 px-3 py-1.5 text-xs font-semibold text-pine transition hover:bg-pine-soft"
                            >
                              Resolve
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-cocoa bg-sand/20 p-3 rounded-xl border border-border/60">
                        {q.message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ════ SECTION: REVIEWS & REPUTATION ════ */}
          {activeTab === "reviews" && (
            <div className="space-y-4 anim-fade-in">
              <ReviewsManager hostHeaders={hostHeaders} />
            </div>
          )}

          {/* ════ SECTION: EMAIL & AUTO-MAIL ENGINE ════ */}
          {activeTab === "email" && (
            <div className="space-y-6 anim-fade-in">
              <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-bold text-bark">Automated Email Engine (SMTP)</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Connected to Gmail SMTP · Authenticated as <strong className="font-mono text-bark">vccottageooty@gmail.com</strong>
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    <BadgeCheck className="h-3.5 w-3.5" /> Engine Active &amp; Ready
                  </span>
                </div>
              </div>

              <EmailTemplateManager />
            </div>
          )}

          {/* ════ SECTION: PROPERTY MEDIA & PHOTOS ════ */}
          {activeTab === "media" && (
            <div className="space-y-4 anim-fade-in">
              <PropertyMediaManager hostHeaders={hostHeaders} />
            </div>
          )}

          {/* ════ SECTION: GUEST MOMENTS (CLOUDFLARE R2) ════ */}
          {activeTab === "uploads" && (
            <div className="space-y-4 anim-fade-in">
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
                      className="group overflow-hidden rounded-2xl border border-border bg-card shadow-xs transition hover:shadow-md"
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
                          <p className="font-semibold text-bark text-sm">{u.guestName || "Anonymous Guest"}</p>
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
            </div>
          )}

          {/* ════ SECTION: PWA & PUSH NOTIFICATIONS ════ */}
          {activeTab === "push" && (
            <div className="space-y-4 anim-fade-in">
              <PushNotificationCard />
            </div>
          )}
        </main>
      </div>

      {/* ─── MODALS & DIALOGS ─── */}

      {/* 1. New Walk-in / Direct Reservation Modal */}
      <NewBookingModal
        open={showNewBookingModal}
        onOpenChange={setShowNewBookingModal}
        hostHeaders={hostHeaders}
        defaultPropertyId={globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty}
        onBookingCreated={(booking) => {
          load(true);
          setSelectedVoucher(booking);
        }}
      />

      {/* 2. Command Palette (⌘K) */}
      <AdminCommandPalette
        open={showCommandPalette}
        onOpenChange={setShowCommandPalette}
        bookings={bookings}
        onSelectTab={(tabId) => setActiveTab(tabId)}
        onOpenNewBooking={() => setShowNewBookingModal(true)}
        onRefresh={() => load(true)}
        onExportCSV={() => exportCSV()}
        onSelectBooking={(b) => setSelectedVoucher(b)}
      />

      {/* 3. Dispatch WhatsApp Quick Message Dialog */}
      <FrontDeskQuickWhatsApp
        booking={whatsAppTarget}
        open={!!whatsAppTarget}
        onOpenChange={(open) => !open && setWhatsAppTarget(null)}
      />

      {/* 4. Luxury Printable Booking Voucher Dialog */}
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

      {/* 5. Host Cancellation Dialog with Reason */}
      <Dialog open={!!cancelTarget} onOpenChange={(open) => !open && setCancelTarget(null)}>
        <DialogContent className="sm:max-w-md sm:rounded-2xl border-border bg-card shadow-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-xl font-bold text-bark">Cancel Reservation</DialogTitle>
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
                className="mt-1.5 text-xs"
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

            <p className="rounded-xl bg-amber-500/10 p-3 text-[11px] leading-relaxed text-amber-900 dark:text-amber-200 border border-amber-500/20">
              Cancelling will immediately free up the dates on the availability calendar and dispatch an automatic cancellation update email to <strong className="font-mono">{cancelTarget?.guestEmail}</strong>.
            </p>
          </div>

          <DialogFooter className="gap-2.5 sm:justify-end border-t border-border pt-3 mt-2 flex flex-row items-center justify-end">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              disabled={cancelling}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 dark:hover:bg-sand/20 transition cursor-pointer"
            >
              Keep Reservation
            </button>
            <button
              type="button"
              onClick={submitCancellation}
              disabled={cancelling}
              className="inline-flex items-center gap-1.5 rounded-xl bg-destructive px-5 py-2 text-xs font-bold text-white transition hover:bg-destructive/90 disabled:opacity-50 shadow-md cursor-pointer"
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
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-sand/60 text-cocoa">
        {icon}
      </span>
      <h3 className="mt-4 font-display text-lg font-bold text-bark">{title}</h3>
      <p className="mt-1 text-xs text-muted-foreground max-w-sm">{text}</p>
    </div>
  );
}
