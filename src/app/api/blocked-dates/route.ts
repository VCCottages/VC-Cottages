import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { eachNight } from "@/lib/cottage";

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

// POST /api/blocked-dates — host blocks a date or date range (host only)
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const body = await req.json();
    const reason = body.reason ?? "Owner hold";

    let datesToBlock: string[] = [];

    if (Array.isArray(body.dates) && body.dates.length > 0) {
      datesToBlock = body.dates.filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d));
    } else if (body.startDate && body.endDate) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(body.startDate) && /^\d{4}-\d{2}-\d{2}$/.test(body.endDate)) {
        datesToBlock = eachNight(body.startDate, body.endDate);
      }
    } else if (body.date && /^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      datesToBlock = [body.date];
    }

    if (datesToBlock.length === 0) {
      return NextResponse.json({ error: "Invalid date format or empty date range." }, { status: 400 });
    }

    // Upsert all dates
    const results = await Promise.all(
      datesToBlock.map((date) =>
        db.blockedDate.upsert({
          where: { date },
          update: { reason },
          create: { date, reason },
        })
      )
    );

    return NextResponse.json({ blocked: results, count: results.length });
  } catch (e) {
    console.error("blocked POST error", e);
    return NextResponse.json({ error: "Could not block date." }, { status: 500 });
  }
}

// DELETE /api/blocked-dates?date=YYYY-MM-DD or ?dates=d1,d2 — host only
export async function DELETE(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    let datesToDelete: string[] = [];
    const dateParam = req.nextUrl.searchParams.get("date");
    const datesParam = req.nextUrl.searchParams.get("dates");

    if (datesParam) {
      datesToDelete = datesParam.split(",").map((s) => s.trim()).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
    } else if (dateParam) {
      datesToDelete = [dateParam];
    } else {
      // Check body
      const body = await req.json().catch(() => null);
      if (body?.dates && Array.isArray(body.dates)) {
        datesToDelete = body.dates.filter((d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d));
      }
    }

    if (datesToDelete.length === 0) {
      return NextResponse.json({ error: "date or dates query param required." }, { status: 400 });
    }

    const res = await db.blockedDate.deleteMany({
      where: { date: { in: datesToDelete } },
    });

    return NextResponse.json({ ok: true, deletedCount: res.count });
  } catch (e) {
    console.error("blocked DELETE error", e);
    return NextResponse.json({ error: "Could not unblock date." }, { status: 500 });
  }
}
