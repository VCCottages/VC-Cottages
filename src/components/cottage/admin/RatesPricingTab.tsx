"use client";

import { useState, useEffect, useMemo } from "react";
import {
  CalendarRange,
  IndianRupee,
  Plus,
  Trash2,
  Check,
  Clock,
  Sparkles,
  TrendingUp,
  Edit3,
  AlertTriangle,
  Percent,
} from "lucide-react";
import {
  formatINR,
  getProperty,
  todayIST,
  addDays,
  normalizeRoomSelections,
  totalSelectedRooms,
  type RoomSelectionItem,
} from "@/lib/cottage";
import { useStore, PropertyId } from "@/lib/store";
import {
  DEFAULT_PRICING,
  PropertyPricingData,
  SeasonalRuleData,
  calculateDynamicQuote,
} from "@/lib/pricingEngine";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface RatesPricingTabProps {
  hostHeaders: () => HeadersInit;
  globalProperty?: "ALL" | PropertyId;
  onRefreshNeeded?: () => void;
}

type RuleFormState = {
  id?: string;
  name: string;
  propertyId: string;
  startDate: string;
  endDate: string;
  ruleType: "PERCENTAGE" | "FIXED";
  percentageChange: number;
  villaNightOverride: string;
  roomRatesOverride: Record<string, string>;
  minNights: string;
  weekendsOnly: boolean;
  notes: string;
};

function emptyRuleForm(): RuleFormState {
  return {
    name: "",
    propertyId: "all",
    startDate: "",
    endDate: "",
    ruleType: "PERCENTAGE",
    percentageChange: 25,
    villaNightOverride: "",
    roomRatesOverride: {},
    minNights: "",
    weekendsOnly: false,
    notes: "",
  };
}

