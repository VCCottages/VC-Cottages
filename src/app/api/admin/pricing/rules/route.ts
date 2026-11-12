import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// POST /api/admin/pricing/rules → host creates a new seasonal/peak pricing rule
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    const propertyId = String(body.propertyId ?? "all").trim();
    const startDate = String(body.startDate ?? "").trim();
    const endDate = String(body.endDate ?? "").trim();
    const ruleType = body.ruleType === "FIXED" ? "FIXED" : "PERCENTAGE";
    const percentageChange = Number(body.percentageChange ?? 20);
    const villaNightOverride = body.villaNightOverride ? Number(body.villaNightOverride) : null;
    const roomRatesOverride = body.roomRatesOverride && typeof body.roomRatesOverride === "object" ? body.roomRatesOverride : null;
    const minNights = body.minNights ? Math.max(1, Number(body.minNights)) : null;
    const weekendsOnly = Boolean(body.weekendsOnly);
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
    const color = String(body.color ?? "amber").trim();
    const notes = String(body.notes ?? "").trim().slice(0, 500);

    if (!name || name.length < 2) {
      return NextResponse.json({ error: "Season / period name is required." }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) {
      return NextResponse.json({ error: "Valid start and end dates (YYYY-MM-DD) are required." }, { status: 400 });
    }
    if (startDate > endDate) {
      return NextResponse.json({ error: "Start date must be on or before end date." }, { status: 400 });
    }

    const created = await db.seasonalRule.create({
      data: {
        name,
        propertyId,
        startDate,
        endDate,
        ruleType,
        percentageChange,
        villaNightOverride,
        roomRatesOverride,
        minNights,
        weekendsOnly,
        isActive,
        color,
        notes: notes || null,
      },
    });

    return NextResponse.json({ ok: true, rule: created });
  } catch (err) {
    console.error("POST /api/admin/pricing/rules error:", err);
    return NextResponse.json({ error: "Failed to create seasonal rule." }, { status: 500 });
  }
}
