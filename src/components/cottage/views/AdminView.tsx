"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  LayoutDashboard,
  BookOpen,
  CalendarRange,
  IndianRupee,
  Radio,
  BarChart3,
  Inbox,
  Star,
  Mail,
  ImagePlus,
  Bell,
  Lock,
  Eye,
  EyeOff,
  LogOut,
  RefreshCw,
  PlusCircle,
  Search,
  Menu,
  Moon,
  Sun,
  ExternalLink,
  CheckCircle2,
  Clock,
  AlertCircle,
  Building2,
  ArrowRight,
  Download,
  Sparkles,
  Camera,
  Loader2,
  MessageSquare,
  AlertTriangle,
  Globe,
  AppWindow,
  Copy,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BRAND,
  addDays,
  formatDateShort,
  formatINR,
  todayIST,
  type PropertyId,
} from "@/lib/cottage";
import {
  escapeCsvCell,
  getOtaExtranet,
  isOtaBooking,
  openExtranetPortal,
  resolveBookingProperty,
} from "@/lib/adminHelpers";
import { useStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { PwaStatusBanner } from "@/components/cottage/admin/PwaStatusBanner";
import { TodaysOperations } from "@/components/cottage/admin/TodaysOperations";
import { BookingsDirectory, type PresetTab } from "@/components/cottage/admin/BookingsDirectory";
import { InteractiveCalendar } from "@/components/cottage/admin/InteractiveCalendar";
import RatesPricingTab from "@/components/cottage/admin/RatesPricingTab";
import { ChannelsTab } from "@/components/cottage/admin/ChannelsTab";
import { AnalyticsTab } from "@/components/cottage/admin/AnalyticsTab";
import { InquiriesManager } from "@/components/cottage/admin/InquiriesManager";
import { ReviewsManager } from "@/components/cottage/admin/ReviewsManager";
import { EmailTemplateManager } from "@/components/cottage/admin/EmailTemplateManager";
import { PropertyMediaManager } from "@/components/cottage/admin/PropertyMediaManager";
import { PushNotificationCard } from "@/components/cottage/admin/PushNotificationCard";
import { AdminCommandPalette } from "@/components/cottage/admin/AdminCommandPalette";
import { NewBookingModal, type NewBookingPrefill } from "@/components/cottage/admin/NewBookingModal";
import { EditBookingDialog } from "@/components/cottage/admin/EditBookingDialog";
import { BookingVoucherDialog } from "@/components/cottage/admin/BookingVoucherDialog";
import { FrontDeskQuickWhatsApp } from "@/components/cottage/admin/FrontDeskQuickWhatsApp";
import { PlatformBadge } from "@/components/cottage/admin/PlatformBadge";

import type {
  AdminBooking,
  AdminInquiry,
  AdminUploadItem,
  BlockedDateRecord,
} from "@/types/admin";

export type AdminTabId =
  | "overview"
  | "bookings"
  | "calendar"
  | "pricing"
  | "channels"
  | "analytics"
  | "inquiries"
  | "reviews"
  | "email"
  | "media"
  | "push";

type NavItem = {
  id: AdminTabId;
  label: string;
  shortLabel: string;
  description: string;
  icon: typeof LayoutDashboard;
};

type NavGroup = {
  title: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    title: "Operations",
    items: [
      {
        id: "overview",
        label: "Front Desk Overview",
        shortLabel: "Overview",
        description: "Today's arrivals, departures, in-house stays, and priority alerts",
        icon: LayoutDashboard,
      },
      {
        id: "bookings",
        label: "Reservations",
        shortLabel: "Bookings",
        description: "Direct & OTA reservations ledger, UPI verification, and vouchers",
        icon: BookOpen,
      },
      {
        id: "calendar",
        label: "Tape Chart & Holds",
        shortLabel: "Calendar",
        description: "Multi-property availability timeline, unit grid, and owner date blocks",
        icon: CalendarRange,
      },
    ],
  },
  {
    title: "Revenue & Channels",
    items: [
      {
        id: "pricing",
        label: "Rates & Pricing",
        shortLabel: "Pricing",
        description: "Base tariffs, weekend multipliers, seasonal overrides, and quote engine",
        icon: IndianRupee,
      },
      {
        id: "channels",
        label: "Channels & OTA Hub",
        shortLabel: "Channels",
        description: "iCal feed sync, Airbnb / Booking.com payouts, and OTA listing helper",
        icon: Radio,
      },
      {
        id: "analytics",
        label: "Analytics & KPIs",
        shortLabel: "Analytics",
        description: "ADR, RevPAR, occupancy trends, and channel revenue share",
        icon: BarChart3,
      },
    ],
  },
  {
    title: "Guest Experience",
    items: [
      {
        id: "inquiries",
        label: "Guest Inquiries",
        shortLabel: "Inquiries",
        description: "Website contact requests, WhatsApp leads, and 1-click booking conversion",
        icon: Inbox,
      },
      {
        id: "reviews",
        label: "Reviews & Reputation",
        shortLabel: "Reviews",
        description: "Guest testimonials, host replies, moderation, and review reminders",
        icon: Star,
      },
      {
        id: "email",
        label: "Email Automation",
        shortLabel: "Emails",
        description: "Live SMTP diagnostics, HTML guest templates, and test sends",
        icon: Mail,
      },
      {
        id: "media",
        label: "Media & Guest Gallery",
        shortLabel: "Media",
        description: "Villa photo library and visitor-submitted photo moderation",
        icon: ImagePlus,
      },
    ],
  },
  {
    title: "System",
    items: [
      {
        id: "push",
        label: "Alerts & PWA",
        shortLabel: "PWA & Push",
        description: "Instant push notifications, registered devices, and app install",
        icon: Bell,
      },
    ],
  },
];

const ALL_NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((g) => g.items);

const CANCELLATION_REASON_OPTIONS = [
  "Guest requested cancellation",
  "Guest requested date change / reschedule",
  "Payment / UPI transfer timed out",
  "Unverified or invalid UPI UTR reference",
  "No-show at check-in",
  "Duplicate reservation / test entry",
  "Cancelled on external OTA platform",
  "Villa maintenance or emergency hold",
  "Cancelled by host",
  "OTHER",
] as const;

const LEGACY_PASSCODE_KEY = "orm-admin-passcode";

function hostHeaders(): HeadersInit {
  return { "Content-Type": "application/json" };
}

