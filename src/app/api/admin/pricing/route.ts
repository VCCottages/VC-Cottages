import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { DEFAULT_PRICING, PropertyPricingData, SeasonalRuleData } from "@/lib/pricingEngine";
import { PropertyId } from "@/lib/store";

export const dynamic = "force-dynamic";

// GET /api/admin/pricing → host fetches all pricing configs + all seasonal rules (active & inactive)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const [pricingRows, seasonalRules] = await Promise.all([
      db.propertyPricing.findMany(),
      db.seasonalRule.findMany({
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
    console.error("GET /api/admin/pricing error:", err);
    return NextResponse.json({ error: "Failed to load pricing." }, { status: 500 });
  }
}

// PUT /api/admin/pricing → host updates base prices & weekend rules for a property
export async function PUT(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const propertyId = body.propertyId as PropertyId;
    if (propertyId !== "ooty-royal-misty" && propertyId !== "vc-royal-blossom") {
      return NextResponse.json({ error: "Invalid property ID." }, { status: 400 });
    }

    const villaNight = Math.max(1000, Number(body.villaNight) || DEFAULT_PRICING[propertyId].villaNight);
    const roomRates = body.roomRates && typeof body.roomRates === "object" ? body.roomRates : DEFAULT_PRICING[propertyId].roomRates;
    const extraGuestFee = Math.max(0, Number(body.extraGuestFee) || DEFAULT_PRICING[propertyId].extraGuestFee);
    const extraMattressFee = Math.max(0, Number(body.extraMattressFee) || DEFAULT_PRICING[propertyId].extraMattressFee);
    const villaIncludedGuests = Math.max(1, Number(body.villaIncludedGuests) || DEFAULT_PRICING[propertyId].villaIncludedGuests);
    const villaMaxGuests = Math.max(villaIncludedGuests, Number(body.villaMaxGuests) || DEFAULT_PRICING[propertyId].villaMaxGuests);
    const roomMaxGuests = Math.max(1, Number(body.roomMaxGuests) || DEFAULT_PRICING[propertyId].roomMaxGuests);
    const advancePercent = Math.min(100, Math.max(10, Number(body.advancePercent) || 25));

    const weekendPricingActive = Boolean(body.weekendPricingActive);
    const weekendType = body.weekendType === "FIXED_SURCHARGE" ? "FIXED_SURCHARGE" : "PERCENTAGE";
    const weekendValue = Math.max(0, Number(body.weekendValue) || 15);
    const weekendDays = String(body.weekendDays || "FRI,SAT").trim().toUpperCase();

    const updated = await db.propertyPricing.upsert({
      where: { propertyId },
      create: {
        propertyId,
        villaNight,
        roomRates,
        extraGuestFee,
        extraMattressFee,
        villaIncludedGuests,
        villaMaxGuests,
        roomMaxGuests,
        advancePercent,
        weekendPricingActive,
        weekendType,
        weekendValue,
        weekendDays,
      },
      update: {
        villaNight,
        roomRates,
        extraGuestFee,
        extraMattressFee,
        villaIncludedGuests,
        villaMaxGuests,
        roomMaxGuests,
        advancePercent,
        weekendPricingActive,
        weekendType,
        weekendValue,
        weekendDays,
      },
    });

    return NextResponse.json({ ok: true, pricing: updated });
  } catch (err) {
    console.error("PUT /api/admin/pricing error:", err);
    return NextResponse.json({ error: "Failed to update pricing." }, { status: 500 });
  }
}
