"use client";

import { useEffect } from "react";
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
  Bell,
  Radio,
  ImagePlus,
  ArrowRight,
  User,
  Clock,
  BarChart3,
  Building2,
} from "lucide-react";
import { useTheme } from "next-themes";
import { formatDateShort, formatINR, type PropertyId } from "@/lib/cottage";
import type { AdminBooking } from "@/types/admin";

interface AdminCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bookings: AdminBooking[];
  onSelectTab: (tabId: string) => void;
  onSelectProperty: (prop: "ALL" | PropertyId) => void;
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
  onSelectProperty,
  onOpenNewBooking,
  onRefresh,
  onExportCSV,
  onSelectBooking,
}: AdminCommandPaletteProps) {
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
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
      <CommandInput placeholder="Search all guests, codes, phones, UTRs, or jump to workspace..." />
      <CommandList className="max-h-[400px] p-2 nice-scroll">
        <CommandEmpty>No matching guests or commands found.</CommandEmpty>

        {/* Quick Actions */}
        <CommandGroup heading="Quick Actions">
          <CommandItem
            onSelect={() => runCommand(onOpenNewBooking)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ember text-primary-foreground">
              <PlusCircle className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">New Direct / Walk-In Reservation</p>
              <p className="text-[11px] text-muted-foreground">Take a phone, WhatsApp, or walk-in booking</p>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground border border-border px-1.5 py-0.5 rounded">
              N
            </span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(onRefresh)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-foreground">
              <RefreshCw className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">Refresh Front Desk &amp; Sync Data</p>
              <p className="text-[11px] text-muted-foreground">Pull latest bookings, holds, and inquiries</p>
            </div>
            <span className="text-[10px] font-mono text-muted-foreground border border-border px-1.5 py-0.5 rounded">
              R
            </span>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(onExportCSV)}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-foreground">
              <Download className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">Export Bookings to CSV</p>
              <p className="text-[11px] text-muted-foreground">Download spreadsheet report for accounting</p>
            </div>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => setTheme(theme === "dark" ? "light" : "dark"))}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-foreground">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">Toggle Color Theme</p>
              <p className="text-[11px] text-muted-foreground">Switch between Light and Mountain Night mode</p>
            </div>
          </CommandItem>

          <CommandItem
            onSelect={() => runCommand(() => window.open("/", "_blank"))}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60 font-medium"
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-foreground">
              <Globe className="h-4 w-4" />
            </div>
            <div className="flex-1">
              <p className="text-xs font-semibold text-foreground">Open Guest Website</p>
              <p className="text-[11px] text-muted-foreground">Visit VC Cottages public booking portal</p>
            </div>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="my-1" />

        {/* Property Context Switch */}
        <CommandGroup heading="Property Filter">
          <CommandItem
            onSelect={() => runCommand(() => onSelectProperty("ALL"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Building2 className="h-4 w-4 text-ember" />
            <span>Scope Dashboard: All Properties (2 Villas)</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectProperty("ooty-royal-misty"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Building2 className="h-4 w-4 text-emerald-600" />
            <span>Scope Dashboard: VC Royal Misty Retreat (5-BHK)</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectProperty("vc-royal-blossom"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Building2 className="h-4 w-4 text-rose-500" />
            <span>Scope Dashboard: VC Royal Blossom Villa (4-BHK)</span>
          </CommandItem>
        </CommandGroup>

        <CommandSeparator className="my-1" />

        {/* Direct Guest Booking Results (Searches ALL bookings) */}
        {bookings.length > 0 && (
          <CommandGroup heading={`All Reservations (${bookings.length})`}>
            {bookings.map((b) => (
              <CommandItem
                key={b.id}
                value={`${b.guestName} ${b.confirmationCode} ${b.guestPhone} ${b.guestEmail} ${b.upiRef || ""} ${b.externalBookingId || ""}`}
                onSelect={() => runCommand(() => onSelectBooking(b))}
                className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer hover:bg-sand/60"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-sand text-foreground shrink-0">
                    <User className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold truncate text-foreground">{b.guestName}</span>
                      <span className="font-mono text-[10px] text-ember font-semibold">{b.confirmationCode}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground truncate tabular-nums">
                      {formatDateShort(b.checkIn)} → {formatDateShort(b.checkOut)} · {b.guests} pax · {formatINR(b.totalAmount)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[10px] rounded-full px-2 py-0.5 font-semibold bg-sand/80 text-foreground">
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
        <CommandGroup heading="Workspaces">
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("overview"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Clock className="h-4 w-4 text-emerald-600" />
            <span>Front Desk Overview</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("bookings"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <BookOpen className="h-4 w-4 text-ember" />
            <span>All Reservations</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("calendar"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Calendar className="h-4 w-4 text-cocoa" />
            <span>Calendar, Tape Chart &amp; Holds</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("pricing"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <IndianRupee className="h-4 w-4 text-gold" />
            <span>Rates &amp; Dynamic Pricing</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("channels"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Radio className="h-4 w-4 text-rose-500" />
            <span>Channels &amp; OTA Distribution Hub</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("extranets"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Globe className="h-4 w-4 text-emerald-600" />
            <span>OTA Extranets Dock (Airbnb, Booking.com, MMT, Agoda)</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("analytics"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <BarChart3 className="h-4 w-4 text-pine" />
            <span>Financial Analytics &amp; KPIs</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("inquiries"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Inbox className="h-4 w-4 text-cocoa" />
            <span>Guest Inquiries</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("reviews"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Star className="h-4 w-4 text-gold-deep" />
            <span>Reviews &amp; Reputation</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("email"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Mail className="h-4 w-4 text-emerald-600" />
            <span>Automated Email Engine</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("media"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <ImagePlus className="h-4 w-4 text-cocoa" />
            <span>Media Library &amp; Guest Uploads</span>
          </CommandItem>
          <CommandItem
            onSelect={() => runCommand(() => onSelectTab("push"))}
            className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer hover:bg-sand/60 text-xs font-medium"
          >
            <Bell className="h-4 w-4 text-ember" />
            <span>Alerts &amp; PWA Settings</span>
          </CommandItem>
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  );
}
