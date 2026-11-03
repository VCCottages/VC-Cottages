"use client";

import { useStore, type ViewName } from "@/lib/store";
import { Menu, Moon, Sun, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/utils";

const NAV: { name: ViewName; label: string }[] = [
  { name: "home", label: "Home" },
  { name: "cottage", label: "The Cottage" },
  { name: "gallery", label: "Gallery" },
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
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border text-cocoa transition hover:bg-sand hover:text-bark"
    >
      {/* CSS-swapped icons — hydration-safe, tracks the .dark class on <html> */}
      <Moon className="h-5 w-5 dark:hidden" />
      <Sun className="hidden h-5 w-5 dark:block" />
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
          className="flex items-center gap-2.5 text-left"
          aria-label="Go to home"
        >
          <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden>
            <rect x="1.5" y="1.5" width="37" height="37" rx="11" fill="#142A1D" />
            <rect x="1.5" y="1.5" width="37" height="37" rx="11" stroke="#C39A3F" strokeWidth="1.4" />
            <path d="M12.5 15.8 14.9 10.9l2.8 2.9L20 9.6l2.3 4.2 2.8-2.9 2.4 4.9z" fill="#C39A3F" />
            <text
              x="20"
              y="28.5"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="#C39A3F"
              fontFamily="Georgia, serif"
              letterSpacing="1"
            >
              R
            </text>
          </svg>
          <span className="font-display text-base font-semibold leading-tight text-bark sm:text-lg">
            Ooty Royal <span className="text-gold-deep">Mist</span> Retreat
            <span className="block text-[10px] font-sans font-medium uppercase tracking-[0.18em] text-cocoa/80">
              Coonoor · The Nilgiris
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
          <ThemeToggle />
          <button
            onClick={() => setView("booking")}
            className="ml-1 rounded-full bg-ember px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-ember-dark active:scale-[0.98]"
          >
            Check dates
          </button>
        </nav>

        {/* Mobile hamburger */}
        <div className="flex items-center gap-1.5 md:hidden">
          <ThemeToggle />
          <button
            className="rounded-full p-2 text-bark"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-label="Toggle menu"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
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
