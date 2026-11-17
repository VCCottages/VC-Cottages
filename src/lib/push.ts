import webpush from "web-push";
import { db } from "./db";

const DEFAULT_PUBLIC_KEY =
  "BJ5k3FqjGu3-fSS92qi_5b4VGOzO-2AlSgKc_yPiWVR-jv92dYnZhibvZyKCKrL-WBa-6clR1y9F_XC4SMHqwu0";
const DEFAULT_PRIVATE_KEY = "TTwfdQxCThNVaeF8dLb1EvFF-oJfkP8HzvTyHbySSu8";
const DEFAULT_SUBJECT = "mailto:vccottageooty@gmail.com";

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || DEFAULT_PUBLIC_KEY;
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY || DEFAULT_PRIVATE_KEY;
const vapidSubject = process.env.VAPID_SUBJECT || DEFAULT_SUBJECT;

export function ensureVapid(): void {
  try {
    if (vapidPublicKey && vapidPrivateKey) {
      webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);
    }
  } catch (e) {
    console.error("VAPID initialization error:", e);
  }
}

// Initial set
ensureVapid();

export function getVapidPublicKey(): string {
  ensureVapid();
  return vapidPublicKey;
}

export interface PushNotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  url?: string;
  tag?: string;
  data?: Record<string, unknown>;
}

/**
 * Dispatches a web push notification to all subscribed admin devices.
 * Automatically prunes expired subscriptions (HTTP 410 Gone / 404 Not Found).
 */
export async function sendPushNotificationToAdmins(
  payload: PushNotificationPayload
): Promise<{ sent: number; failed: number; total: number }> {
  try {
    ensureVapid();
    const subscriptions = await db.pushSubscription.findMany();
    if (!subscriptions.length) {
      return { sent: 0, failed: 0, total: 0 };
    }

    const notificationData = JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: payload.icon || "/icons/icon-192.png",
      badge: payload.badge || "/icons/badge-72.png",
      url: payload.url || "/admin",
      tag: payload.tag || `vc-${Date.now()}`,
      data: payload.data || {},
    });

    let sent = 0;
    let failed = 0;

    await Promise.allSettled(
      subscriptions.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            notificationData
          );
          sent++;
        } catch (error: unknown) {
          failed++;
          const statusCode = (error as { statusCode?: number })?.statusCode;
          // HTTP 404 or 410 indicates the push subscription has expired or was revoked by browser
          if (statusCode === 404 || statusCode === 410) {
            await db.pushSubscription.delete({ where: { id: sub.id } }).catch(() => {});
          }
        }
      })
    );

    return { sent, failed, total: subscriptions.length };
  } catch (error) {
    console.error("sendPushNotificationToAdmins error:", error);
    return { sent: 0, failed: 0, total: 0 };
  }
}

/**
 * Sends a direct push notification to a specific subscription (e.g. for testing or welcome).
 */
export async function sendPushToSubscription(
  subscription: { endpoint: string; keys: { p256dh: string; auth: string } },
  payload: PushNotificationPayload
): Promise<boolean> {
  try {
    ensureVapid();
    const notificationData = JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: payload.icon || "/icons/icon-192.png",
      badge: payload.badge || "/icons/badge-72.png",
      url: payload.url || "/admin",
      tag: payload.tag || `vc-${Date.now()}`,
      data: payload.data || {},
    });

    await webpush.sendNotification(subscription, notificationData);
    return true;
  } catch (error) {
    console.error("sendPushToSubscription error:", error);
    return false;
  }
}
