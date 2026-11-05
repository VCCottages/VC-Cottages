import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { isHost, hostUnauthorized } from "@/lib/hostAuth";
import { sendPushToSubscription } from "@/lib/push";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!isHost(req)) return hostUnauthorized();

  try {
    const body = await req.json();
    const { subscription, userAgent } = body;

    if (
      !subscription ||
      typeof subscription.endpoint !== "string" ||
      !subscription.keys ||
      typeof subscription.keys.p256dh !== "string" ||
      typeof subscription.keys.auth !== "string"
    ) {
      return NextResponse.json({ error: "Invalid push subscription object." }, { status: 400 });
    }

    const { endpoint } = subscription;
    const { p256dh, auth } = subscription.keys;

    // Upsert the subscription so re-subscribing on the same browser doesn't duplicate
    const saved = await db.pushSubscription.upsert({
      where: { endpoint },
      create: {
        endpoint,
        p256dh,
        auth,
        userAgent: typeof userAgent === "string" ? userAgent.slice(0, 250) : null,
      },
      update: {
        p256dh,
        auth,
        userAgent: typeof userAgent === "string" ? userAgent.slice(0, 250) : null,
      },
    });

    // Send immediate confirmation push notification to this device
    sendPushToSubscription(
      { endpoint, keys: { p256dh, auth } },
      {
        title: "Host Push Notifications Activated! 🔔",
        body: "Your device is now connected. You will receive instant alerts for bookings and inquiries.",
        url: "/admin",
        tag: "vc-push-welcome",
      }
    ).catch((err) => console.error("Welcome push notification failed:", err));

    return NextResponse.json({ success: true, id: saved.id });
  } catch (error) {
    console.error("push subscribe error:", error);
    return NextResponse.json({ error: "Failed to save push subscription." }, { status: 500 });
  }
}
