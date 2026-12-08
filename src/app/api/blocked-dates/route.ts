import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { eachNight } from "@/lib/cottage";

export const dynamic = "force-dynamic";

function normalizePropertyId(raw: unknown): "all" | "ooty-royal-misty" | "vc-royal-blossom" {
  if (raw === "ooty-royal-misty" || raw === "vc-royal-blossom") return raw;
  return "all";
}

// GET /api/blocked-dates — host only (optional ?propertyId= filter)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const propertyParam = req.nextUrl.searchParams.get("propertyId");
    const where =
      propertyParam && propertyParam !== "ALL"
        ? { propertyId: { in: ["all", normalizePropertyId(propertyParam)] } }
        : undefined;

    const blocked = await db.blockedDate.findMany({
      where,
      orderBy: { date: "asc" },
    });
    return NextResponse.json({ blocked });
  } catch (e) {
    console.error("blocked GET error", e);
    return NextResponse.json({ blocked: [] }, { status: 500 });
  }
}

// POST /api/blocked-dates — host blocks a date or date range (per-property or all)
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const body = await req.json();
    const reason = String(body.reason ?? "Owner hold").trim().slice(0, 200) || "Owner hold";
    const propertyId = normalizePropertyId(body.propertyId);

    let datesToBlock: string[] = [];

    if (Array.isArray(body.dates) && body.dates.length > 0) {
      datesToBlock = body.dates.filter((d: unknown) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d));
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

    const results = await Promise.all(
      datesToBlock.map((date) =>
        db.blockedDate.upsert({
          where: { propertyId_date: { propertyId, date } },
          update: { reason },
          create: { propertyId, date, reason },
        })
      )
    );

    return NextResponse.json({ blocked: results, count: results.length });
  } catch (e) {
    console.error("blocked POST error", e);
    return NextResponse.json({ error: "Could not block date." }, { status: 500 });
  }
}

// DELETE /api/blocked-dates?id=... or ?date=YYYY-MM-DD&propertyId=... or ?dates=d1,d2 — host only
export async function DELETE(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const idParam = req.nextUrl.searchParams.get("id");
    const dateParam = req.nextUrl.searchParams.get("date");
    const datesParam = req.nextUrl.searchParams.get("dates");
    const propertyParam = req.nextUrl.searchParams.get("propertyId");

    if (idParam) {
      await db.blockedDate.delete({ where: { id: idParam } });
      return NextResponse.json({ ok: true, deletedCount: 1 });
    }

    const body = await req.json().catch(() => null);
    if (body?.id) {
      await db.blockedDate.delete({ where: { id: String(body.id) } });
      return NextResponse.json({ ok: true, deletedCount: 1 });
    }

    let datesToDelete: string[] = [];
    if (datesParam) {
      datesToDelete = datesParam
        .split(",")
        .map((s) => s.trim())
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d));
    } else if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
      datesToDelete = [dateParam];
    } else if (body?.dates && Array.isArray(body.dates)) {
      datesToDelete = body.dates.filter((d: unknown) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d));
    }

    if (datesToDelete.length === 0) {
      return NextResponse.json({ error: "id, date, or dates param required." }, { status: 400 });
    }

    const propRaw = propertyParam ?? body?.propertyId;
    const whereClause: { date: { in: string[] }; propertyId?: string | { in: string[] } } = {
      date: { in: datesToDelete },
    };

    if (propRaw && propRaw !== "ALL") {
      const normalized = normalizePropertyId(propRaw);
      whereClause.propertyId = normalized === "all" ? "all" : { in: [normalized, "all"] };
    }

    const res = await db.blockedDate.deleteMany({
      where: whereClause,
    });

    return NextResponse.json({ ok: true, deletedCount: res.count });
  } catch (e) {
    console.error("blocked DELETE error", e);
    return NextResponse.json({ error: "Could not unblock date." }, { status: 500 });
  }
}
