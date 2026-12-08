"use client";

import { useMemo, useState } from "react";
import {
  Inbox,
  MessageSquare,
  Mail,
  Search,
  X,
  Trash2,
  CalendarPlus,
  CheckCheck,
  Eye,
  Phone,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { formatWhatsAppNumber } from "@/lib/adminHelpers";
import { cn } from "@/lib/utils";
import type { AdminInquiry } from "@/types/admin";

interface InquiriesManagerProps {
  inquiries: AdminInquiry[];
  onMarkStatus: (id: string, status: "NEW" | "READ" | "RESOLVED") => Promise<void>;
  onDeleteInquiry: (id: string) => Promise<void>;
  onConvertToBooking: (inq: AdminInquiry) => void;
}

export function InquiriesManager({
  inquiries,
  onMarkStatus,
  onDeleteInquiry,
  onConvertToBooking,
}: InquiriesManagerProps) {
  const [statusFilter, setStatusFilter] = useState<"ALL" | "NEW" | "READ" | "RESOLVED">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<AdminInquiry | null>(null);

  const counts = useMemo(() => {
    let n = 0;
    let r = 0;
    let res = 0;
    for (const q of inquiries) {
      if (q.status === "NEW") n++;
      else if (q.status === "READ") r++;
      else if (q.status === "RESOLVED") res++;
    }
    return { all: inquiries.length, NEW: n, READ: r, RESOLVED: res };
  }, [inquiries]);

  const filtered = useMemo(() => {
    return inquiries.filter((q) => {
      if (statusFilter !== "ALL" && q.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const s = searchQuery.toLowerCase().trim();
        return (
          q.name.toLowerCase().includes(s) ||
          q.email.toLowerCase().includes(s) ||
          q.phone.toLowerCase().includes(s) ||
          q.message.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [inquiries, statusFilter, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "ALL", label: "All Inquiries", count: counts.all },
              { id: "NEW", label: "New", count: counts.NEW },
              { id: "READ", label: "Read", count: counts.READ },
              { id: "RESOLVED", label: "Resolved", count: counts.RESOLVED },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition",
                statusFilter === t.id
                  ? "border-ember bg-ember text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:bg-sand/50 hover:text-foreground"
              )}
            >
              <span>{t.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 text-[10px] font-bold tabular-nums",
                  statusFilter === t.id ? "bg-white/20 text-white" : "bg-muted text-muted-foreground"
                )}
              >
                {t.count}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, message..."
            className="pl-9 h-9 text-xs rounded-xl"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-sand/60 text-muted-foreground">
            <Inbox className="h-7 w-7" />
          </span>
          <h3 className="mt-4 font-display text-lg font-bold text-foreground">
            {inquiries.length === 0 ? "Inbox Zero" : "No inquiries match filters"}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground max-w-sm">
            Guest inquiries submitted via the website contact form appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => {
            const waNum = formatWhatsAppNumber(q.phone);
            const hasPhone = Boolean(waNum);

            return (
              <div
                key={q.id}
                className={cn(
                  "rounded-2xl border bg-card p-5 shadow-2xs transition",
                  q.status === "NEW" ? "border-ember/60 shadow-sm" : "border-border"
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-foreground text-sm">{q.name}</p>
                      {q.status === "NEW" && (
                        <span className="rounded-full bg-ember px-2 py-0.5 text-[10px] font-bold uppercase text-primary-foreground">
                          New
                        </span>
                      )}
                      {q.status === "RESOLVED" && (
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                          Resolved
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {q.email} · {q.phone && q.phone !== "not provided" ? q.phone : "No phone"} ·{" "}
                      {new Date(q.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onConvertToBooking(q)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-bold text-foreground hover:bg-gold/20 transition"
                    >
                      <CalendarPlus className="h-3.5 w-3.5 text-gold" /> Convert to Booking
                    </button>

                    {hasPhone && waNum && (
                      <>
                        <a
                          href={`tel:+${waNum}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-sand transition"
                        >
                          <Phone className="h-3.5 w-3.5" /> Call
                        </a>
                        <a
                          href={`https://wa.me/${waNum}?text=${encodeURIComponent(
                            `Hello ${q.name}, thanks for reaching out to VC Cottages Coonoor regarding your inquiry:`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                        >
                          <MessageSquare className="h-3.5 w-3.5" /> WhatsApp
                        </a>
                      </>
                    )}

                    <a
                      href={`mailto:${q.email}?subject=${encodeURIComponent("Re: Your inquiry at VC Cottages, Coonoor")}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs font-semibold text-foreground hover:bg-sand transition"
                    >
                      <Mail className="h-3.5 w-3.5" /> Email
                    </a>

                    {q.status === "NEW" && (
                      <button
                        type="button"
                        onClick={() => onMarkStatus(q.id, "READ")}
                        className="inline-flex items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:bg-sand hover:text-foreground transition"
                      >
                        <Eye className="h-3.5 w-3.5" /> Read
                      </button>
                    )}

                    {q.status !== "RESOLVED" && (
                      <button
                        type="button"
                        onClick={() => onMarkStatus(q.id, "RESOLVED")}
                        className="inline-flex items-center gap-1 rounded-xl border border-pine/40 px-2.5 py-1.5 text-xs font-semibold text-pine dark:text-emerald-300 hover:bg-pine-soft transition"
                      >
                        <CheckCheck className="h-3.5 w-3.5" /> Resolve
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(q)}
                      className="rounded-xl p-1.5 text-muted-foreground hover:text-rose-600 hover:bg-rose-500/10 transition"
                      title="Delete inquiry"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-xs sm:text-sm leading-relaxed text-foreground bg-sand/20 dark:bg-sand/10 p-3.5 rounded-xl border border-border/60 whitespace-pre-wrap">
                  {q.message}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Inquiry?</AlertDialogTitle>
            <AlertDialogDescription>
              Permanently remove the inquiry from &ldquo;{deleteTarget?.name}&rdquo;?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await onDeleteInquiry(deleteTarget.id);
                  setDeleteTarget(null);
                }
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete Inquiry
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
