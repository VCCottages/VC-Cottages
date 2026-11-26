"use client";

import { useState, useEffect, useMemo, useId } from "react";
import { formatINR, formatDateShort, getProperty, type PropertyId } from "@/lib/cottage";
import { BASE_URL } from "@/lib/siteUrl";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Globe,
  RefreshCw,
  Plus,
  Trash2,
  Copy,
  Check,
  ExternalLink,
  IndianRupee,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Layers,
  Sparkles,
  Building2,
  Clock,
  ArrowUpRight,
  HelpCircle,
  Percent,
  Edit2,
  CalendarCheck,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { PlatformBadge } from "./PlatformBadge";
import type { AdminBooking, ChannelFeedRecord } from "@/types/admin";

interface ChannelsTabProps {
  bookings: AdminBooking[];
  onRefreshBookings: () => Promise<void>;
  hostHeaders: () => HeadersInit;
  onOpenOtaHelper?: () => void;
}

const PLATFORM_PRESETS = [
  {
    id: "AIRBNB",
    label: "Airbnb",
    color: "#FF5A5F",
    defaultCommission: 18,
    sampleUrl: "https://www.airbnb.com/calendar/ical/1234567.ics?s=...",
  },
  {
    id: "BOOKING_COM",
    label: "Booking.com",
    color: "#003580",
    defaultCommission: 15,
    sampleUrl: "https://admin.booking.com/hotel/hoteladmin/ical.html?t=...",
  },
  {
    id: "AGODA",
    label: "Agoda",
    color: "#5C2D91",
    defaultCommission: 18,
    sampleUrl: "https://ycs.agoda.com/en-us/calendar/ical/...",
  },
  {
    id: "MAKEMYTRIP",
    label: "MakeMyTrip / Goibibo",
    color: "#EB2026",
    defaultCommission: 20,
    sampleUrl: "https://in.goibibo.com/extranet/ical/...",
  },
  {
    id: "VRBO",
    label: "Vrbo / Expedia",
    color: "#002F6C",
    defaultCommission: 15,
    sampleUrl: "https://www.vrbo.com/icalendar/...",
  },
  {
    id: "OTHER",
    label: "Custom / Other OTA",
    color: "#D97706",
    defaultCommission: 18,
    sampleUrl: "https://example.com/calendar.ics",
  },
];

