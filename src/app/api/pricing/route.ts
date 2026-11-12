import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { DEFAULT_PRICING, PropertyPricingData, SeasonalRuleData } from "@/lib/pricingEngine";
import { PropertyId } from "@/lib/store";

export const dynamic = "force-dynamic";

// GET /api/pricing → public endpoint returning active pricing for all properties & active seasonal rules
export async function GET() {
  try {
    const [pricingRows, seasonalRules] = await Promise.all([
      db.propertyPricing.findMany(),
      db.seasonalRule.findMany({
        where: { isActive: true },
        orderBy: { startDate: "asc" },
      }),
    ]);

    const pricingMap: Record<PropertyId, PropertyPricingData> = {
      "ooty-royal-misty": { ...DEFAULT_PRICING["ooty-royal-misty"] },
      "vc-royal-blossom": { ...DEFAULT_PRICING["vc-royal-blossom"] },
    };

    for (const row of pricingRows) {
      const pid = row.propertyId as PropertyId;
      if (pricingMap[pid]) {
        pricingMap[pid] = {
          id: row.id,
          propertyId: pid,
          villaNight: row.villaNight,
          roomRates: (row.roomRates as Record<string, number>) || pricingMap[pid].roomRates,
          extraGuestFee: row.extraGuestFee,
          extraMattressFee: row.extraMattressFee,
          villaIncludedGuests: row.villaIncludedGuests,
          villaMaxGuests: row.villaMaxGuests,
          roomMaxGuests: row.roomMaxGuests,
          advancePercent: row.advancePercent,
          weekendPricingActive: row.weekendPricingActive,
          weekendType: row.weekendType as "PERCENTAGE" | "FIXED_SURCHARGE",
          weekendValue: row.weekendValue,
          weekendDays: row.weekendDays,
        };
      }
    }

    const rules: SeasonalRuleData[] = seasonalRules.map((r) => ({
      id: r.id,
      name: r.name,
      propertyId: r.propertyId,
      startDate: r.startDate,
      endDate: r.endDate,
      ruleType: r.ruleType as "PERCENTAGE" | "FIXED",
      percentageChange: r.percentageChange,
      villaNightOverride: r.villaNightOverride,
      roomRatesOverride: r.roomRatesOverride as Record<string, number> | null,
      minNights: r.minNights,
      weekendsOnly: r.weekendsOnly,
      isActive: r.isActive,
      color: r.color,
      notes: r.notes,
    }));

    return NextResponse.json({ ok: true, pricing: pricingMap, rules });
  } catch (err) {
    console.error("GET /api/pricing error:", err);
    return NextResponse.json({
      ok: true,
      pricing: DEFAULT_PRICING,
      rules: [],
    });
  }
}
