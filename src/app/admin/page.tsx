"use client";

import AdminView from "@/components/cottage/views/AdminView";
import Link from "next/link";
import { ArrowLeft, Home } from "lucide-react";

export default function AdminPage() {
  return (
    <div className="min-h-screen w-full max-w-full flex flex-col overflow-x-hidden">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-bark px-4 py-2 text-xs text-cream/80 backdrop-blur-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-medium transition hover:text-gold-soft"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Return to VC Cottages Website
        </Link>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline font-mono text-[11px] text-cream/50">
            Standalone Host PWA
          </span>
          <Link
            href="/"
            className="flex items-center gap-1 rounded-full bg-cream/10 px-2.5 py-1 text-[11px] font-semibold text-cream hover:bg-cream/20 transition"
          >
            <Home className="h-3 w-3" /> Guest Website
          </Link>
        </div>
      </header>
      <main className="flex-1 w-full max-w-full min-w-0 overflow-x-hidden">
        <AdminView />
      </main>
    </div>
  );
}
