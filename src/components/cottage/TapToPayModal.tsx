"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  X,
  Copy,
  CheckCircle2,
  Smartphone,
  QrCode,
  ShieldCheck,
  ArrowRight,
  ExternalLink,
  Info,
} from "lucide-react";
import { formatINR, UPI } from "@/lib/cottage";
import { cn } from "@/lib/utils";

export interface TapToPayModalProps {
  open: boolean;
  onClose: () => void;
  amount: number;
  paymentPlan: "FULL" | "ADVANCE";
  note?: string;
  qrDataUrl?: string;
  onProceedToUtr?: () => void;
}

interface UpiAppConfig {
  id: string;
  name: string;
  tagline: string;
  popular?: boolean;
  badge?: string;
  iconBg: string;
  renderIcon: () => React.ReactNode;
  getAndroidIntent: (params: string) => string;
  getIosUrl: (params: string) => string;
  getUniversalUrl: (params: string) => string;
}

const UPI_APPS: UpiAppConfig[] = [
  {
    id: "gpay",
    name: "Google Pay",
    tagline: "Pay with GPay app",
    popular: true,
    badge: "Popular",
    iconBg: "bg-white dark:bg-[#1e2530] border border-border/80 shadow-xs",
    renderIcon: () => (
      <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="#4285F4"
          d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
        />
      </svg>
    ),
    getAndroidIntent: (p) =>
      `intent://pay?${p}#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end`,
    getIosUrl: (p) => `tez://upi/pay?${p}`,
    getUniversalUrl: (p) => `upi://pay?${p}`,
  },
  {
    id: "phonepe",
    name: "PhonePe",
    tagline: "Pay with PhonePe UPI",
    popular: true,
    badge: "Fastest",
    iconBg: "bg-[#5f259f] text-white shadow-xs",
    renderIcon: () => (
      <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        {/* Stylized PhonePe 'Pe' symbol */}
        <circle cx="12" cy="12" r="10.5" fill="#5f259f" />
        <path
          d="M13.8 6.5H10.2c-.7 0-1.2.5-1.2 1.2v9.6c0 .5.4.9.9.9s.9-.4.9-.9v-3.8h3c2.4 0 4.2-1.8 4.2-4.2s-1.8-2.8-4.2-2.8zm-.1 5.3h-2.9V8.3h2.9c1.4 0 2.4.8 2.4 2 0 1.2-1 1.5-2.4 1.5z"
          fill="#ffffff"
        />
      </svg>
    ),
    getAndroidIntent: (p) =>
      `intent://pay?${p}#Intent;scheme=upi;package=com.phonepe.app;end`,
    getIosUrl: (p) => `phonepe://pay?${p}`,
    getUniversalUrl: (p) => `upi://pay?${p}`,
  },
  {
    id: "paytm",
    name: "Paytm",
    tagline: "Pay with Paytm / UPI",
    popular: true,
    iconBg: "bg-[#002e6e] text-[#00b9f5] shadow-xs",
    renderIcon: () => (
      <svg className="h-6 w-6" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="#002e6e" />
        <path
          d="M7 11h3.5c1.4 0 2.5 1 2.5 2.3 0 1.4-1.1 2.4-2.5 2.4H8.8v4.5H7V11zm1.8 3.3h1.6c.6 0 1-.4 1-.9s-.4-.9-1-.9H8.8v1.8z"
          fill="#ffffff"
        />
        <path
          d="M14.5 14.5h1.7v1.2c.4-.8 1.2-1.4 2.2-1.4 1.8 0 2.8 1.3 2.8 3.2v4.7h-1.8v-4.4c0-1.1-.5-1.8-1.5-1.8-.9 0-1.6.7-1.6 1.8v4.4h-1.8v-7.7z"
          fill="#00b9f5"
        />
      </svg>
    ),
    getAndroidIntent: (p) =>
      `intent://pay?${p}#Intent;scheme=upi;package=net.one97.paytm;end`,
    getIosUrl: (p) => `paytmmp://pay?${p}`,
    getUniversalUrl: (p) => `upi://pay?${p}`,
  },
  {
    id: "bhim",
    name: "BHIM UPI",
    tagline: "Govt / NPCI official app",
    iconBg: "bg-gradient-to-br from-[#00796b] to-[#004d40] text-white shadow-xs",
    renderIcon: () => (
      <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden="true">
        <rect width="24" height="24" rx="5" fill="#00796b" />
        <path d="M6 5h5.5a3.5 3.5 0 0 1 2.5 5.9A3.5 3.5 0 0 1 12 17H6V5z" fill="#ffffff" />
        <path d="M8 7v3.5h3.5a1.75 1.75 0 1 0 0-3.5H8zm0 5.5v3.5h4a1.75 1.75 0 1 0 0-3.5H8z" fill="#00796b" />
        <path d="M15 12l3-3v6l-3-3z" fill="#f57c00" />
      </svg>
    ),
    getAndroidIntent: (p) =>
      `intent://pay?${p}#Intent;scheme=upi;package=in.org.npci.upiapp;end`,
    getIosUrl: (p) => `upi://pay?${p}`,
    getUniversalUrl: (p) => `upi://pay?${p}`,
  },
  {
    id: "cred",
    name: "CRED UPI",
    tagline: "Pay via CRED app",
    iconBg: "bg-[#111111] border border-gold/40 text-gold shadow-xs",
    renderIcon: () => (
      <svg className="h-6 w-6" viewBox="0 0 24 24" aria-hidden="true">
        <rect width="24" height="24" rx="5" fill="#111111" />
        <circle cx="12" cy="12" r="7" stroke="#e2b33c" strokeWidth="2" fill="none" />
        <circle cx="12" cy="12" r="3" fill="#e2b33c" />
      </svg>
    ),
    getAndroidIntent: (p) =>
      `intent://pay?${p}#Intent;scheme=upi;package=com.dreamplug.androidapp;end`,
    getIosUrl: (p) => `cred://pay?${p}`,
    getUniversalUrl: (p) => `upi://pay?${p}`,
  },
  {
    id: "other",
    name: "Other UPI Apps",
    tagline: "Any installed bank or UPI app",
    iconBg: "bg-sand dark:bg-card border border-border text-bark shadow-xs",
    renderIcon: () => <Smartphone className="h-6 w-6 text-primary" />,
    getAndroidIntent: (p) => `upi://pay?${p}`,
    getIosUrl: (p) => `upi://pay?${p}`,
    getUniversalUrl: (p) => `upi://pay?${p}`,
  },
];

