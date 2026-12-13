import { PropertyId } from "./store";
import {
  getProperty,
  nightsBetween,
  minNightsFor,
  maxGuestsFor,
  roomTypeById,
  resolveRoomSelections,
  totalSelectedRooms,
  type BookingMode,
  type RoomSelectionItem,
} from "./cottage";

export type PropertyPricingData = {
  id?: string;
  propertyId: PropertyId;
  villaNight: number;
  roomRates: Record<string, number>;
  extraGuestFee: number;
  extraMattressFee: number;
  villaIncludedGuests: number;
  villaMaxGuests: number;
  roomMaxGuests: number;
  advancePercent: number;
  weekendPricingActive: boolean;
  weekendType: "PERCENTAGE" | "FIXED_SURCHARGE";
  weekendValue: number;
  weekendDays: string; // e.g. "FRI,SAT"
};

export type SeasonalRuleData = {
  id: string;
  name: string;
  propertyId: string; // "all" | "ooty-royal-misty" | "vc-royal-blossom"
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  ruleType: "PERCENTAGE" | "FIXED";
  percentageChange: number;
  villaNightOverride?: number | null;
  roomRatesOverride?: Record<string, number> | null;
  minNights?: number | null;
  weekendsOnly: boolean;
  isActive: boolean;
  color?: string | null;
  notes?: string | null;
};

// ── Built-in Baseline Defaults (Matches cottage.ts rates) ──
export const DEFAULT_PRICING: Record<PropertyId, PropertyPricingData> = {
  "ooty-royal-misty": {
    propertyId: "ooty-royal-misty",
    villaNight: 16000,
    roomRates: {
      "gf-bedroom": 2750,
      "ff-balcony": 3250,
      "ff-master-suite": 3750,
    },
    extraGuestFee: 500,
    extraMattressFee: 500,
    villaIncludedGuests: 10,
    villaMaxGuests: 15,
    roomMaxGuests: 3,
    advancePercent: 25,
    weekendPricingActive: false,
    weekendType: "PERCENTAGE",
    weekendValue: 15,
    weekendDays: "FRI,SAT",
  },
  "vc-royal-blossom": {
    propertyId: "vc-royal-blossom",
    villaNight: 12500,
    roomRates: {
      "rb-gf-bedroom": 2500,
      "rb-ff-balcony": 3000,
    },
    extraGuestFee: 500,
    extraMattressFee: 500,
    villaIncludedGuests: 12,
    villaMaxGuests: 16,
    roomMaxGuests: 3,
    advancePercent: 25,
    weekendPricingActive: false,
    weekendType: "PERCENTAGE",
    weekendValue: 15,
    weekendDays: "FRI,SAT",
  },
};

// ── Dynamic Rate Helpers (Single Source of Truth) ──

export function getDynamicVillaRate(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): number {
  if (pricingConfig && pricingConfig[propertyId]?.villaNight) {
    return pricingConfig[propertyId].villaNight;
  }
  return DEFAULT_PRICING[propertyId]?.villaNight ?? 16000;
}

export function getDynamicRoomStartingRate(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): number {
  const pConfig = pricingConfig?.[propertyId];
  if (pConfig && pConfig.roomRates && Object.values(pConfig.roomRates).length > 0) {
    return Math.min(...Object.values(pConfig.roomRates));
  }
  const defaultRates = DEFAULT_PRICING[propertyId]?.roomRates;
  if (defaultRates && Object.values(defaultRates).length > 0) {
    return Math.min(...Object.values(defaultRates));
  }
  return propertyId === "vc-royal-blossom" ? 2500 : 3500;
}

export function getDynamicRoomRate(
  propertyId: PropertyId,
  roomTypeId: string,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): number {
  const pConfig = pricingConfig?.[propertyId];
  if (pConfig?.roomRates && pConfig.roomRates[roomTypeId] !== undefined) {
    return pConfig.roomRates[roomTypeId];
  }
  return DEFAULT_PRICING[propertyId]?.roomRates?.[roomTypeId] ?? 3500;
}

export function getDynamicExtraMattressFee(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): number {
  return pricingConfig?.[propertyId]?.extraMattressFee ?? DEFAULT_PRICING[propertyId]?.extraMattressFee ?? 750;
}

export function getDynamicExtraGuestFee(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): number {
  return pricingConfig?.[propertyId]?.extraGuestFee ?? DEFAULT_PRICING[propertyId]?.extraGuestFee ?? 500;
}

export function getDynamicVillaIncludedGuests(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): number {
  return (
    pricingConfig?.[propertyId]?.villaIncludedGuests ??
    DEFAULT_PRICING[propertyId]?.villaIncludedGuests ??
    getProperty(propertyId).pricing.villaIncludedGuests
  );
}

