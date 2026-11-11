import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

// GET /api/blocked-dates — host only (internal reasons and management)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const blocked = await db.blockedDate.findMany({ orderBy: { date: "asc" } });
    return NextResponse.json({ blocked });
  } catch (e) {
    console.error("blocked GET error", e);
    return NextResponse.json({ blocked: [] }, { status: 500 });
  }
}

// POST /api/blocked-dates — host blocks a date (host only)
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const { date, reason } = await req.json();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? "")) {
      return NextResponse.json({ error: "Invalid date format." }, { status: 400 });
    }
    const blocked = await db.blockedDate.upsert({
      where: { date },
      update: { reason: reason ?? null },
      create: { date, reason: reason ?? null },
    });
    return NextResponse.json({ blocked });
  } catch (e) {
    console.error("blocked POST error", e);
    return NextResponse.json({ error: "Could not block date." }, { status: 500 });
  }
}

// DELETE /api/blocked-dates?date=YYYY-MM-DD — host only
export async function DELETE(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const date = req.nextUrl.searchParams.get("date");
    if (!date) {
      return NextResponse.json({ error: "date query param required." }, { status: 400 });
    }
    await db.blockedDate.deleteMany({ where: { date } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error("blocked DELETE error", e);
    return NextResponse.json({ error: "Could not unblock date." }, { status: 500 });
  }
}
