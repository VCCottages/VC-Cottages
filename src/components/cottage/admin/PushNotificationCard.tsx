"use client";

import {
  Bell,
  BellOff,
  BellRing,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Send,
  Loader2,
  Download,
  ShieldCheck,
  Info,
  Trash2,
  Monitor,
} from "lucide-react";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { cn } from "@/lib/utils";

function summarizeUserAgent(ua?: string | null): string {
  if (!ua) return "Unknown Browser";
  const isMobile = /Mobile|Android|iPhone|iPad/i.test(ua);
  const browser = ua.includes("Edg")
    ? "Edge"
    : ua.includes("Chrome")
    ? "Chrome"
    : ua.includes("Safari")
    ? "Safari"
    : ua.includes("Firefox")
    ? "Firefox"
    : "Browser";
  const os = ua.includes("iPhone") || ua.includes("iPad")
    ? "iOS"
    : ua.includes("Android")
    ? "Android"
    : ua.includes("Windows")
    ? "Windows"
    : ua.includes("Mac")
    ? "macOS"
    : "Device";
  return `${browser} · ${os}${isMobile ? " (Mobile)" : " (Desktop)"}`;
}

export function PushNotificationCard() {
  const {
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
  } = usePushNotifications();

  const { canInstall, isStandalone, isIOS, promptInstall } = usePwaInstall();

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div className="flex items-start gap-3">
            <div
              className={cn(
                "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition",
                isSubscribed ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"
              )}
            >
              {isSubscribed ? <BellRing className="h-6 w-6" /> : <BellOff className="h-6 w-6" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-display text-lg font-bold text-foreground">
                  Alerts &amp; Standalone PWA
                </h3>
                {isStandalone && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                    <Smartphone className="h-3 w-3" /> Installed App
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground leading-relaxed max-w-xl">
                Receive instant push notifications on mobile and desktop whenever a new booking, UPI transfer, or inquiry arrives.
              </p>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border",
                isSubscribed
                  ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40"
                  : permission === "denied"
                  ? "bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/40"
                  : "bg-amber-500/20 text-amber-800 dark:text-amber-300 border-amber-500/40"
              )}
            >
              {isSubscribed ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Push Active
                </>
              ) : permission === "denied" ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" /> Blocked
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5" /> Not Enabled
                </>
              )}
            </span>
            <span className="text-[11px] text-muted-foreground">
              <strong className="text-foreground">{deviceCount}</strong> registered device
              {deviceCount !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Subscription */}
          <div className="rounded-xl border border-border bg-sand/30 dark:bg-card/70 p-4 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gold">This Device</span>
              <h4 className="mt-2 text-sm font-bold text-foreground">
                {isSubscribed ? "Browser Subscribed" : "Enable on This Device"}
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                {isSubscribed
                  ? "Receiving instant sound and tray alerts for front desk events."
                  : "Allow notifications to catch bookings and UPI checks instantly."}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60">
              {isSubscribed ? (
                <button
                  type="button"
                  onClick={unsubscribe}
                  disabled={isLoading}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs font-semibold hover:bg-muted transition disabled:opacity-50"
                >
                  {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellOff className="h-3.5 w-3.5" />}
                  Unsubscribe This Device
                </button>
              ) : (
                <button
                  type="button"
                  onClick={subscribe}
                  disabled={isLoading || !isSupported}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white transition disabled:opacity-50"
                >
                  {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellRing className="h-3.5 w-3.5" />}
                  Enable Push Alerts
                </button>
              )}
            </div>
          </div>

          {/* Test Push */}
          <div className="rounded-xl border border-border bg-sand/30 dark:bg-card/70 p-4 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gold">Diagnostics</span>
              <h4 className="mt-2 text-sm font-bold text-foreground">Send Live Test Push</h4>
              <p className="mt-1 text-xs text-muted-foreground">
                Broadcasts a test alert via Web Push relays to all connected devices.
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60">
              <button
                type="button"
                onClick={sendTestNotification}
                disabled={isTesting}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-stone-950 transition disabled:opacity-50"
              >
                {isTesting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Send Test Push
              </button>
            </div>
          </div>

          {/* PWA Install */}
          <div className="rounded-xl border border-border bg-sand/30 dark:bg-card/70 p-4 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-gold">Standalone App</span>
              <h4 className="mt-2 text-sm font-bold text-foreground">
                {isStandalone ? "Installed as App" : "Install VC Host PWA"}
              </h4>
              <p className="mt-1 text-xs text-muted-foreground">
                {isStandalone
                  ? "Running in standalone mode with offline caching."
                  : "Pin the Host Suite to your home screen or desktop dock."}
              </p>
            </div>
            <div className="mt-4 pt-3 border-t border-border/60">
              {isStandalone ? (
                <span className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" /> Standalone Active
                </span>
              ) : canInstall ? (
                <button
                  type="button"
                  onClick={promptInstall}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 transition"
                >
                  <Download className="h-3.5 w-3.5" /> Install Host App
                </button>
              ) : isIOS ? (
                <p className="text-[11px] text-muted-foreground italic">
                  On iOS Safari: Tap Share → &ldquo;Add to Home Screen&rdquo;.
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground">
                  Use your browser&apos;s address bar or menu → &ldquo;Install App&rdquo;.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Registered Devices Management */}
        <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
              Registered Host Devices ({devices.length})
            </h4>
          </div>
          {devices.length === 0 ? (
            <p className="text-xs text-muted-foreground">No devices currently registered.</p>
          ) : (
            <div className="space-y-2">
              {devices.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3.5 py-2.5 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Monitor className="h-4 w-4 text-muted-foreground shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-foreground truncate">
                        {summarizeUserAgent(d.userAgent)}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-mono truncate">
                        Updated {new Date(d.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} · {d.endpointPreview}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => revokeDevice(d.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-destructive/30 px-2.5 py-1 text-[11px] font-semibold text-destructive hover:bg-destructive/10 transition shrink-0"
                  >
                    <Trash2 className="h-3 w-3" /> Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-border bg-sand/40 dark:bg-card/60 p-4 text-xs text-muted-foreground flex items-start gap-3">
          <Info className="h-4 w-4 text-gold shrink-0 mt-0.5" />
          <p>
            You can subscribe multiple host devices (e.g., reception tablet, owner phone, and laptop) simultaneously and remove stale browsers above anytime.
          </p>
        </div>
      </div>
    </div>
  );
}