export function getDynamicVillaMaxGuests(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): number {
  return (
    pricingConfig?.[propertyId]?.villaMaxGuests ??
    DEFAULT_PRICING[propertyId]?.villaMaxGuests ??
    getProperty(propertyId).pricing.villaMaxGuests
  );
}

export function getDynamicRoomMaxGuests(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): number {
  return (
    pricingConfig?.[propertyId]?.roomMaxGuests ??
    DEFAULT_PRICING[propertyId]?.roomMaxGuests ??
    getProperty(propertyId).pricing.roomMaxGuests
  );
}

export function getDynamicMaxGuests(
  mode: BookingMode,
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null,
  roomCount: number = 1
): number {
  return mode === "room"
    ? getDynamicRoomMaxGuests(propertyId, pricingConfig) * Math.max(1, roomCount)
    : getDynamicVillaMaxGuests(propertyId, pricingConfig);
}

export function getDynamicFloorGuideText(
  propertyId: PropertyId,
  pricingConfig?: Record<PropertyId, PropertyPricingData> | null
): string {
  const prop = getProperty(propertyId);
  const gf = prop.floors.find((f) => f.id === "ground");
  const ff = prop.floors.find((f) => f.id === "first");

  const gfRates = (gf?.rooms || []).map((r) => getDynamicRoomRate(propertyId, r.roomTypeId, pricingConfig));
  const ffRates = (ff?.rooms || []).map((r) => getDynamicRoomRate(propertyId, r.roomTypeId, pricingConfig));

  const formatRange = (rates: number[]) => {
    if (!rates.length) return "";
    const min = Math.min(...rates);
    const max = Math.max(...rates);
    return min === max
      ? `₹${min.toLocaleString("en-IN")}`
      : `₹${min.toLocaleString("en-IN")} – ₹${max.toLocaleString("en-IN")}`;
  };

  const gfPart = gf ? `Ground floor has ${gf.rooms.length} bedrooms (${formatRange(gfRates)})` : "";
  const ffPart = ff ? `first floor has ${ff.rooms.length} bedrooms (${formatRange(ffRates)})` : "";

  return [gfPart, ffPart].filter(Boolean).join(", ") + " — breakfast included.";
}

const DAY_CODES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;
const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export type NightlyRateBreakdown = {
  date: string; // YYYY-MM-DD
  dayName: string; // "Fri"
  baseRate: number;
  finalRate: number;
  isWeekend: boolean;
  ruleName?: string;
  ruleType?: "SEASONAL" | "WEEKEND";
  adjustmentText?: string;
};

export type RoomQuoteLine = {
  roomTypeId: string;
  label: string;
  quantity: number;
  nightRate: number;
  subtotal: number;
};

export type DynamicQuote = {
  mode: BookingMode;
  nights: number;
  roomCount: number;
  roomBreakdown?: RoomQuoteLine[];
  nightRate: number; // average nightly base
  baseAmount: number;
  extraGuests: number;
  extraGuestFee: number;
  cleaningFee: number;
  serviceFee: number;
  totalAmount: number;
  advanceAmount: number;
  dueAtStay: number;
  minNightsRequired: number;
  nightlyBreakdown: NightlyRateBreakdown[];
  seasonalRulesApplied: string[];
  hasWeekendRates: boolean;
  hasSeasonalRates: boolean;
};

/** Get day of week code from YYYY-MM-DD date string safely. */
export function getDayCode(dateStr: string): typeof DAY_CODES[number] {
  const parts = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return DAY_CODES[d.getUTCDay()];
}

export function getDayLabel(dateStr: string): string {
  const parts = dateStr.split("-").map(Number);
  const d = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2]));
  return DAY_LABELS[d.getUTCDay()];
}

/**
 * Calculates the exact nightly rate for a single night considering
 * base rate, weekend surcharges, and active seasonal/peak rules.
 */
