"use client";

import { Bell, BellOff, BellRing, Smartphone, CheckCircle2, AlertTriangle, Send, Loader2, Download, ShieldCheck, Info } from "lucide-react";
import { usePushNotifications } from "@/hooks/use-push-notifications";
import { usePwaInstall } from "@/hooks/use-pwa-install";
import { cn } from "@/lib/utils";

export function PushNotificationCard() {
  const {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    isTesting,
    deviceCount,
    subscribe,
    unsubscribe,
    sendTestNotification,
  } = usePushNotifications();

  const { canInstall, isStandalone, isIOS, promptInstall } = usePwaInstall();

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
      {/* Top Banner with PWA and Push Status */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div className="flex items-start gap-3">
          <div className={cn(
            "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition",
            isSubscribed ? "bg-emerald-500/15 text-emerald-500" : "bg-amber-500/15 text-amber-500"
          )}>
            {isSubscribed ? <BellRing className="h-6 w-6" /> : <BellOff className="h-6 w-6" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-lg font-bold text-foreground">PWA &amp; Push Notifications</h3>
              {isStandalone && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                  <Smartphone className="h-3 w-3" /> Installed App
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-foreground/80 dark:text-slate-300 leading-relaxed max-w-xl">
              Receive immediate, loud device alerts whenever a new stay is booked, a UPI payment is submitted, or a guest submits a contact inquiry — even when your phone or laptop screen is off.
            </p>
          </div>
        </div>

        {/* Right action badges */}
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
                <CheckCircle2 className="h-3.5 w-3.5" /> Push Notifications Active
              </>
            ) : permission === "denied" ? (
              <>
                <AlertTriangle className="h-3.5 w-3.5" /> Notifications Blocked
              </>
            ) : (
              <>
                <Bell className="h-3.5 w-3.5" /> Notifications Not Enabled
              </>
            )}
          </span>

          <span className="text-[11px] font-medium text-foreground/75 dark:text-slate-300">
            <strong className="text-foreground font-bold">{deviceCount}</strong> active device{deviceCount !== 1 ? "s" : ""} registered to receive alerts
          </span>
        </div>
      </div>

      {/* Main Interactive Controls */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* Card 1: Notification Subscription Switch */}
        <div className="rounded-xl border border-border bg-sand/30 dark:bg-card/70 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gold dark:text-amber-400">Device Subscription</span>
              <Bell className="h-4 w-4 text-foreground/60" />
            </div>
            <h4 className="mt-2 text-sm font-bold text-foreground">
              {isSubscribed ? "This browser is subscribed" : "Enable on this device"}
            </h4>
            <p className="mt-1 text-xs text-foreground/75 dark:text-slate-300">
              {isSubscribed
                ? "Your device receives instant sound and vibration alerts for cottage operations."
                : "Allow notifications to receive immediate alerts when guests reserve rooms."}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-border/60">
            {isSubscribed ? (
              <button
                onClick={unsubscribe}
                disabled={isLoading}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-border bg-background text-xs font-semibold text-foreground hover:bg-muted transition disabled:opacity-50 cursor-pointer"
              >
                {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellOff className="h-3.5 w-3.5" />}
                Unsubscribe this device
              </button>
            ) : (
              <button
                onClick={subscribe}
                disabled={isLoading || !isSupported}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-xs font-bold text-white transition disabled:opacity-50 shadow-sm cursor-pointer"
              >
                {isLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellRing className="h-3.5 w-3.5" />}
                Enable Push Notifications
              </button>
            )}
          </div>
        </div>

        {/* Card 2: Live Test Dispatcher */}
        <div className="rounded-xl border border-border bg-sand/30 dark:bg-card/70 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gold dark:text-amber-400">Test Push Channel</span>
              <Send className="h-4 w-4 text-foreground/60" />
            </div>
            <h4 className="mt-2 text-sm font-bold text-foreground">Send Live Test Push</h4>
            <p className="mt-1 text-xs text-foreground/80 dark:text-stone-300">
              Dispatches a test notification through the Web Push server to verify system sound, vibration and lock screen display.
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-border/60">
            <button
              onClick={sendTestNotification}
              disabled={isTesting}
              className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 active:scale-95 text-xs font-bold text-stone-950 transition disabled:opacity-50 shadow-sm cursor-pointer"
            >
              {isTesting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Dispatching...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" /> Send Test Push Alert
                </>
              )}
            </button>
          </div>
        </div>

        {/* Card 3: PWA Installation Banner */}
        <div className="rounded-xl border border-border bg-sand/30 dark:bg-card/70 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gold dark:text-amber-400">Progressive Web App</span>
              <Smartphone className="h-4 w-4 text-foreground/60" />
            </div>
            <h4 className="mt-2 text-sm font-bold text-foreground">
              {isStandalone ? "Installed as Native App" : "Install to Home Screen"}
            </h4>
            <p className="mt-1 text-xs text-foreground/75 dark:text-slate-300">
              {isStandalone
                ? "Running in standalone app mode with background sync and offline support."
                : "Add to your mobile home screen or computer dock for full screen native app experience."}
            </p>
          </div>

          <div className="mt-4 pt-3 border-t border-border/60">
            {isStandalone ? (
              <span className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3.5 w-3.5" /> Standalone Active
              </span>
            ) : canInstall ? (
              <button
                onClick={promptInstall}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-700 transition"
              >
                <Download className="h-3.5 w-3.5" /> Install VC Host App
              </button>
            ) : isIOS ? (
              <p className="text-[11px] text-foreground/80 dark:text-slate-300 italic">
                On iOS: Tap Safari Share icon <span className="font-semibold">⎋</span> then &ldquo;Add to Home Screen&rdquo;.
              </p>
            ) : (
              <p className="text-[11px] text-foreground/80 dark:text-slate-300">
                App manifest active. Use your browser menu &ldquo;Install App&rdquo; to add to home screen.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Helpful Tips / Info Footer */}
      <div className="rounded-xl border border-border bg-sand/40 dark:bg-card/60 p-4 text-xs text-foreground/90 dark:text-slate-200 flex items-start gap-3">
        <Info className="h-4 w-4 text-gold shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            <strong className="text-foreground font-bold">How push alerts work:</strong> Web Push uses the modern W3C Push API and VAPID cryptographic signatures. When a customer confirms a booking online or transfers payment via UPI, a silent event reaches Google/Apple push relays and pops up directly on your locked phone screen.
          </p>
          <p className="text-[11px] text-foreground/75 dark:text-slate-300">
            You can subscribe multiple devices (e.g. host smartphone, tablet at reception, and laptop) simultaneously.
          </p>
        </div>
      </div>
    </div>
  );
}
