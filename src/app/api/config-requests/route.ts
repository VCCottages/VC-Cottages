import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

type IncomingItem = {
  itemKey?: unknown;
  section?: unknown;
  label?: unknown;
  currentValue?: unknown;
  requestedValue?: unknown;
};

// GET /api/config-requests → saved client responses (host only — owner contact data)
export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();
  try {
    const requests = await db.configRequest.findMany({
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ requests });
  } catch (e) {
    console.error("config-requests GET error", e);
    return NextResponse.json({ requests: [] }, { status: 500 });
  }
}

// POST /api/config-requests → save a batch of client changes/selections
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const clientName: string = String(body.clientName ?? "").trim();
    const clientContact: string = String(body.clientContact ?? "").trim();
    const items: IncomingItem[] = Array.isArray(body.items) ? body.items : [];

    if (!clientName || clientName.length < 2) {
      return NextResponse.json(
        { error: "Please tell us your name before saving." },
        { status: 400 }
      );
    }
    if (!clientContact || clientContact.length < 5) {
      return NextResponse.json(
        { error: "A phone / WhatsApp number or email is required so we can confirm the changes." },
        { status: 400 }
      );
    }

    const clean = items
      .map((it) => ({
        itemKey: String(it.itemKey ?? "").trim(),
        section: String(it.section ?? "").trim().slice(0, 80),
        label: String(it.label ?? "").trim().slice(0, 160),
        currentValue: String(it.currentValue ?? "").trim().slice(0, 1000),
        requestedValue: String(it.requestedValue ?? "").trim().slice(0, 1000),
      }))
      .filter((it) => it.itemKey && it.label && it.requestedValue)
      .slice(0, 100); // safety cap

    if (clean.length === 0) {
      return NextResponse.json(
        { error: "Nothing to save yet — type a new value or pick an option first." },
        { status: 400 }
      );
    }

    const created = await db.$transaction(
      clean.map((it) =>
        db.configRequest.create({
          data: { ...it, clientName, clientContact, status: "NEW" },
        })
      )
    );

    return NextResponse.json({
      saved: created.length,
      requests: created.map((r) => ({
        id: r.id,
        itemKey: r.itemKey,
        label: r.label,
        requestedValue: r.requestedValue,
      })),
    });
  } catch (e) {
    console.error("config-requests POST error", e);
    return NextResponse.json(
      { error: "Server error — please try again." },
      { status: 500 }
    );
  }
}