export function calculateNightRate(
  date: string,
  mode: BookingMode,
  roomTypeId: string | undefined | null,
  propertyId: PropertyId,
  pricingConfig?: PropertyPricingData | null,
  seasonalRules: SeasonalRuleData[] = []
): NightlyRateBreakdown {
  const config = pricingConfig ?? DEFAULT_PRICING[propertyId];
  const dayCode = getDayCode(date);
  const dayLabel = getDayLabel(date);

  // 1. Determine baseline rate for this stay mode
  let baseRate: number;
  if (mode === "room") {
    const fallbackRoom = roomTypeById(roomTypeId);
    baseRate = config.roomRates[roomTypeId || ""] ?? fallbackRoom.rate;
  } else {
    baseRate = config.villaNight;
  }

  // 2. Check if this night falls into an active seasonal / peak rule
  // Rule matches if date is within [startDate, endDate] and property matches
  const applicableRules = seasonalRules.filter((r) => {
    if (!r.isActive) return false;
    if (r.propertyId !== "all" && r.propertyId !== propertyId) return false;
    if (date < r.startDate || date > r.endDate) return false;
    if (r.weekendsOnly) {
      const isWeekendDay = config.weekendDays.includes(dayCode);
      if (!isWeekendDay) return false;
    }
    return true;
  });

  // Pick the most specific or primary rule (property-specific takes precedence over "all")
  const matchedRule = applicableRules.sort((a, b) => {
    if (a.propertyId === propertyId && b.propertyId === "all") return -1;
    if (b.propertyId === propertyId && a.propertyId === "all") return 1;
    return b.percentageChange - a.percentageChange;
  })[0];

  let finalRate = baseRate;
  let ruleName: string | undefined;
  let ruleType: "SEASONAL" | "WEEKEND" | undefined;
  let adjustmentText: string | undefined;

  const isWeekendDay = config.weekendDays.split(",").map((s) => s.trim().toUpperCase()).includes(dayCode);

  if (matchedRule) {
    ruleName = matchedRule.name;
    ruleType = "SEASONAL";
    if (matchedRule.ruleType === "FIXED") {
      if (mode === "villa" && matchedRule.villaNightOverride) {
        finalRate = matchedRule.villaNightOverride;
        adjustmentText = `Fixed: ₹${finalRate.toLocaleString("en-IN")}`;
      } else if (mode === "room" && matchedRule.roomRatesOverride && roomTypeId && matchedRule.roomRatesOverride[roomTypeId]) {
        finalRate = matchedRule.roomRatesOverride[roomTypeId];
        adjustmentText = `Fixed: ₹${finalRate.toLocaleString("en-IN")}`;
      } else {
        const factor = 1 + matchedRule.percentageChange / 100;
        finalRate = Math.round(baseRate * factor);
        adjustmentText = `${matchedRule.percentageChange >= 0 ? "+" : ""}${matchedRule.percentageChange}%`;
      }
    } else {
      const factor = 1 + matchedRule.percentageChange / 100;
      finalRate = Math.round(baseRate * factor);
      adjustmentText = `${matchedRule.percentageChange >= 0 ? "+" : ""}${matchedRule.percentageChange}%`;
    }
  } else if (config.weekendPricingActive && isWeekendDay) {
    ruleType = "WEEKEND";
    ruleName = "Weekend Rate";
    if (config.weekendType === "PERCENTAGE") {
      finalRate = Math.round(baseRate * (1 + config.weekendValue / 100));
      adjustmentText = `+${config.weekendValue}%`;
    } else {
      finalRate = baseRate + config.weekendValue;
      adjustmentText = `+₹${config.weekendValue.toLocaleString("en-IN")}`;
    }
  }

  return {
    date,
    dayName: dayLabel,
    baseRate,
    finalRate,
    isWeekend: isWeekendDay,
    ruleName,
    ruleType,
    adjustmentText,
  };
}

/**
 * Calculates a full dynamic stay quote across all nights from checkIn to checkOut.
 */
