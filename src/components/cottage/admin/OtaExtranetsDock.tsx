"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  ExternalLink,
  AppWindow,
  RefreshCw,
  ShieldAlert,
  Calendar,
  Plus,
  Trash2,
  BookmarkCheck,
  CheckCircle2,
  Globe,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import {
  OTA_EXTRANETS,
  CUSTOM_EXTRANETS_STORAGE_KEY,
  openExtranetPortal,
  type CustomExtranetLink,
} from "@/lib/adminHelpers";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import type { AdminBooking, ChannelFeedRecord } from "@/types/admin";

interface OtaExtranetsDockProps {
  feeds: ChannelFeedRecord[];
  bookings: AdminBooking[];
  syncingAll: boolean;
  syncingFeedId: string | null;
  onSync: (feedId?: string) => Promise<void>;
}

function isSafeHttpUrl(raw: string): boolean {
  try {
    const u = new URL(raw.trim());
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
}

export function OtaExtranetsDock({
  feeds,
  bookings,
  syncingAll,
  syncingFeedId,
  onSync,
}: OtaExtranetsDockProps) {
  const { toast } = useToast();
  const [customLinks, setCustomLinks] = useState<CustomExtranetLink[]>([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [labelInput, setLabelInput] = useState("");
  const [platformInput, setPlatformInput] = useState("Airbnb");
  const [urlInput, setUrlInput] = useState("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_EXTRANETS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setCustomLinks(
            parsed.filter(
              (item): item is CustomExtranetLink =>
                item &&
                typeof item.id === "string" &&
                typeof item.label === "string" &&
                typeof item.url === "string" &&
                isSafeHttpUrl(item.url)
            )
          );
        }
      }
    } catch {
      // ignore localStorage read failures
    }
  }, []);

  const persistBookmarks = (next: CustomExtranetLink[]) => {
    setCustomLinks(next);
    try {
      localStorage.setItem(CUSTOM_EXTRANETS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleAddBookmark = (e: FormEvent) => {
    e.preventDefault();
    const cleanLabel = labelInput.trim();
    const cleanUrl = urlInput.trim();

    if (cleanLabel.length < 2) {
      toast({ variant: "destructive", title: "Enter a bookmark name" });
      return;
    }
    if (!isSafeHttpUrl(cleanUrl)) {
      toast({
        variant: "destructive",
        title: "Invalid URL",
        description: "Enter a full URL starting with https:// or http://",
      });
      return;
    }

    const item: CustomExtranetLink = {
      id: `${Date.now()}`,
      label: cleanLabel,
      platform: platformInput.trim() || "OTA",
      url: cleanUrl,
    };
    persistBookmarks([item, ...customLinks]);
    setLabelInput("");
    setUrlInput("");
    setShowAddForm(false);
    toast({ title: "Extranet shortcut saved", description: cleanLabel });
  };

  const handleLaunch = (url: string, label: string, mode: "window" | "tab") => {
    const ok = openExtranetPortal(url, mode);
    toast({
      title: `Opened ${label}`,
      description:
        mode === "window" && ok
          ? "Side-by-side Desk Window opened. After cancelling or editing there, click Sync All Feeds."
          : "Opened in a new browser tab. Click Sync All Feeds when done.",
    });
  };

  const platformStats = useMemo(() => {
    const map = new Map<
      string,
      { feedCount: number; firstFeedId?: string; activeBookings: number; lastSyncAt?: string | null }
    >();

    for (const ext of OTA_EXTRANETS) {
      const matchingFeeds = feeds.filter((f) => {
        const p = (f.platform || "").toUpperCase();
        if (ext.id === "MAKEMYTRIP") return p === "MAKEMYTRIP" || p === "MMT";
        return p === ext.id;
      });
      const activeBookings = bookings.filter((b) => {
        if (b.status !== "CONFIRMED") return false;
        const src = (b.source || "").toUpperCase();
        if (ext.id === "MAKEMYTRIP") return src === "MAKEMYTRIP" || src === "MMT";
        return src === ext.id;
      }).length;

      const latestSync = matchingFeeds
        .map((f) => f.lastSyncAt)
        .filter((d): d is string => Boolean(d))
        .sort()
        .pop();

      map.set(ext.id, {
        feedCount: matchingFeeds.length,
        firstFeedId: matchingFeeds[0]?.id,
        activeBookings,
        lastSyncAt: latestSync,
      });
    }
    return map;
  }, [bookings, feeds]);

  return (
    <div className="space-y-6">
      {/* Transparency & Workflow Banner */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
            <ShieldAlert className="h-4.5 w-4.5" />
          </div>
          <div className="space-y-1 text-xs">
            <p className="font-bold text-foreground">
              Extranet Desk Launcher (Side-by-Side Window Mode)
            </p>
            <p className="text-muted-foreground leading-relaxed max-w-3xl">
              Airbnb, Booking.com, MakeMyTrip, Agoda &amp; Vrbo block inside-page{" "}
              <code className="font-mono text-[11px]">&lt;iframe&gt;</code> embedding with browser{" "}
              <code className="font-mono text-[11px]">X-Frame-Options</code> security headers. Use{" "}
              <strong>Desk Window</strong> below to launch any Extranet side-by-side with your real Chrome
              sessions &amp; 2FA intact, cancel or edit there, then click{" "}
              <strong>Sync Channels Now</strong> to pull updates here immediately.
            </p>
          </div>
        </div>

        <Button
          size="sm"
          onClick={() => void onSync()}
          disabled={syncingAll || feeds.length === 0}
          className="shrink-0 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
        >
          <RefreshCw className={cn("mr-1.5 h-3.5 w-3.5", syncingAll && "animate-spin")} />
          {syncingAll ? "Syncing Feeds..." : "Sync All Channels Now"}
        </Button>
      </div>

      {/* Built-in OTA Extranet Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {OTA_EXTRANETS.map((ext) => {
          const stats = platformStats.get(ext.id);
          const isFeedSyncing = Boolean(stats?.firstFeedId && syncingFeedId === stats.firstFeedId);

          return (
            <div
              key={ext.id}
              className="rounded-2xl border border-border bg-card p-5 flex flex-col justify-between gap-4 hover:border-ember/35 transition shadow-xs"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span
                      className={cn(
                        "inline-flex items-center rounded-xl border px-2.5 py-1 text-[11px] font-bold",
                        ext.colorClass
                      )}
                    >
                      {ext.shortName}
                    </span>
                    <div>
                      <h3 className="text-sm font-bold text-foreground">{ext.portalName}</h3>
                      <p className="text-[11px] text-muted-foreground">
                        {stats?.feedCount
                          ? `${stats.feedCount} feed(s) · ${stats.activeBookings} active stay(s)`
                          : `${stats?.activeBookings || 0} imported booking(s)`}
                      </p>
                    </div>
                  </div>
                </div>

                <p className="text-xs text-muted-foreground leading-relaxed">{ext.description}</p>

                {stats?.lastSyncAt && (
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    Last synced{" "}
                    {new Date(stats.lastSyncAt).toLocaleString("en-IN", {
                      day: "numeric",
                      month: "short",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-border/70 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLaunch(ext.reservationsUrl, ext.portalName, "window")}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-foreground text-background px-3 py-2 text-xs font-semibold hover:opacity-90 transition"
                >
                  <AppWindow className="h-3.5 w-3.5" />
                  Desk Window
                </button>

                <button
                  type="button"
                  onClick={() => handleLaunch(ext.reservationsUrl, ext.portalName, "tab")}
                  className="inline-flex items-center justify-center gap-1 rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-medium text-foreground hover:bg-sand transition"
                  title="Open in new browser tab"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Tab
                </button>

                {ext.calendarUrl && (
                  <button
                    type="button"
                    onClick={() => handleLaunch(ext.calendarUrl!, `${ext.shortName} Calendar`, "window")}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-medium text-foreground hover:bg-sand transition"
                    title={`Open ${ext.shortName} Calendar`}
                  >
                    <Calendar className="h-3.5 w-3.5" />
                  </button>
                )}

                {stats?.firstFeedId && (
                  <button
                    type="button"
                    disabled={syncingAll || isFeedSyncing}
                    onClick={() => void onSync(stats.firstFeedId)}
                    className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-600/30 bg-emerald-500/10 px-2.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50 transition"
                    title={`Sync ${ext.shortName} iCal feed now`}
                  >
                    <RefreshCw className={cn("h-3.5 w-3.5", isFeedSyncing && "animate-spin")} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Custom Property-Specific Extranet Bookmarks */}
      <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-bold text-foreground flex items-center gap-2">
              <BookmarkCheck className="h-4 w-4 text-ember" />
              Your Custom Extranet Bookmarks
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Pin exact listing URLs (e.g. Royal Misty Airbnb Calendar or Booking.com Property #ID) in this browser.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowAddForm((v) => !v)}
            className="rounded-xl text-xs"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" />
            {showAddForm ? "Close" : "Add Shortcut"}
          </Button>
        </div>

        {showAddForm && (
          <form
            onSubmit={handleAddBookmark}
            className="grid grid-cols-1 sm:grid-cols-4 gap-3 rounded-xl border border-border bg-sand/30 p-4"
          >
            <div>
              <Label className="text-xs font-semibold">Shortcut Title *</Label>
              <Input
                value={labelInput}
                onChange={(e) => setLabelInput(e.target.value)}
                placeholder="e.g. Misty Villa Airbnb"
                className="mt-1 h-9 text-xs"
                required
              />
            </div>
            <div>
              <Label className="text-xs font-semibold">Platform</Label>
              <Input
                value={platformInput}
                onChange={(e) => setPlatformInput(e.target.value)}
                placeholder="Airbnb / Booking.com"
                className="mt-1 h-9 text-xs"
              />
            </div>
            <div className="sm:col-span-2 flex flex-col sm:flex-row sm:items-end gap-2">
              <div className="flex-1">
                <Label className="text-xs font-semibold">Direct Extranet URL *</Label>
                <Input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://www.airbnb.com/multicalendar/..."
                  className="mt-1 h-9 text-xs"
                  required
                />
              </div>
              <Button type="submit" size="sm" className="h-9 rounded-xl bg-ember text-white text-xs font-bold shrink-0">
                Save Shortcut
              </Button>
            </div>
          </form>
        )}

        {customLinks.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-background/50 p-5 text-center text-xs text-muted-foreground">
            <Globe className="h-6 w-6 mx-auto mb-1.5 opacity-50" />
            No custom extranet shortcuts pinned yet. Click <strong>Add Shortcut</strong> above to pin your exact property reservation pages.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {customLinks.map((bm) => (
              <div
                key={bm.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-foreground truncate">{bm.label}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    {bm.platform} · {bm.url}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleLaunch(bm.url, bm.label, "window")}
                    className="rounded-lg border border-border bg-card p-1.5 text-foreground hover:bg-sand transition"
                    title="Open in Desk Window"
                  >
                    <AppWindow className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLaunch(bm.url, bm.label, "tab")}
                    className="rounded-lg border border-border bg-card p-1.5 text-foreground hover:bg-sand transition"
                    title="Open in New Tab"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      persistBookmarks(customLinks.filter((x) => x.id !== bm.id));
                      toast({ title: "Shortcut removed" });
                    }}
                    className="rounded-lg p-1.5 text-muted-foreground hover:text-rose-600 transition"
                    title="Remove shortcut"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