export default function TapToPayModal({
  open,
  onClose,
  amount,
  paymentPlan,
  note = "Stay booking payment",
  qrDataUrl,
  onProceedToUtr,
}: TapToPayModalProps) {
  const [mounted, setMounted] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [selectedApp, setSelectedApp] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"apps" | "qr">("apps");

  useEffect(() => {
    setMounted(true);
  }, []);

  // Lock scroll while modal is visible
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  const upiId = UPI.id;
  const payeeName = UPI.payeeName;
  const cleanNote = note.slice(0, 48);

  const baseParams = `pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
    payeeName
  )}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(cleanNote)}`;

  function copyUpiId() {
    navigator.clipboard
      .writeText(upiId)
      .then(() => {
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2500);
      })
      .catch(() => {});
  }

  function handleAppLaunch(app: UpiAppConfig) {
    setSelectedApp(app.name);
    const ua = typeof navigator !== "undefined" ? navigator.userAgent : "";
    const isAndroid = /android/i.test(ua);
    const isIOS =
      /iphone|ipad|ipod/i.test(ua) ||
      (typeof navigator !== "undefined" &&
        /Macintosh/.test(ua) &&
        navigator.maxTouchPoints > 1);

    let targetUrl = "";
    if (isAndroid) {
      targetUrl = app.getAndroidIntent(baseParams);
    } else if (isIOS) {
      targetUrl = app.getIosUrl(baseParams);
    } else {
      targetUrl = app.getUniversalUrl(baseParams);
    }

    try {
      window.location.assign(targetUrl);
    } catch (err) {
      console.warn("Could not launch deep link:", err);
    }
  }

  function handleContinueToUtr() {
    onClose();
    if (onProceedToUtr) {
      onProceedToUtr();
    } else {
      setTimeout(() => {
        const input = document.getElementById("upi-ref");
        input?.focus();
        input?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Select UPI App for Payment"
        className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-gold/40 bg-card p-5 text-card-foreground shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close UPI dialog"
          className="absolute right-4 top-4 rounded-full p-1.5 text-muted-foreground transition hover:bg-sand/60 hover:text-bark"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gold/15 border border-gold/30 text-gold-deep dark:text-gold">
            <Smartphone className="h-6 w-6" />
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-bark">Tap to Pay via UPI</h3>
            <p className="text-xs text-muted-foreground">
              Select your UPI app to pay <span className="font-semibold text-bark">{payeeName}</span>
            </p>
          </div>
        </div>

        {/* Amount Pill Banner */}
        <div className="mt-4 rounded-2xl border border-gold/30 bg-gradient-to-r from-gold-soft/30 via-transparent to-gold-soft/20 p-4">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Amount Payable Now
              </span>
              <p className="font-display text-2xl font-bold text-bark sm:text-3xl">
                {formatINR(amount)}
              </p>
            </div>
            <div className="text-right">
              <span className="inline-flex items-center rounded-full bg-gold/20 px-2.5 py-1 text-xs font-semibold text-gold-deep dark:text-gold">
                {paymentPlan === "ADVANCE" ? "25% Advance" : "Full Stay Payment"}
              </span>
              <p className="mt-1 text-[11px] text-muted-foreground">Zero gateway fee</p>
            </div>
          </div>

          {/* 1-click Copy UPI ID */}
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-background/80 px-3 py-2 border border-border/80">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-xs text-muted-foreground">UPI ID:</span>
              <span className="font-mono text-xs font-bold text-bark truncate">{upiId}</span>
            </div>
            <button
              type="button"
              onClick={copyUpiId}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-sand px-2.5 py-1 text-xs font-semibold text-bark hover:bg-gold/20 transition active:scale-95"
            >
              {copiedUpi ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-emerald-700 dark:text-emerald-300 font-medium">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>Copy ID</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Tab switcher: UPI Apps vs QR Code */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-secondary/50 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setViewMode("apps")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg py-2 transition",
              viewMode === "apps"
                ? "bg-card text-bark shadow-xs font-bold"
                : "text-muted-foreground hover:text-bark"
            )}
          >
            <Smartphone className="h-3.5 w-3.5" />
            <span>Select UPI App</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode("qr")}
            className={cn(
              "flex items-center justify-center gap-1.5 rounded-lg py-2 transition",
              viewMode === "qr"
                ? "bg-card text-bark shadow-xs font-bold"
                : "text-muted-foreground hover:text-bark"
            )}
          >
            <QrCode className="h-3.5 w-3.5" />
            <span>Scan QR Code</span>
          </button>
        </div>

        {/* View: Apps Mode */}
        {viewMode === "apps" && (
          <div className="mt-4 space-y-2.5">
            <p className="text-[11px] font-medium text-muted-foreground">
              Tap any app below — amount and payee will be pre-filled automatically:
            </p>

            <div className="grid gap-2">
              {UPI_APPS.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => handleAppLaunch(app)}
                  className={cn(
                    "group flex w-full items-center justify-between rounded-xl border border-border/80 bg-background/50 p-3 text-left transition hover:border-gold hover:bg-gold-soft/10 active:scale-[0.99]",
                    selectedApp === app.name && "border-gold bg-gold-soft/15 ring-1 ring-gold/40"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition group-hover:scale-105",
                        app.iconBg
                      )}
                    >
                      {app.renderIcon()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-bark">{app.name}</span>
                        {app.badge && (
                          <span className="rounded-full bg-gold/15 px-2 py-0.2 text-[10px] font-bold uppercase tracking-wider text-gold-deep dark:text-gold">
                            {app.badge}
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-muted-foreground">{app.tagline}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs font-semibold text-gold-deep dark:text-gold opacity-80 group-hover:opacity-100">
                    <span>Pay</span>
                    <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>

            {selectedApp && (
              <div className="mt-3 rounded-xl border border-gold/40 bg-gold-soft/30 p-3 text-xs text-bark">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 shrink-0 text-gold-deep mt-0.5" />
                  <div>
                    <p className="font-semibold">Launched {selectedApp}?</p>
                    <p className="mt-0.5 text-muted-foreground leading-relaxed">
                      If the app didn&apos;t open automatically, switch to the <strong>Scan QR</strong> tab or copy our UPI ID{" "}
                      <span className="font-mono font-semibold">{upiId}</span> and pay manually.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* View: QR Mode */}
        {viewMode === "qr" && (
          <div className="mt-4 flex flex-col items-center text-center">
            <div className="rounded-2xl border-2 border-border/80 bg-white p-3 shadow-md">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="UPI QR code — scan to pay"
                  className="h-48 w-48 object-contain"
                />
              ) : (
                <div className="flex h-48 w-48 items-center justify-center bg-sand text-muted-foreground">
                  <QrCode className="h-10 w-10" />
                </div>
              )}
            </div>
            <p className="mt-3 text-xs font-medium text-bark">
              Scan with any UPI app on your phone (GPay · PhonePe · Paytm · BHIM)
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              Amount <span className="font-semibold text-bark">{formatINR(amount)}</span> is pre-filled in the QR code.
            </p>
          </div>
        )}

        {/* Footer Actions: Next Step Guidance */}
        <div className="mt-5 border-t border-border/70 pt-4">
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <p className="leading-relaxed">
              Once paid, copy your <strong>12-digit UPI reference number (UTR)</strong> from your app and submit below.
            </p>
          </div>

          <button
            type="button"
            onClick={handleContinueToUtr}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3 text-sm font-semibold text-primary-foreground shadow transition hover:bg-ember-dark active:scale-[0.99]"
          >
            <span>I have paid — Enter UTR (Transaction ID)</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}

