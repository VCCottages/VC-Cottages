"use client";

import React from "react";
import { Globe, Phone, MessageSquare, UserCheck, Radio, Home } from "lucide-react";
import { cn } from "@/lib/utils";

export type PlatformSource =
  | "AIRBNB"
  | "BOOKING_COM"
  | "AGODA"
  | "MAKEMYTRIP"
  | "VRBO"
  | "DIRECT"
  | "WALK_IN"
  | "PHONE"
  | "WHATSAPP"
  | "OFFLINE"
  | "OTHER"
  | string;

export function getPlatformMeta(source?: string | null) {
  const s = (source || "DIRECT").toUpperCase();

  if (s.includes("AIRBNB")) {
    return {
      key: "AIRBNB",
      label: "Airbnb",
      shortLabel: "Airbnb",
      color: "bg-[#FF5A5F]/15 text-[#FF5A5F] border-[#FF5A5F]/30 dark:bg-[#FF5A5F]/20 dark:text-[#ff767b]",
      solidColor: "bg-[#FF5A5F] text-white",
      border: "border-[#FF5A5F]/40",
      dotColor: "bg-[#FF5A5F]",
      isOTA: true,
    };
  }

  if (s === "BOOKING_COM" || s.includes("BOOKING")) {
    return {
      key: "BOOKING_COM",
      label: "Booking.com",
      shortLabel: "Booking",
      color: "bg-[#003580]/15 text-[#006CE4] border-[#006CE4]/30 dark:bg-[#003580]/30 dark:text-[#38bdf8] dark:border-[#38bdf8]/40",
      solidColor: "bg-[#003580] text-white",
      border: "border-[#006CE4]/40",
      dotColor: "bg-[#006CE4]",
      isOTA: true,
    };
  }

  if (s === "AGODA") {
    return {
      key: "AGODA",
      label: "Agoda",
      shortLabel: "Agoda",
      color: "bg-cyan-500/15 text-cyan-600 border-cyan-500/30 dark:bg-cyan-950/40 dark:text-cyan-400 dark:border-cyan-700",
      solidColor: "bg-cyan-600 text-white",
      border: "border-cyan-500/40",
      dotColor: "bg-cyan-500",
      isOTA: true,
    };
  }

  if (s === "MAKEMYTRIP" || s === "MMT") {
    return {
      key: "MAKEMYTRIP",
      label: "MakeMyTrip",
      shortLabel: "MMT",
      color: "bg-rose-500/15 text-rose-600 border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-400",
      solidColor: "bg-rose-600 text-white",
      border: "border-rose-500/40",
      dotColor: "bg-rose-500",
      isOTA: true,
    };
  }

  if (s === "VRBO") {
    return {
      key: "VRBO",
      label: "Vrbo",
      shortLabel: "Vrbo",
      color: "bg-blue-600/15 text-blue-600 border-blue-600/30 dark:bg-blue-950/40 dark:text-blue-400",
      solidColor: "bg-blue-700 text-white",
      border: "border-blue-600/40",
      dotColor: "bg-blue-600",
      isOTA: true,
    };
  }

  if (s === "WALK_IN") {
    return {
      key: "WALK_IN",
      label: "Walk-In (Desk)",
      shortLabel: "Walk-In",
      color: "bg-purple-500/15 text-purple-700 border-purple-500/30 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800",
      solidColor: "bg-purple-600 text-white",
      border: "border-purple-500/40",
      dotColor: "bg-purple-500",
      isOTA: false,
    };
  }

  if (s === "PHONE") {
    return {
      key: "PHONE",
      label: "Phone Booking",
      shortLabel: "Phone",
      color: "bg-amber-500/15 text-amber-800 border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
      solidColor: "bg-amber-600 text-white",
      border: "border-amber-500/40",
      dotColor: "bg-amber-500",
      isOTA: false,
    };
  }

  if (s === "WHATSAPP") {
    return {
      key: "WHATSAPP",
      label: "WhatsApp Direct",
      shortLabel: "WhatsApp",
      color: "bg-emerald-500/15 text-emerald-800 border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
      solidColor: "bg-emerald-600 text-white",
      border: "border-emerald-500/40",
      dotColor: "bg-emerald-500",
      isOTA: false,
    };
  }

  // Default: Direct Website
  return {
    key: "DIRECT",
    label: "Direct Website",
    shortLabel: "Direct",
    color: "bg-emerald-500/15 text-emerald-800 border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
    solidColor: "bg-emerald-600 text-white",
    border: "border-emerald-500/40",
    dotColor: "bg-emerald-500",
    isOTA: false,
  };
}

