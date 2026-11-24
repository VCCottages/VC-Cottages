"use client";

import { useState, useEffect, useMemo } from "react";
import {
  CalendarRange,
  IndianRupee,
  Plus,
  Trash2,
  Check,
  Percent,
  Clock,
  Sparkles,
  Info,
  Calendar,
  Layers,
  ArrowUpRight,
  TrendingUp,
  Tag,
  ShieldAlert,
} from "lucide-react";
import { formatINR } from "@/lib/cottage";
import { useStore, PropertyId } from "@/lib/store";
import {
  DEFAULT_PRICING,
  PropertyPricingData,
  SeasonalRuleData,
  calculateDynamicQuote,
} from "@/lib/pricingEngine";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface RatesPricingTabProps {
  hostHeaders: () => HeadersInit;
  onRefreshNeeded?: () => void;
}

export default function RatesPricingTab({ hostHeaders, onRefreshNeeded }: RatesPricingTabProps) {
  const { toast } = useToast();
  const [activeProperty, setActiveProperty] = useState<PropertyId>("ooty-royal-misty");
  const [loading, setLoading] = useState(true);
  const [savingBase, setSavingBase] = useState(false);

  // Pricing State
  const [pricing, setPricing] = useState<Record<PropertyId, PropertyPricingData>>(DEFAULT_PRICING);
  const [rules, setRules] = useState<SeasonalRuleData[]>([]);

  // Dialog State for Seasonal Rule
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [savingRule, setSavingRule] = useState(false);
  const [newRule, setNewRule] = useState<{
    name: string;
    propertyId: string;
    startDate: string;
    endDate: string;
    ruleType: "PERCENTAGE" | "FIXED";
    percentageChange: number;
    villaNightOverride: string;
    minNights: string;
    weekendsOnly: boolean;
    color: string;
    notes: string;
  }>({
    name: "",
    propertyId: "all",
    startDate: "",
    endDate: "",
    ruleType: "PERCENTAGE",
    percentageChange: 25,
    villaNightOverride: "",
    minNights: "",
    weekendsOnly: false,
    color: "amber",
    notes: "",
  });

  // Test Calculator State
  const [testMode, setTestMode] = useState<"villa" | "room">("villa");
  const [testCheckIn, setTestCheckIn] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [testCheckOut, setTestCheckOut] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });

  // Load current pricing & seasonal rules from host API
  const loadPricingData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/pricing", { headers: hostHeaders() });
      if (res.ok) {
        const data = await res.json();
        if (data.pricing) setPricing(data.pricing);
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

  // Save base rates for active property
  const handleSaveBaseRates = async () => {
    setSavingBase(true);
    try {
      const res = await fetch("/api/admin/pricing", {
        method: "PUT",
        headers: hostHeaders(),
        body: JSON.stringify(curConfig),
      });
      if (res.ok) {
        toast({
          title: "Rates saved successfully! 🎉",
          description: `Updated rates and weekend settings for ${activeProperty === "vc-royal-blossom" ? "Royal Blossom" : "Royal Misty"}.`,
        });
        useStore.getState().fetchPricing();
        if (onRefreshNeeded) onRefreshNeeded();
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

  // Add seasonal rule
  const handleCreateRule = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRule(true);
    try {
      const payload = {
        name: newRule.name.trim(),
        propertyId: newRule.propertyId,
        startDate: newRule.startDate,
        endDate: newRule.endDate,
        ruleType: newRule.ruleType,
        percentageChange: Number(newRule.percentageChange) || 0,
        villaNightOverride: newRule.villaNightOverride ? Number(newRule.villaNightOverride) : null,
        minNights: newRule.minNights ? Number(newRule.minNights) : null,
        weekendsOnly: newRule.weekendsOnly,
        color: newRule.color,
        notes: newRule.notes.trim(),
      };

      const res = await fetch("/api/admin/pricing/rules", {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const data = await res.json();
        setRules((prev) => [...prev, data.rule]);
        setShowRuleModal(false);
        setNewRule({
          name: "",
          propertyId: "all",
          startDate: "",
          endDate: "",
          ruleType: "PERCENTAGE",
          percentageChange: 25,
          villaNightOverride: "",
          minNights: "",
          weekendsOnly: false,
          color: "amber",
          notes: "",
        });
        toast({
          title: "Season / Period added!",
          description: `"${data.rule.name}" is now configured.`,
        });
        useStore.getState().fetchPricing();
        if (onRefreshNeeded) onRefreshNeeded();
      } else {
        const err = await res.json().catch(() => ({}));
        toast({
          title: "Error adding period",
          description: err.error || "Could not save seasonal rule.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Error",
        description: "Network error occurred.",
        variant: "destructive",
      });
    } finally {
      setSavingRule(false);
    }
  };

  // Toggle seasonal rule active/inactive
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
        toast({
          title: !currentStatus ? "Season activated" : "Season paused",
        });
        useStore.getState().fetchPricing();
        if (onRefreshNeeded) onRefreshNeeded();
      }
    } catch {
      toast({ title: "Failed to toggle rule", variant: "destructive" });
    }
  };

  // Delete seasonal rule
  const handleDeleteRule = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to remove the seasonal rule "${name}"?`)) return;
    try {
      const res = await fetch(`/api/admin/pricing/rules/${id}`, {
        method: "DELETE",
        headers: hostHeaders(),
      });
      if (res.ok) {
        setRules((prev) => prev.filter((r) => r.id !== id));
        toast({ title: "Season rule removed" });
        useStore.getState().fetchPricing();
        if (onRefreshNeeded) onRefreshNeeded();
      }
    } catch {
      toast({ title: "Failed to delete rule", variant: "destructive" });
    }
  };

  // Interactive Live Quote Preview for Testing
  const testQuote = useMemo(() => {
    if (!testCheckIn || !testCheckOut || testCheckIn >= testCheckOut) return null;
    return calculateDynamicQuote(
      testCheckIn,
      testCheckOut,
      testMode === "villa" ? (activeProperty === "vc-royal-blossom" ? 8 : 10) : 2,
      testMode,
      activeProperty === "vc-royal-blossom" ? "rb-gf-bedroom" : "gf-bedroom",
      activeProperty,
      curConfig,
      rules
    );
  }, [testCheckIn, testCheckOut, testMode, activeProperty, curConfig, rules]);

  // Today string for date limits
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  return (
    <div className="space-y-8">
      {/* ── Top Header & Property Tabs ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-foreground">
              Rates &amp; Seasonal Pricing
            </h2>
            <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-amber-500 border border-gold/30">
              Live Engine
            </span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
            Configure base room &amp; villa rates, weekend surcharges, and special peak/holiday seasons.
          </p>
        </div>

        {/* Property Switcher */}
        <div className="flex items-center gap-2 rounded-2xl bg-muted/60 p-1 border border-border">
          <button
            type="button"
            onClick={() => setActiveProperty("ooty-royal-misty")}
            className={cn(
              "rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all",
              activeProperty === "ooty-royal-misty"
                ? "bg-card text-foreground shadow-sm font-bold border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            🏡 Royal Misty (5-Bed)
          </button>
          <button
            type="button"
            onClick={() => setActiveProperty("vc-royal-blossom")}
            className={cn(
              "rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-all",
              activeProperty === "vc-royal-blossom"
                ? "bg-card text-foreground shadow-sm font-bold border border-border"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            🌸 Royal Blossom (4-Bed)
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="flex items-center gap-2 text-sm text-muted-foreground animate-pulse">
            <Clock className="h-4 w-4 animate-spin text-gold" /> Loading current rates &amp; rules...
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* ── Left 2 Columns: Base Rates + Weekend + Seasons ── */}
          <div className="lg:col-span-2 space-y-8">
            {/* ── 1. Base Rates Card ── */}
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
              <div className="flex items-center justify-between border-b border-border/60 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/15 text-gold border border-gold/30">
                    <IndianRupee className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm sm:text-base">
                      Base Stay Rates ({activeProperty === "vc-royal-blossom" ? "Royal Blossom" : "Royal Misty"})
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
                  className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-gold via-amber-400 to-amber-600 px-4 py-2 text-xs font-bold text-bark shadow-sm hover:brightness-105 active:scale-95 disabled:opacity-50 transition"
                >
                  {savingBase ? (
                    <Clock className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  <span>Save Rates</span>
                </button>
              </div>

              {/* Entire Villa Rate */}
              <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-sm text-foreground flex items-center gap-1.5">
                      Entire Villa Night Rate (₹)
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Base price per night for the entire property with complimentary breakfast (starts from {activeProperty === "vc-royal-blossom" ? "12" : "15"} guests)
                    </span>
                  </div>
                  <div className="relative w-full sm:w-44">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-semibold">
                      ₹
                    </span>
                    <input
                      type="number"
                      step={500}
                      min={5000}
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
                      className="w-full rounded-xl border border-border bg-card pl-8 pr-3 py-2 text-sm font-bold text-foreground focus:border-gold focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-xs border-t border-gold/20 text-muted-foreground">
                  <div>
                    Included Guests:{" "}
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
                      className="w-16 rounded-md border border-border bg-card px-2 py-1 font-semibold text-foreground ml-1"
                    />
                  </div>
                  <div>
                    Max Guests:{" "}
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
                      className="w-16 rounded-md border border-border bg-card px-2 py-1 font-semibold text-foreground ml-1"
                    />
                  </div>
                  <div>
                    Extra Guest Fee: ₹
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
                      className="w-20 rounded-md border border-border bg-card px-2 py-1 font-semibold text-foreground ml-1"
                    />
                    /night
                  </div>
                </div>
              </div>

              {/* Individual Bedroom Rates */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Individual Bedroom Rates
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(curConfig.roomRates).map(([rtId, rate]) => {
                    const label =
                      rtId === "gf-bedroom"
                        ? "Deluxe Double Room (Ground Floor)"
                        : rtId === "ff-balcony"
                        ? "Super Deluxe Balcony Room (1st Floor)"
                        : rtId === "ff-master-suite"
                        ? "Royal Master Suite (1st Floor)"
                        : rtId === "rb-gf-bedroom"
                        ? "Deluxe Garden Bedroom (Ground Floor)"
                        : rtId === "rb-ff-balcony"
                        ? "Super Deluxe Balcony (1st Floor)"
                        : rtId;

                    return (
                      <div
                        key={rtId}
                        className="flex flex-col justify-between rounded-xl border border-border bg-muted/30 p-3.5 space-y-2"
                      >
                        <span className="text-xs font-semibold text-foreground leading-tight">
                          {label}
                        </span>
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
                                  [rtId]: Number(e.target.value) || 0,
                                };
                                setPricing((prev) => ({
                                  ...prev,
                                  [activeProperty]: {
                                    ...prev[activeProperty],
                                    roomRates: newRates,
                                  },
                                }));
                              }}
                              className="w-full rounded-lg border border-border bg-card pl-6 pr-2 py-1 text-xs font-bold text-foreground focus:border-gold focus:outline-none text-right"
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
                      className="w-full rounded-lg border border-border bg-card pl-6 pr-2 py-1 text-xs font-bold text-foreground focus:border-gold focus:outline-none text-right"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* ── 2. Weekend Pricing Engine ── */}
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-500/15 text-purple-400 border border-purple-500/30">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm sm:text-base">
                      Weekend Surcharge Engine
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Automatically adjust prices for Friday &amp; Saturday nights.
                    </p>
                  </div>
                </div>

                {/* Switch Toggle */}
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={curConfig.weekendPricingActive}
                    onChange={(e) =>
                      setPricing((prev) => ({
                        ...prev,
                        [activeProperty]: {
                          ...prev[activeProperty],
                          weekendPricingActive: e.target.checked,
                        },
                      }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-muted peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-border after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                </label>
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
                      className="w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-semibold text-foreground focus:border-purple-500"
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
                              weekendType: e.target.value as any,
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
                        className="w-20 rounded-lg border border-border bg-card px-2.5 py-1.5 text-xs font-bold text-foreground text-right"
                      />
                      <span className="font-bold text-muted-foreground">
                        {curConfig.weekendType === "PERCENTAGE" ? "%" : "₹"}
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-2 pt-2 border-t border-purple-500/20 text-muted-foreground">
                    💡 Sample calculation: A ₹3,500 room on a Friday night becomes{" "}
                    <strong className="text-foreground">
                      ₹
                      {curConfig.weekendType === "PERCENTAGE"
                        ? Math.round(3500 * (1 + curConfig.weekendValue / 100)).toLocaleString("en-IN")
                        : (3500 + curConfig.weekendValue).toLocaleString("en-IN")}
                    </strong>
                    .
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground bg-muted/40 p-3 rounded-xl">
                  Weekend rates are currently turned off. Standard weekday rates will apply all 7 days.
                </p>
              )}
            </div>

            {/* ── 3. Seasonal & Peak Periods ── */}
            <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500 border border-amber-500/30">
                    <CalendarRange className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm sm:text-base">
                      Seasonal &amp; Peak Periods
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      Set date ranges for Summer Rush, Diwali, Christmas/New Year, or Monsoon discounts.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRuleModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 text-xs font-bold shadow-sm transition active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Season / Peak</span>
                </button>
              </div>

              {rules.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 text-center text-xs text-muted-foreground space-y-2">
                  <CalendarRange className="h-8 w-8 mx-auto text-muted-foreground/50" />
                  <p className="font-medium text-foreground">No seasonal rules defined yet</p>
                  <p>Click "Add Season / Peak" above to create date-based pricing overrides or surcharges.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {rules.map((rule) => {
                    const isCurrent = rule.startDate <= todayStr && rule.endDate >= todayStr;
                    const isUpcoming = rule.startDate > todayStr;
                    const isExpired = rule.endDate < todayStr;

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
                                  ? "bg-amber-500/20 text-amber-500"
                                  : isUpcoming
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-muted text-muted-foreground"
                              )}
                            >
                              {!rule.isActive ? "Paused" : isCurrent ? "Active Today" : isUpcoming ? "Upcoming" : "Past"}
                            </span>
                            <span className="rounded-full bg-sand/60 px-2 py-0.5 text-[10px] font-medium text-cocoa">
                              {rule.propertyId === "all"
                                ? "All Properties"
                                : rule.propertyId === "vc-royal-blossom"
                                ? "Royal Blossom Only"
                                : "Royal Misty Only"}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                            <span>
                              📅 {rule.startDate} ➔ {rule.endDate}
                            </span>
                            <span className="font-semibold text-foreground">
                              {rule.ruleType === "PERCENTAGE"
                                ? `${rule.percentageChange >= 0 ? "+" : ""}${rule.percentageChange}%`
                                : `Fixed Villa: ₹${rule.villaNightOverride?.toLocaleString("en-IN")}`}
                            </span>
                            {rule.minNights && (
                              <span className="text-amber-500">Min {rule.minNights} nights</span>
                            )}
                            {rule.weekendsOnly && (
                              <span className="text-purple-400">Weekends only</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 self-end sm:self-auto">
                          <button
                            type="button"
                            onClick={() => handleToggleRule(rule.id, rule.isActive)}
                            className={cn(
                              "rounded-lg px-2.5 py-1 text-xs font-semibold border transition",
                              rule.isActive
                                ? "border-amber-500/30 text-amber-500 hover:bg-amber-500/10"
                                : "border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"
                            )}
                          >
                            {rule.isActive ? "Pause" : "Enable"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRule(rule.id, rule.name)}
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

          {/* ── Right Column: Interactive Rate Tester ── */}
          <div className="space-y-6">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-border/60 pb-3">
                <Sparkles className="h-4 w-4 text-gold" />
                <h3 className="font-semibold text-foreground text-sm">
                  Live Rate Tester
                </h3>
              </div>
              <p className="text-xs text-muted-foreground">
                Select sample dates below to test how your base, weekend, and seasonal rates combine.
              </p>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Stay Mode:</label>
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
                      Private Room
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold text-foreground block mb-1">Check-in:</label>
                    <input
                      type="date"
                      value={testCheckIn}
                      onChange={(e) => setTestCheckIn(e.target.value)}
                      className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground focus:border-gold"
                    />
                  </div>
                  <div>
                    <label className="font-semibold text-foreground block mb-1">Check-out:</label>
                    <input
                      type="date"
                      value={testCheckOut}
                      onChange={(e) => setTestCheckOut(e.target.value)}
                      className="w-full rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground focus:border-gold"
                    />
                  </div>
                </div>

                {testQuote ? (
                  <div className="mt-4 rounded-xl border border-gold/30 bg-gold/5 p-4 space-y-3">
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
                        <span className="font-semibold text-foreground">
                          {formatINR(testQuote.nightRate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Advance Required (25%):</span>
                        <span className="font-semibold text-foreground">
                          {formatINR(testQuote.advanceAmount)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span>Balance at Check-in:</span>
                        <span className="font-semibold text-foreground">
                          {formatINR(testQuote.dueAtStay)}
                        </span>
                      </div>
                    </div>

                    {/* Night by night breakdown */}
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
                              <span className="rounded bg-amber-500/20 px-1 text-amber-500 font-bold">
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
                    Invalid date range or minimum night restriction.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Add Seasonal Rule Modal ── */}
      {showRuleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-display text-lg font-bold text-foreground">
                Add Seasonal / Peak Pricing Period
              </h3>
              <button
                type="button"
                onClick={() => setShowRuleModal(false)}
                className="text-muted-foreground hover:text-foreground text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateRule} className="space-y-4 text-xs">
              <div>
                <label className="font-bold text-foreground block mb-1">Period Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Christmas & New Year Peak, Summer Rush (May), Diwali Holidays"
                  value={newRule.name}
                  onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                  className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground focus:border-gold focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-foreground block mb-1">Start Date *</label>
                  <input
                    type="date"
                    required
                    value={newRule.startDate}
                    onChange={(e) => setNewRule({ ...newRule, startDate: e.target.value })}
                    className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground focus:border-gold"
                  />
                </div>
                <div>
                  <label className="font-bold text-foreground block mb-1">End Date *</label>
                  <input
                    type="date"
                    required
                    value={newRule.endDate}
                    onChange={(e) => setNewRule({ ...newRule, endDate: e.target.value })}
                    className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground focus:border-gold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-foreground block mb-1">Property Scope</label>
                  <select
                    value={newRule.propertyId}
                    onChange={(e) => setNewRule({ ...newRule, propertyId: e.target.value })}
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
                    value={newRule.ruleType}
                    onChange={(e) => setNewRule({ ...newRule, ruleType: e.target.value as any })}
                    className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground"
                  >
                    <option value="PERCENTAGE">Percentage Surcharge / Discount</option>
                    <option value="FIXED">Fixed Villa Price Override</option>
                  </select>
                </div>
              </div>

              {newRule.ruleType === "PERCENTAGE" ? (
                <div>
                  <label className="font-bold text-foreground block mb-1">
                    Percentage Adjustment (%):
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step={5}
                      required
                      placeholder="e.g. 25 for +25%, -15 for 15% discount"
                      value={newRule.percentageChange}
                      onChange={(e) =>
                        setNewRule({ ...newRule, percentageChange: Number(e.target.value) || 0 })
                      }
                      className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold text-foreground"
                    />
                    <span className="font-bold text-muted-foreground">%</span>
                  </div>
                  <span className="text-[11px] text-muted-foreground mt-0.5 block">
                    Use positive numbers for peak increases (e.g. +30%), negative for discounts (e.g. -10%).
                  </span>
                </div>
              ) : (
                <div>
                  <label className="font-bold text-foreground block mb-1">
                    Fixed Entire Villa Night Rate (₹):
                  </label>
                  <input
                    type="number"
                    step={500}
                    required
                    placeholder="e.g. 35000"
                    value={newRule.villaNightOverride}
                    onChange={(e) =>
                      setNewRule({ ...newRule, villaNightOverride: e.target.value })
                    }
                    className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs font-bold text-foreground"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="font-bold text-foreground block mb-1">
                    Min Stay Nights (Optional):
                  </label>
                  <input
                    type="number"
                    min={1}
                    placeholder="e.g. 2 for peak holidays"
                    value={newRule.minNights}
                    onChange={(e) => setNewRule({ ...newRule, minNights: e.target.value })}
                    className="w-full rounded-xl border border-border bg-muted/30 px-3 py-2 text-xs text-foreground"
                  />
                </div>

                <div className="flex flex-col justify-end pb-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newRule.weekendsOnly}
                      onChange={(e) =>
                        setNewRule({ ...newRule, weekendsOnly: e.target.checked })
                      }
                      className="rounded border-border text-gold focus:ring-0"
                    />
                    <span className="font-semibold text-foreground">Weekends only in range</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <button
                  type="button"
                  onClick={() => setShowRuleModal(false)}
                  className="rounded-full px-4 py-2 text-xs font-semibold text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRule}
                  className="rounded-full bg-emerald-600 hover:bg-emerald-500 text-white px-5 py-2 text-xs font-bold shadow-md transition disabled:opacity-50"
                >
                  {savingRule ? "Saving..." : "Add Period"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
