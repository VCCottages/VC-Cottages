import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const id = body.id ? String(body.id) : "";
    const endpoint = body.endpoint ? String(body.endpoint) : "";

    if (!id && !endpoint) {
      return NextResponse.json({ error: "Device ID or endpoint is required." }, { status: 400 });
    }

    if (id) {
      await db.pushSubscription.deleteMany({ where: { id } });
    } else {
      await db.pushSubscription.deleteMany({ where: { endpoint } });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("push unsubscribe error:", error);
    return NextResponse.json({ error: "Failed to unsubscribe." }, { status: 500 });
  }
}