export function ChannelsTab({
  bookings,
  onRefreshBookings,
  hostHeaders,
  onOpenOtaHelper,
}: ChannelsTabProps) {
  const { toast } = useToast();
  const [feeds, setFeeds] = useState<ChannelFeedRecord[]>([]);
  const [loadingFeeds, setLoadingFeeds] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingFeedId, setSyncingFeedId] = useState<string | null>(null);

  // Dialogs
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [editPayoutBooking, setEditPayoutBooking] = useState<AdminBooking | null>(null);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutNotes, setPayoutNotes] = useState("");
  const [savingPayout, setSavingPayout] = useState(false);

  // Add Feed Form State
  const [formName, setFormName] = useState("");
  const [formPlatform, setFormPlatform] = useState("AIRBNB");
  const [formPropertyId, setFormPropertyId] = useState("ooty-royal-misty");
  const [formMode, setFormMode] = useState("VILLA");
  const [formRoomType, setFormRoomType] = useState("");
  const [formIcsUrl, setFormIcsUrl] = useState("");
  const [formCommission, setFormCommission] = useState("18");
  const [formColor, setFormColor] = useState("#FF5A5F");
  const [submittingForm, setSubmittingForm] = useState(false);

  // Copy state for export URLs
  const [copiedMisty, setCopiedMisty] = useState(false);
  const [copiedBlossom, setCopiedBlossom] = useState(false);
  const [copiedRoomKey, setCopiedRoomKey] = useState<string | null>(null);
  const [showRoomExports, setShowRoomExports] = useState(false);

  // Fetch Feeds
  async function loadFeeds() {
    setLoadingFeeds(true);
    try {
      const res = await fetch("/api/admin/channels", { headers: hostHeaders() });
      if (res.ok) {
        const data = await res.json();
        setFeeds(data.feeds || []);
      }
    } catch (e) {
      console.error("Failed to load channel feeds", e);
    } finally {
      setLoadingFeeds(false);
    }
  }

  useEffect(() => {
    loadFeeds();
  }, []);

  // Platform selection handler
  function handlePlatformChange(platformId: string) {
    setFormPlatform(platformId);
    const preset = PLATFORM_PRESETS.find((p) => p.id === platformId);
    if (preset) {
      setFormColor(preset.color);
      setFormCommission(String(preset.defaultCommission));
      if (!formName || PLATFORM_PRESETS.some((p) => formName.startsWith(p.label))) {
        const propLabel =
          formPropertyId === "vc-royal-blossom" ? "Blossom" : "Misty Retreat";
        setFormName(`${preset.label} - ${propLabel}`);
      }
    }
  }

  // Trigger Sync (Single or All)
  async function handleSync(feedId?: string) {
    if (feedId) setSyncingFeedId(feedId);
    else setSyncingAll(true);

    try {
      const res = await fetch("/api/admin/channels/sync", {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify(feedId ? { feedId } : {}),
      });

      const data = await res.json();
      if (res.ok) {
        toast({
          title: "Channel Sync Completed",
          description: data.message || "Calendars successfully synchronized.",
        });
        await Promise.all([loadFeeds(), onRefreshBookings()]);
      } else {
        toast({
          title: "Sync Error",
          description: data.error || "Failed to synchronize channels.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Sync Error",
        description: err.message || "Network error during sync",
        variant: "destructive",
      });
    } finally {
      setSyncingAll(false);
      setSyncingFeedId(null);
    }
  }

  // Create Channel Feed
  async function handleCreateFeed(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim() || !formIcsUrl.trim()) {
      toast({
        title: "Missing Information",
        description: "Please provide a feed name and iCal URL.",
        variant: "destructive",
      });
      return;
    }

    setSubmittingForm(true);
    try {
      const res = await fetch("/api/admin/channels", {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify({
          name: formName,
          platform: formPlatform,
          propertyId: formPropertyId,
          mode: formMode,
          roomType: formMode === "ROOM" ? formRoomType : null,
          icsUrl: formIcsUrl,
          commissionPercent: parseFloat(formCommission) || 18,
          color: formColor,
          autoBlock: true,
        }),
      });

      if (res.ok) {
        toast({
          title: "Channel Connected",
          description: "New external feed added. Running initial sync...",
        });
        setAddDialogOpen(false);
        // Reset form
        setFormName("");
        setFormIcsUrl("");
        setFormRoomType("");
        await loadFeeds();
        // Trigger initial sync automatically
        handleSync();
      } else {
        const data = await res.json().catch(() => ({}));
        toast({
          title: "Failed to add feed",
          description: data.error || "Please check the iCal URL and try again.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setSubmittingForm(false);
    }
  }

  // Delete Channel Feed
  async function handleDeleteFeed(id: string, name: string) {
    if (
      !confirm(
        `Are you sure you want to disconnect "${name}"? External reservations from this feed can also be removed.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/channels/${id}?deleteBookings=true`, {
        method: "DELETE",
        headers: hostHeaders(),
      });

      if (res.ok) {
        toast({
          title: "Channel Removed",
          description: `Disconnected ${name} and updated availability.`,
        });
        await Promise.all([loadFeeds(), onRefreshBookings()]);
      }
    } catch {
      toast({
        title: "Delete Failed",
        description: "Could not remove feed.",
        variant: "destructive",
      });
    }
  }

  // Save edited payout amount for an OTA booking
  async function handleSavePayout() {
    if (!editPayoutBooking) return;
    setSavingPayout(true);
    try {
      const res = await fetch(`/api/bookings/${editPayoutBooking.id}`, {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({
          totalAmount: Number(payoutAmount) || 0,
          amountPaid: Number(payoutAmount) || 0,
          specialRequests: payoutNotes,
        }),
      });

      if (res.ok) {
        toast({
          title: "Payout Updated",
          description: `Recorded payout of ₹${Number(payoutAmount).toLocaleString(
            "en-IN"
          )} for booking ${editPayoutBooking.confirmationCode}`,
        });
        setEditPayoutBooking(null);
        await onRefreshBookings();
      } else {
        toast({
          title: "Update Failed",
          description: "Could not update payout details.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "Network error updating payout",
        variant: "destructive",
      });
    } finally {
      setSavingPayout(false);
    }
  }

  // Generate Absolute URLs for calendar export
  const origin =
    typeof window !== "undefined" && window.location.origin && !window.location.origin.includes("localhost")
      ? window.location.origin
      : BASE_URL;
  const mistyExportUrl = `${origin}/api/calendar/ooty-royal-misty.ics`;
  const blossomExportUrl = `${origin}/api/calendar/vc-royal-blossom.ics`;

  function copyToClipboard(text: string, type: "misty" | "blossom") {
    navigator.clipboard.writeText(text);
    if (type === "misty") {
      setCopiedMisty(true);
      setTimeout(() => setCopiedMisty(false), 2500);
    } else {
      setCopiedBlossom(true);
      setTimeout(() => setCopiedBlossom(false), 2500);
    }
    toast({
      title: "Export URL Copied",
      description: "Paste this into Airbnb or Booking.com calendar import.",
    });
  }

  // ─── ANALYTICS COMPUTATIONS ───
  const confirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === "CONFIRMED"),
    [bookings]
  );

  const directBookings = useMemo(
    () =>
      confirmedBookings.filter(
        (b) => !b.source || b.source === "DIRECT" || b.source === "WEBSITE"
      ),
    [confirmedBookings]
  );

  const otaBookings = useMemo(
    () =>
      confirmedBookings.filter(
        (b) => b.source && b.source !== "DIRECT" && b.source !== "WEBSITE"
      ),
    [confirmedBookings]
  );

  // Revenue breakdown
  const directRevenue = useMemo(
    () => directBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0),
    [directBookings]
  );
  const otaRevenue = useMemo(
    () => otaBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0),
    [otaBookings]
  );
  const totalCombinedRevenue = directRevenue + otaRevenue;

  // Nights breakdown
  const directNights = useMemo(
    () => directBookings.reduce((sum, b) => sum + (b.nights || 0), 0),
    [directBookings]
  );
  const otaNights = useMemo(
    () => otaBookings.reduce((sum, b) => sum + (b.nights || 0), 0),
    [otaBookings]
  );
  const totalCombinedNights = directNights + otaNights;

  // Commission saved by direct bookings (average 18% OTA cut)
  const commissionSaved = Math.round(directRevenue * 0.18);
  const otaCommissionPaid = useMemo(
    () =>
      otaBookings.reduce(
        (sum, b) => sum + (b.channelCommission || Math.round((b.totalAmount || 0) * 0.18)),
        0
      ),
    [otaBookings]
  );

  // Channel share data for charts
  const channelDistribution = useMemo(() => {
    const map = new Map<string, { name: string; count: number; revenue: number; color: string }>();

    // Direct
    map.set("DIRECT", {
      name: "Direct Website",
      count: directBookings.length,
      revenue: directRevenue,
      color: "#059669", // emerald
    });

    for (const b of otaBookings) {
      const src = b.source || "OTHER";
      const preset = PLATFORM_PRESETS.find((p) => p.id === src);
      const label = preset?.label || src;
      const color = preset?.color || "#c88a1b";

      const current = map.get(src) || {
        name: label,
        count: 0,
        revenue: 0,
        color,
      };
      current.count += 1;
      current.revenue += b.totalAmount || 0;
      map.set(src, current);
    }

    return Array.from(map.values());
  }, [directBookings, otaBookings, directRevenue]);

  return (
    <div className="space-y-6">
      {/* ── TOP BANNER & ACTION HEADER ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold/15 text-gold">
              <Globe className="h-4 w-4" />
            </span>
            <h2 className="font-serif text-lg sm:text-xl font-bold text-foreground">
              Multi-Channel Distribution &amp; OTA Sync
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Synchronize calendars bi-directionally with Airbnb, Booking.com &amp; Agoda to avoid double-bookings and compare channel performance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenOtaHelper && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenOtaHelper}
              className="rounded-xl border-gold/40 bg-gold/10 hover:bg-gold/20 text-xs font-bold text-foreground"
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5 text-gold" />
              OTA Listing &amp; Rate Helper
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setInstructionsOpen(true)}
            className="rounded-xl border-border hover:bg-sand/60 text-xs font-medium text-foreground"
          >
            <HelpCircle className="mr-1.5 h-3.5 w-3.5 text-gold" />
            Setup Guide
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleSync()}
            disabled={syncingAll || feeds.length === 0}
            className="rounded-xl border-border hover:bg-sand/60 text-xs font-medium text-foreground"
          >
            <RefreshCw
              className={`mr-1.5 h-3.5 w-3.5 ${syncingAll ? "animate-spin text-gold" : ""}`}
            />
            {syncingAll ? "Syncing All Feeds..." : "Sync All Feeds"}
          </Button>

          <Button
            size="sm"
            onClick={() => setAddDialogOpen(true)}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-xs transition"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            Add Channel Feed
          </Button>
        </div>
      </div>

      {/* ── TOP KPI SUMMARY CARDS ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Connected Channels */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Connected Channels</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand/60 dark:bg-sand/20 text-foreground">
              <Layers className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {feeds.length} <span className="text-xs font-normal text-muted-foreground">feeds</span>
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground flex items-center gap-1">
            <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
            {feeds.filter((f) => f.lastSyncStatus === "SUCCESS").length} healthy &amp; active
          </p>
        </div>

        {/* Card 2: Commission Saved */}
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300">OTA Commission Saved</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-900 dark:text-emerald-200">
            {formatINR(commissionSaved)}
          </p>
          <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
            Saved via {directBookings.length} direct bookings (vs ~18% OTA cut)
          </p>
        </div>

        {/* Card 3: Direct vs OTA Split */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Direct vs OTA Share</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand/60 dark:bg-sand/20 text-foreground">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {totalCombinedNights > 0
              ? `${Math.round((directNights / totalCombinedNights) * 100)}%`
              : "100%"}
            <span className="ml-1 text-xs font-normal text-muted-foreground">Direct</span>
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            {directNights} direct nights · {otaNights} OTA nights
          </p>
        </div>

        {/* Card 4: Combined Revenue */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Revenue</span>
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand/60 dark:bg-sand/20 text-foreground">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {formatINR(totalCombinedRevenue)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            Direct: {formatINR(directRevenue)} · OTA: {formatINR(otaRevenue)}
          </p>
        </div>
      </div>

      {/* ── SECTION: EXPORT CALENDAR FEEDS (FOR AIRBNB / BOOKING.COM) ── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div>
            <h3 className="font-serif text-base font-bold text-foreground flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-forest" />
              Export Feeds for External Booking Platforms
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Copy these URLs and paste them into your Airbnb, Booking.com, and Agoda &ldquo;Import Calendar&rdquo; settings. When someone books directly on VC Cottages, those dates are automatically blocked everywhere.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          {/* Feed 1: Ooty Royal Misty */}
          <div className="rounded-xl border border-border/80 bg-sand/30 dark:bg-sand/10 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-forest" />
                Ooty Royal Misty Retreat (5-BHK)
              </span>
              <span className="rounded-full bg-forest/10 px-2 py-0.5 text-[10px] font-semibold text-forest">
                iCalendar .ics
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={mistyExportUrl}
                className="font-mono text-[11px] bg-background text-muted-foreground h-9 select-all"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(mistyExportUrl, "misty")}
                className="h-9 px-3 shrink-0 rounded-lg text-xs"
              >
                {copiedMisty ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span className="ml-1 hidden sm:inline">{copiedMisty ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>

          {/* Feed 2: VC Royal Blossom */}
          <div className="rounded-xl border border-border/80 bg-sand/30 dark:bg-sand/10 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-gold" />
                VC Royal Blossom Villa (4-BHK)
              </span>
              <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-semibold text-gold">
                iCalendar .ics
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={blossomExportUrl}
                className="font-mono text-[11px] bg-background text-muted-foreground h-9 select-all"
              />
              <Button
                size="sm"
                variant="outline"
                onClick={() => copyToClipboard(blossomExportUrl, "blossom")}
                className="h-9 px-3 shrink-0 rounded-lg text-xs"
              >
                {copiedBlossom ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span className="ml-1 hidden sm:inline">{copiedBlossom ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Individual Room Export URLs Toggle */}
        <div className="pt-2 border-t border-border/50 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-muted-foreground">
              Selling <strong>Individual Rooms</strong> separately on Airbnb, Booking.com, or Agoda? Use room-category feeds so booking one room doesn&apos;t falsely block other room categories.
            </p>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setShowRoomExports((prev) => !prev)}
              className="h-7 px-2.5 text-xs font-semibold text-foreground"
            >
              {showRoomExports ? "Hide Room Feeds" : "Show Individual Room Feeds"}
            </Button>
          </div>

          {showRoomExports && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              {(["ooty-royal-misty", "vc-royal-blossom"] as PropertyId[]).map((pid) => {
                const prop = getProperty(pid);
                return (
                  <div key={pid} className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-2.5">
                    <p className="text-xs font-bold text-foreground">{prop.name} — Room Feeds</p>
                    <div className="space-y-2">
                      {prop.roomTypes.map((rt) => {
                        const roomUrl = `${origin}/api/calendar/${pid}.ics?roomType=${encodeURIComponent(rt.id)}`;
                        const key = `${pid}-${rt.id}`;
                        return (
                          <div key={key} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-medium text-foreground">{rt.label}</span>
                              <span className="text-muted-foreground">{rt.count} unit{rt.count > 1 ? "s" : ""}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Input
                                readOnly
                                value={roomUrl}
                                className="font-mono text-[10px] bg-background h-8 select-all"
                              />
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  navigator.clipboard.writeText(roomUrl);
                                  setCopiedRoomKey(key);
                                  setTimeout(() => setCopiedRoomKey((p) => (p === key ? null : p)), 2200);
                                  toast({ title: `${rt.label} export URL copied` });
                                }}
                                className="h-8 px-2.5 shrink-0 rounded-lg text-xs"
                              >
                                {copiedRoomKey === key ? (
                                  <Check className="h-3 w-3 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ── SECTION: CONNECTED CHANNELS (IMPORT FEEDS) ── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div>
            <h3 className="font-serif text-base font-bold text-foreground">
              Connected External Feeds
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              VC Cottages regularly polls these external links to import reservations and block dates.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => setAddDialogOpen(true)}
            className="rounded-xl text-xs"
          >
            <Plus className="mr-1 h-3.5 w-3.5" /> Connect Another
          </Button>
        </div>

        {loadingFeeds ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            <RefreshCw className="mx-auto h-5 w-5 animate-spin text-gold mb-2" />
            Loading connected channels...
          </div>
        ) : feeds.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-8 text-center">
            <Globe className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
            <p className="text-sm font-semibold text-foreground">No External Channels Connected Yet</p>
            <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
              Add your Airbnb or Booking.com calendar export link to automatically sync reservations and prevent double-bookings.
            </p>
            <Button
              size="sm"
              onClick={() => setAddDialogOpen(true)}
              className="mt-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow-xs transition"
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" /> Connect Your First Channel
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {feeds.map((feed) => {
              const isSyncing = syncingFeedId === feed.id || syncingAll;
              const propLabel =
                feed.propertyId === "vc-royal-blossom"
                  ? "VC Royal Blossom"
                  : "Ooty Royal Misty";

              return (
                <div
                  key={feed.id}
                  className="rounded-xl border border-border/80 bg-card p-4 shadow-2xs hover:shadow-xs transition space-y-3 flex flex-col justify-between"
                  style={{ borderTop: `4px solid ${feed.color || "#c88a1b"}` }}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-bold text-primary-foreground uppercase tracking-wide"
                        style={{ backgroundColor: feed.color || "#142a1d" }}
                      >
                        {feed.platform}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          feed.lastSyncStatus === "SUCCESS"
                            ? "bg-emerald-100 text-emerald-800"
                            : feed.lastSyncStatus === "ERROR"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {feed.lastSyncStatus === "SUCCESS" ? (
                          <CheckCircle2 className="h-2.5 w-2.5" />
                        ) : feed.lastSyncStatus === "ERROR" ? (
                          <AlertCircle className="h-2.5 w-2.5" />
                        ) : (
                          <Clock className="h-2.5 w-2.5" />
                        )}
                        {feed.lastSyncStatus === "SUCCESS"
                          ? "Synced"
                          : feed.lastSyncStatus === "ERROR"
                          ? "Sync Error"
                          : "Pending"}
                      </span>
                    </div>

                    <h4 className="mt-2 text-sm font-bold text-foreground line-clamp-1">
                      {feed.name}
                    </h4>

                    <div className="mt-1 text-xs text-muted-foreground flex flex-col gap-0.5">
                      <span>🏡 {propLabel}</span>
                      <span>
                        🛏️ {feed.mode === "VILLA" ? "Entire Villa" : feed.roomType || "Bedroom"}
                      </span>
                      <span>
                        🏷️ Est. Commission: <strong>{feed.commissionPercent}%</strong>
                      </span>
                    </div>

                    {feed.lastSyncMessage && (
                      <p className="mt-2 text-[11px] text-muted-foreground/80 line-clamp-2 bg-sand/40 p-1.5 rounded-md">
                        {feed.lastSyncMessage}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-border/60 pt-3 flex items-center justify-between">
                    <span className="text-[10px] text-muted-foreground">
                      {feed.lastSyncAt
                        ? `Last sync: ${new Date(feed.lastSyncAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}`
                        : "Never synced"}
                    </span>

                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleSync(feed.id)}
                        disabled={isSyncing}
                        className="h-7 px-2 text-[11px] text-bark hover:bg-sand rounded-lg"
                      >
                        <RefreshCw
                          className={`h-3 w-3 mr-1 ${isSyncing ? "animate-spin text-gold" : ""}`}
                        />
                        {isSyncing ? "Syncing" : "Sync"}
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteFeed(feed.id, feed.name)}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-600 rounded-lg"
                        title="Delete channel"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── SECTION: CROSS-CHANNEL REVENUE & OCCUPANCY ANALYTICS ── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Revenue by Channel */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif text-base font-bold text-foreground">
                Revenue by Booking Channel
              </h3>
              <p className="text-xs text-muted-foreground">
                Compare direct earnings against external booking platforms
              </p>
            </div>
            <span className="text-xs font-bold text-forest dark:text-emerald-400">
              {formatINR(totalCombinedRevenue)} Total
            </span>
          </div>

          <div className="h-64 w-full pt-2">
            {channelDistribution.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-muted-foreground">
                No confirmed revenue data yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelDistribution} margin={{ top: 10, right: 10, left: -10, bottom: 20 }}>
                  <XAxis
                    dataKey="name"
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    stroke="#888888"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}`}
                  />
                  <Tooltip
                    formatter={(value: any) => [formatINR(Number(value)), "Revenue"]}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderRadius: "12px",
                      border: "1px solid var(--border)",
                      fontSize: "12px",
                      color: "var(--foreground)",
                    }}
                  />
                  <Bar dataKey="revenue" radius={[6, 6, 0, 0]}>
                    {channelDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Chart 2: Direct vs OTA Channel Share */}
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <div>
            <h3 className="font-serif text-base font-bold text-foreground">
              Direct vs. OTA Distribution
            </h3>
            <p className="text-xs text-muted-foreground">
              Market share of nights booked through direct site vs OTAs
            </p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {totalCombinedNights === 0 ? (
              <div className="text-xs text-muted-foreground">No bookings recorded yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={channelDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="count"
                    nameKey="name"
                    label={({ name, percent }: any) =>
                      `${name} (${(percent * 100).toFixed(0)}%)`
                    }
                  >
                    {channelDistribution.map((entry, index) => (
                      <Cell key={`pie-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val: any) => [`${val} Bookings`, "Share"]}
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderRadius: "12px",
                      border: "1px solid var(--border)",
                      fontSize: "12px",
                      color: "var(--foreground)",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* ── SECTION: RECENT EXTERNAL RESERVATIONS TABLE ── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
          <div>
            <h3 className="font-serif text-base font-bold text-foreground">
              External Channel Bookings ({otaBookings.length})
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Reservations imported from Airbnb, Booking.com, and other platforms. You can edit recorded payout amounts to keep financial analytics exact.
            </p>
          </div>
        </div>

        {otaBookings.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No external OTA bookings imported yet. Once you connect a feed and click &ldquo;Sync&rdquo;, external reservations will appear here.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-sand/30 dark:bg-sand/10 text-foreground font-semibold">
                <tr>
                  <th className="p-3">Platform</th>
                  <th className="p-3">Code / ID</th>
                  <th className="p-3">Guest / Details</th>
                  <th className="p-3">Dates</th>
                  <th className="p-3">Mode</th>
                  <th className="p-3">Recorded Payout</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-foreground">
                {otaBookings.map((b) => {
                  return (
                    <tr key={b.id} className="hover:bg-sand/20 transition">
                      <td className="p-3">
                        <PlatformBadge source={b.source} />
                      </td>
                      <td className="p-3 font-mono font-medium text-xs">
                        {b.confirmationCode}
                        {b.externalBookingId && (
                          <div className="text-[10px] text-muted-foreground truncate max-w-[120px]">
                            {b.externalBookingId}
                          </div>
                        )}
                      </td>
                      <td className="p-3 font-medium">
                        <div>{b.guestName}</div>
                        {b.specialRequests && (
                          <div className="text-[10px] text-muted-foreground truncate max-w-[180px]">
                            {b.specialRequests}
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        {b.checkIn} → {b.checkOut}
                        <span className="block text-[10px] text-muted-foreground">
                          {b.nights} night{b.nights > 1 ? "s" : ""}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-medium">
                          {b.mode === "VILLA" ? "Entire Villa" : b.roomType || "Room"}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="font-bold text-forest">
                          {formatINR(b.totalAmount)}
                        </span>
                        {b.channelCommission ? (
                          <span className="block text-[10px] text-muted-foreground">
                            Est. comm: {formatINR(b.channelCommission)}
                          </span>
                        ) : null}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditPayoutBooking(b);
                            setPayoutAmount(String(b.totalAmount || ""));
                            setPayoutNotes(b.specialRequests || "");
                          }}
                          className="h-7 px-2.5 rounded-lg text-xs"
                        >
                          <Edit2 className="h-3 w-3 mr-1" />
                          Edit Payout
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── DIALOG 1: ADD CHANNEL FEED ── */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-foreground">
              Connect External Booking Channel
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Provide the iCalendar (.ics) export URL from Airbnb, Booking.com, or Agoda to synchronize availability.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateFeed} className="space-y-4 pt-2">
            {/* Platform Selector */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Channel Platform</Label>
              <div className="grid grid-cols-3 gap-2">
                {PLATFORM_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePlatformChange(p.id)}
                    className={`rounded-xl border p-2 text-left text-xs transition ${
                      formPlatform === p.id
                        ? "border-emerald-500 bg-emerald-500/15 font-bold text-emerald-400 shadow-xs"
                        : "border-border hover:bg-sand/30 dark:hover:bg-sand/10 text-foreground"
                    }`}
                  >
                    <span
                      className="inline-block h-2 w-2 rounded-full mr-1.5"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Feed Name */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Feed Label / Name</Label>
              <Input
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Airbnb - Misty Villa"
                className="text-xs text-foreground"
                required
              />
            </div>

            {/* Target Property */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">Assign to Property</Label>
                <select
                  value={formPropertyId}
                  onChange={(e) => {
                    setFormPropertyId(e.target.value);
                    setFormRoomType("");
                    const preset = PLATFORM_PRESETS.find((p) => p.id === formPlatform);
                    const propLabel =
                      e.target.value === "vc-royal-blossom" ? "Blossom" : "Misty Retreat";
                    setFormName(`${preset?.label || "OTA"} - ${propLabel}`);
                  }}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground"
                >
                  <option value="ooty-royal-misty">Ooty Royal Misty Retreat</option>
                  <option value="vc-royal-blossom">VC Royal Blossom Villa</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">Stay Mode</Label>
                <select
                  value={formMode}
                  onChange={(e) => setFormMode(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground"
                >
                  <option value="VILLA">Entire Villa (Full property block)</option>
                  <option value="ROOM">Individual Room</option>
                </select>
              </div>
            </div>

            {formMode === "ROOM" && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Room Category (matches website inventory)</Label>
                <select
                  value={formRoomType}
                  onChange={(e) => setFormRoomType(e.target.value)}
                  className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground"
                >
                  <option value="">Select room category...</option>
                  {getProperty(formPropertyId as PropertyId).roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.label}>
                      {rt.label} ({rt.count} unit{rt.count > 1 ? "s" : ""})
                    </option>
                  ))}
                </select>
                <Input
                  value={formRoomType}
                  onChange={(e) => setFormRoomType(e.target.value)}
                  placeholder="Or type a custom room label"
                  className="text-xs"
                />
              </div>
            )}

            {/* iCal URL */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">External iCalendar Feed URL (.ics)</Label>
              <Input
                value={formIcsUrl}
                onChange={(e) => setFormIcsUrl(e.target.value)}
                placeholder={
                  PLATFORM_PRESETS.find((p) => p.id === formPlatform)?.sampleUrl ||
                  "https://..."
                }
                className="font-mono text-xs"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Found under Airbnb Availability &gt; Export Calendar, Booking.com Extranet &gt; Calendar &gt; Sync, or Agoda YCS &gt; Calendar Sync.
              </p>
            </div>

            {/* Commission % & Color */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Estimated Commission (%)</Label>
                <div className="relative">
                  <Input
                    type="number"
                    min="0"
                    max="50"
                    value={formCommission}
                    onChange={(e) => setFormCommission(e.target.value)}
                    className="text-xs pr-7"
                  />
                  <Percent className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Calendar Tag Color</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={formColor}
                    onChange={(e) => setFormColor(e.target.value)}
                    className="h-9 w-12 rounded cursor-pointer border border-border p-1"
                  />
                  <span className="font-mono text-xs text-muted-foreground">{formColor}</span>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3 mt-2 flex flex-row items-center justify-end gap-2.5 border-t border-border">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setAddDialogOpen(false)}
                className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 dark:hover:bg-sand/20 transition cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={submittingForm}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-5 py-2 text-xs font-bold shadow-md transition disabled:opacity-50 cursor-pointer"
              >
                {submittingForm ? (
                  <>
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Connecting...
                  </>
                ) : (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                    Save &amp; Sync Calendar
                  </>
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── DIALOG 2: EDIT PAYOUT DIALOG ── */}
      <Dialog
        open={Boolean(editPayoutBooking)}
        onOpenChange={(open) => !open && setEditPayoutBooking(null)}
      >
        <DialogContent className="max-w-md rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-foreground">
              Edit Recorded Payout
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Update the net payout received from {editPayoutBooking?.source} for reservation{" "}
              <span className="font-mono font-bold text-foreground">
                {editPayoutBooking?.confirmationCode}
              </span>
              .
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            <div className="rounded-xl bg-sand/40 dark:bg-sand/10 p-3 text-xs space-y-1 text-foreground">
              <div>
                <strong>Guest:</strong> {editPayoutBooking?.guestName}
              </div>
              <div>
                <strong>Stay:</strong> {editPayoutBooking?.checkIn} →{" "}
                {editPayoutBooking?.checkOut} ({editPayoutBooking?.nights} nights)
              </div>
              <div>
                <strong>Mode:</strong>{" "}
                {editPayoutBooking?.mode === "VILLA"
                  ? "Entire Villa"
                  : editPayoutBooking?.roomType || "Room"}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Net Payout Received (INR ₹)</Label>
              <div className="relative">
                <IndianRupee className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="number"
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  className="pl-9 text-xs font-bold text-foreground"
                  placeholder="e.g. 21500"
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                This exact amount will be credited in your Analytics &amp; Revenue charts.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-foreground">Host Notes / Payout Ref</Label>
              <Input
                value={payoutNotes}
                onChange={(e) => setPayoutNotes(e.target.value)}
                placeholder="e.g. Received via Airbnb Payout Batch #9823"
                className="text-xs text-foreground"
              />
            </div>
          </div>

          <DialogFooter className="pt-3 mt-2 flex flex-row items-center justify-end gap-2.5 border-t border-border">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setEditPayoutBooking(null)}
              className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand/40 dark:hover:bg-sand/20 transition cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSavePayout}
              disabled={savingPayout}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-5 py-2 text-xs font-bold shadow-md transition disabled:opacity-50 cursor-pointer"
            >
              {savingPayout ? (
                <>
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Check className="mr-1.5 h-3.5 w-3.5" />
                  Save Payout
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── DIALOG 3: SETUP GUIDE ── */}
      <Dialog open={instructionsOpen} onOpenChange={setInstructionsOpen}>
        <DialogContent className="max-w-xl rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg font-bold text-foreground flex items-center gap-2">
              <Globe className="h-5 w-5 text-forest" />
              How 2-Way Calendar Synchronization Works
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Follow these simple steps to connect Airbnb, Booking.com, and VC Cottages:
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-xs text-foreground pt-2">
            {/* Step 1 */}
            <div className="rounded-xl border border-border/80 bg-sand/30 dark:bg-sand/10 p-3.5 space-y-1.5">
              <div className="font-bold text-forest dark:text-emerald-400 flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-forest text-primary-foreground text-[10px]">
                  1
                </span>
                Export VC Cottages to Airbnb &amp; Booking.com
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Copy your property&apos;s Export Feed URL from the top of this page. On Airbnb, go to <strong>Listing &gt; Availability &gt; Sync Calendars &gt; Import Calendar</strong>. Paste your VC Cottages URL and name it &ldquo;VC Cottages Direct&rdquo;. Whenever a guest books on your website, Airbnb instantly blocks those dates.
              </p>
            </div>

            {/* Step 2 */}
            <div className="rounded-xl border border-border/80 bg-sand/30 dark:bg-sand/10 p-3.5 space-y-1.5">
              <div className="font-bold text-gold flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-gold text-bark text-[10px] font-bold">
                  2
                </span>
                Import Airbnb &amp; Booking.com into VC Cottages
              </div>
              <p className="text-muted-foreground leading-relaxed">
                On Airbnb, click <strong>Export Calendar</strong> and copy the <code className="font-mono text-[10px] bg-sand dark:bg-sand/20 px-1 rounded">.ics</code> link. Click <strong>&ldquo;Add Channel Feed&rdquo;</strong> here and paste that link. VC Cottages will automatically read Airbnb&apos;s bookings and block those dates on your website.
              </p>
            </div>

            {/* Step 3 */}
            <div className="rounded-xl border border-border/80 bg-sand/30 p-3.5 space-y-1.5">
              <div className="font-bold text-emerald-700 flex items-center gap-1.5">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-primary-foreground text-[10px]">
                  3
                </span>
                Automatic Cross-Channel Analytics
              </div>
              <p className="text-muted-foreground leading-relaxed">
                All external bookings show up on your Visual Calendar and Analytics tab. You can track exactly how much commission you saved by promoting direct website bookings!
              </p>
            </div>
          </div>

          <DialogFooter className="pt-3 mt-2 border-t border-border flex justify-end">
            <Button
              size="sm"
              onClick={() => setInstructionsOpen(false)}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white px-5 py-2 text-xs font-bold shadow-md transition cursor-pointer"
            >
              <Check className="mr-1.5 h-3.5 w-3.5" />
              Got it, close guide
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

