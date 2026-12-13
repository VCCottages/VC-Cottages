import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { DEFAULT_PRICING, PropertyPricingData, SeasonalRuleData, calculateDynamicQuote } from "@/lib/pricingEngine";
import { parseRoomSelectionsParam, type BookingMode } from "@/lib/cottage";
import { PropertyId } from "@/lib/store";

export const dynamic = "force-dynamic";

// GET /api/pricing → public endpoint returning active pricing for all properties & active seasonal rules,
// or computing an authoritative quote if stay parameters (checkIn, checkOut, mode, etc.) are supplied.
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const checkIn = searchParams.get("checkIn");
    const checkOut = searchParams.get("checkOut");
    const propertyId = (searchParams.get("propertyId") || "ooty-royal-misty") as PropertyId;
    const mode = (searchParams.get("mode") || "villa") as BookingMode;
    const roomTypeId = searchParams.get("roomTypeId") || undefined;
    const roomsParam = searchParams.get("rooms");
    const parsedRooms = roomsParam ? parseRoomSelectionsParam(roomsParam, propertyId) : [];
    const guests = Math.max(1, Number(searchParams.get("guests")) || 2);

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

    // If query parameters for a stay quote are provided, compute dynamic quote
    let quoteResult: ReturnType<typeof calculateDynamicQuote> = null;
    if (checkIn && checkOut) {
      quoteResult = calculateDynamicQuote(
        checkIn,
        checkOut,
        guests,
        mode,
        roomTypeId,
        propertyId,
        pricingMap[propertyId],
        rules,
        parsedRooms.length > 0 ? parsedRooms : undefined
      );
    }

    return NextResponse.json(
      {
        ok: true,
        pricing: pricingMap,
        rules,
        ...(quoteResult
          ? {
            totalAmount: quoteResult.totalAmount,
            baseAmount: quoteResult.baseAmount,
            extraGuestFee: quoteResult.extraGuestFee,
            advanceAmount: quoteResult.advanceAmount,
            dueAtStay: quoteResult.dueAtStay,
            nights: quoteResult.nights,
            nightRate: quoteResult.nightRate,
            roomCount: quoteResult.roomCount,
            roomBreakdown: quoteResult.roomBreakdown,
            breakdown: quoteResult.nightlyBreakdown,
          }
          : {}),
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
          Pragma: "no-cache",
          Expires: "0",
        },
      }
    );
  } catch (err) {
    console.error("GET /api/pricing error:", err);
    return NextResponse.json(
      {
        ok: true,
        pricing: DEFAULT_PRICING,
        rules: [],
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
        },
      }
    );
  }
}
