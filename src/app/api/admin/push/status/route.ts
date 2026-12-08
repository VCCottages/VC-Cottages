import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const subscriptions = await db.pushSubscription.findMany({
      orderBy: { updatedAt: "desc" },
      select: {
        id: true,
        endpoint: true,
        userAgent: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    const devices = subscriptions.map((s) => ({
      id: s.id,
      userAgent: s.userAgent,
      endpointPreview: `${s.endpoint.slice(0, 38)}…${s.endpoint.slice(-12)}`,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
    }));

    return NextResponse.json({
      deviceCount: subscriptions.length,
      latestActivity: subscriptions[0]?.updatedAt ?? null,
      latestAgent: subscriptions[0]?.userAgent ?? null,
      devices,
    });
  } catch (error) {
    console.error("push status error:", error);
    return NextResponse.json(
      { deviceCount: 0, latestActivity: null, devices: [] },
      { status: 500 }
    );
  }
}