export default function RatesPricingTab({
  hostHeaders,
  globalProperty = "ALL",
  onRefreshNeeded,
}: RatesPricingTabProps) {
  const { toast } = useToast();
  const [activeProperty, setActiveProperty] = useState<PropertyId>(
    globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty
  );
  const [loading, setLoading] = useState(true);
  const [savingBase, setSavingBase] = useState(false);

  const [pricing, setPricing] = useState<Record<PropertyId, PropertyPricingData>>(DEFAULT_PRICING);
  const [savedSnapshot, setSavedSnapshot] = useState<Record<PropertyId, PropertyPricingData>>(DEFAULT_PRICING);
  const [rules, setRules] = useState<SeasonalRuleData[]>([]);

  // Rule Create / Edit Modal
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [savingRule, setSavingRule] = useState(false);
  const [ruleForm, setRuleForm] = useState<RuleFormState>(emptyRuleForm);
  const [deleteRuleTarget, setDeleteRuleTarget] = useState<SeasonalRuleData | null>(null);

  // Test Calculator State
  const todayStr = useMemo(() => todayIST(), []);
  const [testMode, setTestMode] = useState<"villa" | "room">("villa");
  const [testRoomSelections, setTestRoomSelections] = useState<RoomSelectionItem[]>([
    { roomTypeId: "gf-bedroom", quantity: 1 },
  ]);
  const [testGuests, setTestGuests] = useState<number>(10);
  const [testCheckIn, setTestCheckIn] = useState<string>(() => addDays(todayIST(), 1));
  const [testCheckOut, setTestCheckOut] = useState<string>(() => addDays(todayIST(), 3));

  useEffect(() => {
    if (globalProperty !== "ALL") {
      setActiveProperty(globalProperty);
    }
  }, [globalProperty]);

  const loadPricingData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pricing", { headers: hostHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.pricing) {
          setPricing(data.pricing);
          setSavedSnapshot(JSON.parse(JSON.stringify(data.pricing)));
        }
        if (data.rules) setRules(data.rules);
      } else {
        toast({
          title: "Could not load rates",
          description: "Using baseline defaults for now.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Connection error",
        description: "Failed to connect to pricing API.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPricingData();
  }, []);

  const curConfig = pricing[activeProperty] || DEFAULT_PRICING[activeProperty];
  const propertyMeta = useMemo(() => getProperty(activeProperty), [activeProperty]);
  const isDirty = useMemo(
    () => JSON.stringify(pricing[activeProperty]) !== JSON.stringify(savedSnapshot[activeProperty]),
    [pricing, savedSnapshot, activeProperty]
  );

  useEffect(() => {
    const firstRoom = propertyMeta.roomTypes[0]?.id ?? "";
    const normalized = normalizeRoomSelections(testRoomSelections, activeProperty);
    if (normalized.length === 0 && firstRoom) {
      setTestRoomSelections([{ roomTypeId: firstRoom, quantity: 1 }]);
    }
    const rCount = Math.max(1, totalSelectedRooms(normalized));
    setTestGuests(testMode === "villa" ? curConfig.villaIncludedGuests : 2 * rCount);
  }, [activeProperty, propertyMeta.roomTypes, testMode, curConfig.villaIncludedGuests]);

  const handleSaveBaseRates = async () => {
    setSavingBase(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: hostHeaders(),
        body: JSON.stringify(curConfig),
      });
      if (res.ok) {
        setSavedSnapshot((prev) => ({
          ...prev,
          [activeProperty]: JSON.parse(JSON.stringify(curConfig)),
        }));
        toast({
          title: "Rates saved",
          description: `Updated rates & rules for ${propertyMeta.shortName}.`,
        });
        useStore.getState().fetchPricing();
        onRefreshNeeded?.();
      } else {
        const err = await res.json().catch(() => ({}));
        toast({
          title: "Save failed",
          description: err.error || "Failed to update base rates.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error saving rates",
        description: "Network error occurred.",
        variant: "destructive",
      });
    } finally {
      setSavingBase(false);
    }
  };

  const openAddRule = () => {
    setRuleForm({
      ...emptyRuleForm(),
      propertyId: globalProperty === "ALL" ? "all" : globalProperty,
    });
    setShowRuleModal(true);
  };

  const openEditRule = (rule: SeasonalRuleData) => {
    const roomStrMap: Record<string, string> = {};
    if (rule.roomRatesOverride) {
      for (const [k, v] of Object.entries(rule.roomRatesOverride)) {
        roomStrMap[k] = String(v);
      }
    }
    setRuleForm({
      id: rule.id,
      name: rule.name,
      propertyId: rule.propertyId,
      startDate: rule.startDate,
      endDate: rule.endDate,
      ruleType: rule.ruleType,
      percentageChange: rule.percentageChange,
      villaNightOverride: rule.villaNightOverride ? String(rule.villaNightOverride) : "",
      roomRatesOverride: roomStrMap,
      minNights: rule.minNights ? String(rule.minNights) : "",
      weekendsOnly: rule.weekendsOnly,
      notes: rule.notes || "",
    });
    setShowRuleModal(true);
  };

  const handleSaveRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ruleForm.startDate > ruleForm.endDate) {
      toast({ title: "End date must be on or after start date", variant: "destructive" });
      return;
    }

    setSavingRule(true);
    try {
      const roomRatesOverrideClean: Record<string, number> = {};
      for (const [rtId, val] of Object.entries(ruleForm.roomRatesOverride)) {
        const num = Number(val);
        if (Number.isFinite(num) && num > 0) {
          roomRatesOverrideClean[rtId] = Math.round(num);
        }
      }

      const payload = {
        name: ruleForm.name.trim(),
        propertyId: ruleForm.propertyId,
        startDate: ruleForm.startDate,
        endDate: ruleForm.endDate,
        ruleType: ruleForm.ruleType,
        percentageChange:
          ruleForm.ruleType === "FIXED" ? 0 : Number(ruleForm.percentageChange) || 0,
        villaNightOverride:
          ruleForm.ruleType === "FIXED" && ruleForm.villaNightOverride
            ? Number(ruleForm.villaNightOverride)
            : null,
        roomRatesOverride:
          ruleForm.ruleType === "FIXED" && Object.keys(roomRatesOverrideClean).length > 0
            ? roomRatesOverrideClean
            : null,
        minNights: ruleForm.minNights ? Number(ruleForm.minNights) : null,
        weekendsOnly: ruleForm.weekendsOnly,
        color: "amber",
        notes: ruleForm.notes.trim(),
      };

      const isEditing = Boolean(ruleForm.id);
      const url = isEditing
        ? `/api/admin/pricing/rules/${ruleForm.id}`
        : "/api/admin/pricing/rules";
      const res = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
        headers: hostHeaders(),
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        if (isEditing) {
          setRules((prev) => prev.map((r) => (r.id === data.rule.id ? data.rule : r)));
        } else {
          setRules((prev) => [...prev, data.rule]);
        }
        setShowRuleModal(false);
        toast({
          title: isEditing ? "Seasonal rule updated" : "Season / Period added",
          description: `"${data.rule.name}" is saved.`,
        });
        useStore.getState().fetchPricing();
        onRefreshNeeded?.();
      } else {
        const err = await res.json().catch(() => ({}));
        toast({
          title: "Could not save rule",
          description: err.error || "Please check the fields.",
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Network error", variant: "destructive" });
    } finally {
      setSavingRule(false);
    }
  };

  const handleToggleRule = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/pricing/rules/${id}`, {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      if (res.ok) {
        setRules((prev) =>
          prev.map((r) => (r.id === id ? { ...r, isActive: !currentStatus } : r))
        );
        toast({ title: !currentStatus ? "Season activated" : "Season paused" });
        useStore.getState().fetchPricing();
        onRefreshNeeded?.();
      }
    } catch {
      toast({ title: "Failed to toggle rule", variant: "destructive" });
    }
  };

  const confirmDeleteRule = async () => {
    if (!deleteRuleTarget) return;
    try {
      const res = await fetch(`/api/admin/pricing/rules/${deleteRuleTarget.id}`, {
        method: "DELETE",
        headers: hostHeaders(),
      });
      if (res.ok) {
        setRules((prev) => prev.filter((r) => r.id !== deleteRuleTarget.id));
        toast({ title: "Season rule removed" });
        useStore.getState().fetchPricing();
        onRefreshNeeded?.();
      }
    } catch {
      toast({ title: "Failed to delete rule", variant: "destructive" });
    } finally {
      setDeleteRuleTarget(null);
    }
  };

  // Filtered rules based on globalProperty / activeProperty
  const visibleRules = useMemo(() => {
    if (globalProperty === "ALL") return rules;
    return rules.filter((r) => r.propertyId === "all" || r.propertyId === globalProperty);
  }, [rules, globalProperty]);

  const testRoomCount = useMemo(
    () => (testMode === "room" ? Math.max(1, totalSelectedRooms(testRoomSelections)) : propertyMeta.bedrooms),
    [testMode, testRoomSelections, propertyMeta.bedrooms]
  );

  const testQuote = useMemo(() => {
    if (!testCheckIn || !testCheckOut || testCheckIn >= testCheckOut) return null;
    return calculateDynamicQuote(
      testCheckIn,
      testCheckOut,
      testGuests,
      testMode,
      testRoomSelections[0]?.roomTypeId,
      activeProperty,
      curConfig,
      rules,
      testMode === "room" ? testRoomSelections : undefined
    );
  }, [testCheckIn, testCheckOut, testGuests, testMode, testRoomSelections, activeProperty, curConfig, rules]);

  // Room types shown in Fixed Rule modal based on selected scope
  const modalRoomTypes = useMemo(() => {
    if (ruleForm.propertyId === "vc-royal-blossom") {
      return getProperty("vc-royal-blossom").roomTypes;
    }
    if (ruleForm.propertyId === "ooty-royal-misty") {
      return getProperty("ooty-royal-misty").roomTypes;
    }
    return [
      ...getProperty("ooty-royal-misty").roomTypes,
      ...getProperty("vc-royal-blossom").roomTypes,
    ];
  }, [ruleForm.propertyId]);

  return (
    <div className="space-y-6">
      {/* Header & Property Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl font-bold text-foreground">
              Rates &amp; Dynamic Pricing
            </h2>
            <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-bold text-gold-deep dark:text-gold border border-gold/30">
              Live Engine
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Manage weekday tariffs, deposit percentage, weekend surcharges, and seasonal overrides.
          </p>
        </div>

        <div className="flex items-center gap-1.5 rounded-xl bg-muted/60 p-1 border border-border self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveProperty("ooty-royal-misty")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
              activeProperty === "ooty-royal-misty"
                ? "bg-card text-foreground shadow-xs font-bold border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Royal Misty (5-BHK)
          </button>
          <button
            type="button"
            onClick={() => setActiveProperty("vc-royal-blossom")}
            className={cn(
              "rounded-lg px-3 py-1.5 text-xs font-semibold transition",
              activeProperty === "vc-royal-blossom"
                ? "bg-card text-foreground shadow-xs font-bold border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Royal Blossom (4-BHK)
          </button>
        </div>
      </div>

      {isDirty && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs">
          <span className="flex items-center gap-2 font-semibold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            You have unsaved tariff changes for {propertyMeta.shortName}.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPricing((prev) => ({
                  ...prev,
                  [activeProperty]: JSON.parse(JSON.stringify(savedSnapshot[activeProperty])),
                }))
              }
              className="rounded-lg border border-border bg-background px-3 py-1.5 font-semibold text-foreground hover:bg-sand"
            >
              Discard
            </button>
            <button
              type="button"
              onClick={handleSaveBaseRates}
              disabled={savingBase}
              className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-bold text-white hover:bg-emerald-500"
            >
              Save Now
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
          <Clock className="h-4 w-4 animate-spin text-gold mr-2" /> Loading current rates &amp; rules...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left 2 Columns */}
          <div className="lg:col-span-2 space-y-6">
            {/* 1. Base Rates Card */}
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-gold border border-gold/30">
                    <IndianRupee className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm sm:text-base">
                      Base Stay Rates ({propertyMeta.shortName})
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Standard nightly rates applied on regular weekdays.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSaveBaseRates}
                  disabled={savingBase}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-50 transition"
                >
                  {savingBase ? <Clock className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                  <span>Save Rates</span>
                </button>
              </div>

              {/* Entire Villa Rate */}
              <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm text-foreground">Entire Villa Night Rate (₹)</span>
                    <p className="text-xs text-muted-foreground">
                      Includes complimentary breakfast from {curConfig.villaIncludedGuests} adults
                    </p>
                  </div>
                  <div className="relative w-full sm:w-44">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-semibold">
                      ₹
                    </span>
                    <input
                      type="number"
                      step={500}
                      min={3000}
                      value={curConfig.villaNight}
                      onChange={(e) =>
                        setPricing((prev) => ({
                          ...prev,
                          [activeProperty]: {
                            ...prev[activeProperty],
                            villaNight: Number(e.target.value) || 0,
                          },
                        }))
                      }
                      className="w-full rounded-xl border border-border bg-card pl-8 pr-3 py-2 text-sm font-bold text-foreground tabular-nums focus:border-gold focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs border-t border-gold/20 text-muted-foreground">
                  <div>
                    <label className="block mb-1">Included Adults</label>
                    <input
                      type="number"
                      min={1}
                      max={25}
                      value={curConfig.villaIncludedGuests}
                      onChange={(e) =>
                        setPricing((prev) => ({
                          ...prev,
                          [activeProperty]: {
                            ...prev[activeProperty],
                            villaIncludedGuests: Number(e.target.value) || 1,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-foreground tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block mb-1">Max Adults</label>
                    <input
                      type="number"
                      min={curConfig.villaIncludedGuests}
                      max={30}
                      value={curConfig.villaMaxGuests}
                      onChange={(e) =>
                        setPricing((prev) => ({
                          ...prev,
                          [activeProperty]: {
                            ...prev[activeProperty],
                            villaMaxGuests: Number(e.target.value) || curConfig.villaIncludedGuests,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-foreground tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block mb-1">Extra Adult (₹/N)</label>
                    <input
                      type="number"
                      step={100}
                      min={0}
                      value={curConfig.extraGuestFee}
                      onChange={(e) =>
                        setPricing((prev) => ({
                          ...prev,
                          [activeProperty]: {
                            ...prev[activeProperty],
                            extraGuestFee: Number(e.target.value) || 0,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-foreground tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block mb-1 flex items-center gap-1">
                      Advance Deposit <Percent className="h-3 w-3" />
                    </label>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      step={5}
                      value={curConfig.advancePercent}
                      onChange={(e) =>
                        setPricing((prev) => ({
                          ...prev,
                          [activeProperty]: {
                            ...prev[activeProperty],
                            advancePercent: Math.min(100, Math.max(10, Number(e.target.value) || 25)),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 font-semibold text-foreground tabular-nums"
                    />
                  </div>
                </div>
              </div>

              {/* Individual Bedroom Rates */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Individual Bedroom Rates
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {propertyMeta.roomTypes.map((rt) => {
                    const rate = curConfig.roomRates[rt.id] ?? rt.rate;
                    return (
                      <div
                        key={rt.id}
                        className="flex flex-col justify-between rounded-xl border border-border bg-muted/30 p-3.5 space-y-2"
                      >
                        <div>
                          <span className="text-xs font-semibold text-foreground leading-tight block">
                            {rt.label}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            {rt.count} unit{rt.count > 1 ? "s" : ""}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-muted-foreground">Night Rate:</span>
                          <div className="relative w-28">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                              ₹
                            </span>
                            <input
                              type="number"
                              step={100}
                              min={1000}
                              value={rate}
                              onChange={(e) => {
                                const newRates = {
                                  ...curConfig.roomRates,
                                  [rt.id]: Number(e.target.value) || 0,
                                };
                                setPricing((prev) => ({
                                  ...prev,
                                  [activeProperty]: {
                                    ...prev[activeProperty],
                                    roomRates: newRates,
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-border bg-card pl-6 pr-2 py-1 text-xs font-bold text-foreground tabular-nums text-right focus:border-gold focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-xs pt-1 text-muted-foreground">
                  <span>Extra Mattress Charge (Room bookings):</span>
                  <div className="relative w-28">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted-foreground">
                      ₹
                    </span>
                    <input
                      type="number"
                      step={50}
                      min={0}
                      value={curConfig.extraMattressFee}
                      onChange={(e) =>
                        setPricing((prev) => ({
                          ...prev,
                          [activeProperty]: {
                            ...prev[activeProperty],
                            extraMattressFee: Number(e.target.value) || 0,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-border bg-card pl-6 pr-2 py-1 text-xs font-bold text-foreground tabular-nums text-right focus:border-gold focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* 2. Weekend Pricing Engine */}
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 text-purple-500 border border-purple-500/30">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm sm:text-base">
                      Weekend Surcharge Engine
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Automatically adjust prices for weekend nights (remember to click Save Rates above).
                    </p>
                  </div>
                </div>

                <Switch
                  checked={curConfig.weekendPricingActive}
                  onCheckedChange={(checked) =>
                    setPricing((prev) => ({
                      ...prev,
                      [activeProperty]: {
                        ...prev[activeProperty],
                        weekendPricingActive: checked,
                      },
                    }))
                  }
                />
              </div>

              {curConfig.weekendPricingActive ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-xl border border-purple-500/20 bg-purple-500/5 p-4 text-xs">
                  <div>
                    <label className="font-semibold text-foreground block mb-1">
                      Weekend Days Applied:
                    </label>
                    <select
                      value={curConfig.weekendDays}
                      onChange={(e) =>
                        setPricing((prev) => ({
                          ...prev,
                          [activeProperty]: {
                            ...prev[activeProperty],
                            weekendDays: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground"
                    >
                      <option value="FRI,SAT">Friday &amp; Saturday Nights (Standard)</option>
                      <option value="SAT,SUN">Saturday &amp; Sunday Nights</option>
                      <option value="FRI,SAT,SUN">Friday, Saturday &amp; Sunday Nights</option>
                    </select>
                  </div>

                  <div>
                    <label className="font-semibold text-foreground block mb-1">
                      Weekend Increase:
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        value={curConfig.weekendType}
                        onChange={(e) =>
                          setPricing((prev) => ({
                            ...prev,
                            [activeProperty]: {
                              ...prev[activeProperty],
                              weekendType: e.target.value as "PERCENTAGE" | "FIXED_SURCHARGE",
                            },
                          }))
                        }
                        className="rounded-lg border border-border bg-card px-2 py-1.5 text-xs font-semibold text-foreground"
                      >
                        <option value="PERCENTAGE">Percentage (%)</option>
                        <option value="FIXED_SURCHARGE">Fixed Surcharge (₹)</option>
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={curConfig.weekendValue}
                        onChange={(e) =>
                          setPricing((prev) => ({
                            ...prev,
                            [activeProperty]: {
                              ...prev[activeProperty],
                              weekendValue: Number(e.target.value) || 0,
                            },
                          }))
                        }
                        className="w-20 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground tabular-nums text-right"
                      />
                      <span className="font-bold text-muted-foreground">
                        {curConfig.weekendType === "PERCENTAGE" ? "%" : "₹"}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-xl">
                  Weekend rates are turned off. Standard weekday rates apply all 7 days.
                </p>
              )}
            </div>

            {/* 3. Seasonal & Peak Periods */}
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500 border border-amber-500/30">
                    <CalendarRange className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm sm:text-base">
                      Seasonal &amp; Peak Periods ({visibleRules.length})
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Configure peak summer/holiday multipliers or fixed overrides with optional min-stay rules.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openAddRule}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-bold shadow-sm transition"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Season / Peak</span>
                </button>
              </div>

              {visibleRules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground space-y-2">
                  <CalendarRange className="h-8 w-8 mx-auto text-muted-foreground/50" />
                  <p className="font-medium text-foreground">No seasonal rules defined</p>
                  <p>Click &ldquo;Add Season / Peak&rdquo; above to create date-based pricing overrides.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleRules.map((rule) => {
                    const isCurrent = rule.startDate <= todayStr && rule.endDate >= todayStr;
                    const isUpcoming = rule.startDate > todayStr;

                    return (
                      <div
                        key={rule.id}
                        className={cn(
                          "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border p-4 transition-all",
                          rule.isActive
                            ? isCurrent
                              ? "border-amber-500/40 bg-amber-500/5 shadow-xs"
                              : "border-border bg-card"
                            : "border-border/50 bg-muted/20 opacity-60"
                        )}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-foreground">{rule.name}</span>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                                !rule.isActive
                                  ? "bg-muted text-muted-foreground"
                                  : isCurrent
                                    ? "bg-amber-500/20 text-amber-600 dark:text-amber-400"
                                    : isUpcoming
                                      ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300"
                                      : "bg-muted text-muted-foreground"
                              )}
                            >
                              {!rule.isActive ? "Paused" : isCurrent ? "Active Today" : isUpcoming ? "Upcoming" : "Past"}
                            </span>
                            <span className="rounded-full bg-sand/60 px-2 py-0.5 text-[10px] font-medium text-foreground">
                              {rule.propertyId === "all"
                                ? "All Properties"
                                : rule.propertyId === "vc-royal-blossom"
                                  ? "Royal Blossom"
                                  : "Royal Misty"}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground tabular-nums">
                            <span>
                              {rule.startDate} → {rule.endDate}
                            </span>
                            <span className="font-semibold text-foreground">
                              {rule.ruleType === "PERCENTAGE"
                                ? `${rule.percentageChange >= 0 ? "+" : ""}${rule.percentageChange}%`
                                : `Fixed Villa: ₹${(rule.villaNightOverride ?? 0).toLocaleString("en-IN")}`}
                            </span>
                            {rule.minNights && (
                              <span className="text-amber-600 dark:text-amber-400">Min {rule.minNights}N</span>
                            )}
                            {rule.weekendsOnly && (
                              <span className="text-purple-500">Weekends only</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => openEditRule(rule)}
                            className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-sand transition inline-flex items-center gap-1"
                          >
                            <Edit3 className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleRule(rule.id, rule.isActive)}
                            className={cn(
                              "rounded-lg px-2.5 py-1 text-xs font-semibold border transition",
                              rule.isActive
                                ? "border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10"
                                : "border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                            )}
                          >
                            {rule.isActive ? "Pause" : "Enable"}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteRuleTarget(rule)}
                            className="rounded-lg p-1.5 text-muted-foreground hover:text-rose-500 hover:bg-rose-500/10 transition"
                            title="Delete Rule"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Live Rate Tester */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-border/60 pb-3">
                <Sparkles className="h-4 w-4 text-gold" />
                <h3 className="font-semibold text-foreground text-sm">
                  Live Rate Simulator ({propertyMeta.shortName})
                </h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Preview exact dynamic quotes combining base rates, weekend rules, seasonal overrides, and extra guest fees.
              </p>

              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTestMode("villa")}
                    className={cn(
                      "rounded-lg py-1.5 font-bold border transition",
                      testMode === "villa"
                        ? "bg-gold text-bark border-gold"
                        : "border-border text-muted-foreground hover:bg-muted"
                    )}
                  >
                    Entire Villa
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestMode("room")}
                    className={cn(
                      "rounded-lg py-1.5 font-bold border transition",
                      testMode === "room"
                        ? "bg-gold text-bark border-gold"
                        : "border-border text-muted-foreground hover:bg-muted"
                    )}
                  >
                    Private Rooms
                  </button>
                </div>

                {testMode === "room" && (
                  <div className="space-y-1.5">
                    <label className="font-semibold text-foreground block">
                      Rooms Selected ({testRoomCount}):
                    </label>
                    {propertyMeta.roomTypes.map((rt) => {
                      const qty = testRoomSelections.find((s) => s.roomTypeId === rt.id)?.quantity ?? 0;
                      const adjustTestQty = (delta: number) => {
                        const map = new Map(testRoomSelections.map((s) => [s.roomTypeId, s.quantity]));
                        const nextQty = Math.max(0, Math.min(rt.count, qty + delta));
                        if (nextQty === 0) map.delete(rt.id);
                        else map.set(rt.id, nextQty);
                        const nextSels = normalizeRoomSelections(
                          Array.from(map.entries()).map(([id, quantity]) => ({ roomTypeId: id, quantity })),
                          activeProperty
                        );
                        if (totalSelectedRooms(nextSels) < 1) return;
                        setTestRoomSelections(nextSels);
                        const maxG = curConfig.roomMaxGuests * totalSelectedRooms(nextSels);
                        if (testGuests > maxG) setTestGuests(maxG);
                      };
                      return (
                        <div
                          key={rt.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-1.5"
                        >
                          <span className="truncate text-[11px] font-medium text-foreground">{rt.label}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => adjustTestQty(-1)}
                              disabled={qty <= 0 || testRoomCount <= 1}
                              className="h-5 w-5 rounded border border-border font-bold hover:bg-muted disabled:opacity-30"
                            >
                              −
                            </button>
                            <span className="w-4 text-center font-bold tabular-nums">{qty}</span>
                            <button
                              type="button"
                              onClick={() => adjustTestQty(1)}
                              disabled={qty >= rt.count}
                              className="h-5 w-5 rounded border border-border font-bold hover:bg-muted disabled:opacity-30"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="font-semibold text-foreground block mb-1">Check-in</label>
                    <input
                      type="date"
                      value={testCheckIn}
                      onChange={(e) => setTestCheckIn(e.target.value)}
                      className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-foreground block mb-1">Check-out</label>
                    <input
                      type="date"
                      value={testCheckOut}
                      onChange={(e) => setTestCheckOut(e.target.value)}
                      className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-foreground block mb-1">Adults</label>
                    <input
                      type="number"
                      min={1}
                      max={testMode === "villa" ? curConfig.villaMaxGuests : curConfig.roomMaxGuests * testRoomCount}
                      value={testGuests}
                      onChange={(e) => setTestGuests(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground tabular-nums"
                    />
                  </div>
                </div>

                {testQuote ? (
                  <div className="mt-4 rounded-xl border border-gold/30 bg-gold/5 p-4 space-y-3 tabular-nums">
                    <div className="flex items-center justify-between border-b border-gold/20 pb-2">
                      <span className="font-bold text-foreground">
                        {testQuote.nights} Night{testQuote.nights > 1 ? "s" : ""} Total
                      </span>
                      <span className="font-display text-base font-bold text-foreground">
                        {formatINR(testQuote.totalAmount)}
                      </span>
                    </div>

                    <div className="text-[11px] space-y-1 text-muted-foreground">
                      <div className="flex justify-between">
                        <span>Average Nightly:</span>
                        <span className="font-semibold text-foreground">{formatINR(testQuote.nightRate)}</span>
                      </div>
                      {testQuote.extraGuestFee > 0 && (
                        <div className="flex justify-between">
                          <span>Extra Adult / Mattress Fee:</span>
                          <span className="font-semibold text-foreground">{formatINR(testQuote.extraGuestFee)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span>Advance Required ({curConfig.advancePercent}%):</span>
                        <span className="font-semibold text-foreground">{formatINR(testQuote.advanceAmount)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Balance at Check-in:</span>
                        <span className="font-semibold text-foreground">{formatINR(testQuote.dueAtStay)}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-gold/20 space-y-1">
                      <span className="font-bold text-[11px] text-foreground block mb-1">
                        Night-by-Night Breakdown:
                      </span>
                      {testQuote.nightlyBreakdown.map((n) => (
                        <div
                          key={n.date}
                          className="flex items-center justify-between text-[10px] rounded px-1.5 py-0.5 bg-card/60"
                        >
                          <span className="font-mono">
                            {n.date} ({n.dayName})
                          </span>
                          <span className="flex items-center gap-1">
                            {n.ruleName && (
                              <span className="rounded bg-amber-500/20 px-1 text-amber-600 dark:text-amber-400 font-bold">
                                {n.adjustmentText}
                              </span>
                            )}
                            <strong className="text-foreground">{formatINR(n.finalRate)}</strong>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-4">
                    Invalid date range, guest count, or minimum stay rule.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Seasonal Rule Radix Dialog */}
      <Dialog open={showRuleModal} onOpenChange={setShowRuleModal}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto sm:rounded-2xl border-border bg-card shadow-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-foreground">
              {ruleForm.id ? "Edit Seasonal Rule" : "Add Seasonal / Peak Pricing Period"}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Set date-based percentage adjustments or fixed nightly overrides.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveRule} className="space-y-4 text-xs py-2">
            <div>
              <label className="font-bold text-foreground block mb-1">Period Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Christmas & New Year Peak, Summer Rush"
                value={ruleForm.name}
                onChange={(e) => setRuleForm({ ...ruleForm, name: e.target.value })}
                className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-foreground block mb-1">Start Date *</label>
                <input
                  type="date"
                  required
                  value={ruleForm.startDate}
                  onChange={(e) => setRuleForm({ ...ruleForm, startDate: e.target.value })}
                  className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground"
                />
              </div>
              <div>
                <label className="font-bold text-foreground block mb-1">End Date *</label>
                <input
                  type="date"
                  required
                  value={ruleForm.endDate}
                  onChange={(e) => setRuleForm({ ...ruleForm, endDate: e.target.value })}
                  className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-foreground block mb-1">Property Scope</label>
                <select
                  value={ruleForm.propertyId}
                  onChange={(e) => setRuleForm({ ...ruleForm, propertyId: e.target.value })}
                  className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground"
                >
                  <option value="all">Both Properties (All)</option>
                  <option value="ooty-royal-misty">Royal Misty Only</option>
                  <option value="vc-royal-blossom">Royal Blossom Only</option>
                </select>
              </div>
              <div>
                <label className="font-bold text-foreground block mb-1">Pricing Mode</label>
                <select
                  value={ruleForm.ruleType}
                  onChange={(e) =>
                    setRuleForm({ ...ruleForm, ruleType: e.target.value as "PERCENTAGE" | "FIXED" })
                  }
                  className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground"
                >
                  <option value="PERCENTAGE">Percentage Surcharge / Discount</option>
                  <option value="FIXED">Fixed Tariff Override</option>
                </select>
              </div>
            </div>

            {ruleForm.ruleType === "PERCENTAGE" ? (
              <div>
                <label className="font-bold text-foreground block mb-1">Percentage Adjustment (%):</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step={5}
                    required
                    value={ruleForm.percentageChange}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, percentageChange: Number(e.target.value) || 0 })
                    }
                    className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold text-foreground"
                  />
                  <span className="font-bold text-muted-foreground">%</span>
                </div>
                <span className="text-[11px] text-muted-foreground mt-0.5 block">
                  Positive for peak surge (e.g. +30), negative for off-season discount (e.g. -10).
                </span>
              </div>
            ) : (
              <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-3">
                <div>
                  <label className="font-bold text-foreground block mb-1">
                    Fixed Entire Villa Night Rate (₹):
                  </label>
                  <input
                    type="number"
                    step={500}
                    required
                    placeholder="e.g. 24000"
                    value={ruleForm.villaNightOverride}
                    onChange={(e) =>
                      setRuleForm({ ...ruleForm, villaNightOverride: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-card px-3 py-2 text-xs font-bold text-foreground"
                  />
                </div>
                <div className="space-y-2">
                  <label className="font-bold text-muted-foreground block">
                    Optional Fixed Room Overrides (₹/night):
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {modalRoomTypes.map((rt) => (
                      <div key={rt.id} className="flex items-center justify-between gap-2 bg-card rounded-lg border border-border px-2.5 py-1.5">
                        <span className="text-[11px] truncate text-foreground">{rt.label}</span>
                        <input
                          type="number"
                          step={100}
                          placeholder={`${rt.rate}`}
                          value={ruleForm.roomRatesOverride[rt.id] || ""}
                          onChange={(e) =>
                            setRuleForm({
                              ...ruleForm,
                              roomRatesOverride: {
                                ...ruleForm.roomRatesOverride,
                                [rt.id]: e.target.value,
                              },
                            })
                          }
                          className="w-20 rounded border border-border bg-background px-2 py-1 text-right text-[11px] font-bold"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-bold text-foreground block mb-1">Min Stay Nights:</label>
                <input
                  type="number"
                  min={1}
                  placeholder="Optional (e.g. 2)"
                  value={ruleForm.minNights}
                  onChange={(e) => setRuleForm({ ...ruleForm, minNights: e.target.value })}
                  className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground"
                />
              </div>
              <div className="flex flex-col justify-end pb-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={ruleForm.weekendsOnly}
                    onChange={(e) => setRuleForm({ ...ruleForm, weekendsOnly: e.target.checked })}
                    className="rounded border-border text-gold"
                  />
                  <span className="font-semibold text-foreground">Weekends only in range</span>
                </label>
              </div>
            </div>

            <DialogFooter className="pt-3 border-t border-border gap-2">
              <button
                type="button"
                onClick={() => setShowRuleModal(false)}
                className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingRule}
                className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 text-xs font-bold shadow-md disabled:opacity-50"
              >
                {savingRule ? "Saving..." : ruleForm.id ? "Save Rule" : "Add Period"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Rule Confirmation Dialog */}
      <AlertDialog open={!!deleteRuleTarget} onOpenChange={(o) => !o && setDeleteRuleTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Seasonal Rule?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove &ldquo;{deleteRuleTarget?.name}&rdquo;? Base and weekend pricing will immediately apply for those dates.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDeleteRule} className="bg-destructive text-white hover:bg-destructive/90">
              Delete Rule
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
