"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { AdminPushDevice } from "@/types/admin";

function getHostPasscodeHeader(): HeadersInit {
  return {
    "Content-Type": "application/json",
  };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function usePushNotifications() {
  const { toast } = useToast();
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [deviceCount, setDeviceCount] = useState<number>(0);
  const [devices, setDevices] = useState<AdminPushDevice[]>([]);
  const [isTesting, setIsTesting] = useState(false);

  // Initialize service worker and check current subscription status
  const checkStatus = useCallback(async () => {
    if (typeof window === "undefined") return;

    const supported =
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;

    setIsSupported(supported);
    if (!supported) {
      setIsLoading(false);
      return;
    }

    setPermission(Notification.permission);

    try {
      // Register service worker if not already registered
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;

      const sub = await reg.pushManager.getSubscription();
      setIsSubscribed(!!sub);

      // Fetch global subscribed device count from server
      const statusRes = await fetch("/api/admin/push/status", {
        headers: getHostPasscodeHeader(),
      });
      if (statusRes.ok) {
        const data = await statusRes.json().catch(() => ({}));
        const count = data.deviceCount ?? 0;
        setDeviceCount(count);
        setDevices(Array.isArray(data.devices) ? data.devices : []);

        // Self-heal: If browser is locally subscribed but server DB has 0 devices, sync to server
        if (sub && count === 0) {
          fetch("/api/admin/push/subscribe", {
            method: "POST",
            headers: getHostPasscodeHeader(),
            body: JSON.stringify({
              subscription: sub.toJSON(),
              userAgent: window.navigator.userAgent,
            }),
          })
            .then((r) => {
              if (r.ok) setDeviceCount(1);
            })
            .catch(() => {});
        }
      }
    } catch (err) {
      console.error("Failed to check push notification status:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkStatus();
  }, [checkStatus]);

  // Subscribe current device
  async function subscribe(): Promise<boolean> {
    if (!isSupported) {
      toast({
        title: "Not supported",
        description: "Web push is not supported in this browser environment.",
        variant: "destructive",
      });
      return false;
    }

    setIsLoading(true);
    try {
      // Request user permission
      const perm = await Notification.requestPermission();
      setPermission(perm);
      if (perm !== "granted") {
        toast({
          title: "Permission denied",
          description: "Please allow notifications in your browser settings to receive booking alerts.",
          variant: "destructive",
        });
        return false;
      }

      // Fetch VAPID public key
      const keyRes = await fetch("/api/admin/push/vapid-key");
      const { publicKey } = await keyRes.json();
      if (!publicKey) {
        throw new Error("VAPID public key unavailable");
      }

      const rawKey = urlBase64ToUint8Array(publicKey);
      const reg = await navigator.serviceWorker.ready;
      let subscription = await reg.pushManager.getSubscription();

      // If already subscribed, check if key is valid or renewal is needed
      if (subscription) {
        try {
          const currentKeyBuffer = subscription.options.applicationServerKey;
          if (currentKeyBuffer) {
            const currentArr = new Uint8Array(currentKeyBuffer);
            let matches = currentArr.length === rawKey.length;
            if (matches) {
              for (let i = 0; i < currentArr.length; i++) {
                if (currentArr[i] !== rawKey[i]) {
                  matches = false;
                  break;
                }
              }
            }
            if (!matches) {
              await subscription.unsubscribe();
              subscription = null;
            }
          }
        } catch {
          // If inspection fails, proceed with existing
        }
      }

      if (!subscription) {
        subscription = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: rawKey as unknown as BufferSource,
        });
      }

      // Send subscription to server
      const saveRes = await fetch("/api/admin/push/subscribe", {
        method: "POST",
        headers: getHostPasscodeHeader(),
        body: JSON.stringify({
          subscription: subscription.toJSON(),
          userAgent: window.navigator.userAgent,
        }),
      });

      if (!saveRes.ok) {
        const errorData = await saveRes.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to register subscription on server.");
      }

      setIsSubscribed(true);
      toast({
        title: "Push notifications active! 🔔",
        description: "This device will receive instant alerts for bookings and inquiries.",
      });

      await checkStatus();
      return true;
    } catch (err: unknown) {
      console.error("Subscription failed:", err);
      toast({
        title: "Subscription failed",
        description: (err as Error)?.message || "Could not complete push setup.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }

  // Unsubscribe current device
  async function unsubscribe(): Promise<boolean> {
    setIsLoading(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();

      if (sub) {
        await sub.unsubscribe();
        await fetch("/api/admin/push/unsubscribe", {
          method: "POST",
          headers: getHostPasscodeHeader(),
          body: JSON.stringify({ endpoint: sub.endpoint }),
        });
      }

      setIsSubscribed(false);
      toast({
        title: "Push notifications disabled",
        description: "You will no longer receive alerts on this browser.",
      });

      await checkStatus();
      return true;
    } catch (err: unknown) {
      console.error("Unsubscribe error:", err);
      toast({
        title: "Failed to unsubscribe",
        description: (err as Error)?.message || "Please try again.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsLoading(false);
    }
  }

  async function revokeDevice(id: string): Promise<boolean> {
    try {
      const res = await fetch("/api/admin/push/unsubscribe", {
        method: "POST",
        headers: getHostPasscodeHeader(),
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        toast({ title: "Device removed", description: "Push subscription revoked." });
        await checkStatus();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }

  // Send test push notification
  async function sendTestNotification(): Promise<boolean> {
    setIsTesting(true);
    try {
      // Immediate local display if permission is granted so user gets instant feedback
      if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
        try {
          if ("serviceWorker" in navigator) {
            const reg = await navigator.serviceWorker.ready;
            const notificationOptions: NotificationOptions & { vibrate?: number[] } = {
              body: "Web push is active! Live alerts will appear here when guests reserve or message.",
              icon: "/icons/icon-192.png",
              badge: "/icons/badge-72.png",
              tag: `test-push-${Date.now()}`,
              vibrate: [200, 100, 200, 100, 200],
            };
            await reg.showNotification("VC Cottages Alert 🏡", notificationOptions);
          }
        } catch (e) {
          console.warn("Direct notification fallback:", e);
        }
      }

      const res = await fetch("/api/admin/push/test", {
        method: "POST",
        credentials: "include",
        headers: getHostPasscodeHeader(),
        body: JSON.stringify({
          title: "VC Cottages Alert 🏡",
          message: "Web push is working! Live alerts will appear here when guests reserve or message.",
        }),
      });

      let data: any = {};
      const cType = res.headers.get("content-type") || "";
      if (cType.includes("application/json")) {
        data = await res.json().catch(() => ({}));
      } else {
        const txt = await res.text().catch(() => "");
        if (res.status === 404) {
          data = { error: "Test push route (404) not found on server. Deploy in progress." };
        } else {
          data = { error: `Server returned status ${res.status}: ${txt.slice(0, 80)}` };
        }
      }

      if (res.ok && data.success) {
        toast({
          title: "Test notification sent! 🔔",
          description: data.message || "Check your system tray or mobile notification shade.",
        });
        return true;
      } else {
        toast({
          title: "Push Notification Alert",
          description:
            data.warning ||
            data.error ||
            "Please verify that notifications are enabled on this device.",
          variant: data.warning ? "default" : "destructive",
        });
        return false;
      }
    } catch (err: any) {
      toast({
        title: "Connection error",
        description:
          err?.message ||
          "Could not contact server. Please verify your internet connection or reload the page.",
        variant: "destructive",
      });
      return false;
    } finally {
      setIsTesting(false);
    }
  }

  return {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    isTesting,
    deviceCount,
    devices,
    subscribe,
    unsubscribe,
    revokeDevice,
    sendTestNotification,
    testPush: sendTestNotification,
    refreshStatus: checkStatus,
  };
}
