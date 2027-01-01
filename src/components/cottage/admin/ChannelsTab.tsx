"use client";

import { useState, useEffect, useMemo } from "react";
import {
  allRoomsForProperty,
  formatINR,
  formatRoomUnitLabel,
  getProperty,
  type PropertyId,
} from "@/lib/cottage";
import { isOtaBooking, resolveBookingProperty } from "@/lib/adminHelpers";
import { BASE_URL } from "@/lib/siteUrl";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Globe,
  RefreshCw,
  Plus,
  Trash2,
  Copy,
  Check,
  IndianRupee,
  AlertCircle,
  CheckCircle2,
  Layers,
  Sparkles,
  Building2,
  Clock,
  HelpCircle,
  Percent,
  Edit2,
  CalendarCheck,
  TrendingUp,
  Radio,
  Calculator,
  AppWindow,
  ShieldCheck,
  BedDouble,
} from "lucide-react";
import { PlatformBadge } from "./PlatformBadge";
import { OtaListingHelperTab } from "./OtaListingHelperTab";
import { OtaExtranetsDock } from "./OtaExtranetsDock";
import { cn } from "@/lib/utils";
import type { AdminBooking, ChannelFeedRecord } from "@/types/admin";

interface ChannelsTabProps {
  bookings: AdminBooking[];
  globalProperty?: "ALL" | PropertyId;
  initialSubTab?: "feeds" | "helper" | "extranets";
  onRefreshBookings: () => Promise<void>;
  hostHeaders: () => HeadersInit;
  onNavigateTab?: (tabId: string) => void;
}

const PLATFORM_PRESETS = [
  { id: "AIRBNB", label: "Airbnb", color: "#FF5A5F", defaultCommission: 15, sampleUrl: "https://www.airbnb.com/calendar/ical/..." },
  { id: "BOOKING_COM", label: "Booking.com", color: "#003580", defaultCommission: 15, sampleUrl: "https://admin.booking.com/hotel/hoteladmin/ical.html?..." },
  { id: "AGODA", label: "Agoda", color: "#5C2D91", defaultCommission: 18, sampleUrl: "https://ycs.agoda.com/en-us/calendar/ical/..." },
  { id: "MAKEMYTRIP", label: "MakeMyTrip / Goibibo", color: "#EB2026", defaultCommission: 20, sampleUrl: "https://in.goibibo.com/extranet/ical/..." },
  { id: "VRBO", label: "Vrbo / Expedia", color: "#002F6C", defaultCommission: 15, sampleUrl: "https://www.vrbo.com/icalendar/..." },
  { id: "OTHER", label: "Custom / Other OTA", color: "#D97706", defaultCommission: 18, sampleUrl: "https://example.com/calendar.ics" },
];

