"use client";

import { useStore, type ViewName } from "@/lib/store";
import { Crown, Menu, Moon, Sun, Trees, X } from "lucide-react";
import { useState } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";
import VisitorAuthButton from "@/components/cottage/VisitorAuthButton";

const NAV: { name: ViewName; label: string }[] = [
  { name: "home", label: "Home" },
  { name: "cottage", label: "The Cottage" },
  { name: "gallery", label: "Gallery" },
  { name: "reviews", label: "Reviews" },
  { name: "booking", label: "Book Your Stay" },
  { name: "about", label: "About & Contact" },
];

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Toggle dark mode"
      title="Toggle dark mode"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-cocoa transition hover:bg-sand hover:text-bark sm:h-10 sm:w-10"
    >
      {/* CSS-swapped icons — hydration-safe, tracks the .dark class on <html> */}
      <Moon className="h-4 w-4 sm:h-5 sm:w-5 dark:hidden" />
      <Sun className="hidden h-4 w-4 sm:h-5 sm:w-5 dark:block" />
    </button>
  );
}

function BrandToggle() {
  function toggle() {
    const el = document.documentElement;
    const next = el.dataset.brand === "classic" ? "royal" : "classic";
    el.dataset.brand = next;
    try {
      localStorage.setItem("orm-brand", next);
    } catch {}
  }

  return (
    <button
      onClick={toggle}
      aria-label="Toggle Royal Gold / Classic theme"
      title="Royal Gold ⇄ Classic green"
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-cocoa transition hover:bg-sand hover:text-bark sm:h-10 sm:w-10"
    >
      {/* CSS-swapped icons — hydration-safe, tracks data-brand on <html>:
          crown shows when the classic look is on (= tap to go Royal Gold),
          trees show when the Royal Gold look is on (= tap to go classic) */}
      <Crown className="hidden h-4 w-4 text-gold-deep [html[data-brand='classic']_&]:block sm:h-5 sm:w-5" />
      <Trees className="h-4 w-4 text-ember [html[data-brand='classic']_&]:hidden sm:h-5 sm:w-5" />
    </button>
  );
}

export default function Header() {
  const { view, setView } = useStore();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/80 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <button
          onClick={() => setView("home")}
          className="flex min-w-0 items-center gap-2 text-left sm:gap-2.5"
          aria-label="Go to home"
        >
          {/* VC Cottages logo — metallic gold crest from the brand mark */}
          <img
            src="/images/vc-logo.svg"
            alt="VC Cottages crest"
            className="h-8 w-auto shrink-0 sm:h-12"
          />
          <span className="truncate font-display text-sm font-semibold leading-tight text-bark sm:text-lg">
            VC <span className="text-gold-deep">Cottages</span>
            <span className="block text-[9px] font-sans font-medium uppercase tracking-[0.16em] text-cocoa/80 sm:text-[10px] sm:tracking-[0.18em]">
              Coonoor<span className="hidden sm:inline"> · The Nilgiris</span>
            </span>
          </span>
        </button>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV.map((n) => (
            <button
              key={n.name}
              onClick={() => setView(n.name)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                view === n.name
                  ? "bg-bark text-cream"
                  : "text-cocoa hover:bg-sand hover:text-bark"
              )}
            >
              {n.label}
            </button>
          ))}
          <BrandToggle />
          <ThemeToggle />
          <VisitorAuthButton />
          <button
            onClick={() => setView("booking")}
            className="ml-1 rounded-full bg-ember px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-ember-dark active:scale-[0.98]"
          >
            Check dates
          </button>
        </nav>

        {/* Mobile hamburger & controls */}
        <div className="flex shrink-0 items-center gap-1 md:hidden">
          <VisitorAuthButton compact />
          <BrandToggle />
          <ThemeToggle />
          <button
            className="rounded-full p-1.5 text-bark hover:bg-sand/60"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-5 w-5 sm:h-6 sm:w-6" /> : <Menu className="h-5 w-5 sm:h-6 sm:w-6" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="border-t border-border bg-cream px-4 pb-4 pt-2 md:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <button
              key={n.name}
              onClick={() => {
                setView(n.name);
                setOpen(false);
              }}
              className={cn(
                "block w-full rounded-lg px-4 py-3 text-left text-base font-medium",
                view === n.name ? "bg-bark text-cream" : "text-cocoa hover:bg-sand"
              )}
            >
              {n.label}
            </button>
          ))}
          <button
            onClick={() => {
              setView("booking");
              setOpen(false);
            }}
            className="mt-2 block w-full rounded-lg bg-ember px-4 py-3 text-center text-base font-semibold text-primary-foreground"
          >
            Check dates
          </button>
        </nav>
      )}
    </header>
  );
}
