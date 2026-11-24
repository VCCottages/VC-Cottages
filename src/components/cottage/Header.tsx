"use client";

import { useStore, type ViewName } from "@/lib/store";
import { PROPERTIES, getProperty } from "@/lib/cottage";
import { getDynamicVillaRate, getDynamicRoomStartingRate } from "@/lib/pricingEngine";
import { Menu, Moon, Sun, X, ChevronDown, Check, CalendarDays, ShieldCheck, ArrowRight } from "lucide-react";
import { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import VisitorAuthButton from "@/components/cottage/VisitorAuthButton";

const NAV: { name: ViewName; label: string; href: string }[] = [
  { name: "home", label: "Home", href: "/" },
  { name: "cottage", label: "Our Villas", href: "/villas" },
  { name: "gallery", label: "Gallery", href: "/gallery" },
  { name: "reviews", label: "Reviews", href: "/reviews" },
  { name: "about", label: "About", href: "/about" },
];

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border/80 text-cocoa transition hover:bg-sand hover:text-bark"
    >
      <Moon className="h-4 w-4 dark:hidden" />
      <Sun className="hidden h-4 w-4 dark:block" />
    </button>
  );
}

function PropertySwitcher({ compact = false }: { compact?: boolean }) {
  const { selectedPropertyId, setSelectedProperty, pricingConfig } = useStore();
  const current = getProperty(selectedPropertyId);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const shortLabel = current.id === "vc-royal-blossom" ? "Royal Blossom" : "Royal Misty";
  const tinyLabel = current.id === "vc-royal-blossom" ? "Blossom" : "Misty";

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        className={cn(
          "group flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-gold-deep/35 bg-gold-deep/10 px-3 text-xs font-semibold text-bark transition hover:border-gold-deep/60 hover:bg-gold-deep/20 active:scale-[0.98] shadow-2xs",
          compact && "px-2 sm:px-2.5 text-[11px]"
        )}
        title="Switch property: VC Royal Blossom Villa or Ooty Royal Misty Retreat"
      >
        <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
        <span className="whitespace-nowrap font-semibold text-bark">
          {compact ? (
            <>
              <span className="hidden min-[400px]:inline">{shortLabel}</span>
              <span className="inline min-[400px]:hidden">{tinyLabel}</span>
            </>
          ) : (
            shortLabel
          )}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-cocoa shrink-0 transition-transform duration-200",
            dropdownOpen && "rotate-180"
          )}
        />
      </button>

      {dropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setDropdownOpen(false)}
          />
          <div className="absolute right-0 top-full z-50 mt-2 w-[calc(100vw-1.5rem)] max-w-xs sm:w-80 rounded-2xl border border-border bg-card p-2 shadow-2xl animate-in fade-in-0 zoom-in-95">
            <div className="px-3 py-2 border-b border-border/70 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gold-deep">
                Select Sanctuary
              </span>
              <span className="text-[11px] text-muted-foreground font-medium">VC Cottages</span>
            </div>
            <div className="space-y-1.5 pt-2">
              {PROPERTIES.map((prop) => {
                const isSelected = prop.id === selectedPropertyId;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => {
                      setSelectedProperty(prop.id);
                      setDropdownOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl p-2.5 text-left transition",
                      isSelected
                        ? "bg-gold-deep/15 border border-gold-deep/40 text-bark font-semibold shadow-2xs"
                        : "hover:bg-sand/70 text-cocoa hover:text-bark border border-transparent"
                    )}
                  >
                    <img
                      src={prop.heroImage}
                      alt={prop.name}
                      className="h-11 w-11 shrink-0 rounded-lg object-cover border border-border shadow-2xs"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-bark truncate">
                          {prop.shortName}
                        </span>
                        {isSelected && <Check className="h-3.5 w-3.5 text-gold-deep shrink-0" />}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {prop.bedrooms} Bedrooms · {prop.location.split(",")[0]}
                      </p>
                      <p className="text-[10.5px] font-semibold text-ember mt-0.5">
                        Villa: ₹{getDynamicVillaRate(prop.id, pricingConfig).toLocaleString("en-IN")} · Room from ₹{getDynamicRoomStartingRate(prop.id, pricingConfig).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function Header() {
  const { view, setView, selectedPropertyId, setSelectedProperty, fetchPricing } = useStore();
  const [open, setOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    fetchPricing();
  }, [fetchPricing]);

  useEffect(() => {
    if (!pathname) return;
    if (pathname === "/villas") setView("cottage");
    else if (pathname === "/reviews") setView("reviews");
    else if (pathname === "/about") setView("about");
    else if (pathname === "/gallery") setView("gallery");
    else if (pathname === "/booking") setView("booking");
    else if (pathname === "/policies") setView("policies");
    else if (pathname === "/" && typeof window !== "undefined" && !window.location.hash) {
      setView("home");
    }
  }, [pathname, setView]);

  useEffect(() => {
    try {
      if (sessionStorage.getItem("vc_direct_discount_banner_dismissed") === "1") {
        setBannerDismissed(true);
      }
    } catch {
      // ignore SSR or storage restrictions
    }
  }, []);

  const handleDismissBanner = (e: React.MouseEvent) => {
    e.stopPropagation();
    setBannerDismissed(true);
    try {
      sessionStorage.setItem("vc_direct_discount_banner_dismissed", "1");
    } catch {}
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-cream/95 backdrop-blur-md">
      {/* ── Direct Booking Privilege Banner ── */}
      {!bannerDismissed && (
        <aside
          aria-label="Direct booking discount announcement"
          className="relative z-50 w-full border-b border-gold-deep/30 bg-gradient-to-r from-[#0d1e15] via-[#142d1f] to-[#0d1e15] text-[#faf7ec] transition-all duration-300"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between px-3 py-1 sm:px-6 sm:py-1.5">
            <Link
              href="/booking"
              onClick={() => setView("booking")}
              className="group flex min-h-[36px] flex-1 items-center justify-center gap-1.5 sm:gap-2 text-center text-xs font-medium hover:text-gold-soft transition focus:outline-none min-w-0"
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-gold-deep/25 px-2.5 py-0.5 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-amber-300 shrink-0 border border-amber-300/35">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-300" />
                <span className="hidden min-[480px]:inline">Best Rate Guarantee</span>
                <span className="inline min-[480px]:hidden">Direct</span>
              </span>

              <span className="truncate text-white/95">
                <span className="hidden md:inline">Book directly on vccottages.com for </span>
                <span className="font-bold text-amber-300">up to 15% lower rates</span>
                <span className="hidden sm:inline"> than Booking.com &amp; Airbnb</span>
                <span className="hidden lg:inline text-white/80"> · Free home breakfast &amp; 0 platform fee</span>
              </span>

              <span className="inline-flex items-center gap-0.5 text-xs font-bold text-amber-300 group-hover:translate-x-0.5 transition-transform shrink-0 ml-1">
                <span className="hidden min-[380px]:inline">Book Direct</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <button
              type="button"
              onClick={handleDismissBanner}
              aria-label="Dismiss banner"
              title="Dismiss announcement"
              className="ml-1 flex h-9 w-9 items-center justify-center rounded-full text-white/75 hover:bg-white/10 hover:text-white transition shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </aside>
      )}

      <div className="mx-auto flex h-16 sm:h-18 max-w-7xl items-center justify-between px-3 sm:px-6 lg:px-8">
        {/* Brand logo & title */}
        <Link
          href="/"
          onClick={() => setView("home")}
          className="group flex shrink-0 items-center gap-2.5 text-left focus:outline-none"
          aria-label="VC Cottages Home"
        >
          <img
            src="/images/logo/vc-logo.svg"
            alt="VC Cottages"
            className="h-8 w-auto shrink-0 sm:h-11 transition-transform duration-300 group-hover:scale-105"
          />
          <div className="hidden sm:flex flex-col justify-center border-l border-gold-deep/30 pl-2.5 shrink-0">
            <span className="font-display text-sm sm:text-base font-bold tracking-wide text-bark leading-tight whitespace-nowrap">
              VC COTTAGES
            </span>
            <span className="text-[11px] sm:text-xs font-sans font-semibold uppercase tracking-[0.16em] text-gold-deep dark:text-amber-300 leading-none whitespace-nowrap mt-0.5">
              Coonoor · Nilgiris
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden items-center gap-1 xl:gap-1.5 lg:flex shrink-0" aria-label="Primary Navigation">
          {NAV.map((n) => (
            <Link
              key={n.name}
              href={n.href}
              onClick={() => setView(n.name)}
              className={cn(
                "shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs xl:text-sm font-medium transition-colors",
                view === n.name
                  ? "bg-bark text-cream shadow-2xs font-semibold"
                  : "text-cocoa hover:bg-sand/80 hover:text-bark"
              )}
            >
              {n.label}
            </Link>
          ))}
        </nav>

        {/* Desktop Right Actions */}
        <div className="hidden lg:flex shrink-0 items-center gap-2 xl:gap-2.5">
          <PropertySwitcher />
          <ThemeToggle />
          <VisitorAuthButton />
          <Link
            href="/booking"
            onClick={() => setView("booking")}
            className="flex h-9 shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full bg-ember px-3.5 xl:px-4 text-xs xl:text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-ember-dark active:scale-[0.98]"
          >
            <CalendarDays className="h-3.5 w-3.5 shrink-0" />
            <span>Check dates</span>
          </Link>
        </div>

        {/* Mobile / Tablet controls (< lg) */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:hidden">
          <PropertySwitcher compact />
          <VisitorAuthButton compact />
          <ThemeToggle />
          <button
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full p-2 text-bark hover:bg-sand/60 transition"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <nav className="border-t border-border bg-cream px-4 pb-5 pt-3 lg:hidden max-h-[85vh] overflow-y-auto" aria-label="Mobile Navigation">
          <div className="mb-3 rounded-xl bg-sand/60 p-2.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-gold-deep px-1 pb-1.5">
              Select Sanctuary
            </div>
            <div className="grid grid-cols-2 gap-2">
              {PROPERTIES.map((prop) => {
                const isSelected = prop.id === selectedPropertyId;
                return (
                  <button
                    key={prop.id}
                    onClick={() => {
                      setSelectedProperty(prop.id);
                    }}
                    className={cn(
                      "rounded-lg p-2 text-left text-xs font-medium transition",
                      isSelected
                        ? "bg-gold-deep text-white shadow-xs font-semibold"
                        : "bg-card text-bark border border-border"
                    )}
                  >
                    <div className="truncate font-semibold">{prop.shortName}</div>
                    <div className={cn("text-[11px] mt-0.5", isSelected ? "text-white/80" : "text-muted-foreground")}>
                      {prop.bedrooms} Bedrooms
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            {NAV.map((n) => (
              <Link
                key={n.name}
                href={n.href}
                onClick={() => {
                  setView(n.name);
                  setOpen(false);
                }}
                className={cn(
                  "block w-full rounded-lg px-4 py-2.5 text-left text-sm font-medium transition",
                  view === n.name ? "bg-bark text-cream font-semibold" : "text-cocoa hover:bg-sand"
                )}
              >
                {n.label}
              </Link>
            ))}
          </div>

          <Link
            href="/booking"
            onClick={() => {
              setView("booking");
              setOpen(false);
            }}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-4 py-3 text-center text-sm font-semibold text-primary-foreground shadow-sm hover:bg-ember-dark"
          >
            <CalendarDays className="h-4 w-4" />
            <span>Check dates</span>
          </Link>
        </nav>
      )}
    </header>
  );
}