function resolveTabFromHash(rawHash: string): {
  tab: AdminTabId;
  channelsSubTab?: "feeds" | "helper" | "extranets";
  mediaSubTab?: "property" | "guest";
} {
  const clean = rawHash.replace(/^#/, "").trim().toLowerCase();
  if (clean === "ota-helper") {
    return { tab: "channels", channelsSubTab: "helper" };
  }
  if (clean === "extranets") {
    return { tab: "channels", channelsSubTab: "extranets" };
  }
  if (clean === "uploads") {
    return { tab: "media", mediaSubTab: "guest" };
  }
  const match = ALL_NAV_ITEMS.find((item) => item.id === clean);
  if (match) {
    return { tab: match.id };
  }
  return { tab: "overview" };
}

export default function AdminView() {
  const [checkingSession, setCheckingSession] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);

  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_PASSCODE_KEY);
    } catch {
      // ignore storage restrictions
    }

    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/auth", {
          cache: "no-store",
          credentials: "include",
        });
        if (!cancelled) {
          setAuthed(res.ok);
        }
      } catch {
        if (!cancelled) {
          setAuthed(false);
        }
      } finally {
        if (!cancelled) {
          setCheckingSession(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcodeInput.trim()) {
      setAuthError("Please enter the host passcode.");
      return;
    }

    setSubmittingAuth(true);
    setAuthError(null);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAuthError(data.error || "Incorrect host passcode.");
        return;
      }

      setPasscodeInput("");
      setAuthed(true);
    } catch {
      setAuthError("Network error verifying host session. Please try again.");
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLogout = useCallback(async () => {
    try {
      await fetch("/api/admin/auth", {
        method: "DELETE",
        credentials: "include",
      });
    } catch {
      // ignore signout error
    }
    setAuthed(false);
    setPasscodeInput("");
  }, []);

  if (checkingSession) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground p-6">
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-emerald-900 to-teal-950 border border-gold/30 flex items-center justify-center shadow-lg">
            <Loader2 className="h-5 w-5 text-gold animate-spin" />
          </div>
          <p className="text-sm font-medium text-cocoa">Verifying Host Suite session...</p>
        </div>
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4 sm:p-6">
        <div className="w-full max-w-md rounded-3xl border border-border bg-card shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-br from-[#0b110d] via-[#13221a] to-[#0b110d] px-6 py-8 text-white border-b border-gold/20">
            <div className="inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold mb-4">
              <Lock className="h-3 w-3" />
              Host Security Gate
            </div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
              {BRAND.name} · Host Suite
            </h1>
            <p className="text-xs sm:text-sm text-white/75 mt-1.5 leading-relaxed">
              Executive front-desk, channel sync, dynamic pricing &amp; guest operations for Coonoor villas.
            </p>
          </div>

          <form onSubmit={handleLogin} className="p-6 sm:p-7 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="host-passcode" className="text-xs font-semibold text-foreground">
                Host Passcode
              </Label>
              <div className="relative">
                <Input
                  id="host-passcode"
                  type={showPass ? "text" : "password"}
                  autoFocus
                  autoComplete="current-password"
                  value={passcodeInput}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Enter your host passcode..."
                  className="pr-10 h-11 rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? "Hide passcode" : "Show passcode"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-cocoa hover:text-foreground transition"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {authError && (
                <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={submittingAuth}
              className="w-full h-11 rounded-xl bg-ember text-primary-foreground text-sm font-semibold shadow-sm hover:opacity-95 disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              {submittingAuth ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Unlocking Host Suite...
                </>
              ) : (
                <>
                  Unlock Host Dashboard
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="pt-2 border-t border-border/70 flex items-center justify-between text-xs text-cocoa">
              <span>{BRAND.region}</span>
              <Link
                href="/"
                className="inline-flex items-center gap-1 font-medium text-ember hover:underline"
              >
                Guest Website
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return <AdminDashboard onLogout={handleLogout} />;
}

function AdminDashboard({ onLogout }: { onLogout: () => Promise<void> }) {
  const { toast } = useToast();
  const { resolvedTheme, setTheme } = useTheme();
  const fetchPricingStore = useStore((s) => s.fetchPricing);

  const [activeTab, setActiveTab] = useState<AdminTabId>("overview");
  const [channelsInitialSubTab, setChannelsInitialSubTab] = useState<"feeds" | "helper" | "extranets">("feeds");
  const [mediaInitialSubTab, setMediaInitialSubTab] = useState<"property" | "guest">("property");

  const [globalProperty, setGlobalProperty] = useState<"ALL" | PropertyId>("ALL");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core data state
  const [bookings, setBookings] = useState<AdminBooking[]>([]);
  const [blocked, setBlocked] = useState<BlockedDateRecord[]>([]);
  const [inquiries, setInquiries] = useState<AdminInquiry[]>([]);
  const [pendingUploadsCount, setPendingUploadsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [lastRefreshed, setLastRefreshed] = useState<string>("");

  // Bookings directory jump preset
  const [bookingsPreset, setBookingsPreset] = useState<PresetTab>("ALL");
  const [bookingsPresetVersion, setBookingsPresetVersion] = useState(0);

  // Modals & drawers
  const [commandOpen, setCommandOpen] = useState(false);
  const [newBookingOpen, setNewBookingOpen] = useState(false);
  const [newBookingPrefill, setNewBookingPrefill] = useState<NewBookingPrefill | null>(null);
  const [editingBooking, setEditingBooking] = useState<AdminBooking | null>(null);
  const [selectedVoucher, setSelectedVoucher] = useState<AdminBooking | null>(null);
  const [whatsAppBooking, setWhatsAppBooking] = useState<AdminBooking | null>(null);

  // Cancel reason dialog
  const [cancelTarget, setCancelTarget] = useState<AdminBooking | null>(null);
  const [cancelReasonPreset, setCancelReasonPreset] = useState<string>("");
  const [cancelReason, setCancelReason] = useState("");
  const [sendCancelEmail, setSendCancelEmail] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const [syncingChannelsInModal, setSyncingChannelsInModal] = useState(false);

  const hasDeliverableEmail = useCallback((b: AdminBooking | null) => {
    if (!b?.guestEmail || !b.guestEmail.includes("@")) return false;
    return (
      !b.guestEmail.endsWith("@direct.vccottages.com") &&
      b.guestEmail !== "ota-sync@vccottages.com"
    );
  }, []);

  const openCancelDialog = useCallback(
    (booking: AdminBooking) => {
      setCancelTarget(booking);
      setCancelReasonPreset(
        isOtaBooking(booking)
          ? "Cancelled on external OTA platform"
          : "Guest requested cancellation"
      );
      setCancelReason("");
      setSendCancelEmail(hasDeliverableEmail(booking));
    },
    [hasDeliverableEmail]
  );

  const closeCancelDialog = useCallback(() => {
    setCancelTarget(null);
    setCancelReasonPreset("");
    setCancelReason("");
    setSendCancelEmail(true);
  }, []);

  const resolvedCancellationMessage = useMemo(() => {
    const note = cancelReason.trim();
    if (cancelReasonPreset === "OTHER" || !cancelReasonPreset) {
      return note || "Cancelled by host";
    }
    return note ? `${cancelReasonPreset} — ${note}` : cancelReasonPreset;
  }, [cancelReasonPreset, cancelReason]);

  const navigateToTab = useCallback(
    (tabId: string, opts?: { preset?: PresetTab; channelsSub?: "feeds" | "helper" | "extranets"; mediaSub?: "property" | "guest" }) => {
      const resolved = resolveTabFromHash(tabId);
      setActiveTab(resolved.tab);
      if (resolved.channelsSubTab || opts?.channelsSub) {
        setChannelsInitialSubTab(opts?.channelsSub ?? resolved.channelsSubTab ?? "feeds");
      }
      if (resolved.mediaSubTab || opts?.mediaSub) {
        setMediaInitialSubTab(opts?.mediaSub ?? resolved.mediaSubTab ?? "property");
      }
      if (resolved.tab === "bookings" && opts?.preset) {
        setBookingsPreset(opts.preset);
        setBookingsPresetVersion((v) => v + 1);
      }
      setMobileMenuOpen(false);
      if (typeof window !== "undefined") {
        const nextHash = `#${resolved.tab}`;
        if (window.location.hash !== nextHash) {
          window.history.replaceState(null, "", nextHash);
        }
      }
    },
    []
  );

  // Sync URL hash on mount and on hashchange (e.g. Service Worker notification navigation)
  useEffect(() => {
    const applyHash = () => {
      if (typeof window === "undefined" || !window.location.hash) return;
      const resolved = resolveTabFromHash(window.location.hash);
      setActiveTab(resolved.tab);
      if (resolved.channelsSubTab) setChannelsInitialSubTab(resolved.channelsSubTab);
      if (resolved.mediaSubTab) setMediaInitialSubTab(resolved.mediaSubTab);
    };

    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  const handleUnauthorized = useCallback(async () => {
    toast({
      variant: "destructive",
      title: "Host session expired",
      description: "Please sign in with your host passcode to continue.",
    });
    await onLogout();
  }, [onLogout, toast]);

  const fetchUploadsMeta = useCallback(async () => {
    try {
      const res = await fetch("/api/upload?all=true", {
        cache: "no-store",
        credentials: "include",
      });
      if (res.status === 401) return;
      if (!res.ok) return;
      const data = await res.json();
      const list: AdminUploadItem[] = Array.isArray(data.uploads) ? data.uploads : [];
      setPendingUploadsCount(list.filter((u) => (u.status || "APPROVED") === "PENDING").length);
    } catch {
      // silent metadata error
    }
  }, []);

  const fetchAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [bRes, blkRes, inqRes, upRes] = await Promise.all([
        fetch("/api/bookings", { cache: "no-store", credentials: "include" }),
        fetch("/api/blocked-dates", { cache: "no-store", credentials: "include" }),
        fetch("/api/inquiries", { cache: "no-store", credentials: "include" }),
        fetch("/api/upload?all=true", { cache: "no-store", credentials: "include" }),
      ]);

      if (bRes.status === 401 || blkRes.status === 401 || inqRes.status === 401) {
        await handleUnauthorized();
        return;
      }

      const [bData, blkData, inqData, upData] = await Promise.all([
        bRes.json().catch(() => ({})),
        blkRes.json().catch(() => ({})),
        inqRes.json().catch(() => ({})),
        upRes.ok ? upRes.json().catch(() => ({})) : Promise.resolve({}),
      ]);

      setBookings(Array.isArray(bData.bookings) ? bData.bookings : []);
      setBlocked(Array.isArray(blkData.blocked) ? blkData.blocked : []);
      setInquiries(Array.isArray(inqData.inquiries) ? inqData.inquiries : []);

      const uploadList: AdminUploadItem[] = Array.isArray(upData.uploads) ? upData.uploads : [];
      setPendingUploadsCount(uploadList.filter((u) => (u.status || "APPROVED") === "PENDING").length);

      const nowStr = new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
        timeZone: "Asia/Kolkata",
      });
      setLastRefreshed(`${nowStr} IST`);
    } catch {
      toast({
        variant: "destructive",
        title: "Refresh failed",
        description: "Could not reach the server. Check your connection.",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [handleUnauthorized, toast]);

  useEffect(() => {
    void fetchAll();
  }, [fetchAll]);

  // Global keyboard shortcuts (N = New Reservation, R = Refresh Desk)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          tag === "SELECT" ||
          target.isContentEditable
        ) {
          return;
        }
      }
      if (
        commandOpen ||
        newBookingOpen ||
        editingBooking ||
        selectedVoucher ||
        whatsAppBooking ||
        cancelTarget
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "n") {
        e.preventDefault();
        setNewBookingPrefill({
          propertyId: globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty,
        });
        setNewBookingOpen(true);
      } else if (key === "r") {
        e.preventDefault();
        void fetchAll();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    cancelTarget,
    commandOpen,
    editingBooking,
    fetchAll,
    globalProperty,
    newBookingOpen,
    selectedVoucher,
    whatsAppBooking,
  ]);

  // Scoped bookings across active property filter
  const propertyScopedBookings = useMemo(() => {
    if (globalProperty === "ALL") return bookings;
    return bookings.filter((b) => resolveBookingProperty(b).id === globalProperty);
  }, [bookings, globalProperty]);

  const today = useMemo(() => todayIST(), []);

  // Overview KPIs & Priority Queue
  const overviewStats = useMemo(() => {
    let upcomingConfirmed = 0;
    let pendingPaymentCount = 0;
    let balanceDueAmount = 0;
    let balanceDueCount = 0;
    let totalConfirmedRevenue = 0;

    const pendingUpiList: AdminBooking[] = [];
    const dueCheckInsToday: AdminBooking[] = [];
    const nextTwoWeeksCutoff = addDays(today, 14);
    const upcomingNext14: AdminBooking[] = [];

    for (const b of propertyScopedBookings) {
      if (b.status === "CONFIRMED") {
        totalConfirmedRevenue += b.totalAmount || 0;

        if (b.checkOut > today) {
          upcomingConfirmed++;
        }
        if (b.paymentStatus !== "VERIFIED") {
          pendingPaymentCount++;
          pendingUpiList.push(b);
        }
        if ((b.amountDue || 0) > 0) {
          balanceDueAmount += b.amountDue || 0;
          balanceDueCount++;
          if (b.checkIn === today) {
            dueCheckInsToday.push(b);
          }
        }
        if (b.checkIn >= today && b.checkIn <= nextTwoWeeksCutoff) {
          upcomingNext14.push(b);
        }
      }
    }

    upcomingNext14.sort((a, b) => a.checkIn.localeCompare(b.checkIn));

    return {
      upcomingConfirmed,
      pendingPaymentCount,
      balanceDueAmount,
      balanceDueCount,
      totalConfirmedRevenue,
      pendingUpiList,
      dueCheckInsToday,
      upcomingNext14,
    };
  }, [propertyScopedBookings, today]);

  const unreadInquiries = useMemo(
    () => inquiries.filter((i) => i.status === "NEW"),
    [inquiries]
  );

  // --- Handlers ---

  const updateLocalBooking = useCallback((updated: AdminBooking) => {
    setBookings((prev) => prev.map((b) => (b.id === updated.id ? updated : b)));
    setSelectedVoucher((curr) => (curr?.id === updated.id ? updated : curr));
  }, []);

  const handleVerifyPayment = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/bookings/${id}`, {
          method: "PATCH",
          headers: hostHeaders(),
          credentials: "include",
          body: JSON.stringify({ paymentStatus: "VERIFIED" }),
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast({
            variant: "destructive",
            title: "Verification failed",
            description: data.error || "Could not verify payment.",
          });
          return;
        }
        if (data.booking) {
          updateLocalBooking(data.booking);
        }
        toast({
          title: "Payment verified",
          description: "Booking marked as verified & receipt dispatched if email is configured.",
        });
      } catch {
        toast({
          variant: "destructive",
          title: "Network error",
          description: "Failed to verify payment.",
        });
      }
    },
    [handleUnauthorized, toast, updateLocalBooking]
  );

  const handleBulkVerifyPayments = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      try {
        const res = await fetch("/api/admin/bookings/bulk-verify", {
          method: "POST",
          headers: hostHeaders(),
          credentials: "include",
          body: JSON.stringify({ ids }),
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast({
            variant: "destructive",
            title: "Bulk verification failed",
            description: data.error || "Could not batch verify selected payments.",
          });
          return;
        }

        const verifiedSet = new Set(ids);
        setBookings((prev) =>
          prev.map((b) => (verifiedSet.has(b.id) ? { ...b, paymentStatus: "VERIFIED" } : b))
        );
        toast({
          title: "Batch verification complete",
          description: `${data.updatedCount ?? ids.length} reservation(s) marked VERIFIED.`,
        });
      } catch {
        toast({
          variant: "destructive",
          title: "Network error",
          description: "Could not complete batch payment verification.",
        });
      }
    },
    [handleUnauthorized, toast]
  );

  const handleToggleCheckInOut = useCallback(
    async (booking: AdminBooking, action: "checkin" | "checkout") => {
      const payload =
        action === "checkin"
          ? { markCheckedIn: !booking.checkedInAt }
          : { markCheckedOut: !booking.checkedOutAt };

      try {
        const res = await fetch(`/api/bookings/${booking.id}`, {
          method: "PATCH",
          headers: hostHeaders(),
          credentials: "include",
          body: JSON.stringify(payload),
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast({
            variant: "destructive",
            title: "Front-desk update failed",
            description: data.error || "Could not update check-in/out status.",
          });
          return;
        }
        if (data.booking) {
          updateLocalBooking(data.booking);
        }
        toast({
          title:
            action === "checkin"
              ? payload.markCheckedIn
                ? `${booking.guestName} checked in`
                : "Check-in cleared"
              : payload.markCheckedOut
              ? `${booking.guestName} checked out`
              : "Check-out cleared",
        });
      } catch {
        toast({
          variant: "destructive",
          title: "Network error",
          description: "Could not reach server to update check-in/out.",
        });
      }
    },
    [handleUnauthorized, toast, updateLocalBooking]
  );

  const handleConfirmCancel = async (e: FormEvent) => {
    e.preventDefault();
    if (!cancelTarget) return;

    if (cancelReasonPreset === "OTHER" && !cancelReason.trim()) {
      toast({
        variant: "destructive",
        title: "Custom reason required",
        description: "Please enter a brief cancellation message before confirming.",
      });
      return;
    }

    setCancelling(true);
    const isOta = isOtaBooking(cancelTarget);
    try {
      const res = await fetch(`/api/bookings/${cancelTarget.id}`, {
        method: "PATCH",
        headers: hostHeaders(),
        credentials: "include",
        body: JSON.stringify({
          status: "CANCELLED",
          cancellationReason: resolvedCancellationMessage,
          skipEmail: !sendCancelEmail,
        }),
      });
      if (res.status === 401) {
        await handleUnauthorized();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast({
          variant: "destructive",
          title: "Cancellation failed",
          description: data.error || "Could not cancel booking.",
        });
        return;
      }
      if (data.booking) {
        updateLocalBooking(data.booking);
      }
      toast({
        title: "Reservation cancelled",
        description: isOta
          ? `${cancelTarget.confirmationCode} marked cancelled locally. Cancel it on ${cancelTarget.source || "the OTA"} too so the next iCal sync does not re-import it.`
          : `${cancelTarget.confirmationCode} released on VC Cottages & cleared from .ics feeds (OTAs update on their next iCal poll).`,
      });
      closeCancelDialog();
    } catch {
      toast({
        variant: "destructive",
        title: "Network error",
        description: "Failed to cancel reservation.",
      });
    } finally {
      setCancelling(false);
    }
  };

  const handleReinstateBooking = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/bookings/${id}`, {
          method: "PATCH",
          headers: hostHeaders(),
          credentials: "include",
          body: JSON.stringify({ status: "CONFIRMED" }),
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast({
            variant: "destructive",
            title: res.status === 409 ? "Calendar conflict" : "Reinstate failed",
            description: data.error || "Dates are no longer available for reinstatement.",
          });
          return;
        }
        if (data.booking) {
          updateLocalBooking(data.booking);
        }
        toast({
          title: "Booking reinstated",
          description: "Reservation is confirmed again on the calendar.",
        });
      } catch {
        toast({
          variant: "destructive",
          title: "Network error",
          description: "Could not reinstate reservation.",
        });
      }
    },
    [handleUnauthorized, toast, updateLocalBooking]
  );

  const handleSendReviewEmail = useCallback(
    async (booking: AdminBooking) => {
      try {
        const res = await fetch(`/api/admin/bookings/${booking.id}/send-review`, {
          method: "POST",
          headers: hostHeaders(),
          credentials: "include",
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast({
            variant: "destructive",
            title: "Email not sent",
            description: data.error || "Verify guest email and SMTP settings.",
          });
          return;
        }
        setBookings((prev) =>
          prev.map((b) =>
            b.id === booking.id ? { ...b, reviewEmailSentAt: new Date().toISOString() } : b
          )
        );
        setSelectedVoucher((curr) =>
          curr?.id === booking.id ? { ...curr, reviewEmailSentAt: new Date().toISOString() } : curr
        );
        toast({
          title: "Thank-you & review link dispatched",
          description: `Sent to ${booking.guestEmail}`,
        });
      } catch {
        toast({
          variant: "destructive",
          title: "Network error",
          description: "Failed to trigger review email.",
        });
      }
    },
    [handleUnauthorized, toast]
  );

  const handleAddBlock = useCallback(
    async (date: string, reason: string, propertyId: "all" | PropertyId) => {
      try {
        const res = await fetch("/api/blocked-dates", {
          method: "POST",
          headers: hostHeaders(),
          credentials: "include",
          body: JSON.stringify({ date, reason, propertyId }),
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          toast({
            variant: "destructive",
            title: "Could not block date",
            description: data.error || "Please try again.",
          });
          return;
        }
        await fetchAll();
        toast({
          title: "Date blocked",
          description: `${formatDateShort(date)} held (${propertyId === "all" ? "Both Villas" : propertyId}).`,
        });
      } catch {
        toast({
          variant: "destructive",
          title: "Network error",
          description: "Could not save calendar hold.",
        });
      }
    },
    [fetchAll, handleUnauthorized, toast]
  );

  const handleRemoveBlock = useCallback(
    async (date: string, propertyId?: string) => {
      try {
        const qs = new URLSearchParams({ date });
        if (propertyId) qs.set("propertyId", propertyId);

        const res = await fetch(`/api/blocked-dates?${qs.toString()}`, {
          method: "DELETE",
          headers: hostHeaders(),
          credentials: "include",
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          toast({
            variant: "destructive",
            title: "Could not release hold",
            description: data.error || "Failed to unblock date.",
          });
          return;
        }
        setBlocked((prev) =>
          prev.filter((item) => {
            if (item.date !== date) return true;
            if (!propertyId || propertyId === "ALL") return false;
            const itemProp = item.propertyId || "all";
            if (propertyId === "all") return itemProp !== "all";
            return itemProp !== propertyId && itemProp !== "all";
          })
        );
        toast({
          title: "Date hold released",
          description: `${formatDateShort(date)} is now open for bookings.`,
        });
      } catch {
        toast({
          variant: "destructive",
          title: "Network error",
          description: "Failed to unblock date.",
        });
      }
    },
    [handleUnauthorized, toast]
  );

  const handleMarkInquiryStatus = useCallback(
    async (id: string, status: "NEW" | "READ" | "RESOLVED") => {
      try {
        const res = await fetch(`/api/inquiries/${id}`, {
          method: "PATCH",
          headers: hostHeaders(),
          credentials: "include",
          body: JSON.stringify({ status }),
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        if (!res.ok) {
          toast({ variant: "destructive", title: "Could not update inquiry status" });
          return;
        }
        setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, status } : inq)));
        toast({ title: `Inquiry marked ${status.toLowerCase()}` });
      } catch {
        toast({ variant: "destructive", title: "Network error updating inquiry" });
      }
    },
    [handleUnauthorized, toast]
  );

  const handleDeleteInquiry = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/inquiries/${id}`, {
          method: "DELETE",
          headers: hostHeaders(),
          credentials: "include",
        });
        if (res.status === 401) {
          await handleUnauthorized();
          return;
        }
        if (!res.ok) {
          toast({ variant: "destructive", title: "Delete failed" });
          return;
        }
        setInquiries((prev) => prev.filter((inq) => inq.id !== id));
        toast({ title: "Inquiry removed" });
      } catch {
        toast({ variant: "destructive", title: "Network error deleting inquiry" });
      }
    },
    [handleUnauthorized, toast]
  );

  const handleConvertInquiryToBooking = useCallback(
    (inq: AdminInquiry) => {
      setNewBookingPrefill({
        propertyId: globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty,
        guestName: inq.name,
        guestPhone: inq.phone,
        guestEmail: inq.email,
        specialRequests: inq.message,
        source: "WHATSAPP",
      });
      setNewBookingOpen(true);
    },
    [globalProperty]
  );

  const handleCreateBookingForDate = useCallback((date: string, propertyId: PropertyId) => {
    setNewBookingPrefill({
      propertyId,
      checkIn: date,
      checkOut: addDays(date, 1),
    });
    setNewBookingOpen(true);
  }, []);

  const handleExportCSV = useCallback(
    (subset?: AdminBooking[]) => {
      const sourceRows = subset ?? propertyScopedBookings;
      const headers = [
        "Confirmation Code",
        "Property",
        "Source",
        "External Ref",
        "Guest Name",
        "Guest Email",
        "Guest Phone",
        "Mode",
        "Room Type",
        "Check-In",
        "Check-Out",
        "Nights",
        "Guests",
        "Total INR",
        "Commission INR",
        "Paid INR",
        "Due INR",
        "Payment Plan",
        "Payment Status",
        "UPI Ref",
        "Booking Status",
        "Checked In At",
        "Checked Out At",
        "Created At",
      ];

      const lines = [
        headers.map(escapeCsvCell).join(","),
        ...sourceRows.map((b) => {
          const prop = resolveBookingProperty(b);
          return [
            b.confirmationCode,
            prop.name,
            b.source || "DIRECT",
            b.externalBookingId || "",
            b.guestName,
            b.guestEmail,
            b.guestPhone,
            b.mode,
            b.roomType || "",
            b.checkIn,
            b.checkOut,
            b.nights,
            b.guests,
            b.totalAmount,
            b.channelCommission || 0,
            b.amountPaid,
            b.amountDue,
            b.paymentPlan,
            b.paymentStatus,
            b.upiRef || "",
            b.status,
            b.checkedInAt || "",
            b.checkedOutAt || "",
            b.createdAt,
          ]
            .map(escapeCsvCell)
            .join(",");
        }),
      ];

      const csv = lines.join("\r\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const suffix = globalProperty === "ALL" ? "all-villas" : globalProperty;
      a.download = `vc-cottages-bookings-${suffix}-${today}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast({
        title: "CSV report downloaded",
        description: `Exported ${sourceRows.length} reservation(s).`,
      });
    },
    [globalProperty, propertyScopedBookings, today, toast]
  );

  const currentNavItem = useMemo(
    () => ALL_NAV_ITEMS.find((i) => i.id === activeTab) ?? ALL_NAV_ITEMS[0],
    [activeTab]
  );

  const getBadgeCount = useCallback(
    (id: AdminTabId): number => {
      if (id === "bookings") return overviewStats.pendingPaymentCount;
      if (id === "inquiries") return unreadInquiries.length;
      if (id === "media") return pendingUploadsCount;
      return 0;
    },
    [overviewStats.pendingPaymentCount, pendingUploadsCount, unreadInquiries.length]
  );

  const renderSidebarNav = (isMobileDrawer = false) => (
    <div className="flex flex-col h-full bg-[#0b110d] text-white select-none">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-gold">
              Executive PMS
            </p>
            <h2 className="font-serif text-lg font-bold tracking-tight text-white mt-0.5">
              {BRAND.name}
            </h2>
          </div>
          <span className="rounded-lg border border-gold/30 bg-gold/10 px-2 py-0.5 text-[10px] font-semibold text-gold">
            Host Suite
          </span>
        </div>
        <p className="text-[11px] text-white/55 mt-1">Coonoor · 2 Boutique Villas</p>
      </div>

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto nice-scroll px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">
              {group.title}
            </p>
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              const badge = getBadgeCount(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  className={cn(
                    "w-full flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-all",
                    active
                      ? "bg-emerald-900/75 text-white border border-gold/35 shadow-sm"
                      : "text-white/70 hover:text-white hover:bg-white/5 border border-transparent"
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        active ? "text-gold" : "text-white/50"
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {badge > 0 && (
                    <span
                      className={cn(
                        "inline-flex items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                        item.id === "bookings"
                          ? "bg-amber-500 text-slate-950"
                          : "bg-ember text-white"
                      )}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer Actions */}
      <div className="p-3 border-t border-white/10 space-y-1.5 bg-black/20">
        {lastRefreshed && (
          <div className="px-3 py-1 flex items-center justify-between text-[10px] text-white/50">
            <span>Synced</span>
            <span className="font-mono">{lastRefreshed}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-[11px] font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
          >
            {resolvedTheme === "dark" ? (
              <>
                <Sun className="h-3.5 w-3.5 text-gold" />
                Light
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-gold" />
                Night
              </>
            )}
          </button>

          <Link
            href="/"
            target={isMobileDrawer ? undefined : "_blank"}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-[11px] font-medium text-white/80 hover:bg-white/10 hover:text-white transition"
          >
            <ExternalLink className="h-3.5 w-3.5 text-emerald-400" />
            Guest Site
          </Link>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out Host Session
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full flex bg-background text-foreground">
      {/* Desktop Executive Sidebar */}
      <aside className="hidden lg:flex w-64 xl:w-68 shrink-0 flex-col sticky top-0 h-screen border-r border-border">
        {renderSidebarNav(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-72 p-0 border-r border-white/10 bg-[#0b110d]">
          <SheetHeader className="sr-only">
            <SheetTitle>VC Cottages Host Navigation</SheetTitle>
            <SheetDescription>Navigate host workspaces</SheetDescription>
          </SheetHeader>
          {renderSidebarNav(true)}
        </SheetContent>
      </Sheet>

      {/* Main Executive Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Command Bar */}
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur-md">
          <div className="px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground hover:bg-sand transition"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-serif text-lg sm:text-xl font-bold text-foreground truncate">
                    {currentNavItem.label}
                  </h1>
                  {lastRefreshed && (
                    <span className="hidden xl:inline-flex items-center gap-1 rounded-full bg-sand/80 px-2.5 py-0.5 text-[10px] font-medium text-cocoa">
                      <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                      {lastRefreshed}
                    </span>
                  )}
                </div>
                <p className="hidden sm:block text-xs text-cocoa truncate">
                  {currentNavItem.description}
                </p>
              </div>
            </div>

            {/* Right Controls: Property Scope + Search + Refresh + New Booking */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Property Scope Switcher */}
              <div className="inline-flex items-center rounded-xl border border-border bg-card p-0.5">
                <button
                  type="button"
                  onClick={() => setGlobalProperty("ALL")}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition",
                    globalProperty === "ALL"
                      ? "bg-foreground text-background shadow-sm"
                      : "text-cocoa hover:text-foreground"
                  )}
                >
                  All Villas
                </button>
                <button
                  type="button"
                  onClick={() => setGlobalProperty("ooty-royal-misty")}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition",
                    globalProperty === "ooty-royal-misty"
                      ? "bg-emerald-700 text-white shadow-sm"
                      : "text-cocoa hover:text-foreground"
                  )}
                >
                  Royal Misty
                </button>
                <button
                  type="button"
                  onClick={() => setGlobalProperty("vc-royal-blossom")}
                  className={cn(
                    "px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition",
                    globalProperty === "vc-royal-blossom"
                      ? "bg-rose-700 text-white shadow-sm"
                      : "text-cocoa hover:text-foreground"
                  )}
                >
                  Royal Blossom
                </button>
              </div>

              {/* Command Palette Trigger */}
              <button
                type="button"
                onClick={() => setCommandOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2 text-xs text-cocoa hover:border-ember/50 hover:text-foreground transition"
                title="Quick Command Search (Ctrl+K / Cmd+K)"
              >
                <Search className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Quick Search</span>
                <kbd className="hidden md:inline rounded border border-border bg-sand px-1.5 py-0.5 font-mono text-[10px]">
                  ⌘K
                </kbd>
              </button>

              {/* Refresh Button */}
              <button
                type="button"
                onClick={() => void fetchAll()}
                disabled={refreshing}
                title="Refresh front desk data (Shortcut: R)"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-cocoa hover:bg-sand hover:text-foreground disabled:opacity-60 transition"
              >
                <RefreshCw className={cn("h-4 w-4", refreshing && "animate-spin")} />
              </button>

              {/* New Direct Booking CTA */}
              <button
                type="button"
                onClick={() => {
                  setNewBookingPrefill({
                    propertyId: globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty,
                  });
                  setNewBookingOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-ember px-3.5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:opacity-95 transition"
                title="Create new direct/walk-in booking (Shortcut: N)"
              >
                <PlusCircle className="h-3.5 w-3.5" />
                <span>New Booking</span>
              </button>
            </div>
          </div>

          {/* Mobile horizontal pill bar */}
          <div className="lg:hidden border-t border-border/60 px-4 py-2 flex items-center gap-1.5 overflow-x-auto nice-scroll">
            {ALL_NAV_ITEMS.map((item) => {
              const badge = getBadgeCount(item.id);
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateToTab(item.id)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition",
                    active
                      ? "bg-foreground text-background"
                      : "bg-card border border-border text-cocoa hover:text-foreground"
                  )}
                >
                  <span>{item.shortLabel}</span>
                  {badge > 0 && (
                    <span className="rounded-full bg-ember px-1.5 py-0.2 text-[9px] font-bold text-white">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </header>

        {/* Workspace Content Canvas */}
        <div className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
          {activeTab === "overview" && (
            <div className="space-y-6">
              <PwaStatusBanner />

              {/* Executive KPI Strip (All Clickable Deep-Links) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => navigateToTab("bookings", { preset: "UPCOMING" })}
                  className="group text-left rounded-2xl border border-border bg-card p-5 shadow-xs hover:border-ember/45 hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cocoa">
                      Upcoming Stays
                    </span>
                    <BookOpen className="h-4 w-4 text-ember group-hover:scale-110 transition" />
                  </div>
                  <p className="font-serif text-3xl font-bold text-foreground mt-2 tabular-nums">
                    {overviewStats.upcomingConfirmed}
                  </p>
                  <p className="text-xs text-cocoa mt-1 flex items-center justify-between">
                    <span>Active confirmed reservations</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition" />
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab("bookings", { preset: "PENDING_CHECK" })}
                  className={cn(
                    "group text-left rounded-2xl border p-5 shadow-xs hover:shadow-md transition",
                    overviewStats.pendingPaymentCount > 0
                      ? "border-amber-500/40 bg-amber-500/5 hover:border-amber-500"
                      : "border-border bg-card hover:border-ember/45"
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cocoa">
                      Payment Check
                    </span>
                    <Clock
                      className={cn(
                        "h-4 w-4 group-hover:scale-110 transition",
                        overviewStats.pendingPaymentCount > 0 ? "text-amber-500" : "text-emerald-600"
                      )}
                    />
                  </div>
                  <p className="font-serif text-3xl font-bold text-foreground mt-2 tabular-nums">
                    {overviewStats.pendingPaymentCount}
                  </p>
                  <p className="text-xs text-cocoa mt-1 flex items-center justify-between">
                    <span>
                      {overviewStats.pendingPaymentCount > 0
                        ? "UPI / Advance checks awaiting audit"
                        : "All receipts verified"}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition" />
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab("bookings", { preset: "BALANCE_DUE" })}
                  className="group text-left rounded-2xl border border-border bg-card p-5 shadow-xs hover:border-ember/45 hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cocoa">
                      Balance To Collect
                    </span>
                    <IndianRupee className="h-4 w-4 text-gold-deep group-hover:scale-110 transition" />
                  </div>
                  <p className="font-serif text-3xl font-bold text-foreground mt-2 tabular-nums">
                    {formatINR(overviewStats.balanceDueAmount)}
                  </p>
                  <p className="text-xs text-cocoa mt-1 flex items-center justify-between">
                    <span>Across {overviewStats.balanceDueCount} booking(s)</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition" />
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => navigateToTab("analytics")}
                  className="group text-left rounded-2xl border border-border bg-card p-5 shadow-xs hover:border-ember/45 hover:shadow-md transition"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cocoa">
                      Gross Portfolio Value
                    </span>
                    <BarChart3 className="h-4 w-4 text-pine group-hover:scale-110 transition" />
                  </div>
                  <p className="font-serif text-3xl font-bold text-foreground mt-2 tabular-nums">
                    {formatINR(overviewStats.totalConfirmedRevenue)}
                  </p>
                  <p className="text-xs text-cocoa mt-1 flex items-center justify-between">
                    <span>View ADR, RevPAR &amp; net payout</span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition" />
                  </p>
                </button>
              </div>

              {/* Today's Operations (Receives FULL propertyScopedBookings — never search-filtered!) */}
              <TodaysOperations
                bookings={propertyScopedBookings}
                onSelectBooking={(b) => setSelectedVoucher(b)}
                onQuickWhatsApp={(b) => setWhatsAppBooking(b)}
                onToggleCheckInOut={handleToggleCheckInOut}
                onSendReviewEmail={handleSendReviewEmail}
              />

              {/* Two-Column Executive Action Queue & Upcoming Stays */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Priority Action Queue */}
                <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-serif text-base font-bold text-foreground flex items-center gap-2">
                        <Sparkles className="h-4 w-4 text-gold-deep" />
                        Priority Front-Desk Queue
                      </h3>
                      <p className="text-xs text-cocoa">
                        Verification tasks, guest leads &amp; moderation waiting for review
                      </p>
                    </div>
                  </div>

                  {overviewStats.pendingUpiList.length === 0 &&
                  unreadInquiries.length === 0 &&
                  pendingUploadsCount === 0 &&
                  overviewStats.dueCheckInsToday.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-sand/30 p-6 text-center">
                      <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-foreground">All caught up at front desk</p>
                      <p className="text-xs text-cocoa mt-0.5">
                        Zero pending UPI checks, unread inquiries, or gallery approvals right now.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {overviewStats.pendingUpiList.slice(0, 4).map((b) => (
                        <div
                          key={b.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-foreground truncate">
                                {b.guestName}
                              </span>
                              <span className="font-mono text-[10px] text-amber-700 dark:text-amber-300 font-semibold">
                                {b.confirmationCode}
                              </span>
                            </div>
                            <p className="text-[11px] text-cocoa truncate">
                              UTR: {b.upiRef || "Pending entry"} · Paid {formatINR(b.amountPaid)} ·{" "}
                              {resolveBookingProperty(b).badge}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setSelectedVoucher(b)}
                              className="rounded-lg border border-border bg-card px-2.5 py-1 text-[11px] font-medium hover:bg-sand transition"
                            >
                              Inspect
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleVerifyPayment(b.id)}
                              className="rounded-lg bg-emerald-700 text-white px-2.5 py-1 text-[11px] font-semibold hover:bg-emerald-800 transition"
                            >
                              Verify
                            </button>
                          </div>
                        </div>
                      ))}

                      {overviewStats.dueCheckInsToday.map((b) => (
                        <div
                          key={`due-${b.id}`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-border bg-sand/40 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-foreground truncate">
                              Arriving today with balance: {b.guestName}
                            </p>
                            <p className="text-[11px] text-cocoa">
                              Due on arrival: <strong>{formatINR(b.amountDue)}</strong> ·{" "}
                              {resolveBookingProperty(b).badge}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setWhatsAppBooking(b)}
                            className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-emerald-600/30 bg-emerald-600/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600/20 transition"
                          >
                            <MessageSquare className="h-3 w-3" />
                            WhatsApp
                          </button>
                        </div>
                      ))}

                      {unreadInquiries.length > 0 && (
                        <button
                          type="button"
                          onClick={() => navigateToTab("inquiries")}
                          className="w-full flex items-center justify-between gap-3 rounded-xl border border-ember/30 bg-ember/5 px-3.5 py-2.5 text-left hover:bg-ember/10 transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <Inbox className="h-4 w-4 text-ember shrink-0" />
                            <div>
                              <p className="text-xs font-bold text-foreground">
                                {unreadInquiries.length} unread guest inquir
                                {unreadInquiries.length === 1 ? "y" : "ies"}
                              </p>
                              <p className="text-[11px] text-cocoa truncate max-w-[260px]">
                                Latest from {unreadInquiries[0]?.name}: {unreadInquiries[0]?.message}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-ember shrink-0" />
                        </button>
                      )}

                      {pendingUploadsCount > 0 && (
                        <button
                          type="button"
                          onClick={() => navigateToTab("media", { mediaSub: "guest" })}
                          className="w-full flex items-center justify-between gap-3 rounded-xl border border-border bg-sand/50 px-3.5 py-2.5 text-left hover:bg-sand transition"
                        >
                          <div className="flex items-center gap-2.5">
                            <Camera className="h-4 w-4 text-cocoa shrink-0" />
                            <div>
                              <p className="text-xs font-bold text-foreground">
                                {pendingUploadsCount} guest photo{pendingUploadsCount === 1 ? "" : "s"} awaiting approval
                              </p>
                              <p className="text-[11px] text-cocoa">
                                Moderate uploads before they appear on the public gallery
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-cocoa shrink-0" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Upcoming Stays Snapshot */}
                <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-serif text-base font-bold text-foreground">
                        Upcoming Arrivals (Next 14 Days)
                      </h3>
                      <p className="text-xs text-cocoa">
                        {globalProperty === "ALL"
                          ? "Both Royal Misty & Royal Blossom"
                          : resolveBookingProperty({
                              propertyId: globalProperty,
                              confirmationCode: "",
                              roomType: null,
                              specialRequests: null,
                            }).name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigateToTab("calendar")}
                      className="text-xs font-semibold text-ember hover:underline"
                    >
                      Tape Chart →
                    </button>
                  </div>

                  {overviewStats.upcomingNext14.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-sand/30 p-6 text-center">
                      <CalendarRange className="h-8 w-8 text-cocoa/60 mx-auto mb-2" />
                      <p className="text-sm font-semibold text-foreground">
                        No arrivals scheduled in the next 14 days
                      </p>
                      <p className="text-xs text-cocoa mt-0.5 mb-3">
                        Sync OTA calendars or add a direct walk-in reservation.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setNewBookingPrefill({
                            propertyId: globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty,
                          });
                          setNewBookingOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-ember px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                      >
                        <PlusCircle className="h-3.5 w-3.5" />
                        Add Direct Booking
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {overviewStats.upcomingNext14.slice(0, 6).map((b) => {
                        const prop = resolveBookingProperty(b);
                        return (
                          <div
                            key={b.id}
                            onClick={() => setSelectedVoucher(b)}
                            className="cursor-pointer flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-background/60 px-3.5 py-2.5 hover:border-ember/45 hover:bg-sand/40 transition"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-foreground truncate">
                                  {b.guestName}
                                </span>
                                <PlatformBadge source={b.source} showLabel={false} />
                                <span
                                  className={cn(
                                    "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                    prop.isBlossom
                                      ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                                      : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                  )}
                                >
                                  {prop.badge}
                                </span>
                              </div>
                              <p className="text-[11px] text-cocoa tabular-nums mt-0.5">
                                {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)} ·{" "}
                                {b.nights}N · {b.mode === "VILLA" ? "Full Villa" : b.roomType || "Room"}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-xs font-bold text-foreground tabular-nums">
                                {formatINR(b.totalAmount)}
                              </p>
                              <p
                                className={cn(
                                  "text-[10px] font-semibold tabular-nums",
                                  b.amountDue > 0 ? "text-amber-600" : "text-emerald-600"
                                )}
                              >
                                {b.amountDue > 0 ? `Due ${formatINR(b.amountDue)}` : "Paid"}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Quick Workspace Shortcuts */}
                  <div className="pt-2 border-t border-border/60 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => navigateToTab("channels")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-cocoa hover:text-foreground hover:bg-sand transition"
                    >
                      <Radio className="h-3.5 w-3.5 text-rose-500" />
                      Channel Sync
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToTab("extranets")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-cocoa hover:text-foreground hover:bg-sand transition"
                    >
                      <AppWindow className="h-3.5 w-3.5 text-emerald-600" />
                      OTA Extranets
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateToTab("pricing")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-cocoa hover:text-foreground hover:bg-sand transition"
                    >
                      <IndianRupee className="h-3.5 w-3.5 text-gold-deep" />
                      Adjust Tariffs
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportCSV()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-[11px] font-medium text-cocoa hover:text-foreground hover:bg-sand transition"
                    >
                      <Download className="h-3.5 w-3.5 text-emerald-600" />
                      Export CSV
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === "bookings" && (
            <BookingsDirectory
              key={`bookings-${bookingsPresetVersion}-${bookingsPreset}`}
              bookings={bookings}
              loading={loading}
              globalProperty={globalProperty}
              initialPreset={bookingsPreset}
              onSelectVoucher={(b) => setSelectedVoucher(b)}
              onEditBooking={(b) => setEditingBooking(b)}
              onQuickWhatsApp={(b) => setWhatsAppBooking(b)}
              onVerifyPayment={handleVerifyPayment}
              onBulkVerifyPayments={handleBulkVerifyPayments}
              onCancelBooking={(b) => openCancelDialog(b)}
              onReinstateBooking={handleReinstateBooking}
              onSendReviewEmail={handleSendReviewEmail}
              onExportCSV={handleExportCSV}
            />
          )}

          {activeTab === "calendar" && (
            <InteractiveCalendar
              bookings={bookings}
              blocked={blocked}
              globalProperty={globalProperty}
              onAddBlock={handleAddBlock}
              onRemoveBlock={handleRemoveBlock}
              onSelectBooking={(b) => setSelectedVoucher(b)}
              onCreateBookingForDate={handleCreateBookingForDate}
              onRefreshNeeded={fetchAll}
            />
          )}

          {activeTab === "pricing" && (
            <RatesPricingTab
              hostHeaders={hostHeaders}
              globalProperty={globalProperty}
              onRefreshNeeded={() => {
                void fetchPricingStore();
              }}
            />
          )}

          {activeTab === "channels" && (
            <ChannelsTab
              bookings={bookings}
              globalProperty={globalProperty}
              initialSubTab={channelsInitialSubTab}
              onRefreshBookings={fetchAll}
              hostHeaders={hostHeaders}
              onNavigateTab={(tabId) => navigateToTab(tabId)}
            />
          )}

          {activeTab === "analytics" && (
            <AnalyticsTab bookings={bookings} globalProperty={globalProperty} />
          )}

          {activeTab === "inquiries" && (
            <InquiriesManager
              inquiries={inquiries}
              onMarkStatus={handleMarkInquiryStatus}
              onDeleteInquiry={handleDeleteInquiry}
              onConvertToBooking={handleConvertInquiryToBooking}
            />
          )}

          {activeTab === "reviews" && (
            <ReviewsManager
              hostHeaders={hostHeaders}
              globalProperty={globalProperty}
              bookings={bookings}
              onSendReviewEmail={handleSendReviewEmail}
            />
          )}

          {activeTab === "email" && <EmailTemplateManager />}

          {activeTab === "media" && (
            <PropertyMediaManager
              hostHeaders={hostHeaders}
              globalProperty={globalProperty}
              initialSubTab={mediaInitialSubTab}
              onMediaChanged={fetchUploadsMeta}
            />
          )}

          {activeTab === "push" && (
            <div className="max-w-3xl space-y-5">
              <PwaStatusBanner />
              <PushNotificationCard />
            </div>
          )}
        </div>
      </div>

      {/* Global Command Palette (Ctrl+K / Cmd+K) */}
      <AdminCommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        bookings={bookings}
        onSelectTab={(tabId) => navigateToTab(tabId)}
        onSelectProperty={(prop) => setGlobalProperty(prop)}
        onOpenNewBooking={() => {
          setNewBookingPrefill({
            propertyId: globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty,
          });
          setNewBookingOpen(true);
        }}
        onRefresh={() => void fetchAll()}
        onExportCSV={() => handleExportCSV()}
        onSelectBooking={(b) => setSelectedVoucher(b)}
      />

      {/* New Direct / Walk-In Booking Modal */}
      <NewBookingModal
        open={newBookingOpen}
        onOpenChange={(open) => {
          setNewBookingOpen(open);
          if (!open) setNewBookingPrefill(null);
        }}
        hostHeaders={hostHeaders}
        defaultPropertyId={globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty}
        prefill={newBookingPrefill}
        onBookingCreated={(created) => {
          setBookings((prev) => [created, ...prev]);
          setSelectedVoucher(created);
        }}
      />

      {/* Edit Reservation Dialog */}
      <EditBookingDialog
        booking={editingBooking}
        open={!!editingBooking}
        onOpenChange={(open) => {
          if (!open) setEditingBooking(null);
        }}
        hostHeaders={hostHeaders}
        onSaved={(updated) => {
          updateLocalBooking(updated);
          setEditingBooking(null);
        }}
      />

      {/* Booking Voucher & Operations Modal */}
      <BookingVoucherDialog
        booking={selectedVoucher}
        open={!!selectedVoucher}
        onOpenChange={(open) => {
          if (!open) setSelectedVoucher(null);
        }}
        onVerifyPayment={(id) => void handleVerifyPayment(id)}
        onCancelClick={(b) => {
          setSelectedVoucher(null);
          openCancelDialog(b);
        }}
        onEditClick={(b) => {
          setSelectedVoucher(null);
          setEditingBooking(b);
        }}
        onQuickWhatsApp={(b) => setWhatsAppBooking(b)}
        onSendReviewEmail={handleSendReviewEmail}
        onToggleCheckInOut={handleToggleCheckInOut}
      />

      {/* Quick WhatsApp Front-Desk Dispatcher */}
      <FrontDeskQuickWhatsApp
        booking={whatsAppBooking}
        open={!!whatsAppBooking}
        onOpenChange={(open) => {
          if (!open) setWhatsAppBooking(null);
        }}
      />

      {/* Cancellation Reason Confirmation Modal */}
      <Dialog
        open={!!cancelTarget}
        onOpenChange={(open) => {
          if (!open && !cancelling) {
            closeCancelDialog();
          }
        }}
      >
        <DialogContent className="sm:max-w-lg rounded-2xl border-border bg-card">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg">
              Cancel Reservation {cancelTarget?.confirmationCode}
            </DialogTitle>
            <DialogDescription>
              Guest: <strong>{cancelTarget?.guestName}</strong> ({cancelTarget?.checkIn} →{" "}
              {cancelTarget?.checkOut} · {cancelTarget ? resolveBookingProperty(cancelTarget).badge : ""})
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmCancel} className="space-y-4">
            {/* Cross-platform iCal Sync Behavior Notice */}
            {cancelTarget && isOtaBooking(cancelTarget) ? (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-900 dark:text-amber-200 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                  <div className="space-y-1">
                    <p className="font-semibold">
                      Imported OTA Booking ({cancelTarget.source || "External OTA"})
                    </p>
                    <p className="text-[11px] leading-relaxed opacity-90">
                      Cancelling here frees dates on VC Cottages, but iCal cannot cancel reservations
                      inside {cancelTarget.source || "the OTA"}. Open{" "}
                      {cancelTarget.source || "that platform"} to cancel there first, then click{" "}
                      <strong>Sync OTA Feeds</strong> below so it updates here cleanly.
                    </p>
                  </div>
                </div>

                {(() => {
                  const ext = getOtaExtranet(cancelTarget.source);
                  const searchRef = cancelTarget.externalBookingId || cancelTarget.guestName;
                  return (
                    <div className="flex flex-wrap items-center gap-2 pl-6">
                      {ext && (
                        <button
                          type="button"
                          onClick={() => {
                            if (searchRef) navigator.clipboard?.writeText(searchRef).catch(() => {});
                            openExtranetPortal(ext.reservationsUrl, "window");
                            toast({
                              title: `Opened ${ext.portalName}`,
                              description: searchRef
                                ? `Copied "${searchRef}" to paste in ${ext.shortName} search.`
                                : undefined,
                            });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 text-white px-2.5 py-1.5 text-[11px] font-semibold hover:bg-amber-700 transition"
                        >
                          <AppWindow className="h-3.5 w-3.5" />
                          Open in {ext.shortName}
                        </button>
                      )}
                      {cancelTarget.externalBookingId && (
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(cancelTarget.externalBookingId || "");
                            toast({ title: "Copied OTA reference" });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-background/60 px-2.5 py-1.5 text-[11px] font-medium hover:bg-background transition"
                        >
                          <Copy className="h-3 w-3" />
                          Copy Ref
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={syncingChannelsInModal}
                        onClick={async () => {
                          setSyncingChannelsInModal(true);
                          try {
                            const res = await fetch("/api/admin/channels/sync", {
                              method: "POST",
                              headers: hostHeaders(),
                              credentials: "include",
                              body: JSON.stringify(
                                cancelTarget.channelFeedId
                                  ? { feedId: cancelTarget.channelFeedId }
                                  : {}
                              ),
                            });
                            const data = await res.json().catch(() => ({}));
                            await fetchAll();
                            toast({
                              title: res.ok ? "OTA Feeds Synced" : "Sync issue",
                              description:
                                data.message || data.error || "Checked external calendar feed.",
                            });
                            if (res.ok && (data.totalCancelled || 0) > 0) {
                              closeCancelDialog();
                            }
                          } finally {
                            setSyncingChannelsInModal(false);
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-background/60 px-2.5 py-1.5 text-[11px] font-semibold hover:bg-background disabled:opacity-60 transition"
                      >
                        <RefreshCw
                          className={cn("h-3 w-3", syncingChannelsInModal && "animate-spin")}
                        />
                        {syncingChannelsInModal ? "Syncing..." : "Sync OTA Feeds"}
                      </button>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-600/30 bg-emerald-500/5 px-3.5 py-2.5 text-xs text-foreground">
                <Globe className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <div className="space-y-0.5">
                  <p className="font-semibold">Cross-Platform Calendar Sync</p>
                  <p className="text-[11px] text-cocoa leading-relaxed">
                    Dates unblock immediately on the VC Cottages website &amp; Host Tape Chart and
                    clear from your <span className="font-mono">.ics</span> export feeds. Connected
                    OTAs (Airbnb, Booking.com, MakeMyTrip, Agoda, Vrbo) will open these dates on
                    their next automatic iCal refresh (typically 1–3 hrs, or immediately if synced
                    manually in their extranet).
                  </p>
                </div>
              </div>
            )}

            {/* Predefined Cancellation Reason Dropdown */}
            <div className="space-y-1.5">
              <Label htmlFor="cancel-reason-preset" className="text-xs font-semibold">
                Cancellation Reason
              </Label>
              <select
                id="cancel-reason-preset"
                value={cancelReasonPreset}
                onChange={(e) => setCancelReasonPreset(e.target.value)}
                className="w-full h-10 rounded-xl border border-input bg-background px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ember/40"
              >
                {CANCELLATION_REASON_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === "OTHER" ? "Other (write custom message below)" : opt}
                  </option>
                ))}
              </select>
            </div>

            {/* Optional Custom Message / Extra Details */}
            <div className="space-y-1.5">
              <Label htmlFor="cancel-reason" className="text-xs font-semibold">
                {cancelReasonPreset === "OTHER"
                  ? "Custom Cancellation Message *"
                  : "Additional Details / Guest Note (Optional)"}
              </Label>
              <Textarea
                id="cancel-reason"
                rows={3}
                required={cancelReasonPreset === "OTHER"}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder={
                  cancelReasonPreset === "OTHER"
                    ? "Enter the cancellation reason to save and share with the guest..."
                    : "Optional note (e.g., Advance refund processed via UPI / Moved to next month)"
                }
                className="rounded-xl text-xs"
              />
              <p className="text-[11px] text-cocoa">
                Saved &amp; guest notice reason:{" "}
                <span className="font-medium text-foreground">{resolvedCancellationMessage}</span>
              </p>
            </div>

            {/* Optional Cancellation Email Toggle when guest has a real email */}
            {hasDeliverableEmail(cancelTarget) && (
              <label className="flex items-start gap-2.5 rounded-xl border border-border bg-sand/35 px-3.5 py-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={sendCancelEmail}
                  onChange={(e) => setSendCancelEmail(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-border accent-ember"
                />
                <span className="text-xs">
                  <span className="font-semibold text-foreground block">
                    Send cancellation notice email to guest
                  </span>
                  <span className="text-[11px] text-cocoa">
                    Delivers reason &amp; refund guidance to {cancelTarget?.guestEmail}
                  </span>
                </span>
              </label>
            )}

            <DialogFooter className="gap-2 sm:gap-2">
              <button
                type="button"
                disabled={cancelling}
                onClick={closeCancelDialog}
                className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-cocoa hover:bg-sand transition"
              >
                Keep Reservation
              </button>
              <button
                type="submit"
                disabled={cancelling}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60 transition"
              >
                {cancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirm Cancellation
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
