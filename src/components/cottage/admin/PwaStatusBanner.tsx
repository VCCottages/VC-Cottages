"use client";

import { useEffect, useState } from "react";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import {
  Download,
  Smartphone,
  Wifi,
  WifiOff,
  Bell,
  BellRing,
  Share2,
  CheckCircle2,
  X,
  Sparkles,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface PwaStatusBannerProps {
  hostHeaders: () => HeadersInit;
}

export function PwaStatusBanner({ hostHeaders }: PwaStatusBannerProps) {
  const { toast } = useToast();
  const { canInstall, isStandalone, isIOS, promptInstall } = usePwaInstall();
  const { isSubscribed, deviceCount, subscribe, testPush, isLoading } = usePushNotifications();

  const [isOnline, setIsOnline] = useState(true);
  const [dismissedInstallBanner, setDismissedInstallBanner] = useState(false);
  const [dismissedIosGuide, setDismissedIosGuide] = useState(false);
  const [testingPush, setTestingPush] = useState(false);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const handleTestNotification = async () => {
    setTestingPush(true);
    try {
      const ok = await testPush();
      if (ok) {
        toast({
          title: "Push Alert Sent!",
          description: "Check your lockscreen or notification tray for the incoming VIP test alert.",
        });
      } else {
        toast({
          title: "Push delivery failed",
          description: "Ensure device permissions are granted and web push is enabled.",
          variant: "destructive",
        });
      }
    } finally {
      setTestingPush(false);
    }
  };

  return (
    <div className="space-y-2">
      {/* Offline Alert Strip */}
      {!isOnline && (
        <div className="flex items-center justify-between rounded-xl bg-amber-500/15 border border-amber-500/30 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 text-amber-600 animate-pulse shrink-0" />
            <span>
              <strong>Offline Mode Active:</strong> You are currently disconnected. Viewing local cached front desk data.
            </span>
          </div>
          <span className="font-mono text-[10px] bg-amber-500/20 px-2 py-0.5 rounded font-bold">
            Service Worker Precached
          </span>
        </div>
      )}

      {/* Standalone PWA Install Callout for Chrome/Desktop */}
      {canInstall && !isStandalone && !dismissedInstallBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 p-4 text-white shadow-md">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 text-white shrink-0">
              <Download className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold sm:text-sm">Install VC Host Management App</p>
              <p className="text-[11px] text-white/80">
                Install as a standalone software desktop &amp; mobile PWA for offline front desk access and real-time push alerts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={promptInstall}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-emerald-800 shadow-xs hover:bg-white/90 transition"
            >
              <Smartphone className="h-3.5 w-3.5" /> Install Software App
            </button>
            <button
              onClick={() => setDismissedInstallBanner(true)}
              className="rounded-lg p-1 text-white/70 hover:text-white"
              title="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* iOS Safari Installation Guide */}
      {isIOS && !isStandalone && !dismissedIosGuide && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card border border-border p-4 text-bark shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ember text-primary-foreground shrink-0">
              <Share2 className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-bold">Install on iPhone / iPad (iOS Standalone)</p>
              <p className="text-[11px] text-muted-foreground">
                Tap Safari&apos;s <strong className="text-bark">Share icon</strong> at the bottom of the screen, then choose <strong className="text-bark">&ldquo;Add to Home Screen&rdquo;</strong> for fullscreen native app experience.
              </p>
            </div>
          </div>
          <button
            onClick={() => setDismissedIosGuide(true)}
            className="rounded-lg p-1 text-muted-foreground hover:text-bark"
            title="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
