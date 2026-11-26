"use client";

import { useEffect, useState } from "react";
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandSeparator,
} from "@/components/ui/command";
import {
  BookOpen,
  Calendar,
  IndianRupee,
  RefreshCw,
  PlusCircle,
  Download,
  Moon,
  Sun,
  Globe,
  Inbox,
  Star,
  Mail,
  Camera,
  Bell,
  Radio,
  ImagePlus,
  ArrowRight,
  User,
  Phone,
  Bed,
  Home,
  Clock,
} from "lucide-react";
import { useTheme } from "next-themes";
import { formatDateShort, formatINR } from "@/lib/cottage";
import type { AdminBooking } from "@/types/admin";

interface AdminCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookings: AdminBooking[];
  onSelectTab: (tabId: string) => void;
  onOpenNewBooking: () => void;
  onRefresh: () => void;
  onExportCSV: () => void;
  onSelectBooking: (b: AdminBooking) => void;
}

export function AdminCommandPalette({
  open,
  onOpenChange,
  bookings,
  onSelectTab,
  onOpenNewBooking,
  onRefresh,
  onExportCSV,
  onSelectBooking,
}: AdminCommandPaletteProps) {
  const { theme, setTheme } = useTheme();

  // Listen for global Ctrl+K / Cmd+K
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        onOpenChange(!open);
      }
    };

    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, [open, onOpenChange]);

  const runCommand = (command: () => void) => {
    onOpenChange(false);
    command();
  };

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      className="max-w-2xl sm:rounded-2xl border-border bg-card shadow-2xl overflow-hidden"
    >
      <CommandInput placeholder="Type a command, guest name, phone, code, or jump to section..." />
      <CommandList className="max-h-[380px] p-2 nice-scroll">
        <CommandEmpty>No matching guests or actions found.</CommandEmpty>

        {/* Quick Actions */}
        <CommandGroup heading="Quick Actions">
          <CommandItem
            onSelect={() => runCommand(onOpenNewBooking)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 text-bark font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ember text-primary-foreground">
              <PlusCircle className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold">New Direct / Walk-In Reservation</p>
              <p className="text-[11px] text-muted-foreground">Take a phone booking, walk-in or manual reservation</p>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground border border-border px-1.5 py-0.5 rounded">
              N
            </span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(onRefresh)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 text-bark font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-cocoa">
              <RefreshCw className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold">Refresh Front Desk &amp; Sync Data</p>
              <p className="text-[11px] text-muted-foreground">Pull latest bookings, holds, and website inquiries</p>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground border border-border px-1.5 py-0.5 rounded">
              R
            </span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(onExportCSV)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 text-bark font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-cocoa">
              <Download className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold">Export Guest Bookings to CSV</p>
              <p className="text-[11px] text-muted-foreground">Download spreadsheet report for bookkeeping</p>
            </div>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => setTheme(theme === "dark" ? "light" : "dark"))}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 text-bark font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-cocoa">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold">Toggle Color Theme</p>
              <p className="text-[11px] text-muted-foreground">Switch between Light and Mountain Dark mode</p>
            </div>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => window.open("/", "_blank"))}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 text-bark font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-cocoa">
              <Globe className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold">Open Guest Website in New Tab</p>
              <p className="text-[11px] text-muted-foreground">Visit VC Cottages public booking website</p>
            </div>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="my-1" />

        {/* Direct Guest Booking Results (Live Search) */}
        {bookings.length > 0 && (
          <CommandGroup heading="Matching Reservations &amp; Guests">
            {bookings.slice(0, 10).map((b) => (
              <CommandItem
                key={b.id}
                value={`${b.guestName} ${b.confirmationCode} ${b.guestPhone} ${b.guestEmail} ${b.upiRef || ""}`}
                onSelect={() => runCommand(() => onSelectBooking(b))}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 text-bark"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-cocoa shrink-0">
                    <User className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold truncate">{b.guestName}</span>
                      <span className="font-mono text-[10px] text-ember font-semibold">{b.confirmationCode}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)} · {b.guests} pax · {formatINR(b.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] rounded-full px-2 py-0.5 font-semibold bg-sand/80 text-bark">
                    {b.mode === "VILLA" ? "Villa" : "Room"}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        <CommandSeparator className="my-1" />

        {/* Navigation Sections */}
        <CommandGroup heading="Sections &amp; Modules">
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("overview"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Clock className="h-4 w-4 text-emerald-600" />
            <span>Front Desk &amp; Today&apos;s Operations</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("bookings"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <BookOpen className="h-4 w-4 text-ember" />
            <span>Reservations &amp; Guest Directory</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("calendar"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Calendar className="h-4 w-4 text-cocoa" />
            <span>Visual Calendar &amp; Owner Date Holds</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("pricing"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <IndianRupee className="h-4 w-4 text-gold" />
            <span>Rates, Seasons &amp; Dynamic Pricing</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("channels"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Radio className="h-4 w-4 text-rose-500" />
            <span>Channel Manager &amp; OTA Sync (Airbnb, Booking.com)</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("ota-helper"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Globe className="h-4 w-4 text-gold" />
            <span>OTA Listing Helper (Agoda, Booking.com, Airbnb, MMT)</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("analytics"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <IndianRupee className="h-4 w-4 text-pine" />
            <span>Financial Analytics &amp; Revenue Reports</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("inquiries"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Inbox className="h-4 w-4 text-cocoa" />
            <span>Guest Inquiries &amp; Contact Leads</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("reviews"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Star className="h-4 w-4 text-gold-deep" />
            <span>Guest Reviews &amp; Google Reputation</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("email"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Mail className="h-4 w-4 text-emerald-600" />
            <span>Automated Email Engine (SMTP Templates)</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("media"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <ImagePlus className="h-4 w-4 text-cocoa" />
            <span>Property Photos &amp; Media Manager</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("uploads"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Camera className="h-4 w-4 text-cocoa" />
            <span>Guest Moments &amp; Visitor Photo Uploads</span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("push"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Bell className="h-4 w-4 text-ember" />
            <span>Push Notifications &amp; Standalone PWA Settings</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
