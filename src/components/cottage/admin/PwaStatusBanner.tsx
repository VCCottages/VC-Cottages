"use client";

import { useEffect, useState } from "react";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { Download, Smartphone, WifiOff, Share2, X } from "lucide-react";

export function PwaStatusBanner() {
  const { canInstall, isStandalone, isIOS, promptInstall } = usePwaInstall();
  const [isOnline, setIsOnline] = useState(true);
  const [dismissedInstallBanner, setDismissedInstallBanner] = useState(false);
  const [dismissedIosGuide, setDismissedIosGuide] = useState(false);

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

  if (isOnline && (!canInstall || isStandalone || dismissedInstallBanner) && (!isIOS || isStandalone || dismissedIosGuide)) {
    return null;
  }

  return (
    <div className="space-y-2">
      {!isOnline && (
        <div className="flex items-center justify-between rounded-xl bg-amber-500/15 border border-amber-500/30 px-4 py-2.5 text-xs text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <WifiOff className="h-4 w-4 text-amber-600 animate-pulse shrink-0" />
            <span>
              <strong>Offline Mode Active:</strong> Viewing cached front desk data. Reconnect to sync changes.
            </span>
          </div>
          <span className="font-mono text-[10px] bg-amber-500/20 px-2 py-0.5 rounded font-bold">
            Offline
          </span>
        </div>
      )}

      {canInstall && !isStandalone && !dismissedInstallBanner && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-emerald-700 to-teal-800 p-4 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 shrink-0">
              <Download className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold sm:text-sm">Install VC Cottages Host App</p>
              <p className="text-[11px] text-white/80">
                Pin the Host Suite for standalone full-screen operation and push alerts.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={promptInstall}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-emerald-900 hover:bg-white/90 transition"
            >
              <Smartphone className="h-3.5 w-3.5" /> Install
            </button>
            <button
              type="button"
              onClick={() => setDismissedInstallBanner(true)}
              className="rounded-lg p-1 text-white/75 hover:text-white"
              title="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {isIOS && !isStandalone && !dismissedIosGuide && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-card border border-border p-4 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-ember text-primary-foreground shrink-0">
              <Share2 className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-foreground">Install on iPhone / iPad</p>
              <p className="text-[11px] text-muted-foreground">
                Tap Safari&apos;s <strong>Share</strong> icon and select <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDismissedIosGuide(true)}
            className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
            title="Dismiss"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
