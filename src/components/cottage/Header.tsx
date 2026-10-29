"use client";

import { useStore, type ViewName } from "@/lib/store";
import { COTTAGE } from "@/lib/cottage";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const NAV: { name: ViewName; label: string }[] = [
  { name: "home", label: "Home" },
  { name: "cottage", label: "The Cottage" },
  { name: "gallery", label: "Gallery" },
  { name: "booking", label: "Book Your Stay" },
  { name: "about", label: "About & Contact" },
];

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
          <svg width="34" height="34" viewBox="0 0 40 40" fill="none" aria-hidden>
            <rect x="1.5" y="1.5" width="37" height="37" rx="10" fill="#B4552D" />
            <path d="M9 21.5 20 11l11 10.5" stroke="#FAF6EF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M13.5 19v9.5h13V19" stroke="#FAF6EF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M17 28.5v-5.5h6v5.5" stroke="#FAF6EF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-display text-lg font-semibold leading-tight text-bark">
            Cedarwood <span className="text-ember">Haven</span>
            <span className="block text-[10px] font-sans font-medium uppercase tracking-[0.18em] text-cocoa/80">
              {COTTAGE.region.split(",")[0]} · Himachal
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
          <button
            onClick={() => setView("booking")}
            className="ml-3 rounded-full bg-ember px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:bg-ember-dark active:scale-[0.98]"
          >
            Check dates
          </button>
        </nav>

        {/* Mobile hamburger */}
        <button
          className="rounded-full p-2 text-bark md:hidden"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label="Toggle menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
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