export function PlatformIcon({
  source,
  className = "h-3.5 w-3.5",
}: {
  source?: string | null;
  className?: string;
}) {
  const meta = getPlatformMeta(source);

  if (meta.key === "AIRBNB") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={cn("inline-block shrink-0 fill-[#FF5A5F]", className)}
        aria-label="Airbnb"
      >
        <path d="M16 1.5c2.3 0 4.1 1.2 5.5 3.7l.5 1c2.2 4.1 5.9 11.4 5.9 15 0 6.6-4.9 11.8-11.9 11.8S4.1 27.8 4.1 21.2c0-3.6 3.7-10.9 5.9-15l.5-1C11.9 2.7 13.7 1.5 16 1.5zm0 2.2c-1.5 0-2.8.8-3.9 2.8L11.5 7.6C9.4 11.5 5.9 18.5 5.9 21.2c0 5.4 4 9.6 10.1 9.6s10.1-4.2 10.1-9.6c0-2.7-3.5-9.7-5.6-13.6l-.6-1.1C18.8 4.5 17.5 3.7 16 3.7zm0 10.2c2.6 0 4.7 2.1 4.7 4.7 0 2.3-1.6 4.2-3.8 4.6v1.3h-1.8v-1.3c-2.2-.4-3.8-2.3-3.8-4.6 0-2.6 2.1-4.7 4.7-4.7zm0 1.9c-1.5 0-2.8 1.3-2.8 2.8s1.3 2.8 2.8 2.8 2.8-1.3 2.8-2.8-1.3-2.8-2.8-2.8z" />
      </svg>
    );
  }

  if (meta.key === "BOOKING_COM") {
    return (
      <svg
        viewBox="0 0 32 32"
        className={cn("inline-block shrink-0", className)}
        aria-label="Booking.com"
      >
        <rect width="32" height="32" rx="6" fill="#003580" />
        <text
          x="6"
          y="23"
          fill="#FFFFFF"
          fontFamily="system-ui, -apple-system, sans-serif"
          fontWeight="900"
          fontSize="20"
        >
          B.
        </text>
      </svg>
    );
  }

  if (meta.key === "AGODA") {
    return (
      <span className={cn("inline-flex items-center justify-center font-bold text-[10px] bg-cyan-600 text-white rounded px-1", className)}>
        agoda
      </span>
    );
  }

  if (meta.key === "MAKEMYTRIP") {
    return (
      <span className={cn("inline-flex items-center justify-center font-bold text-[9px] bg-rose-600 text-white rounded px-1", className)}>
        MMT
      </span>
    );
  }

  if (meta.key === "VRBO") {
    return (
      <span className={cn("inline-flex items-center justify-center font-bold text-[9px] bg-blue-700 text-white rounded px-1", className)}>
        vrbo
      </span>
    );
  }

  if (meta.key === "WALK_IN") {
    return <UserCheck className={className} />;
  }

  if (meta.key === "PHONE") {
    return <Phone className={className} />;
  }

  if (meta.key === "WHATSAPP") {
    return <MessageSquare className={className} />;
  }

  return <Globe className={className} />;
}

export function PlatformBadge({
  source,
  showLabel = true,
  className,
}: {
  source?: string | null;
  showLabel?: boolean;
  className?: string;
}) {
  const meta = getPlatformMeta(source);

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold border transition shrink-0",
        meta.color,
        className
      )}
      title={`Source: ${meta.label}`}
    >
      <PlatformIcon source={source} className="h-3 w-3" />
      {showLabel && <span>{meta.shortLabel}</span>}
    </span>
  );
}
