import { NextRequest, NextResponse } from "next/server";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { syncChannelFeeds } from "@/lib/channelSync";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/channels/sync
 * Syncs one or all active channel feeds
 * Body: { feedId?: string, onlyIfStaleMinutes?: number }
 */
export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json().catch(() => ({}));
    const { feedId, onlyIfStaleMinutes } = body;

    const result = await syncChannelFeeds({
      feedId: typeof feedId === "string" ? feedId : undefined,
      onlyIfStaleMinutes:
        typeof onlyIfStaleMinutes === "number" ? onlyIfStaleMinutes : undefined,
    });

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error in channels sync API:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
