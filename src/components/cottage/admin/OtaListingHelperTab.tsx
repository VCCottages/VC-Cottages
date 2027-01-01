"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  BedDouble,
  Building2,
  Calculator,
  CalendarRange,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Globe,
  IndianRupee,
  Info,
  Layers,
  MapPin,
  Percent,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  allRoomsForProperty,
  formatINR,
  getProperty,
  todayIST,
  addDays,
  type PropertyId,
} from "@/lib/cottage";
import {
  DEFAULT_PRICING,
  calculateDynamicQuote,
  calculateNightRate,
  getDayCode,
  getDynamicExtraGuestFee,
  getDynamicExtraMattressFee,
  getDynamicRoomRate,
  getDynamicVillaRate,
  type PropertyPricingData,
  type SeasonalRuleData,
} from "@/lib/pricingEngine";
import {
  OTA_PLATFORMS,
  buildListingKit,
  calculateOtaMarkup,
  getOtaPlatform,
  type OtaPlatformId,
} from "@/lib/otaHelper";
import { BASE_URL } from "@/lib/siteUrl";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface OtaListingHelperTabProps {
  hostHeaders: () => HeadersInit;
  globalProperty?: "ALL" | PropertyId;
  onNavigateTab?: (tabId: string) => void;
}

interface MediaItem {
  id: string;
  propertyId: string;
  url: string;
  caption?: string | null;
  category: string;
  roomGroup?: string | null;
}

type HelperSubTab = "calculator" | "listing-kit" | "sync-guide";
type RateScenario = "weekday" | "weekend" | string; // string = seasonalRule.id