export function ChannelsTab({
  bookings,
  globalProperty = "ALL",
  initialSubTab = "feeds",
  onRefreshBookings,
  hostHeaders,
  onNavigateTab,
}: ChannelsTabProps) {
  const { toast } = useToast();
  const [subView, setSubView] = useState<"feeds" | "helper" | "extranets">(initialSubTab);
  useEffect(() => {
    setSubView(initialSubTab);
  }, [initialSubTab]);

  const [feeds, setFeeds] = useState<ChannelFeedRecord[]>([]);
  const [loadingFeeds, setLoadingFeeds] = useState(true);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncingFeedId, setSyncingFeedId] = useState<string | null>(null);

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [editingFeed, setEditingFeed] = useState<ChannelFeedRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChannelFeedRecord | null>(null);
  const [deleteImportedBookings, setDeleteImportedBookings] = useState(false);
  const [instructionsOpen, setInstructionsOpen] = useState(false);

  const [editPayoutBooking, setEditPayoutBooking] = useState<AdminBooking | null>(null);
  const [payoutAmount, setPayoutAmount] = useState("");
  const [payoutCommission, setPayoutCommission] = useState("");
  const [payoutNotes, setPayoutNotes] = useState("");
  const [savingPayout, setSavingPayout] = useState(false);

  // Add/Edit Feed Form
  const [formName, setFormName] = useState("");
  const [formPlatform, setFormPlatform] = useState("AIRBNB");
  const [formPropertyId, setFormPropertyId] = useState("ooty-royal-misty");
  const [formMode, setFormMode] = useState("VILLA");
  const [formRoomType, setFormRoomType] = useState("");
  const [formIcsUrl, setFormIcsUrl] = useState("");
  const [formCommission, setFormCommission] = useState("15");
  const [formColor, setFormColor] = useState("#FF5A5F");
  const [submittingForm, setSubmittingForm] = useState(false);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showRoomExports, setShowRoomExports] = useState(true);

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
    (async () => {
      await loadFeeds();
      try {
        const res = await fetch("/api/admin/channels/sync", {
          method: "POST",
          headers: hostHeaders(),
          body: JSON.stringify({ onlyIfStaleMinutes: 10 }),
        });
        if (res.ok) {
          const data = await res.json();
          if (!data.skipped && (data.totalImported > 0 || data.totalUpdated > 0 || data.totalCancelled > 0)) {
            await Promise.all([loadFeeds(), onRefreshBookings()]);
          }
        }
      } catch {}
    })();
  }, []);

  const scopedFeeds = useMemo(() => {
    if (globalProperty === "ALL") return feeds;
    return feeds.filter((f) => f.propertyId === globalProperty);
  }, [feeds, globalProperty]);

  const scopedConfirmed = useMemo(() => {
    return bookings.filter((b) => {
      if (b.status !== "CONFIRMED") return false;
      if (globalProperty !== "ALL" && resolveBookingProperty(b).id !== globalProperty) return false;
      return true;
    });
  }, [bookings, globalProperty]);

  // Properly separate Direct/Desk stays vs External OTA stays!
  const directBookings = useMemo(() => scopedConfirmed.filter((b) => !isOtaBooking(b)), [scopedConfirmed]);
  const otaBookings = useMemo(() => scopedConfirmed.filter((b) => isOtaBooking(b)), [scopedConfirmed]);
  const longOtaClosures = useMemo(
    () => otaBookings.filter((b) => (b.nights || 0) >= 30),
    [otaBookings]
  );

  const directRevenue = useMemo(() => directBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0), [directBookings]);
  const otaRevenue = useMemo(() => otaBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0), [otaBookings]);
  const totalCombinedRevenue = directRevenue + otaRevenue;

  const directNights = useMemo(() => directBookings.reduce((sum, b) => sum + (b.nights || 0), 0), [directBookings]);
  const otaNights = useMemo(() => otaBookings.reduce((sum, b) => sum + (b.nights || 0), 0), [otaBookings]);
  const totalCombinedNights = directNights + otaNights;

  const avgFeedCommission = useMemo(() => {
    if (scopedFeeds.length === 0) return 0.18;
    const sum = scopedFeeds.reduce((s, f) => s + (f.commissionPercent || 18), 0);
    return sum / scopedFeeds.length / 100;
  }, [scopedFeeds]);

  const commissionSaved = Math.round(directRevenue * avgFeedCommission);

  function openAddDialog(preset?: {
    propertyId?: string;
    platform?: string;
    mode?: "VILLA" | "ROOM";
    roomType?: string;
  }) {
    setEditingFeed(null);
    const nextPlatform = preset?.platform || "AIRBNB";
    const nextProp =
      preset?.propertyId || (globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty);
    const nextMode = preset?.mode || "VILLA";
    const pSpec = PLATFORM_PRESETS.find((p) => p.id === nextPlatform);
    const propLabel = nextProp === "vc-royal-blossom" ? "Blossom" : "Misty Retreat";

    setFormPlatform(nextPlatform);
    setFormPropertyId(nextProp);
    setFormMode(nextMode);
    setFormRoomType(preset?.roomType || "");
    setFormName(
      preset?.platform && pSpec
        ? `${pSpec.label} - ${propLabel} (${nextMode === "ROOM" ? "Room" : "Villa"})`
        : ""
    );
    setFormIcsUrl("");
    setFormCommission(String(pSpec?.defaultCommission ?? 15));
    setFormColor(pSpec?.color ?? "#FF5A5F");
    setAddDialogOpen(true);
  }

  function openEditDialog(feed: ChannelFeedRecord) {
    setEditingFeed(feed);
    setFormName(feed.name);
    setFormPlatform(feed.platform);
    setFormPropertyId(feed.propertyId);
    setFormMode(feed.mode);
    setFormRoomType(feed.roomType || "");
    setFormIcsUrl(feed.icsUrl);
    setFormCommission(String(feed.commissionPercent));
    setFormColor(feed.color || "#003580");
    setAddDialogOpen(true);
  }

  function handlePlatformChange(platformId: string) {
    setFormPlatform(platformId);
    const preset = PLATFORM_PRESETS.find((p) => p.id === platformId);
    if (preset) {
      setFormColor(preset.color);
      setFormCommission(String(preset.defaultCommission));
      if (!formName || PLATFORM_PRESETS.some((p) => formName.startsWith(p.label))) {
        const propLabel = formPropertyId === "vc-royal-blossom" ? "Blossom" : "Misty Retreat";
        setFormName(`${preset.label} - ${propLabel}`);
      }
    }
  }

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
          description: data.message || "Calendars synchronized.",
        });
        await Promise.all([loadFeeds(), onRefreshBookings()]);
      } else {
        toast({
          title: "Sync Error",
          description: data.error || "Failed to synchronize channels.",
          variant: "destructive",
        });
      }
    } catch (err: unknown) {
      toast({
        title: "Sync Error",
        description: (err as Error).message || "Network error during sync",
        variant: "destructive",
      });
    } finally {
      setSyncingAll(false);
      setSyncingFeedId(null);
    }
  }

  async function handleToggleActive(feed: ChannelFeedRecord) {
    try {
      const res = await fetch(`/api/admin/channels/${feed.id}`, {
        method: "PUT",
        headers: hostHeaders(),
        body: JSON.stringify({ isActive: !feed.isActive }),
      });
      if (res.ok) {
        setFeeds((prev) =>
          prev.map((f) => (f.id === feed.id ? { ...f, isActive: !feed.isActive } : f))
        );
        toast({ title: !feed.isActive ? "Feed resumed" : "Feed paused" });
      }
    } catch {
      toast({ title: "Could not update feed status", variant: "destructive" });
    }
  }

  async function handleSaveFeed(e: React.FormEvent) {
    e.preventDefault();
    if (!formName.trim() || !formIcsUrl.trim()) {
      toast({ title: "Feed name and iCal URL are required", variant: "destructive" });
      return;
    }
    if (formMode === "ROOM" && !formRoomType.trim()) {
      toast({
        title: "Select a room unit or category",
        description: "Individual Room feeds must specify which room they map to.",
        variant: "destructive",
      });
      return;
    }

    setSubmittingForm(true);
    try {
      const isEditing = Boolean(editingFeed);
      const endpoint = isEditing ? `/api/admin/channels/${editingFeed!.id}` : "/api/admin/channels";

      const res = await fetch(endpoint, {
        method: isEditing ? "PUT" : "POST",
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
        const savedData = await res.json().catch(() => ({}));
        const targetFeedId = savedData?.feed?.id ?? editingFeed?.id;
        toast({
          title: isEditing ? "Channel Updated" : "Channel Connected",
          description: "Running calendar sync now...",
        });
        setAddDialogOpen(false);
        setEditingFeed(null);
        await loadFeeds();
        handleSync(targetFeedId);
      } else {
        const data = await res.json().catch(() => ({}));
        toast({
          title: "Failed to save channel",
          description: data.error || "Please check the iCal URL.",
          variant: "destructive",
        });
      }
    } finally {
      setSubmittingForm(false);
    }
  }

  async function confirmDeleteFeed() {
    if (!deleteTarget) return;
    try {
      const res = await fetch(
        `/api/admin/channels/${deleteTarget.id}?deleteBookings=${deleteImportedBookings}`,
        { method: "DELETE", headers: hostHeaders() }
      );
      if (res.ok) {
        toast({
          title: "Channel Removed",
          description: `Disconnected ${deleteTarget.name}.`,
        });
        await Promise.all([loadFeeds(), onRefreshBookings()]);
      }
    } catch {
      toast({ title: "Delete failed", variant: "destructive" });
    } finally {
      setDeleteTarget(null);
      setDeleteImportedBookings(false);
    }
  }

  async function handleSavePayout() {
    if (!editPayoutBooking) return;
    setSavingPayout(true);
    try {
      const total = Math.max(0, Number(payoutAmount) || 0);
      const comm = Math.max(0, Number(payoutCommission) || 0);

      const res = await fetch(`/api/bookings/${editPayoutBooking.id}`, {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({
          totalAmount: total,
          amountPaid: total,
          amountDue: 0,
          channelCommission: comm,
          internalNotes: payoutNotes.trim() || null,
        }),
      });

      if (res.ok) {
        toast({
          title: "Payout Updated",
          description: `Recorded ${formatINR(total)} for ${editPayoutBooking.confirmationCode}.`,
        });
        setEditPayoutBooking(null);
        await onRefreshBookings();
      } else {
        toast({ title: "Update failed", variant: "destructive" });
      }
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setSavingPayout(false);
    }
  }

  const rawOrigin =
    typeof window !== "undefined" &&
    window.location.origin &&
    !window.location.origin.includes("localhost")
      ? window.location.origin
      : BASE_URL;
  // Normalize apex domain to canonical www so strict OTA importers (Agoda/Booking.com) never hit an HTTP 308 redirect
  const origin = rawOrigin.replace(
    /^https?:\/\/vccottages\.com/i,
    "https://www.vccottages.com"
  );
  const mistyBookingExportUrl = `${origin}/api/calendar/ooty-royal-misty--for-booking.ics`;
  const blossomBookingExportUrl = `${origin}/api/calendar/vc-royal-blossom--for-booking.ics`;
  const mistyAgodaExportUrl = `${origin}/api/calendar/ooty-royal-misty--for-agoda.ics`;
  const blossomAgodaExportUrl = `${origin}/api/calendar/vc-royal-blossom--for-agoda.ics`;
  const mistyExportUrl = `${origin}/api/calendar/ooty-royal-misty.ics`;
  const blossomExportUrl = `${origin}/api/calendar/vc-royal-blossom.ics`;

  function copyExportUrl(key: string, text: string, label: string) {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2200);
    toast({ title: `${label} Copied` });
  }

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation Hub Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold/15 text-gold">
              <Globe className="h-4 w-4" />
            </span>
            <h2 className="font-display text-lg sm:text-xl font-bold text-foreground">
              Channels &amp; OTA Distribution
            </h2>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Two-way iCal sync, payout tracking, and copy-ready listing kits for Airbnb, Booking.com, Agoda, MMT &amp; Vrbo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-muted/50 p-1">
            <button
              type="button"
              onClick={() => setSubView("feeds")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                subView === "feeds"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Radio className="h-3.5 w-3.5 text-rose-500" />
              iCal Sync &amp; Feeds
            </button>
            <button
              type="button"
              onClick={() => setSubView("helper")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                subView === "helper"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Calculator className="h-3.5 w-3.5 text-gold" />
              Markup &amp; Listing Kit
            </button>
            <button
              type="button"
              onClick={() => setSubView("extranets")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                subView === "extranets"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <AppWindow className="h-3.5 w-3.5 text-emerald-600" />
              OTA Extranets
            </button>
          </div>
        </div>
      </div>

      {subView === "helper" ? (
        <OtaListingHelperTab
          hostHeaders={hostHeaders}
          globalProperty={globalProperty}
          onNavigateTab={(t) => {
            if (t === "channels") setSubView("feeds");
            else onNavigateTab?.(t);
          }}
        />
      ) : subView === "extranets" ? (
        <OtaExtranetsDock
          feeds={scopedFeeds}
          bookings={bookings}
          syncingAll={syncingAll}
          syncingFeedId={syncingFeedId}
          onSync={handleSync}
        />
      ) : (
        <div className="space-y-6">
          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-muted-foreground flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1">
                <Clock className="h-3.5 w-3.5 text-emerald-600" />
                Auto-sync runs daily at 06:00 UTC + every 10–15 min on availability checks
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => setInstructionsOpen(true)} className="rounded-xl text-xs">
                <HelpCircle className="mr-1.5 h-3.5 w-3.5 text-gold" /> Setup Guide
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleSync()}
                disabled={syncingAll || feeds.length === 0}
                className="rounded-xl text-xs"
              >
                <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${syncingAll ? "animate-spin text-gold" : ""}`} />
                {syncingAll ? "Syncing..." : "Sync All Feeds"}
              </Button>
              <Button size="sm" onClick={() => openAddDialog()} className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Add Channel Feed
              </Button>
            </div>
          </div>

          {/* Sync Error Alert Banner */}
          {scopedFeeds.some((f) => f.isActive && f.lastSyncStatus === "ERROR") && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-rose-700 dark:text-rose-300 font-bold text-xs sm:text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Action Required: One or more active calendar feeds failed to sync
              </div>
              <div className="space-y-2">
                {scopedFeeds
                  .filter((f) => f.isActive && f.lastSyncStatus === "ERROR")
                  .map((errFeed) => (
                    <div
                      key={errFeed.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl bg-card border border-rose-500/20 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-foreground">{errFeed.name}:</span>{" "}
                        <span className="text-rose-600 dark:text-rose-300">
                          {errFeed.lastSyncMessage || "Failed to fetch external calendar"}
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditDialog(errFeed)}
                        className="h-7 px-2.5 shrink-0 rounded-lg text-[11px] font-semibold"
                      >
                        <Edit2 className="h-3 w-3 mr-1" /> Update URL
                      </Button>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Long OTA Closure Warning Banner (>= 30 nights imported from an OTA CLOSED/blocked range) */}
          {longOtaClosures.length > 0 && (
            <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-xs sm:text-sm">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Warning: {longOtaClosures.length} Long OTA Block{longOtaClosures.length > 1 ? "s" : ""} (30+ nights) Detected — Likely Un-opened Booking.com Room Inventory
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                When a newly created/split room on Booking.com still has <strong className="text-foreground">Rooms to sell = 0</strong> or <strong className="text-foreground">Rate = ₹0</strong>, Booking.com exports closed calendar dates (`CLOSED - Not available`), which blocks your Entire Villa and inflates OTA nights/gross figures. Open 1 room &amp; rate on Booking.com for these dates, then click <strong className="text-foreground">Sync All Feeds</strong>:
              </p>
              <div className="flex flex-wrap gap-2">
                {longOtaClosures.slice(0, 6).map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-card px-2.5 py-1 text-[11px] font-medium text-foreground"
                  >
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-300">{b.confirmationCode}</span>
                    <span>{b.roomType || b.mode}</span>
                    <span className="text-muted-foreground tabular-nums">
                      ({b.checkIn} → {b.checkOut} · {b.nights}n)
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Top KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Connected Channels</span>
                <Layers className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {scopedFeeds.length} <span className="text-xs font-normal text-muted-foreground">feeds</span>
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {scopedFeeds.filter((f) => f.isActive && f.lastSyncStatus === "SUCCESS").length} healthy &amp; active
              </p>
            </div>

            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-emerald-800 dark:text-emerald-300">Commission Saved</span>
                <Sparkles className="h-4 w-4 text-emerald-600 dark:text-emerald-300" />
              </div>
              <p className="mt-2 text-2xl font-bold text-emerald-900 dark:text-emerald-200">
                {formatINR(commissionSaved)}
              </p>
              <p className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-300 font-medium">
                Saved via {directBookings.length} direct/desk stays
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Direct vs OTA Share</span>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">
                {totalCombinedNights > 0 ? `${Math.round((directNights / totalCombinedNights) * 100)}%` : "100%"}
                <span className="ml-1 text-xs font-normal text-muted-foreground">Direct</span>
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                {directNights} direct nights · {otaNights} OTA nights
              </p>
            </div>

            <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">Combined Gross</span>
                <IndianRupee className="h-4 w-4 text-muted-foreground" />
              </div>
              <p className="mt-2 text-2xl font-bold text-foreground">{formatINR(totalCombinedRevenue)}</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Direct: {formatINR(directRevenue)} · OTA: {formatINR(otaRevenue)}
              </p>
            </div>
          </div>

          {/* Cross-Platform Villa ↔ Room Sync Audit */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  Cross-Platform Interconnection Check (Our Site ↔ Booking.com ↔ Agoda)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Rooms bookings automatically block Entire Villa, and Entire Villa bookings automatically block all Rooms — provided both Villa &amp; Room feeds are linked on each platform.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {(
                globalProperty === "ALL"
                  ? (["ooty-royal-misty", "vc-royal-blossom"] as PropertyId[])
                  : [globalProperty]
              ).map((pid) => {
                const prop = getProperty(pid);
                const propFeeds = feeds.filter((f) => f.propertyId === pid && f.isActive);
                const platformsToCheck = [
                  { id: "BOOKING_COM", label: "Booking.com" },
                  { id: "AGODA", label: "Agoda" },
                ] as const;

                return (
                  <div key={pid} className="rounded-xl border border-border/80 bg-sand/25 dark:bg-sand/10 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-ember" />
                        {prop.name} ({prop.bedrooms} bedrooms)
                      </span>
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                        Our Site: Villa ↔ Rooms Active
                      </span>
                    </div>

                    <div className="space-y-2 text-xs">
                      {platformsToCheck.map((plat) => {
                        const platFeeds = propFeeds.filter((f) => f.platform === plat.id);
                        const hasVilla = platFeeds.some((f) => f.mode.toUpperCase() === "VILLA");
                        const roomFeeds = platFeeds.filter((f) => f.mode.toUpperCase() === "ROOM");
                        const hasRooms = roomFeeds.length > 0;
                        const allHealthy = platFeeds.every((f) => f.lastSyncStatus !== "ERROR");

                        return (
                          <div
                            key={plat.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border/70 bg-background/80 px-3 py-2"
                          >
                            <div className="space-y-0.5">
                              <div className="flex items-center gap-2 font-semibold text-foreground">
                                <span>{plat.label}</span>
                                {!allHealthy && platFeeds.length > 0 && (
                                  <span className="text-[10px] text-rose-600 font-bold">Sync Error</span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                <span className={hasVilla ? "text-emerald-700 dark:text-emerald-300 font-medium" : "text-amber-700 dark:text-amber-300 font-medium"}>
                                  {hasVilla ? "✓ Entire Villa feed" : "⚠ Missing Entire Villa feed"}
                                </span>
                                <span className="text-muted-foreground">·</span>
                                <span className={hasRooms ? "text-emerald-700 dark:text-emerald-300 font-medium" : "text-amber-700 dark:text-amber-300 font-medium"}>
                                  {hasRooms
                                    ? `✓ ${roomFeeds.length} Room feed${roomFeeds.length > 1 ? "s" : ""}`
                                    : "⚠ No Room feeds (if selling rooms here)"}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {!hasVilla && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    openAddDialog({
                                      propertyId: pid,
                                      platform: plat.id,
                                      mode: "VILLA",
                                    })
                                  }
                                  className="h-7 px-2 text-[10px] rounded-lg"
                                >
                                  + Villa Feed
                                </Button>
                              )}
                              {!hasRooms && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() =>
                                    openAddDialog({
                                      propertyId: pid,
                                      platform: plat.id,
                                      mode: "ROOM",
                                    })
                                  }
                                  className="h-7 px-2 text-[10px] rounded-lg"
                                >
                                  + Room Feed
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Export Feeds (.ics) */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="border-b border-border/60 pb-3 space-y-1.5">
              <h3 className="font-display text-base font-bold text-foreground flex items-center gap-2">
                <CalendarCheck className="h-4 w-4 text-emerald-600" />
                Export Feeds for External OTAs (.ics)
              </h3>
              <p className="text-xs text-muted-foreground">
                Paste the <strong className="text-foreground">Booking.com (`--for-booking`)</strong> links inside Booking.com Extranet and the <strong className="text-foreground">Agoda (`--for-agoda`)</strong> links inside Agoda YCS so VC Cottages never echoes an OTA&apos;s own bookings back on the same unit (preventing iCal suppression &amp; false Cancellations here). Use the <strong className="text-foreground">Standard `.ics`</strong> links for Airbnb, Vrbo &amp; MMT. Always use <code className="font-mono">https://www.vccottages.com</code> (non-www redirects are rejected by OTAs). <strong className="text-amber-700 dark:text-amber-300">Note for Agoda:</strong> <code className="font-mono">portal.agoda.com</code> currently rejects custom domains like <code className="font-mono">www.vccottages.com</code> server-side (<code className="font-mono">Please enter a valid link</code>), so keep Agoda&apos;s Entire Villa connected directly to all 5 Booking.com room `.ics` feeds + Booking.com Villa `.ics`, and block direct/desk stays manually in Agoda (or via an API channel manager) unless Agoda whitelists this domain.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(
                [
                  {
                    id: "misty",
                    title: "VC Royal Misty Retreat (5-BHK)",
                    accent: "text-emerald-600",
                    badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                    bookingUrl: mistyBookingExportUrl,
                    agodaUrl: mistyAgodaExportUrl,
                    standardUrl: mistyExportUrl,
                  },
                  {
                    id: "blossom",
                    title: "VC Royal Blossom Villa (4-BHK)",
                    accent: "text-gold",
                    badgeClass: "bg-gold/15 text-gold",
                    bookingUrl: blossomBookingExportUrl,
                    agodaUrl: blossomAgodaExportUrl,
                    standardUrl: blossomExportUrl,
                  },
                ] as const
              ).map((propCard) => (
                <div key={propCard.id} className="rounded-xl border border-border/80 bg-sand/30 dark:bg-sand/10 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Building2 className={`h-3.5 w-3.5 ${propCard.accent}`} /> {propCard.title}
                    </span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${propCard.badgeClass}`}>
                      Entire Villa .ics
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-foreground">For Booking.com (Echo-Safe)</span>
                      <span className="rounded bg-blue-500/15 px-1.5 py-0.5 text-[9px] font-bold text-blue-700 dark:text-blue-300">
                        Use in Booking.com
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={propCard.bookingUrl} className="font-mono text-[11px] bg-background h-8 select-all" />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => copyExportUrl(`${propCard.id}-booking`, propCard.bookingUrl, `${propCard.title} Booking.com URL`)}
                        className="h-8 px-2.5 shrink-0 rounded-lg text-xs"
                      >
                        {copiedKey === `${propCard.id}-booking` ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-foreground">For Agoda (Echo-Safe)</span>
                      <span className="rounded bg-purple-500/15 px-1.5 py-0.5 text-[9px] font-bold text-purple-700 dark:text-purple-300">
                        Use in Agoda
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={propCard.agodaUrl} className="font-mono text-[11px] bg-background h-8 select-all" />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => copyExportUrl(`${propCard.id}-agoda`, propCard.agodaUrl, `${propCard.title} Agoda URL`)}
                        className="h-8 px-2.5 shrink-0 rounded-lg text-xs"
                      >
                        {copiedKey === `${propCard.id}-agoda` ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-medium text-muted-foreground block">
                      Standard (Airbnb, Vrbo, MMT)
                    </span>
                    <div className="flex items-center gap-2">
                      <Input readOnly value={propCard.standardUrl} className="font-mono text-[11px] bg-background h-8 select-all" />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => copyExportUrl(`${propCard.id}-std`, propCard.standardUrl, `${propCard.title} Standard URL`)}
                        className="h-8 px-2.5 shrink-0 rounded-lg text-xs"
                      >
                        {copiedKey === `${propCard.id}-std` ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-border/50 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-muted-foreground">
                  Selling <strong>Individual Rooms</strong>? Copy each physical room&apos;s <code className="font-mono">--for-booking--room--&lt;id&gt;.ics</code> for Booking.com, <code className="font-mono">--for-agoda--room--&lt;id&gt;.ics</code> for Agoda, or standard <code className="font-mono">--room--&lt;id&gt;.ics</code> for Airbnb/Vrbo/MMT.
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowRoomExports((prev) => !prev)}
                  className="h-7 px-2.5 text-xs font-semibold"
                >
                  {showRoomExports ? "Hide Individual Room Feeds" : "Show Individual Room Feeds"}
                </Button>
              </div>

              {showRoomExports && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {(["ooty-royal-misty", "vc-royal-blossom"] as PropertyId[]).map((pid) => {
                    const prop = getProperty(pid);
                    const rooms = allRoomsForProperty(pid);
                    return (
                      <div key={pid} className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-3">
                        <p className="text-xs font-bold text-foreground">{prop.name} — Room Unit Feeds (1-to-1 Recommended)</p>
                        <div className="space-y-3">
                          {rooms.map((rm) => {
                            const bookingUnitUrl = `${origin}/api/calendar/${pid}--for-booking--room--${rm.id}.ics`;
                            const agodaUnitUrl = `${origin}/api/calendar/${pid}--for-agoda--room--${rm.id}.ics`;
                            const standardUnitUrl = `${origin}/api/calendar/${pid}--room--${rm.id}.ics`;
                            const bKey = `${pid}-unit-${rm.id}-booking`;
                            const aKey = `${pid}-unit-${rm.id}-agoda`;
                            const sKey = `${pid}-unit-${rm.id}-std`;
                            return (
                              <div key={rm.id} className="rounded-lg border border-border/60 bg-background/60 p-2.5 space-y-1.5">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-semibold text-foreground flex items-center gap-1">
                                    <BedDouble className="h-3 w-3 text-ember" />
                                    {rm.label}{rm.bed ? ` (${rm.bed})` : ""}
                                  </span>
                                  <span className="font-mono text-[10px] text-muted-foreground">{rm.id}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[9px] font-bold uppercase text-blue-700 dark:text-blue-300 w-14 shrink-0">Booking</span>
                                  <Input readOnly value={bookingUnitUrl} className="font-mono text-[10px] bg-background h-7 select-all" />
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => copyExportUrl(bKey, bookingUnitUrl, `${rm.label} (${rm.id}) Booking.com URL`)}
                                    className="h-7 px-2 shrink-0 rounded-md text-xs"
                                  >
                                    {copiedKey === bKey ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                  </Button>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[9px] font-bold uppercase text-purple-700 dark:text-purple-300 w-14 shrink-0">Agoda</span>
                                  <Input readOnly value={agodaUnitUrl} className="font-mono text-[10px] bg-background h-7 select-all" />
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => copyExportUrl(aKey, agodaUnitUrl, `${rm.label} (${rm.id}) Agoda URL`)}
                                    className="h-7 px-2 shrink-0 rounded-md text-xs"
                                  >
                                    {copiedKey === aKey ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                  </Button>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[9px] font-semibold uppercase text-muted-foreground w-14 shrink-0">Standard</span>
                                  <Input readOnly value={standardUnitUrl} className="font-mono text-[10px] bg-background h-7 select-all" />
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => copyExportUrl(sKey, standardUnitUrl, `${rm.label} (${rm.id}) Standard URL`)}
                                    className="h-7 px-2 shrink-0 rounded-md text-xs"
                                  >
                                    {copiedKey === sKey ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="pt-2 border-t border-border/50 space-y-2">
                          <p className="text-[11px] font-bold text-muted-foreground">Category-Level Feeds (blocks when all units of type sold)</p>
                          {prop.roomTypes.map((rt) => {
                            const roomUrl = `${origin}/api/calendar/${pid}--for-booking--type--${rt.id}.ics`;
                            const key = `${pid}-${rt.id}`;
                            return (
                              <div key={key} className="space-y-1">
                                <div className="flex items-center justify-between text-[11px]">
                                  <span className="font-medium text-foreground">{rt.label}</span>
                                  <span className="text-muted-foreground">{rt.count} unit{rt.count > 1 ? "s" : ""}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Input readOnly value={roomUrl} className="font-mono text-[10px] bg-background h-8 select-all" />
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => copyExportUrl(key, roomUrl, `${rt.label} Booking.com URL`)}
                                    className="h-8 px-2.5 shrink-0 rounded-lg text-xs"
                                  >
                                    {copiedKey === key ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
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

          {/* Connected External Feeds */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h3 className="font-display text-base font-bold text-foreground">
                  Connected External Feeds ({scopedFeeds.length})
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Polled automatically and on-demand to import OTA stays and block dates.
                </p>
              </div>
              <Button size="sm" variant="outline" onClick={() => openAddDialog()} className="rounded-xl text-xs">
                <Plus className="mr-1 h-3.5 w-3.5" /> Connect Feed
              </Button>
            </div>

            {loadingFeeds ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                <RefreshCw className="mx-auto h-5 w-5 animate-spin text-gold mb-2" />
                Loading connected channels...
              </div>
            ) : scopedFeeds.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center">
                <Globe className="mx-auto h-8 w-8 text-muted-foreground/60 mb-2" />
                <p className="text-sm font-semibold text-foreground">No External Channels Connected</p>
                <p className="mt-1 text-xs text-muted-foreground max-w-md mx-auto">
                  Add your Airbnb, Booking.com, or Agoda iCal link to synchronize reservations automatically.
                </p>
                <Button size="sm" onClick={() => openAddDialog()} className="mt-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white">
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Connect First Channel
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {scopedFeeds.map((feed) => {
                  const isSyncing = syncingFeedId === feed.id || syncingAll;
                  const propLabel = feed.propertyId === "vc-royal-blossom" ? "VC Royal Blossom" : "VC Royal Misty";

                  return (
                    <div
                      key={feed.id}
                      className={cn(
                        "rounded-xl border border-border/80 bg-card p-4 shadow-2xs space-y-3 flex flex-col justify-between transition",
                        !feed.isActive && "opacity-60"
                      )}
                      style={{ borderTop: `4px solid ${feed.color || "#c88a1b"}` }}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white uppercase tracking-wide"
                            style={{ backgroundColor: feed.color || "#142a1d" }}
                          >
                            {feed.platform}
                          </span>

                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium",
                                !feed.isActive
                                  ? "bg-muted text-muted-foreground"
                                  : feed.lastSyncStatus === "SUCCESS"
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                  : feed.lastSyncStatus === "ERROR"
                                  ? "bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                              )}
                            >
                              {!feed.isActive ? (
                                "Paused"
                              ) : feed.lastSyncStatus === "SUCCESS" ? (
                                <>
                                  <CheckCircle2 className="h-2.5 w-2.5" /> Synced
                                </>
                              ) : feed.lastSyncStatus === "ERROR" ? (
                                <>
                                  <AlertCircle className="h-2.5 w-2.5" /> Error
                                </>
                              ) : (
                                <>
                                  <Clock className="h-2.5 w-2.5" /> Pending
                                </>
                              )}
                            </span>
                            <Switch
                              checked={feed.isActive}
                              onCheckedChange={() => handleToggleActive(feed)}
                              title={feed.isActive ? "Pause automatic sync" : "Enable automatic sync"}
                            />
                          </div>
                        </div>

                        <h4 className="mt-2 text-sm font-bold text-foreground line-clamp-1">{feed.name}</h4>

                        <div className="mt-1 text-xs text-muted-foreground flex flex-col gap-0.5">
                          <span>{propLabel}</span>
                          <span>{feed.mode === "VILLA" ? "Entire Villa" : feed.roomType || "Bedroom"}</span>
                          <span>
                            Est. Commission: <strong className="text-foreground">{feed.commissionPercent}%</strong>
                          </span>
                        </div>

                        {feed.lastSyncMessage && (
                          <p className="mt-2 text-[11px] text-muted-foreground line-clamp-2 bg-sand/40 dark:bg-sand/10 p-1.5 rounded-md">
                            {feed.lastSyncMessage}
                          </p>
                        )}
                      </div>

                      <div className="border-t border-border/60 pt-3 flex items-center justify-between">
                        <span className="text-[10px] text-muted-foreground tabular-nums">
                          {feed.lastSyncAt
                            ? `Synced ${new Date(feed.lastSyncAt).toLocaleTimeString("en-IN", {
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
                            className="h-7 px-2 text-[11px] rounded-lg"
                          >
                            <RefreshCw className={`h-3 w-3 mr-1 ${isSyncing ? "animate-spin text-gold" : ""}`} />
                            {isSyncing ? "Syncing" : "Sync"}
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => openEditDialog(feed)}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground rounded-lg"
                            title="Edit channel feed"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              setDeleteTarget(feed);
                              setDeleteImportedBookings(false);
                            }}
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-600 rounded-lg"
                            title="Disconnect channel"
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

          {/* External Channel Bookings Table */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="border-b border-border/60 pb-3">
              <h3 className="font-display text-base font-bold text-foreground">
                External OTA Bookings ({otaBookings.length})
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Reservations from Airbnb, Booking.com, Agoda, MMT &amp; Vrbo. Update actual net payouts &amp; commissions to keep analytics exact.
              </p>
            </div>

            {otaBookings.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No external OTA bookings recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead className="border-b border-border bg-sand/30 dark:bg-sand/10 text-foreground font-semibold">
                    <tr>
                      <th className="p-3">Platform</th>
                      <th className="p-3">Code / Ref</th>
                      <th className="p-3">Guest</th>
                      <th className="p-3">Dates</th>
                      <th className="p-3">Mode</th>
                      <th className="p-3">Payout &amp; Comm</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60 text-foreground">
                    {otaBookings.map((b) => (
                      <tr key={b.id} className="hover:bg-sand/20 transition">
                        <td className="p-3">
                          <PlatformBadge source={b.source} />
                        </td>
                        <td className="p-3 font-mono text-xs">
                          {b.confirmationCode}
                          {b.externalBookingId && (
                            <div className="text-[10px] text-muted-foreground truncate max-w-[120px]">
                              {b.externalBookingId}
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-medium">
                          <div>{b.guestName}</div>
                          {b.internalNotes && (
                            <div className="text-[10px] text-muted-foreground truncate max-w-[180px]">
                              {b.internalNotes}
                            </div>
                          )}
                        </td>
                        <td className="p-3">
                          {b.checkIn} → {b.checkOut}
                          <span className="block text-[10px] text-muted-foreground">
                            {b.nights}N
                          </span>
                        </td>
                        <td className="p-3">{b.mode === "VILLA" ? "Entire Villa" : b.roomType || "Room"}</td>
                        <td className="p-3">
                          <span className="font-bold text-emerald-600 dark:text-emerald-400">
                            {formatINR(b.totalAmount)}
                          </span>
                          {(b.channelCommission ?? 0) > 0 && (
                            <span className="block text-[10px] text-muted-foreground">
                              Comm: {formatINR(b.channelCommission || 0)}
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-right">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditPayoutBooking(b);
                              setPayoutAmount(String(b.totalAmount || ""));
                              setPayoutCommission(String(b.channelCommission || 0));
                              setPayoutNotes(b.internalNotes || "");
                            }}
                            className="h-7 px-2.5 rounded-lg text-xs"
                          >
                            <Edit2 className="h-3 w-3 mr-1" /> Edit Payout
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Dialog 1: Add / Edit Channel Feed */}
      <Dialog
        open={addDialogOpen}
        onOpenChange={(open) => {
          setAddDialogOpen(open);
          if (!open) setEditingFeed(null);
        }}
      >
        <DialogContent className="max-w-lg rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              {editingFeed ? "Edit External Channel Feed" : "Connect External Booking Channel"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Provide the iCalendar (.ics) export URL from Airbnb, Booking.com, or Agoda.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveFeed} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Channel Platform</Label>
              <div className="grid grid-cols-3 gap-2">
                {PLATFORM_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePlatformChange(p.id)}
                    className={cn(
                      "rounded-xl border p-2 text-left text-xs transition",
                      formPlatform === p.id
                        ? "border-emerald-500 bg-emerald-500/15 font-bold text-emerald-700 dark:text-emerald-300"
                        : "border-border hover:bg-sand/30 text-foreground"
                    )}
                  >
                    <span className="inline-block h-2 w-2 rounded-full mr-1.5" style={{ backgroundColor: p.color }} />
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Feed Label / Name</Label>
              <Input value={formName} onChange={(e) => setFormName(e.target.value)} placeholder="e.g. Airbnb - Misty Villa" className="text-xs" required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Assign to Property</Label>
                <select
                  value={formPropertyId}
                  onChange={(e) => {
                    setFormPropertyId(e.target.value);
                    setFormRoomType("");
                  }}
                  className="w-full h-9 rounded-md border border-border bg-background px-3 text-xs"
                >
                  <option value="ooty-royal-misty">VC Royal Misty Retreat</option>
                  <option value="vc-royal-blossom">VC Royal Blossom Villa</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Stay Mode</Label>
                <select value={formMode} onChange={(e) => setFormMode(e.target.value)} className="w-full h-9 rounded-md border border-border bg-background px-3 text-xs">
                  <option value="VILLA">Entire Villa</option>
                  <option value="ROOM">Individual Room</option>
                </select>
              </div>
            </div>

            {formMode === "ROOM" && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Room Unit or Category *</Label>
                <select
                  value={formRoomType}
                  onChange={(e) => setFormRoomType(e.target.value)}
                  className="w-full h-9 rounded-md border border-border bg-background px-3 text-xs"
                  required
                >
                  <option value="">Select room unit or category...</option>
                  <optgroup label="Specific Room Unit (Recommended for 1-unit OTA listings)">
                    {allRoomsForProperty(formPropertyId as PropertyId).map((rm) => {
                      const val = formatRoomUnitLabel(rm);
                      return (
                        <option key={rm.id} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </optgroup>
                  <optgroup label="Room Category (Shared multi-unit listing)">
                    {getProperty(formPropertyId as PropertyId).roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.label}>
                        {rt.label} ({rt.count} unit{rt.count > 1 ? "s" : ""})
                      </option>
                    ))}
                  </optgroup>
                </select>
                {editingFeed &&
                  formRoomType &&
                  !allRoomsForProperty(formPropertyId as PropertyId).some(
                    (rm) => formatRoomUnitLabel(rm) === formRoomType
                  ) &&
                  !getProperty(formPropertyId as PropertyId).roomTypes.some(
                    (rt) => rt.label === formRoomType
                  ) && (
                    <p className="text-[10px] text-amber-600">
                      Current mapped value: <code>{formRoomType}</code>
                    </p>
                  )}
              </div>
            )}

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">External iCalendar Feed URL (.ics)</Label>
              <Input value={formIcsUrl} onChange={(e) => setFormIcsUrl(e.target.value)} placeholder="https://..." className="font-mono text-xs" required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Estimated Commission (%)</Label>
                <div className="relative">
                  <Input type="number" min="0" max="50" value={formCommission} onChange={(e) => setFormCommission(e.target.value)} className="text-xs pr-7" />
                  <Percent className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Tag Color</Label>
                <div className="flex items-center gap-2">
                  <input type="color" value={formColor} onChange={(e) => setFormColor(e.target.value)} className="h-9 w-12 rounded cursor-pointer border border-border p-1" />
                  <span className="font-mono text-xs text-muted-foreground">{formColor}</span>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-border gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setAddDialogOpen(false)} className="rounded-xl text-xs">
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submittingForm} className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">
                {submittingForm ? "Connecting..." : "Save & Sync Calendar"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog 2: Edit Payout (Preserves guest specialRequests!) */}
      <Dialog open={Boolean(editPayoutBooking)} onOpenChange={(open) => !open && setEditPayoutBooking(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">Edit OTA Payout &amp; Commission</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Update actual payout received for {editPayoutBooking?.confirmationCode}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 pt-2 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Gross / Recorded Payout (₹)</Label>
                <Input type="number" value={payoutAmount} onChange={(e) => setPayoutAmount(e.target.value)} className="text-xs font-bold" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">OTA Commission (₹)</Label>
                <Input type="number" value={payoutCommission} onChange={(e) => setPayoutCommission(e.target.value)} className="text-xs font-bold" />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Internal Payout Note</Label>
              <Input value={payoutNotes} onChange={(e) => setPayoutNotes(e.target.value)} placeholder="e.g. Airbnb payout batch #9823" className="text-xs" />
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-border gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setEditPayoutBooking(null)} className="rounded-xl text-xs">
              Cancel
            </Button>
            <Button size="sm" onClick={handleSavePayout} disabled={savingPayout} className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">
              {savingPayout ? "Saving..." : "Save Payout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog 3: Disconnect Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect Channel Feed?</AlertDialogTitle>
            <AlertDialogDescription>
              This stops automatic calendar imports from &ldquo;{deleteTarget?.name}&rdquo;.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer py-1">
            <input
              type="checkbox"
              checked={deleteImportedBookings}
              onChange={(e) => setDeleteImportedBookings(e.target.checked)}
              className="rounded border-border"
            />
            <span>Also delete previously imported bookings from this feed</span>
          </label>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteFeed} className="bg-destructive text-white hover:bg-destructive/90">
              Disconnect Feed
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog 4: Setup Guide */}
      <Dialog open={instructionsOpen} onOpenChange={setInstructionsOpen}>
        <DialogContent className="max-w-xl rounded-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold flex items-center gap-2">
              <Globe className="h-5 w-5 text-emerald-600" />
              How 2-Way iCal Sync Works
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Prevent double-bookings between Airbnb, Booking.com, Agoda, and VC Cottages Direct.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 text-xs pt-2">
            <div className="rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-3.5 space-y-1">
              <p className="font-bold text-foreground">1. Export VC Cottages → OTAs</p>
              <p className="text-muted-foreground leading-relaxed">
                Copy your property&apos;s `.ics` Export URL and paste it under your OTA&apos;s Calendar Import settings. Direct bookings immediately block those OTAs.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-3.5 space-y-1">
              <p className="font-bold text-foreground">2. Import OTAs → VC Cottages</p>
              <p className="text-muted-foreground leading-relaxed">
                Copy each OTA&apos;s `.ics` Export URL and connect it above via &ldquo;Add Channel Feed&rdquo;. VC Cottages polls feeds automatically and blocks website dates.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button size="sm" onClick={() => setInstructionsOpen(false)} className="rounded-xl bg-emerald-600 text-white text-xs font-bold">
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