export function calculateDynamicQuote(
  checkIn: string,
  checkOut: string,
  guests: number,
  mode: BookingMode = "villa",
  roomTypeId?: string | null,
  propertyId: PropertyId = "ooty-royal-misty",
  pricingConfig?: PropertyPricingData | null,
  seasonalRules: SeasonalRuleData[] = [],
  roomSelections?: RoomSelectionItem[] | null
): DynamicQuote | null {
  const prop = getProperty(propertyId);
  const config = pricingConfig ?? DEFAULT_PRICING[propertyId];
  const nights = nightsBetween(checkIn, checkOut);

  const resolvedSelections =
    mode === "room" ? resolveRoomSelections(roomSelections, propertyId, roomTypeId) : [];
  const roomCount = mode === "room" ? totalSelectedRooms(resolvedSelections) : prop.bedrooms;
  if (mode === "room" && roomCount < 1) {
    return null;
  }

  // Determine minimum nights required (checking seasonal rules that touch this stay)
  let minNightsRequired = minNightsFor(mode, propertyId);
  const matchedRules = seasonalRules.filter((r) => {
    if (!r.isActive) return false;
    if (r.propertyId !== "all" && r.propertyId !== propertyId) return false;
    return checkIn <= r.endDate && checkOut > r.startDate;
  });

  for (const rule of matchedRules) {
    if (rule.minNights && rule.minNights > minNightsRequired) {
      minNightsRequired = rule.minNights;
    }
  }

  const maxGuests =
    mode === "room" ? config.roomMaxGuests * roomCount : config.villaMaxGuests;

  if (nights < minNightsRequired || nights > prop.maxNights || guests < 1 || guests > maxGuests) {
    return null;
  }

  // Iterate night by night
  const breakdown: NightlyRateBreakdown[] = [];
  const seasonalSet = new Set<string>();
  const roomSubtotalMap = new Map<string, number>();
  let hasWeekendRates = false;
  let hasSeasonalRates = false;
  let baseAmount = 0;

  let cur = new Date(checkIn + "T00:00:00Z");
  const end = new Date(checkOut + "T00:00:00Z");

  while (cur < end) {
    const dStr = cur.toISOString().slice(0, 10);

    if (mode === "room") {
      let dayBase = 0;
      let dayFinal = 0;
      let dayIsWeekend = false;
      let dayRuleName: string | undefined;
      let dayRuleType: "SEASONAL" | "WEEKEND" | undefined;
      let dayAdjustmentText: string | undefined;

      for (const sel of resolvedSelections) {
        const nRate = calculateNightRate(dStr, "room", sel.roomTypeId, propertyId, config, seasonalRules);
        const unitSubtotal = nRate.finalRate * sel.quantity;
        dayBase += nRate.baseRate * sel.quantity;
        dayFinal += unitSubtotal;
        roomSubtotalMap.set(sel.roomTypeId, (roomSubtotalMap.get(sel.roomTypeId) ?? 0) + unitSubtotal);
        if (nRate.isWeekend) dayIsWeekend = true;
        if (nRate.ruleType === "SEASONAL" && nRate.ruleName) {
          seasonalSet.add(nRate.ruleName);
          hasSeasonalRates = true;
          dayRuleName = dayRuleName ?? nRate.ruleName;
          dayRuleType = "SEASONAL";
          dayAdjustmentText = dayAdjustmentText ?? nRate.adjustmentText;
        } else if (nRate.ruleType === "WEEKEND") {
          hasWeekendRates = true;
          if (!dayRuleType) {
            dayRuleName = nRate.ruleName;
            dayRuleType = "WEEKEND";
            dayAdjustmentText = nRate.adjustmentText;
          }
        }
      }

      breakdown.push({
        date: dStr,
        dayName: getDayLabel(dStr),
        baseRate: dayBase,
        finalRate: dayFinal,
        isWeekend: dayIsWeekend,
        ruleName: dayRuleName,
        ruleType: dayRuleType,
        adjustmentText: dayAdjustmentText,
      });
      baseAmount += dayFinal;
    } else {
      const night = calculateNightRate(dStr, mode, roomTypeId, propertyId, config, seasonalRules);
      breakdown.push(night);
      baseAmount += night.finalRate;

      if (night.ruleType === "SEASONAL" && night.ruleName) {
        seasonalSet.add(night.ruleName);
        hasSeasonalRates = true;
      }
      if (night.ruleType === "WEEKEND") {
        hasWeekendRates = true;
      }
    }

    cur.setUTCDate(cur.getUTCDate() + 1);
  }

  const roomBreakdown: RoomQuoteLine[] | undefined =
    mode === "room"
      ? resolvedSelections.map((sel) => {
        const rt = prop.roomTypes.find((r) => r.id === sel.roomTypeId) ?? roomTypeById(sel.roomTypeId);
        const subtotal = roomSubtotalMap.get(sel.roomTypeId) ?? 0;
        return {
          roomTypeId: sel.roomTypeId,
          label: rt.label,
          quantity: sel.quantity,
          nightRate: nights > 0 ? Math.round(subtotal / nights / sel.quantity) : (config.roomRates[rt.id] ?? rt.rate),
          subtotal,
        };
      })
      : undefined;

  // Extra guest or extra mattress calculation
  const included = mode === "room" ? 2 * roomCount : config.villaIncludedGuests;
  const extraFeePerGuest = mode === "room" ? config.extraMattressFee : config.extraGuestFee;
  const extraGuests = Math.max(0, guests - included);
  const extraGuestFee = extraGuests * extraFeePerGuest * nights;

  const totalAmount = baseAmount + extraGuestFee;
  const advancePercent = config.advancePercent || 25;
  const advanceAmount = Math.round(totalAmount * (advancePercent / 100));
  const dueAtStay = totalAmount - advanceAmount;
  const nightRate = nights > 0 ? Math.round(baseAmount / nights) : 0;

  return {
    mode,
    nights,
    roomCount,
    roomBreakdown,
    nightRate,
    baseAmount,
    extraGuests,
    extraGuestFee,
    cleaningFee: 0,
    serviceFee: 0,
    totalAmount,
    advanceAmount,
    dueAtStay,
    minNightsRequired,
    nightlyBreakdown: breakdown,
    seasonalRulesApplied: Array.from(seasonalSet),
    hasWeekendRates,
    hasSeasonalRates,
  };
}