export function OtaListingHelperTab({
  hostHeaders,
  globalProperty = "ALL",
  onNavigateTab,
}: OtaListingHelperTabProps) {
  const { toast } = useToast();

  const [activeProperty, setActiveProperty] =
    useState<PropertyId>(globalProperty === "ALL" ? "ooty-royal-misty" : globalProperty);

  useEffect(() => {
    if (globalProperty !== "ALL") {
      setActiveProperty(globalProperty);
    }
  }, [globalProperty]);
  const [selectedPlatformId, setSelectedPlatformId] =
    useState<OtaPlatformId>("AGODA");
  const [subTab, setSubTab] = useState<HelperSubTab>("calculator");

  // Live data from backend
  const [pricing, setPricing] =
    useState<Record<PropertyId, PropertyPricingData>>(DEFAULT_PRICING);
  const [rules, setRules] = useState<SeasonalRuleData[]>([]);
  const [dbMedia, setDbMedia] = useState<MediaItem[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Calculator settings
  const [commissionPct, setCommissionPct] = useState<number>(18);
  const [includeCommissionGst, setIncludeCommissionGst] = useState<boolean>(true);
  const [includeTdsHold, setIncludeTdsHold] = useState<boolean>(false);
  const [directAdvantagePct, setDirectAdvantagePct] = useState<number>(0);
  const [roundingStep, setRoundingStep] = useState<1 | 50 | 100>(50);
  const [rateScenario, setRateScenario] = useState<RateScenario>("weekday");

  // Stay quote simulator state
  const [simMode, setSimMode] = useState<"villa" | "room">("villa");
  const [simRoomTypeId, setSimRoomTypeId] = useState<string>("gf-bedroom");
  const [simGuests, setSimGuests] = useState<number>(10);
  const [simCheckIn, setSimCheckIn] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 3);
    return d.toISOString().slice(0, 10);
  });
  const [simCheckOut, setSimCheckOut] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().slice(0, 10);
  });

  // Listing kit state
  const [kitMode, setKitMode] = useState<"villa" | "room">("villa");
  const [kitRoomTypeId, setKitRoomTypeId] = useState<string>("gf-bedroom");

  // Copy feedback state
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadHelperData() {
      setLoadingData(true);
      try {
        const [pricingRes, mediaRes] = await Promise.all([
          fetch("/api/admin/pricing", { headers: hostHeaders() }),
          fetch("/api/admin/media", { headers: hostHeaders() }),
        ]);

        if (!active) return;

        if (pricingRes.ok) {
          const data = await pricingRes.json();
          if (data.pricing) setPricing(data.pricing);
          if (data.rules) setRules(data.rules);
        } else {
          toast({
            title: "Using baseline rates",
            description: "Could not load live pricing rules; showing defaults.",
            variant: "destructive",
          });
        }

        if (mediaRes.ok) {
          const mediaData = await mediaRes.json();
          if (Array.isArray(mediaData.images)) {
            setDbMedia(mediaData.images);
          }
        }
      } catch {
        if (active) {
          toast({
            title: "Could not refresh pricing",
            description: "Using built-in baseline rates.",
            variant: "destructive",
          });
        }
      } finally {
        if (active) setLoadingData(false);
      }
    }

    loadHelperData();
    return () => {
      active = false;
    };
  }, []);

  const property = useMemo(() => getProperty(activeProperty), [activeProperty]);
  const curPricing = pricing[activeProperty] ?? DEFAULT_PRICING[activeProperty];
  const platform = useMemo(
    () => getOtaPlatform(selectedPlatformId),
    [selectedPlatformId]
  );

  // Keep room type selections valid when property switches
  useEffect(() => {
    const firstRoomId = property.roomTypes[0]?.id ?? "";
    if (!property.roomTypes.some((r) => r.id === kitRoomTypeId)) {
      setKitRoomTypeId(firstRoomId);
    }
    if (!property.roomTypes.some((r) => r.id === simRoomTypeId)) {
      setSimRoomTypeId(firstRoomId);
    }
    setSimGuests(simMode === "villa" ? Math.min(8, curPricing.villaIncludedGuests) : 2);
  }, [activeProperty, property.roomTypes]);

  const handleSelectPlatform = (id: OtaPlatformId) => {
    setSelectedPlatformId(id);
    const spec = getOtaPlatform(id);
    setCommissionPct(spec.defaultCommissionPct);
  };

  const rawOrigin =
    typeof window !== "undefined" &&
    window.location.origin &&
    !window.location.origin.includes("localhost")
      ? window.location.origin
      : BASE_URL;
  const origin = rawOrigin.replace(
    /^https?:\/\/vccottages\.com/i,
    "https://www.vccottages.com"
  );

  const copyText = (key: string, text: string, label?: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2200);
    toast({
      title: label ? `${label} copied` : "Copied to clipboard",
    });
  };

  // Active & upcoming seasonal rules relevant to the active property
  const todayStr = useMemo(() => todayIST(), []);
  const propertyRules = useMemo(
    () =>
      rules.filter(
        (r) =>
          r.isActive &&
          (r.propertyId === "all" || r.propertyId === activeProperty) &&
          r.endDate >= todayStr
      ),
    [rules, activeProperty, todayStr]
  );

  // Resolve a sample YYYY-MM-DD date matching the selected rate scenario
  const resolveRateForInventory = (
    mode: "villa" | "room",
    roomTypeId?: string
  ): { rate: number; scenarioLabel: string } => {
    const base =
      mode === "villa"
        ? getDynamicVillaRate(activeProperty, pricing)
        : getDynamicRoomRate(activeProperty, roomTypeId || "", pricing);

    if (rateScenario === "weekday") {
      return { rate: base, scenarioLabel: "Standard Weekday" };
    }

    if (rateScenario === "weekend") {
      if (!curPricing.weekendPricingActive) {
        return {
          rate: base,
          scenarioLabel: "Weekend (surcharge disabled in Pricing)",
        };
      }
      const adjusted =
        curPricing.weekendType === "PERCENTAGE"
          ? Math.round(base * (1 + curPricing.weekendValue / 100))
          : base + curPricing.weekendValue;
      return {
        rate: adjusted,
        scenarioLabel: `Weekend (${curPricing.weekendDays})`,
      };
    }

    const matchedRule = propertyRules.find((r) => r.id === rateScenario);
    if (!matchedRule) {
      return { rate: base, scenarioLabel: "Standard Weekday" };
    }

    // If rule is weekendsOnly, pick the first matching weekend date inside [startDate, endDate]
    let sampleDate = matchedRule.startDate;
    if (matchedRule.weekendsOnly) {
      let cur = matchedRule.startDate;
      for (let i = 0; i < 7 && cur <= matchedRule.endDate; i++) {
        if (curPricing.weekendDays.includes(getDayCode(cur))) {
          sampleDate = cur;
          break;
        }
        cur = addDays(cur, 1);
      }
    }

    const breakdown = calculateNightRate(
      sampleDate,
      mode,
      roomTypeId,
      activeProperty,
      curPricing,
      [matchedRule]
    );
    return {
      rate: breakdown.finalRate,
      scenarioLabel: matchedRule.name,
    };
  };

  // Build rate matrix rows (Entire Villa + Individual Room Types + Extra Guest / Mattress)
  const rateMatrixRows = useMemo(() => {
    const calcOpts = {
      commissionPct,
      includeCommissionGst,
      includeTdsHold,
      directAdvantagePct,
      roundingStep,
    };

    const villaRateInfo = resolveRateForInventory("villa");
    const rows = [
      {
        id: "entire-villa",
        category: "Entire Villa",
        title: `${property.name} (Entire ${property.bedrooms}-BHK Villa)`,
        subtitle: `${curPricing.villaIncludedGuests} adults included · max ${curPricing.villaMaxGuests} adults`,
        directRate: villaRateInfo.rate,
        scenarioLabel: villaRateInfo.scenarioLabel,
        calc: calculateOtaMarkup({
          directNetRate: villaRateInfo.rate,
          ...calcOpts,
        }),
        isExtraFee: false,
      },
      ...property.roomTypes.map((rt) => {
        const roomRateInfo = resolveRateForInventory("room", rt.id);
        return {
          id: rt.id,
          category: `Room (${rt.count} unit${rt.count > 1 ? "s" : ""})`,
          title: rt.label,
          subtitle: `2 adults included · max ${curPricing.roomMaxGuests} adults/room · attached bath`,
          directRate: roomRateInfo.rate,
          scenarioLabel: roomRateInfo.scenarioLabel,
          calc: calculateOtaMarkup({
            directNetRate: roomRateInfo.rate,
            ...calcOpts,
          }),
          isExtraFee: false,
        };
      }),
      {
        id: "extra-guest-villa",
        category: "Add-on Fee",
        title: "Extra Adult Fee (Entire Villa)",
        subtitle: `Per additional adult above ${curPricing.villaIncludedGuests} adults/night`,
        directRate: getDynamicExtraGuestFee(activeProperty, pricing),
        scenarioLabel: "Fixed Add-on",
        calc: calculateOtaMarkup({
          directNetRate: getDynamicExtraGuestFee(activeProperty, pricing),
          ...calcOpts,
        }),
        isExtraFee: true,
      },
      {
        id: "extra-mattress-room",
        category: "Add-on Fee",
        title: "Extra Mattress Fee (Individual Room)",
        subtitle: `Per 3rd adult in any bedroom/night`,
        directRate: getDynamicExtraMattressFee(activeProperty, pricing),
        scenarioLabel: "Fixed Add-on",
        calc: calculateOtaMarkup({
          directNetRate: getDynamicExtraMattressFee(activeProperty, pricing),
          ...calcOpts,
        }),
        isExtraFee: true,
      },
    ];

    return rows;
  }, [
    activeProperty,
    property,
    curPricing,
    pricing,
    commissionPct,
    includeCommissionGst,
    includeTdsHold,
    directAdvantagePct,
    roundingStep,
    rateScenario,
    propertyRules,
  ]);

  // Multi-night stay simulator quote
  const simulatedStay = useMemo(() => {
    if (!simCheckIn || !simCheckOut || simCheckIn >= simCheckOut) return null;
    const directQuote = calculateDynamicQuote(
      simCheckIn,
      simCheckOut,
      simGuests,
      simMode,
      simRoomTypeId,
      activeProperty,
      curPricing,
      rules
    );
    if (!directQuote) return null;
    const otaCalc = calculateOtaMarkup({
      directNetRate: directQuote.totalAmount,
      commissionPct,
      includeCommissionGst,
      includeTdsHold,
      directAdvantagePct,
      roundingStep,
    });
    return { directQuote, otaCalc };
  }, [
    simCheckIn,
    simCheckOut,
    simGuests,
    simMode,
    simRoomTypeId,
    activeProperty,
    curPricing,
    rules,
    commissionPct,
    includeCommissionGst,
    includeTdsHold,
    directAdvantagePct,
    roundingStep,
  ]);

  // Listing kit builder
  const listingKit = useMemo(
    () =>
      buildListingKit({
        propertyId: activeProperty,
        mode: kitMode,
        roomTypeId: kitRoomTypeId,
        platformId: selectedPlatformId,
        pricingConfig: pricing,
        siteUrl: origin,
      }),
    [activeProperty, kitMode, kitRoomTypeId, selectedPlatformId, pricing, origin]
  );

  // Curated + R2 Photos for Photo Checklist
  const photoItems = useMemo(() => {
    const dbForProp = dbMedia
      .filter((m) => m.propertyId === activeProperty || m.propertyId === "all")
      .map((m) => ({
        url: m.url.startsWith("http") ? m.url : `${origin}${m.url}`,
        caption: m.caption || `${property.name} (${m.category})`,
        category: m.category,
        source: "Uploaded (R2)",
      }));
    const curated = property.photos.map((p) => ({
      url: p.url.startsWith("http") ? p.url : `${origin}${p.url}`,
      caption: p.caption,
      category: p.category,
      source: "Built-in Curated",
    }));
    return [...dbForProp, ...curated];
  }, [dbMedia, activeProperty, property, origin]);

  // Export CSV / text helpers
  const exportRatesCsv = () => {
    const headers = [
      "Property",
      "Platform",
      "Scenario",
      "Unit / Category",
      "Direct Net Rate (INR)",
      "Suggested OTA List Rate (INR)",
      "Total Deduction %",
      "Est. Net Payout (INR)",
      "Indian Hotel GST Slab",
    ];
    const csvRows = rateMatrixRows.map((r) => [
      `"${property.name}"`,
      `"${platform.name}"`,
      `"${r.scenarioLabel}"`,
      `"${r.title}"`,
      r.directRate,
      r.calc.recommendedListPrice,
      `${r.calc.totalDeductionPct}%`,
      r.calc.netPayout,
      r.isExtraFee ? "Follows room slab" : r.calc.indianHotelGstSlab,
    ]);
    const csv = [headers.join(","), ...csvRows.map((row) => row.join(","))].join(
      "\n"
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vc-cottages-${activeProperty}-${selectedPlatformId.toLowerCase()}-rates.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "OTA Rate Sheet CSV downloaded" });
  };

  const copyRateSummaryText = () => {
    const lines = [
      `${property.name} — ${platform.name} Rate Card`,
      `Assumptions: ${commissionPct}% commission${includeCommissionGst ? " + 18% GST on commission" : ""}${includeTdsHold ? " + 1% TDS/TCS" : ""} | Direct buffer: +${directAdvantagePct}%`,
      "",
      ...rateMatrixRows.map(
        (r) =>
          `• ${r.title} (${r.scenarioLabel}): Direct ${formatINR(r.directRate)} -> List on ${platform.shortName} at ${formatINR(r.calc.recommendedListPrice)} (Est. payout ${formatINR(r.calc.netPayout)})`
      ),
    ];
    copyText("rate-summary", lines.join("\n"), "Rate summary");
  };

  const downloadListingTxt = () => {
    const blob = new Blob([listingKit.fullMarkdownPack], {
      type: "text/plain;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeProperty}-${kitMode === "villa" ? "entire-villa" : kitRoomTypeId}-${selectedPlatformId.toLowerCase()}-listing.txt`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Listing pack downloaded" });
  };

  // Export .ics links (Entire Villa + Per Physical Room Unit + Per Room Category)
  const platformSlug =
    selectedPlatformId === "BOOKING_COM"
      ? "--for-booking"
      : selectedPlatformId === "AGODA"
      ? "--for-agoda"
      : "";
  const villaExportUrl = `${origin}/api/calendar/${activeProperty}${platformSlug}.ics`;
  const unitExportUrls = useMemo(
    () =>
      allRoomsForProperty(activeProperty).map((rm) => ({
        ...rm,
        url: `${origin}/api/calendar/${activeProperty}${platformSlug}--room--${encodeURIComponent(
          rm.id
        )}.ics`,
      })),
    [activeProperty, origin, platformSlug]
  );
  const roomExportUrls = useMemo(
    () =>
      property.roomTypes.map((rt) => ({
        ...rt,
        url: `${origin}/api/calendar/${activeProperty}${platformSlug}--type--${encodeURIComponent(
          rt.id
        )}.ics`,
      })),
    [property, activeProperty, origin, platformSlug]
  );

  return (
    <div className="space-y-6">
      {/* ── TOP HEADER ── */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gold/15 text-gold">
                <Globe className="h-4 w-4" />
              </span>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-foreground">
                Agoda, Booking.com, Airbnb &amp; OTA Listing Helper
              </h2>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                Villa + Rooms
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-muted-foreground">
              Calculate OTA markups from your live direct rates, copy platform-ready titles &amp; descriptions, and wire 2-way iCal sync without double-bookings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onNavigateTab && (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onNavigateTab("pricing")}
                  className="rounded-xl text-xs"
                >
                  <IndianRupee className="mr-1.5 h-3.5 w-3.5 text-gold" />
                  Edit Base Rates
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onNavigateTab("channels")}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
                >
                  <Radio className="mr-1.5 h-3.5 w-3.5" />
                  Open Channel Manager
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Property & Platform Selector Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pt-3 border-t border-border/60">
          {/* Property Switcher */}
          <div className="lg:col-span-5 space-y-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              1. Select Property
            </Label>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-1 border border-border">
              <button
                type="button"
                onClick={() => setActiveProperty("ooty-royal-misty")}
                className={cn(
                  "rounded-lg px-3 py-2 text-xs font-semibold transition text-left",
                  activeProperty === "ooty-royal-misty"
                    ? "bg-card text-foreground shadow-xs font-bold border border-border"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="block truncate">VC Royal Misty</span>
                <span className="block text-[10px] font-normal text-muted-foreground">
                  5-BHK · 3 room types
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveProperty("vc-royal-blossom")}
                className={cn(
                  "rounded-lg px-3 py-2 text-xs font-semibold transition text-left",
                  activeProperty === "vc-royal-blossom"
                    ? "bg-card text-foreground shadow-xs font-bold border border-border"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="block truncate">VC Royal Blossom</span>
                <span className="block text-[10px] font-normal text-muted-foreground">
                  4-BHK · 2 room types
                </span>
              </button>
            </div>
          </div>

          {/* Platform Switcher */}
          <div className="lg:col-span-7 space-y-1.5">
            <Label className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              2. Target Listing Platform
            </Label>
            <div className="flex flex-wrap gap-2">
              {OTA_PLATFORMS.map((p) => {
                const isSelected = selectedPlatformId === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectPlatform(p.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition",
                      isSelected
                        ? "border-emerald-500 bg-emerald-500/10 text-foreground shadow-xs"
                        : "border-border bg-background hover:bg-muted/50 text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: p.brandColor }}
                    />
                    <span>{p.shortName}</span>
                    <span className="text-[10px] font-mono opacity-75">
                      {p.defaultCommissionPct}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div className="flex flex-wrap gap-2 pt-2">
          <button
            type="button"
            onClick={() => setSubTab("calculator")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border transition",
              subTab === "calculator"
                ? "bg-bark text-gold border-bark shadow-xs"
                : "bg-background text-muted-foreground border-border hover:text-foreground"
            )}
          >
            <Calculator className="h-3.5 w-3.5" />
            Commission &amp; Markup Calculator
          </button>

          <button
            type="button"
            onClick={() => setSubTab("listing-kit")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border transition",
              subTab === "listing-kit"
                ? "bg-bark text-gold border-bark shadow-xs"
                : "bg-background text-muted-foreground border-border hover:text-foreground"
            )}
          >
            <FileText className="h-3.5 w-3.5" />
            Copy-Ready Listing Kit
          </button>

          <button
            type="button"
            onClick={() => setSubTab("sync-guide")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold border transition",
              subTab === "sync-guide"
                ? "bg-bark text-gold border-bark shadow-xs"
                : "bg-background text-muted-foreground border-border hover:text-foreground"
            )}
          >
            <Layers className="h-3.5 w-3.5" />
            Extranet &amp; Villa/Room Sync Playbook
          </button>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* SUB-TAB 1: COMMISSION, GST & MARKUP CALCULATOR                      */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {subTab === "calculator" && (
        <div className="space-y-6">
          {/* Platform Pricing Note Banner */}
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4 flex flex-col sm:flex-row sm:items-start gap-3 text-xs">
            <Info className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-foreground">
              <p className="font-bold">
                {platform.name} ({platform.extranetName}) — Typical Commission:{" "}
                {platform.commissionRangeLabel}
              </p>
              <p className="text-muted-foreground leading-relaxed">
                {platform.pricingModelNote}
              </p>
              <p className="text-muted-foreground leading-relaxed">
                <strong className="text-foreground">GST Advisory:</strong>{" "}
                {platform.gstNote}
              </p>
            </div>
          </div>

          {/* Calculator Controls */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/60 pb-3">
              <div>
                <h3 className="font-serif text-base font-bold text-foreground">
                  Payout Protection &amp; Markup Settings
                </h3>
                <p className="text-xs text-muted-foreground">
                  {loadingData
                    ? "Loading live database rates..."
                    : "Synced live with your Rates & Dynamic Pricing configuration."}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={copyRateSummaryText}
                  className="rounded-xl text-xs"
                >
                  {copiedKey === "rate-summary" ? (
                    <Check className="mr-1.5 h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  Copy Rate Sheet
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={exportRatesCsv}
                  className="rounded-xl text-xs"
                >
                  <Download className="mr-1.5 h-3.5 w-3.5" />
                  Export CSV
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              {/* Commission % */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  OTA Commission (%)
                </Label>
                <div className="relative">
                  <Input
                    type="number"
                    min={0}
                    max={45}
                    step={0.5}
                    value={commissionPct}
                    onChange={(e) =>
                      setCommissionPct(Math.max(0, Number(e.target.value) || 0))
                    }
                    className="pr-8 font-bold text-xs"
                  />
                  <Percent className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                </div>
                <div className="flex flex-wrap gap-1 pt-0.5">
                  {selectedPlatformId === "AIRBNB" ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setCommissionPct(15)}
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                          commissionPct === 15
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "border-border text-muted-foreground hover:text-foreground"
                        )}
                      >
                        15% Host-Only
                      </button>
                      <button
                        type="button"
                        onClick={() => setCommissionPct(3)}
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                          commissionPct === 3
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "border-border text-muted-foreground hover:text-foreground"
                        )}
                      >
                        3% Split-Fee
                      </button>
                    </>
                  ) : (
                    [15, 18, 20, 22].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setCommissionPct(pct)}
                        className={cn(
                          "rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                          commissionPct === pct
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "border-border text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {pct}%
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* Rate Regime / Season */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Rate Period / Season
                </Label>
                <select
                  value={rateScenario}
                  onChange={(e) => setRateScenario(e.target.value)}
                  className="w-full h-9 rounded-md border border-border bg-background px-3 text-xs font-medium text-foreground"
                >
                  <option value="weekday">Standard Weekday Base</option>
                  <option value="weekend">
                    Weekend Rate{" "}
                    {curPricing.weekendPricingActive
                      ? `(${curPricing.weekendDays})`
                      : "(Currently Off)"}
                  </option>
                  {propertyRules.map((rule) => (
                    <option key={rule.id} value={rule.id}>
                      Season: {rule.name} ({rule.startDate} to {rule.endDate})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground">
                  Applies your live Rates &amp; Seasonal Rules automatically.
                </p>
              </div>

              {/* Direct-Booking Advantage Buffer */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-foreground">
                  Direct Website Advantage (%)
                </Label>
                <div className="flex gap-1.5">
                  {[
                    { label: "0% Parity", val: 0 },
                    { label: "+5% Direct", val: 5 },
                    { label: "+10% Direct", val: 10 },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setDirectAdvantagePct(opt.val)}
                      className={cn(
                        "flex-1 rounded-lg border py-2 text-[11px] font-semibold transition",
                        directAdvantagePct === opt.val
                          ? "border-emerald-600 bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-bold"
                          : "border-border text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground">
                  Keeps vccottages.com cheaper than OTAs to win repeat direct bookings.
                </p>
              </div>

              {/* Rounding & Tax Toggles */}
              <div className="space-y-2">
                <Label className="text-xs font-semibold text-foreground">
                  India Tax Deductions &amp; Rounding
                </Label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCommissionGst}
                    onChange={(e) => setIncludeCommissionGst(e.target.checked)}
                    className="rounded border-border"
                  />
                  <span className="text-[11px] text-foreground">
                    18% GST on OTA commission (eff.{" "}
                    <strong>
                      {(commissionPct * (includeCommissionGst ? 1.18 : 1)).toFixed(2)}%
                    </strong>
                    )
                  </span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeTdsHold}
                    onChange={(e) => setIncludeTdsHold(e.target.checked)}
                    className="rounded border-border"
                  />
                  <span className="text-[11px] text-foreground">
                    1% TDS / TCS cashflow holdback
                  </span>
                </label>

                <div className="flex items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] text-muted-foreground">Round:</span>
                  {([50, 100, 1] as const).map((step) => (
                    <button
                      key={step}
                      type="button"
                      onClick={() => setRoundingStep(step)}
                      className={cn(
                        "rounded-md border px-2 py-0.5 text-[10px] font-semibold",
                        roundingStep === step
                          ? "bg-bark text-gold border-bark"
                          : "border-border text-muted-foreground"
                      )}
                    >
                      {step === 1 ? "Exact ₹1" : `Nearest ₹${step}`}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Rate Matrix Table */}
            <div className="overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-foreground font-semibold">
                  <tr>
                    <th className="p-3">Unit / Room Type</th>
                    <th className="p-3">Direct Net Rate</th>
                    <th className="p-3">
                      List on {platform.shortName}
                    </th>
                    <th className="p-3">OTA Deductions</th>
                    <th className="p-3">Est. Net Payout</th>
                    <th className="p-3">India GST Slab</th>
                    <th className="p-3 text-right">Copy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {rateMatrixRows.map((row) => (
                    <tr
                      key={row.id}
                      className={cn(
                        "hover:bg-muted/30 transition",
                        row.id === "entire-villa" && "bg-gold/5"
                      )}
                    >
                      <td className="p-3">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {row.category}
                          </span>
                          <span className="font-bold text-foreground">
                            {row.title}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {row.subtitle}
                        </p>
                      </td>
                      <td className="p-3 font-semibold text-foreground">
                        {formatINR(row.directRate)}
                        <span className="block text-[10px] font-normal text-muted-foreground">
                          {row.scenarioLabel}
                        </span>
                      </td>
                      <td className="p-3">
                        <span className="text-sm font-extrabold text-emerald-700 dark:text-emerald-300">
                          {formatINR(row.calc.recommendedListPrice)}
                        </span>
                        <span className="block text-[10px] text-muted-foreground">
                          +{formatINR(row.calc.markupAmount)} (+
                          {row.calc.markupPercent}%)
                        </span>
                      </td>
                      <td className="p-3 text-muted-foreground">
                        <span>
                          -{formatINR(row.calc.commissionAmount + row.calc.commissionGstAmount + row.calc.tdsAmount)}
                        </span>
                        <span className="block text-[10px]">
                          {row.calc.totalDeductionPct}% total drag
                        </span>
                      </td>
                      <td className="p-3 font-bold text-foreground">
                        {formatINR(row.calc.netPayout)}
                        {row.calc.netPayout >= row.directRate && (
                          <span className="block text-[10px] font-normal text-emerald-600 dark:text-emerald-400">
                            Protects direct floor
                          </span>
                        )}
                      </td>
                      <td className="p-3">
                        {row.isExtraFee ? (
                          <span className="text-[11px] text-muted-foreground">
                            Follows stay slab
                          </span>
                        ) : (
                          <span
                            className={cn(
                              "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold border",
                              row.calc.indianHotelGstSlab === "18%"
                                ? "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
                                : "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30"
                            )}
                          >
                            {row.calc.indianHotelGstSlab} GST{" "}
                            {row.calc.indianHotelGstSlab === "18%"
                              ? "(> ₹7,500)"
                              : "(≤ ₹7,500)"}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-right">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            copyText(
                              `rate-${row.id}`,
                              String(row.calc.recommendedListPrice),
                              `${row.title} rate`
                            )
                          }
                          className="h-7 px-2.5 rounded-lg text-[11px]"
                        >
                          {copiedKey === `rate-${row.id}` ? (
                            <Check className="h-3 w-3 text-emerald-600" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Multi-Night Stay Quote Comparison */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-border/60 pb-3">
              <Sparkles className="h-4 w-4 text-gold" />
              <div>
                <h3 className="font-serif text-base font-bold text-foreground">
                  Multi-Night Stay Simulator (Direct vs {platform.shortName})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Verify exact multi-night quotes combining weekend surcharges, seasonal rules, and extra adult fees.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              <div>
                <Label className="text-[11px] font-semibold">Stay Mode</Label>
                <select
                  value={simMode}
                  onChange={(e) => {
                    const m = e.target.value as "villa" | "room";
                    setSimMode(m);
                    setSimGuests(m === "villa" ? Math.min(10, curPricing.villaMaxGuests) : 2);
                  }}
                  className="mt-1 w-full h-9 rounded-md border border-border bg-background px-2.5 text-xs"
                >
                  <option value="villa">Entire Villa</option>
                  <option value="room">Individual Room</option>
                </select>
              </div>

              {simMode === "room" && (
                <div>
                  <Label className="text-[11px] font-semibold">Room Category</Label>
                  <select
                    value={simRoomTypeId}
                    onChange={(e) => setSimRoomTypeId(e.target.value)}
                    className="mt-1 w-full h-9 rounded-md border border-border bg-background px-2.5 text-xs"
                  >
                    {property.roomTypes.map((rt) => (
                      <option key={rt.id} value={rt.id}>
                        {rt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <Label className="text-[11px] font-semibold">Check-in</Label>
                <Input
                  type="date"
                  value={simCheckIn}
                  onChange={(e) => setSimCheckIn(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div>
                <Label className="text-[11px] font-semibold">Check-out</Label>
                <Input
                  type="date"
                  value={simCheckOut}
                  onChange={(e) => setSimCheckOut(e.target.value)}
                  className="mt-1 h-9 text-xs"
                />
              </div>

              <div>
                <Label className="text-[11px] font-semibold">Adults</Label>
                <Input
                  type="number"
                  min={1}
                  max={
                    simMode === "villa"
                      ? curPricing.villaMaxGuests
                      : curPricing.roomMaxGuests
                  }
                  value={simGuests}
                  onChange={(e) =>
                    setSimGuests(Math.max(1, Number(e.target.value) || 1))
                  }
                  className="mt-1 h-9 text-xs"
                />
              </div>
            </div>

            {simulatedStay ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground">
                    Direct Website Quote ({simulatedStay.directQuote.nights} nights)
                  </span>
                  <p className="text-2xl font-bold text-foreground">
                    {formatINR(simulatedStay.directQuote.totalAmount)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Avg {formatINR(simulatedStay.directQuote.nightRate)}/night
                    {simulatedStay.directQuote.extraGuestFee > 0
                      ? ` + ${formatINR(simulatedStay.directQuote.extraGuestFee)} extra adult fee`
                      : ""}
                  </p>
                </div>

                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-1">
                  <span className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
                    Equivalent {platform.shortName} Total
                  </span>
                  <p className="text-2xl font-bold text-emerald-900 dark:text-emerald-200">
                    {formatINR(simulatedStay.otaCalc.recommendedListPrice)}
                  </p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300">
                    Est. payout to you:{" "}
                    <strong>{formatINR(simulatedStay.otaCalc.netPayout)}</strong>
                  </p>
                </div>

                <div className="rounded-xl border border-gold/30 bg-gold/10 p-4 space-y-1">
                  <span className="text-[11px] font-semibold text-foreground">
                    Guest Incentive to Book Direct
                  </span>
                  <p className="text-2xl font-bold text-foreground">
                    Save {formatINR(simulatedStay.otaCalc.guestDirectSavings)}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {simulatedStay.directQuote.seasonalRulesApplied.length > 0
                      ? `Rules: ${simulatedStay.directQuote.seasonalRulesApplied.join(", ")}`
                      : simulatedStay.directQuote.hasWeekendRates
                      ? "Includes weekend pricing"
                      : "Standard weekday rate"}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground py-2">
                Select valid dates and adult count (within property/season rules) to preview stay totals.
              </p>
            )}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* SUB-TAB 2: COPY-READY LISTING KIT                                   */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {subTab === "listing-kit" && (
        <div className="space-y-5">
          {/* Kit Mode & Room Picker */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex rounded-xl bg-muted/50 p-1 border border-border">
                <button
                  type="button"
                  onClick={() => setKitMode("villa")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    kitMode === "villa"
                      ? "bg-card text-foreground shadow-xs border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Building2 className="h-3.5 w-3.5" />
                  Entire Villa Listing
                </button>
                <button
                  type="button"
                  onClick={() => setKitMode("room")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition",
                    kitMode === "room"
                      ? "bg-card text-foreground shadow-xs border border-border"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <BedDouble className="h-3.5 w-3.5" />
                  Individual Room Listing
                </button>
              </div>

              {kitMode === "room" && (
                <select
                  value={kitRoomTypeId}
                  onChange={(e) => setKitRoomTypeId(e.target.value)}
                  className="h-9 rounded-xl border border-border bg-background px-3 text-xs font-semibold text-foreground"
                >
                  {property.roomTypes.map((rt) => (
                    <option key={rt.id} value={rt.id}>
                      {rt.label} ({rt.count} unit{rt.count > 1 ? "s" : ""})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={downloadListingTxt}
                className="rounded-xl text-xs"
              >
                <Download className="mr-1.5 h-3.5 w-3.5" />
                Download .txt Pack
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() =>
                  copyText(
                    "full-pack",
                    listingKit.fullMarkdownPack,
                    "Full Listing Pack"
                  )
                }
                className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold"
              >
                {copiedKey === "full-pack" ? (
                  <Check className="mr-1.5 h-3.5 w-3.5" />
                ) : (
                  <Copy className="mr-1.5 h-3.5 w-3.5" />
                )}
                Copy Full Pack
              </Button>
            </div>
          </div>

          {/* Titles */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-base font-bold text-foreground">
                  Listing Titles (Tailored for {platform.name})
                </h3>
                <p className="text-xs text-muted-foreground">
                  Platform title limit: {platform.titleMaxChars} characters.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {listingKit.titles.map((t, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-border/80 bg-muted/20 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-muted-foreground">
                        {t.label}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-mono font-bold",
                          t.withinLimit
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                        )}
                      >
                        {t.length} / {platform.titleMaxChars} chars
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm font-bold text-foreground break-words">
                      {t.text}
                    </p>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => copyText(`title-${idx}`, t.text, "Title")}
                    className="shrink-0 rounded-lg text-xs self-end sm:self-center"
                  >
                    {copiedKey === `title-${idx}` ? (
                      <Check className="h-3.5 w-3.5 text-emerald-600 mr-1" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 mr-1" />
                    )}
                    Copy
                  </Button>
                </div>
              ))}
            </div>
          </div>

          {/* Copyable Content Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <CopyBlockCard
              title="Subtitle / Highlight Line"
              content={listingKit.subtitle}
              copied={copiedKey === "subtitle"}
              onCopy={() => copyText("subtitle", listingKit.subtitle, "Subtitle")}
            />

            <CopyBlockCard
              title="Room, Bed & Adult Capacity Specs"
              content={listingKit.spaceBreakdown}
              copied={copiedKey === "space"}
              onCopy={() =>
                copyText("space", listingKit.spaceBreakdown, "Room & capacity specs")
              }
            />

            <CopyBlockCard
              title="Full Property / Room Description"
              content={listingKit.description}
              copied={copiedKey === "desc"}
              onCopy={() =>
                copyText("desc", listingKit.description, "Description")
              }
              tall
            />

            <CopyBlockCard
              title="Amenities Checklist"
              content={listingKit.amenitiesChecklist}
              copied={copiedKey === "amenities"}
              onCopy={() =>
                copyText("amenities", listingKit.amenitiesChecklist, "Amenities")
              }
              tall
            />

            <CopyBlockCard
              title="House Rules, Check-in & Cancellation"
              content={listingKit.houseRulesAndPolicies}
              copied={copiedKey === "rules"}
              onCopy={() =>
                copyText(
                  "rules",
                  listingKit.houseRulesAndPolicies,
                  "House rules & policies"
                )
              }
            />

            <CopyBlockCard
              title="Address, Directions, GPS & GSTIN"
              content={listingKit.directionsAndTax}
              copied={copiedKey === "directions"}
              onCopy={() =>
                copyText(
                  "directions",
                  listingKit.directionsAndTax,
                  "Address & tax details"
                )
              }
            />
          </div>

          {/* Photo Upload Order & Captions */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div>
                <h3 className="font-serif text-base font-bold text-foreground flex items-center gap-2">
                  <Camera className="h-4 w-4 text-gold" />
                  Photo Upload Guide &amp; Captions ({photoItems.length} available)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {platform.photoOrderTip}
                </p>
              </div>
              {onNavigateTab && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onNavigateTab("media")}
                  className="rounded-xl text-xs shrink-0"
                >
                  Manage Photos
                  <ArrowUpRight className="ml-1 h-3.5 w-3.5" />
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {photoItems.slice(0, 12).map((photo, idx) => (
                <div
                  key={`${photo.url}-${idx}`}
                  className="rounded-xl border border-border bg-muted/20 p-3 flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold text-foreground">
                        #{idx + 1} · {photo.category}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {photo.source}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-foreground line-clamp-2">
                      {photo.caption}
                    </p>
                    <p className="font-mono text-[10px] text-muted-foreground truncate">
                      {photo.url}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        copyText(`cap-${idx}`, photo.caption, "Photo caption")
                      }
                      className="h-7 flex-1 text-[11px] rounded-lg"
                    >
                      {copiedKey === `cap-${idx}` ? (
                        <Check className="h-3 w-3 mr-1 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 mr-1" />
                      )}
                      Caption
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        copyText(`url-${idx}`, photo.url, "Image URL")
                      }
                      className="h-7 flex-1 text-[11px] rounded-lg"
                    >
                      {copiedKey === `url-${idx}` ? (
                        <Check className="h-3 w-3 mr-1 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3 mr-1" />
                      )}
                      URL
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════════════ */}
      {/* SUB-TAB 3: EXTRANET & VILLA/ROOM SYNC PLAYBOOK                      */}
      {/* ════════════════════════════════════════════════════════════════════ */}
      {subTab === "sync-guide" && (
        <div className="space-y-6">
          {/* Anti-Double-Booking Warning for Villa + Individual Rooms */}
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5 space-y-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-rose-700 dark:text-rose-300 text-sm">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              How to Avoid Double-Bookings When Selling Both Entire Villa &amp; Individual Rooms
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {platform.villaRoomSyncAdvice}
            </p>
            <p className="text-muted-foreground leading-relaxed">
              <strong className="text-foreground">Important iCal Timing Rule:</strong>{" "}
              External platforms poll imported `.ics` feeds every 15–180 minutes. Keep{" "}
              <strong className="text-foreground">Sync All Feeds</strong> active in Channel Manager whenever an OTA booking email arrives, and copy the{" "}
              <em>separate</em> Room Unit `.ics` URLs below for individual room listings. Always use canonical{" "}
              <code className="font-mono">https://www.vccottages.com</code> URLs (non-www redirects are blocked by Agoda/OTAs).
              {selectedPlatformId === "BOOKING_COM" && (
                <>
                  {" "}Notice these links include{" "}
                  <code className="font-mono">--for-booking</code> so VC Cottages never echoes Booking.com&apos;s own reservations back onto the same Booking.com unit (preventing Booking.com&apos;s iCal export suppression loop).
                </>
              )}
              {selectedPlatformId === "AGODA" && (
                <>
                  {" "}Notice these links include{" "}
                  <code className="font-mono">--for-agoda</code> so VC Cottages never echoes Agoda&apos;s own reservations back onto the same Agoda unit.{" "}
                  <strong className="text-foreground">Important Agoda Portal Limitation:</strong>{" "}
                  Agoda YCS / Partner Portal (<code className="font-mono">portal.agoda.com</code>) currently enforces a server-side domain restriction and rejects custom domains like <code className="font-mono">www.vccottages.com</code> (<code className="font-mono">Please enter a valid link</code>). Agoda <em>does</em> accept major OTA feeds (Airbnb, Booking.com, Expedia, Vrbo, and internal Agoda listings), so connect <strong>every Booking.com room `.ics` + Booking.com Villa `.ics` directly inside Agoda&apos;s Entire Villa listing</strong> as well, and block direct/desk website bookings manually in Agoda (or use an Agoda-certified API channel manager) unless Agoda Support whitelists <code className="font-mono">www.vccottages.com</code>. Also note Agoda only allows iCal sync on <strong className="text-foreground">1-unit listings</strong>.
                </>
              )}
            </p>
          </div>

          {/* Dedicated Export URLs for Entire Villa + Each Room Type */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div>
                <h3 className="font-serif text-base font-bold text-foreground flex items-center gap-2">
                  <CalendarRange className="h-4 w-4 text-emerald-600" />
                  {property.name} — Calendar Export URLs (.ics)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Paste these into {platform.name}&apos;s &ldquo;Import Calendar&rdquo; screen for each corresponding listing unit.
                </p>
              </div>
              {onNavigateTab && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onNavigateTab("channels")}
                  className="rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0"
                >
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                  Add OTA Feeds in Channel Manager
                </Button>
              )}
            </div>

            {/* Entire Villa Export URL */}
            <div className="rounded-xl border border-gold/40 bg-gold/5 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-gold" />
                  Entire Villa Listing Export Feed (blocks if Villa OR any Room is booked)
                </span>
                <span className="rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-bold text-foreground">
                  Entire {property.bedrooms}-BHK Villa
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  readOnly
                  value={villaExportUrl}
                  className="font-mono text-[11px] bg-background h-9 select-all"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    copyText("ics-villa", villaExportUrl, "Entire Villa .ics URL")
                  }
                  className="h-9 px-3 shrink-0 rounded-lg text-xs"
                >
                  {copiedKey === "ics-villa" ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600 mr-1" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 mr-1" />
                  )}
                  Copy
                </Button>
              </div>
            </div>

            {/* Individual Room Unit Export URLs (Recommended for Booking.com & Agoda 1-unit listings) */}
            <div className="space-y-2.5">
              <p className="text-xs font-bold text-foreground">
                Individual Physical Room Unit Feeds (Recommended — blocks on Entire Villa bookings or when that bedroom is booked)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {unitExportUrls.map((rm) => (
                  <div
                    key={rm.id}
                    className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        {rm.label}{rm.bed ? ` (${rm.bed})` : ""}
                      </span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-mono font-semibold text-muted-foreground">
                        {rm.id}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        readOnly
                        value={rm.url}
                        className="font-mono text-[11px] bg-background h-8 select-all"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          copyText(`ics-unit-${rm.id}`, rm.url, `${rm.label} (${rm.id}) .ics URL`)
                        }
                        className="h-8 px-2.5 shrink-0 rounded-lg text-xs"
                      >
                        {copiedKey === `ics-unit-${rm.id}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Individual Room Category Export URLs */}
            <div className="space-y-2.5 pt-2 border-t border-border/50">
              <p className="text-xs font-bold text-foreground">
                Room Category Export Feeds (blocks on Entire Villa bookings or when all units of that category are sold; add <code className="font-mono">?strict=1</code> to block on any 1 unit)
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {roomExportUrls.map((rt) => (
                  <div
                    key={rt.id}
                    className="rounded-xl border border-border bg-muted/25 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-foreground">
                        {rt.label}
                      </span>
                      <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                        {rt.count} bedroom{rt.count > 1 ? "s" : ""}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        readOnly
                        value={rt.url}
                        className="font-mono text-[11px] bg-background h-8 select-all"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          copyText(`ics-${rt.id}`, rt.url, `${rt.label} .ics URL`)
                        }
                        className="h-8 px-2.5 shrink-0 rounded-lg text-xs"
                      >
                        {copiedKey === `ics-${rt.id}` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Step-by-Step Platform Playbook */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: platform.brandColor }}
                />
                <h3 className="font-serif text-base font-bold text-foreground">
                  Step 1: Export VC Cottages → {platform.name}
                </h3>
              </div>
              <ol className="space-y-2.5 text-xs text-muted-foreground list-decimal list-inside">
                {platform.icalImportSteps.map((step, i) => (
                  <li key={i} className="leading-relaxed text-foreground/90">
                    {step}
                  </li>
                ))}
              </ol>
            </div>

            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: platform.brandColor }}
                />
                <h3 className="font-serif text-base font-bold text-foreground">
                  Step 2: Import {platform.name} → VC Cottages
                </h3>
              </div>
              <ol className="space-y-2.5 text-xs text-muted-foreground list-decimal list-inside">
                {platform.icalExportSteps.map((step, i) => (
                  <li key={i} className="leading-relaxed text-foreground/90">
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Platform Optimization Checklist */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
            <h3 className="font-serif text-base font-bold text-foreground flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {platform.name} Listing Optimization Tips
            </h3>
            <ul className="space-y-2 text-xs text-muted-foreground">
              {platform.listingTips.map((tip, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-gold shrink-0 mt-0.5" />
                  <span className="leading-relaxed text-foreground/90">{tip}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function CopyBlockCard({
  title,
  content,
  copied,
  onCopy,
  tall = false,
}: {
  title: string;
  content: string;
  copied: boolean;
  onCopy: () => void;
  tall?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
        <h4 className="font-serif text-sm font-bold text-foreground">{title}</h4>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={onCopy}
          className="h-7 px-2.5 rounded-lg text-[11px] shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 mr-1 text-emerald-600" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3 mr-1" />
              Copy
            </>
          )}
        </Button>
      </div>
      <pre
        className={cn(
          "whitespace-pre-wrap font-sans text-xs leading-relaxed text-muted-foreground bg-muted/25 rounded-xl p-3 border border-border/50 overflow-y-auto nice-scroll",
          tall ? "max-h-72" : "max-h-48"
        )}
      >
        {content}
      </pre>
    </div>
  );
}
