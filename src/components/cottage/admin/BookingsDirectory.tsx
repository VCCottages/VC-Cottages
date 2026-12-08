"use client";

import { useMemo, useState } from "react";
import {
  Search,
  X,
  ListChecks,
  Download,
  BadgeCheck,
  Hourglass,
  Phone,
  MessageSquare,
  EyeIcon,
  BookOpen,
  Edit3,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Star,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { formatDateShort, formatINR, todayIST, type PropertyId } from "@/lib/cottage";
import {
  getOtaExtranet,
  isOtaBooking,
  openExtranetPortal,
  resolveBookingProperty,
} from "@/lib/adminHelpers";
import { PlatformBadge } from "./PlatformBadge";
import type { AdminBooking } from "@/types/admin";

interface BookingsDirectoryProps {
  bookings: AdminBooking[];
  loading: boolean;
  globalProperty: "ALL" | PropertyId;
  initialPreset?: PresetTab;
  onSelectVoucher: (b: AdminBooking) => void;
  onEditBooking: (b: AdminBooking) => void;
  onQuickWhatsApp: (b: AdminBooking) => void;
  onVerifyPayment: (id: string) => Promise<void>;
  onBulkVerifyPayments: (ids: string[]) => Promise<void>;
  onCancelBooking: (b: AdminBooking) => void;
  onReinstateBooking: (id: string) => Promise<void>;
  onSendReviewEmail: (b: AdminBooking) => Promise<void>;
  onExportCSV: (subset?: AdminBooking[]) => void;
}

export type PresetTab = "ALL" | "UPCOMING" | "IN_HOUSE" | "PENDING_CHECK" | "BALANCE_DUE" | "CANCELLED";
type SortField = "createdAt" | "checkIn" | "totalAmount" | "amountDue";

export function BookingsDirectory({
  bookings,
  loading,
  globalProperty,
  initialPreset = "ALL",
  onSelectVoucher,
  onEditBooking,
  onQuickWhatsApp,
  onVerifyPayment,
  onBulkVerifyPayments,
  onCancelBooking,
  onReinstateBooking,
  onSendReviewEmail,
  onExportCSV,
}: BookingsDirectoryProps) {
  const todayISO = useMemo(() => todayIST(), []);

  const [preset, setPreset] = useState<PresetTab>(initialPreset);
  const [searchQuery, setSearchQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<"ALL" | "VILLA" | "ROOM">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "CONFIRMED" | "CANCELLED">("ALL");
  const [paymentFilter, setPaymentFilter] = useState<"ALL" | "VERIFIED" | "PENDING">("ALL");
  const [sourceFilter, setSourceFilter] = useState<string>("ALL");

  const [sortBy, setSortBy] = useState<SortField>("createdAt");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [tableDensity, setTableDensity] = useState<"comfortable" | "compact">("comfortable");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkVerifying, setBulkVerifying] = useState(false);

  const scopedByGlobal = useMemo(() => {
    if (globalProperty === "ALL") return bookings;
    return bookings.filter((b) => resolveBookingProperty(b).id === globalProperty);
  }, [bookings, globalProperty]);

  const presetCounts = useMemo(() => {
    let upcoming = 0;
    let inHouse = 0;
    let pendingCheck = 0;
    let balanceDue = 0;
    let cancelled = 0;

    for (const b of scopedByGlobal) {
      if (b.status === "CANCELLED") {
        cancelled++;
        continue;
      }
      if (b.checkOut >= todayISO) upcoming++;
      if (b.checkIn <= todayISO && b.checkOut >= todayISO) inHouse++;
      if (b.paymentStatus !== "VERIFIED") pendingCheck++;
      if (b.amountDue > 0) balanceDue++;
    }
    return {
      all: scopedByGlobal.length,
      upcoming,
      inHouse,
      pendingCheck,
      balanceDue,
      cancelled,
    };
  }, [scopedByGlobal, todayISO]);

  const filteredBookings = useMemo(() => {
    const filtered = scopedByGlobal.filter((b) => {
      if (preset === "UPCOMING" && (b.status !== "CONFIRMED" || b.checkOut < todayISO)) return false;
      if (preset === "IN_HOUSE" && (b.status !== "CONFIRMED" || b.checkIn > todayISO || b.checkOut < todayISO)) return false;
      if (preset === "PENDING_CHECK" && (b.status !== "CONFIRMED" || b.paymentStatus === "VERIFIED")) return false;
      if (preset === "BALANCE_DUE" && (b.status !== "CONFIRMED" || b.amountDue <= 0)) return false;
      if (preset === "CANCELLED" && b.status !== "CANCELLED") return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const hit =
          b.guestName.toLowerCase().includes(q) ||
          b.confirmationCode.toLowerCase().includes(q) ||
          b.guestPhone.includes(q) ||
          b.guestEmail.toLowerCase().includes(q) ||
          (b.upiRef ?? "").toLowerCase().includes(q) ||
          (b.externalBookingId ?? "").toLowerCase().includes(q);
        if (!hit) return false;
      }

      if (modeFilter !== "ALL") {
        const isRoom = b.mode.toUpperCase() === "ROOM";
        if (modeFilter === "VILLA" && isRoom) return false;
        if (modeFilter === "ROOM" && !isRoom) return false;
      }

      if (statusFilter !== "ALL" && b.status !== statusFilter) return false;

      if (paymentFilter === "VERIFIED" && b.paymentStatus !== "VERIFIED") return false;
      if (paymentFilter === "PENDING" && b.paymentStatus === "VERIFIED") return false;

      if (sourceFilter !== "ALL" && (b.source || "DIRECT").toUpperCase() !== sourceFilter) {
        return false;
      }

      return true;
    });

    return filtered.sort((a, b) => {
      let cmp = 0;
      if (sortBy === "checkIn") cmp = a.checkIn.localeCompare(b.checkIn);
      else if (sortBy === "totalAmount") cmp = a.totalAmount - b.totalAmount;
      else if (sortBy === "amountDue") cmp = a.amountDue - b.amountDue;
      else cmp = a.createdAt.localeCompare(b.createdAt);
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [
    scopedByGlobal,
    preset,
    searchQuery,
    modeFilter,
    statusFilter,
    paymentFilter,
    sourceFilter,
    sortBy,
    sortDir,
    todayISO,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedBookings = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, safePage, pageSize]);

  const toggleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "checkIn" ? "asc" : "desc");
    }
    setPage(1);
  };

  const handleBulkVerify = async () => {
    if (selectedIds.size === 0) return;
    setBulkVerifying(true);
    try {
      await onBulkVerifyPayments(Array.from(selectedIds));
      setSelectedIds(new Set());
    } finally {
      setBulkVerifying(false);
    }
  };

  const resetFilters = () => {
    setPreset("ALL");
    setSearchQuery("");
    setModeFilter("ALL");
    setStatusFilter("ALL");
    setPaymentFilter("ALL");
    setSourceFilter("ALL");
    setPage(1);
  };

  const hasActiveFilters =
    preset !== "ALL" ||
    searchQuery.trim() !== "" ||
    modeFilter !== "ALL" ||
    statusFilter !== "ALL" ||
    paymentFilter !== "ALL" ||
    sourceFilter !== "ALL";

  const presetItems: { id: PresetTab; label: string; count: number; alert?: boolean }[] = [
    { id: "ALL", label: "All Stays", count: presetCounts.all },
    { id: "UPCOMING", label: "Upcoming", count: presetCounts.upcoming },
    { id: "IN_HOUSE", label: "Today / In-House", count: presetCounts.inHouse },
    { id: "PENDING_CHECK", label: "Pending Verify", count: presetCounts.pendingCheck, alert: presetCounts.pendingCheck > 0 },
    { id: "BALANCE_DUE", label: "Balance Due", count: presetCounts.balanceDue },
    { id: "CANCELLED", label: "Cancelled", count: presetCounts.cancelled },
  ];

  return (
    <div className="space-y-4 anim-fade-in">
      {/* Quick Preset Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {presetItems.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setPreset(tab.id);
              setPage(1);
            }}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
              preset === tab.id
                ? "border-ember bg-ember text-primary-foreground shadow-xs"
                : "border-border bg-card text-muted-foreground hover:bg-sand/50 hover:text-foreground"
            )}
          >
            <span>{tab.label}</span>
            <span
              className={cn(
                "rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums",
                preset === tab.id
                  ? "bg-white/20 text-white"
                  : tab.alert
                  ? "bg-amber-500/20 text-amber-800 dark:text-amber-300"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* Search & Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0 w-full lg:w-auto">
          <div className="relative flex-1 min-w-[200px] w-full sm:max-w-xs">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search guest, code, phone, UTR, OTA ref..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              className="pl-9 h-9 text-xs w-full rounded-xl"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <select
            value={modeFilter}
            onChange={(e) => {
              setModeFilter(e.target.value as "ALL" | "VILLA" | "ROOM");
              setPage(1);
            }}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium shadow-2xs"
          >
            <option value="ALL">All Stay Modes</option>
            <option value="VILLA">Entire Villa</option>
            <option value="ROOM">Private Room</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "ALL" | "CONFIRMED" | "CANCELLED");
              setPage(1);
            }}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium shadow-2xs"
          >
            <option value="ALL">All Statuses</option>
            <option value="CONFIRMED">Confirmed Only</option>
            <option value="CANCELLED">Cancelled Only</option>
          </select>

          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value as "ALL" | "VERIFIED" | "PENDING");
              setPage(1);
            }}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium shadow-2xs"
          >
            <option value="ALL">All Payments</option>
            <option value="VERIFIED">Verified Only</option>
            <option value="PENDING">Pending Check</option>
          </select>

          <select
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-xl border border-input bg-background px-2.5 text-xs font-medium shadow-2xs"
          >
            <option value="ALL">All Sources</option>
            <option value="DIRECT">Direct Website</option>
            <option value="WALK_IN">Walk-In</option>
            <option value="PHONE">Phone</option>
            <option value="WHATSAPP">WhatsApp</option>
            <option value="AIRBNB">Airbnb</option>
            <option value="BOOKING_COM">Booking.com</option>
            <option value="AGODA">Agoda</option>
            <option value="MAKEMYTRIP">MakeMyTrip</option>
            <option value="VRBO">Vrbo</option>
            <option value="OFFLINE">Corporate / Agent</option>
            <option value="OTHER">Other</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="h-9 rounded-xl border border-border px-2.5 text-xs font-semibold text-muted-foreground hover:bg-sand hover:text-foreground transition"
            >
              Reset
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <button
            type="button"
            onClick={() => setTableDensity(tableDensity === "comfortable" ? "compact" : "comfortable")}
            className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-border bg-sand/40 px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-sand"
            title="Toggle row density"
          >
            <ListChecks className="h-3.5 w-3.5" />
            <span>{tableDensity === "comfortable" ? "Compact" : "Comfortable"}</span>
          </button>

          <button
            type="button"
            onClick={() => onExportCSV(filteredBookings)}
            disabled={filteredBookings.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-sand/60 px-3 py-1.5 text-xs font-bold text-foreground hover:bg-sand transition disabled:opacity-50 shadow-2xs"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV ({filteredBookings.length})
          </button>
        </div>
      </div>

      {/* Bulk Actions Floating Bar */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-bark p-3 text-cream shadow-md">
          <span className="text-xs font-semibold tabular-nums">
            {selectedIds.size} reservation{selectedIds.size > 1 ? "s" : ""} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={bulkVerifying}
              onClick={handleBulkVerify}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {bulkVerifying ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BadgeCheck className="h-3.5 w-3.5" />}
              Verify Selected
            </button>
            <button
              type="button"
              onClick={() => onExportCSV(bookings.filter((b) => selectedIds.has(b.id)))}
              className="inline-flex items-center gap-1 rounded-lg bg-cream/20 px-3 py-1 text-xs font-semibold text-cream hover:bg-cream/30"
            >
              <Download className="h-3.5 w-3.5" /> Export Selected
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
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
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sand/60 text-muted-foreground">
            <BookOpen className="h-7 w-7" />
          </span>
          <h3 className="mt-4 font-display text-lg font-bold text-foreground">
            No bookings match your filters
          </h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm">
            Try adjusting your search query, preset tab, or reset filter options.
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="nice-scroll hidden overflow-x-auto rounded-2xl border border-border md:block shadow-xs">
            <table className="w-full min-w-[980px] text-left text-sm">
              <thead className="sticky top-0 bg-sand/90 dark:bg-card text-[11px] uppercase tracking-wider text-muted-foreground z-10 border-b border-border">
                <tr>
                  <th className="px-3 py-3 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        paginatedBookings.length > 0 &&
                        paginatedBookings.every((b) => selectedIds.has(b.id))
                      }
                      onChange={(e) => {
                        const next = new Set(selectedIds);
                        if (e.target.checked) {
                          paginatedBookings.forEach((b) => next.add(b.id));
                        } else {
                          paginatedBookings.forEach((b) => next.delete(b.id));
                        }
                        setSelectedIds(next);
                      }}
                      className="rounded border-border text-ember focus:ring-ember"
                    />
                  </th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort("createdAt")} className="inline-flex items-center gap-1 hover:text-foreground">
                      Code &amp; Property <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Guest &amp; Contact</th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort("checkIn")} className="inline-flex items-center gap-1 hover:text-foreground">
                      Stay Dates <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Mode &amp; Room</th>
                  <th className="px-4 py-3">
                    <button type="button" onClick={() => toggleSort("totalAmount")} className="inline-flex items-center gap-1 hover:text-foreground">
                      Billing <ArrowUpDown className="h-3 w-3" />
                    </button>
                  </th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {paginatedBookings.map((b) => {
                  const isSelected = selectedIds.has(b.id);
                  const prop = resolveBookingProperty(b);
                  const cleanPhone = b.guestPhone.replace(/[^\d+]/g, "");
                  const hasValidEmail =
                    Boolean(b.guestEmail) &&
                    !b.guestEmail.endsWith("@direct.vccottages.com") &&
                    b.guestEmail !== "ota-sync@vccottages.com";

                  return (
                    <tr
                      key={b.id}
                      className={cn(
                        "hover:bg-sand/20 transition",
                        b.status === "CANCELLED" && "opacity-55 bg-muted/20",
                        isSelected && "bg-sand/30"
                      )}
                    >
                      <td className="px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={(e) => {
                            const next = new Set(selectedIds);
                            if (e.target.checked) next.add(b.id);
                            else next.delete(b.id);
                            setSelectedIds(next);
                          }}
                          className="rounded border-border text-ember focus:ring-ember"
                        />
                      </td>

                      <td className={cn("px-4", tableDensity === "compact" ? "py-2" : "py-3")}>
                        <button
                          type="button"
                          onClick={() => onSelectVoucher(b)}
                          className="font-mono text-xs font-bold text-ember hover:underline block"
                        >
                          {b.confirmationCode}
                        </button>
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          <span
                            className={cn(
                              "inline-block rounded px-1.5 py-0.5 text-[9px] font-bold border",
                              prop.isBlossom
                                ? "bg-rose-500/10 text-rose-700 border-rose-500/30 dark:text-rose-300"
                                : "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300"
                            )}
                          >
                            {prop.badge}
                          </span>
                          <PlatformBadge source={b.source} />
                        </div>
                      </td>

                      <td className={cn("px-4", tableDensity === "compact" ? "py-2" : "py-3")}>
                        <p className="font-semibold text-foreground text-xs">{b.guestName}</p>
                        <div className="flex items-center gap-2 mt-0.5 text-[11px] text-muted-foreground">
                          <span>{b.guestPhone}</span>
                          {cleanPhone.length >= 6 && (
                            <div className="flex items-center gap-1">
                              <a
                                href={`tel:${cleanPhone}`}
                                className="text-muted-foreground hover:text-foreground p-0.5"
                                title="Call guest"
                              >
                                <Phone className="h-3 w-3" />
                              </a>
                              <button
                                type="button"
                                onClick={() => onQuickWhatsApp(b)}
                                className="text-emerald-600 hover:text-emerald-700 p-0.5"
                                title="WhatsApp guest"
                              >
                                <MessageSquare className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      <td className={cn("px-4 tabular-nums", tableDensity === "compact" ? "py-2" : "py-3")}>
                        <p className="text-xs font-medium text-foreground">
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
                            b.mode === "ROOM"
                              ? "bg-gold/15 text-gold-deep dark:text-gold"
                              : "bg-pine-soft text-pine dark:text-emerald-300"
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

                      <td className={cn("px-4 tabular-nums", tableDensity === "compact" ? "py-2" : "py-3")}>
                        <p className="font-bold text-xs text-foreground">{formatINR(b.totalAmount)}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {b.amountDue > 0
                            ? `Paid ${formatINR(b.amountPaid)} · due ${formatINR(b.amountDue)}`
                            : "Paid in full"}
                        </p>
                        {b.upiRef && (
                          <p className="text-[9px] font-mono text-muted-foreground truncate max-w-[125px]">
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

                          {b.checkedInAt && !b.checkedOutAt && b.status === "CONFIRMED" && (
                            <span className="block text-[9px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                              Checked In
                            </span>
                          )}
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
                            type="button"
                            onClick={() => onSelectVoucher(b)}
                            className="rounded-lg border border-border bg-card px-2 py-1 text-xs font-semibold text-foreground hover:bg-sand transition"
                            title="View voucher"
                          >
                            Voucher
                          </button>

                          <button
                            type="button"
                            onClick={() => onEditBooking(b)}
                            className="rounded-lg border border-border bg-card p-1.5 text-muted-foreground hover:text-foreground hover:bg-sand transition"
                            title="Edit reservation or collect balance"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>

                          {(() => {
                            const ext = isOtaBooking(b) ? getOtaExtranet(b.source) : null;
                            if (!ext) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  const ref = b.externalBookingId || b.guestName;
                                  if (ref) navigator.clipboard?.writeText(ref).catch(() => {});
                                  openExtranetPortal(ext.reservationsUrl, "window");
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-[11px] font-semibold text-foreground hover:bg-sand transition"
                                title={`Open in ${ext.portalName} (copies ref)`}
                              >
                                <ExternalLink className="h-3 w-3 text-ember" />
                                <span className="hidden xl:inline">{ext.shortName}</span>
                              </button>
                            );
                          })()}

                          {b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED" && (
                            <button
                              type="button"
                              onClick={() => onVerifyPayment(b.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-bold text-white hover:bg-emerald-700 transition"
                              title="Verify payment"
                            >
                              <BadgeCheck className="h-3 w-3" /> Verify
                            </button>
                          )}

                          {b.status === "CONFIRMED" && b.checkOut <= todayISO && hasValidEmail && !b.reviewEmailSentAt && (
                            <button
                              type="button"
                              onClick={() => onSendReviewEmail(b)}
                              className="rounded-lg border border-gold/40 bg-gold/10 p-1.5 text-gold hover:bg-gold/20 transition"
                              title="Send departure thank-you & Google review invite"
                            >
                              <Star className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {b.status === "CONFIRMED" ? (
                            <button
                              type="button"
                              onClick={() => onCancelBooking(b)}
                              className="rounded-lg border border-destructive/30 px-2 py-1 text-xs font-medium text-destructive hover:bg-destructive/10 transition"
                            >
                              Cancel
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onReinstateBooking(b.id)}
                              className="rounded-lg border border-pine/40 px-2 py-1 text-xs font-medium text-pine hover:bg-pine-soft transition"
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
          <div className="space-y-3 md:hidden">
            {paginatedBookings.map((b) => {
              const prop = resolveBookingProperty(b);
              const isSelected = selectedIds.has(b.id);
              const cleanPhone = b.guestPhone.replace(/[^\d+]/g, "");

              return (
                <div
                  key={b.id}
                  className={cn(
                    "rounded-2xl border border-border bg-card p-4 transition shadow-2xs space-y-2.5",
                    b.status === "CANCELLED" && "opacity-55 bg-muted/20",
                    isSelected && "ring-1 ring-ember"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={(e) => {
                          const next = new Set(selectedIds);
                          if (e.target.checked) next.add(b.id);
                          else next.delete(b.id);
                          setSelectedIds(next);
                        }}
                        className="rounded border-border text-ember focus:ring-ember"
                      />
                      <button
                        type="button"
                        onClick={() => onSelectVoucher(b)}
                        className="font-mono text-xs font-bold text-ember underline"
                      >
                        {b.confirmationCode}
                      </button>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold border",
                          prop.isBlossom
                            ? "bg-rose-500/10 text-rose-700 border-rose-500/30 dark:text-rose-300"
                            : "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300"
                        )}
                      >
                        {prop.badge}
                      </span>
                      <PlatformBadge source={b.source} />
                    </div>
                    <span className="text-xs font-bold text-foreground tabular-nums">
                      {formatINR(b.totalAmount)}
                    </span>
                  </div>

                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-foreground text-sm">{b.guestName}</p>
                      <p className="text-xs text-muted-foreground">{b.guestPhone}</p>
                    </div>
                    {cleanPhone.length >= 6 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onQuickWhatsApp(b)}
                          className="rounded-lg p-1.5 text-emerald-600 bg-emerald-500/10"
                          title="WhatsApp"
                        >
                          <MessageSquare className="h-4 w-4" />
                        </button>
                        <a
                          href={`tel:${cleanPhone}`}
                          className="rounded-lg p-1.5 text-muted-foreground bg-sand/60"
                          title="Call"
                        >
                          <Phone className="h-4 w-4" />
                        </a>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                    <span className="text-muted-foreground">
                      {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)} · {b.nights}N · {b.guests} pax
                    </span>
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                        b.paymentStatus === "VERIFIED"
                          ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300"
                          : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                      )}
                    >
                      {b.paymentStatus === "VERIFIED" ? "Verified" : "Pending"}
                      {b.amountDue > 0 ? ` · Due ${formatINR(b.amountDue)}` : ""}
                    </span>
                  </div>

                  {b.upiRef && (
                    <p className="text-[10px] font-mono text-muted-foreground">UTR: {b.upiRef}</p>
                  )}

                  <div className="flex items-center justify-between gap-2 border-t border-border pt-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectVoucher(b)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-foreground hover:underline"
                      >
                        <EyeIcon className="h-3.5 w-3.5" /> Voucher
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditBooking(b)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      {(() => {
                        const ext = isOtaBooking(b) ? getOtaExtranet(b.source) : null;
                        if (!ext) return null;
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              const ref = b.externalBookingId || b.guestName;
                              if (ref) navigator.clipboard?.writeText(ref).catch(() => {});
                              openExtranetPortal(ext.reservationsUrl, "window");
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-ember hover:underline"
                          >
                            <ExternalLink className="h-3.5 w-3.5" /> {ext.shortName}
                          </button>
                        );
                      })()}
                    </div>

                    <div className="flex items-center gap-1.5">
                      {b.status === "CONFIRMED" && b.paymentStatus !== "VERIFIED" && (
                        <button
                          type="button"
                          onClick={() => onVerifyPayment(b.id)}
                          className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white"
                        >
                          Verify
                        </button>
                      )}
                      {b.status === "CONFIRMED" ? (
                        <button
                          type="button"
                          onClick={() => onCancelBooking(b)}
                          className="rounded-lg border border-destructive/30 px-2.5 py-1 text-xs font-medium text-destructive"
                        >
                          Cancel
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onReinstateBooking(b.id)}
                          className="rounded-lg border border-pine/40 px-2.5 py-1 text-xs font-medium text-pine"
                        >
                          Reinstate
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Footer */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2 tabular-nums">
              <span>
                Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filteredBookings.length)} of{" "}
                <strong className="text-foreground">{filteredBookings.length}</strong>
              </span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="h-7 rounded-lg border border-border bg-background px-2 text-xs text-foreground"
              >
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
                <option value={100}>100 / page</option>
              </select>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1.5 tabular-nums">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background text-foreground disabled:opacity-40 hover:bg-sand"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-semibold text-foreground">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-border bg-background text-foreground disabled:opacity-40 hover:bg-sand"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
