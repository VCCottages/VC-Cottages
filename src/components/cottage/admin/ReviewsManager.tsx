"use client";

import { useEffect, useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { Stars } from "../Stars";
import { COTTAGE, formatDateShort, todayIST, type PropertyId } from "@/lib/cottage";
import { resolveBookingProperty } from "@/lib/adminHelpers";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Star,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  RefreshCw,
  Search,
  Loader2,
  MessageSquare,
  ThumbsUp,
  Share2,
  Plus,
  Pin,
  Reply,
  Send,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { AdminBooking, AdminReview } from "@/types/admin";

interface ReviewsManagerProps {
  hostHeaders: () => HeadersInit;
  globalProperty?: "ALL" | PropertyId;
  bookings?: AdminBooking[];
  onSendReviewEmail?: (b: AdminBooking) => Promise<void>;
}

export function ReviewsManager({
  hostHeaders,
  globalProperty = "ALL",
  bookings = [],
  onSendReviewEmail,
}: ReviewsManagerProps) {
  const { toast } = useToast();
  const todayStr = useMemo(() => todayIST(), []);

  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [filterRating, setFilterRating] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterSource, setFilterSource] = useState<string>("all");
  const [actionId, setActionId] = useState<string | null>(null);

  // Modals
  const [addOpen, setAddOpen] = useState(false);
  const [addingReview, setAddingReview] = useState(false);
  const [newRev, setNewRev] = useState({
    name: "",
    city: "",
    rating: 5,
    text: "",
    propertyId: globalProperty === "ALL" ? "" : globalProperty,
    stayType: "Full Villa Stay",
    stayDate: "",
    source: "GOOGLE",
  });

  const [replyTarget, setReplyTarget] = useState<AdminReview | null>(null);
  const [replyText, setReplyText] = useState("");
  const [savingReply, setSavingReply] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AdminReview | null>(null);
  const [sendingInviteId, setSendingInviteId] = useState<string | null>(null);

  const fetchAdminReviews = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/reviews", { headers: hostHeaders() });
      const data = await res.json();
      if (res.ok && data.ok) {
        setReviews(data.reviews || []);
        if (isManual) toast({ title: "Reviews refreshed" });
      }
    } catch {
      toast({ title: "Could not load reviews", variant: "destructive" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdminReviews();
  }, []);

  const handlePatch = async (id: string, body: Record<string, unknown>, successMsg: string) => {
    setActionId(id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({ id, ...body }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setReviews((prev) => prev.map((r) => (r.id === id ? data.review : r)));
        toast({ title: successMsg });
      }
    } catch {
      toast({ title: "Action failed", variant: "destructive" });
    } finally {
      setActionId(null);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingReview(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify({
          ...newRev,
          propertyId: newRev.propertyId || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setReviews((prev) => [data.review, ...prev]);
        setAddOpen(false);
        setNewRev({
          name: "",
          city: "",
          rating: 5,
          text: "",
          propertyId: globalProperty === "ALL" ? "" : globalProperty,
          stayType: "Full Villa Stay",
          stayDate: "",
          source: "GOOGLE",
        });
        toast({ title: "Review added" });
      } else {
        toast({ title: "Failed", description: data.error, variant: "destructive" });
      }
    } finally {
      setAddingReview(false);
    }
  };

  const handleSaveReply = async () => {
    if (!replyTarget) return;
    setSavingReply(true);
    try {
      await handlePatch(replyTarget.id, { hostReply: replyText }, replyText.trim() ? "Host reply saved" : "Host reply cleared");
      setReplyTarget(null);
    } finally {
      setSavingReply(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    setActionId(id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "DELETE",
        headers: hostHeaders(),
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== id));
        toast({ title: "Review deleted" });
      }
    } finally {
      setActionId(null);
      setDeleteTarget(null);
    }
  };

  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      if (globalProperty !== "ALL" && r.propertyId && r.propertyId !== globalProperty) {
        return false;
      }
      if (filterStatus !== "all" && r.status !== filterStatus) return false;
      if (filterSource !== "all" && r.source !== filterSource) return false;
      if (filterRating !== "all" && r.rating !== parseInt(filterRating, 10)) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          r.text.toLowerCase().includes(q) ||
          (r.city?.toLowerCase().includes(q) ?? false)
        );
      }
      return true;
    });
  }, [reviews, globalProperty, filterStatus, filterSource, filterRating, searchQuery]);

  // Checked-out guests awaiting a review invitation email
  const pendingReviewInvites = useMemo(() => {
    return bookings
      .filter((b) => {
        if (b.status !== "CONFIRMED" || b.reviewEmailSentAt) return false;
        if (b.checkOut > todayStr) return false;
        if (globalProperty !== "ALL" && resolveBookingProperty(b).id !== globalProperty) return false;
        if (!b.guestEmail || b.guestEmail.endsWith("@direct.vccottages.com") || b.guestEmail === "ota-sync@vccottages.com") {
          return false;
        }
        return true;
      })
      .slice(0, 6);
  }, [bookings, todayStr, globalProperty]);

  const total = filtered.length;
  const avg = total > 0 ? (filtered.reduce((acc, r) => acc + r.rating, 0) / total).toFixed(1) : null;
  const googleCount = filtered.filter((r) => r.postedToGoogle || r.source === "GOOGLE").length;
  const hiddenCount = filtered.filter((r) => r.status === "HIDDEN").length;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-4 tabular-nums">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Average Rating</span>
            <Star className="h-4 w-4 fill-gold text-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{avg ? `${avg} / 5.0` : "—"}</p>
          <p className="mt-1 text-xs text-muted-foreground">Across matching reviews</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Total Reviews</span>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{total}</p>
          <p className="mt-1 text-xs text-muted-foreground">{hiddenCount} hidden</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Google Linked</span>
            <Share2 className="h-4 w-4 text-sky-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">{googleCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">Reflected on Google</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col justify-between">
          <span className="text-xs text-muted-foreground font-medium">Google Profile &amp; Entry</span>
          <div className="mt-2 flex flex-col gap-2">
            <a
              href={COTTAGE.googleReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-gold hover:underline"
            >
              Open Google Maps <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-500 transition"
            >
              <Plus className="h-3.5 w-3.5" /> Log / Import Review
            </button>
          </div>
        </div>
      </div>

      {/* Post-Stay Review Request Queue */}
      {onSendReviewEmail && pendingReviewInvites.length > 0 && (
        <div className="rounded-2xl border border-gold/30 bg-gold/5 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-display text-sm font-bold text-foreground flex items-center gap-1.5">
                <Star className="h-4 w-4 text-gold" /> Checked-Out Guests Awaiting Review Invite ({pendingReviewInvites.length})
              </h4>
              <p className="text-[11px] text-muted-foreground">
                One-click sends your Departure Thank-You &amp; Google Review email directly.
              </p>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {pendingReviewInvites.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-2 rounded-xl border border-border bg-card px-3 py-2.5 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{b.guestName}</p>
                  <p className="text-[10px] text-muted-foreground truncate">
                    Checked out {formatDateShort(b.checkOut)} · {b.confirmationCode}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={sendingInviteId === b.id}
                  onClick={async () => {
                    setSendingInviteId(b.id);
                    try {
                      await onSendReviewEmail(b);
                    } finally {
                      setSendingInviteId(null);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-gold px-2.5 py-1 text-[11px] font-bold text-bark hover:brightness-105 shrink-0 disabled:opacity-50"
                >
                  {sendingInviteId === b.id ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                  Invite
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search reviewer name, city, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs text-foreground placeholder:text-muted-foreground"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className="rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-medium">
            <option value="all">All Statuses</option>
            <option value="APPROVED">Approved (Visible)</option>
            <option value="PENDING">Pending</option>
            <option value="HIDDEN">Hidden</option>
          </select>

          <select value={filterSource} onChange={(e) => setFilterSource(e.target.value)} className="rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-medium">
            <option value="all">All Sources</option>
            <option value="WEBSITE">Website</option>
            <option value="GOOGLE">Google</option>
            <option value="VERIFIED_GUEST">Verified Guest</option>
          </select>

          <select value={filterRating} onChange={(e) => setFilterRating(e.target.value)} className="rounded-xl border border-border bg-background px-2.5 py-2 text-xs font-medium">
            <option value="all">All Ratings</option>
            <option value="5">5 Stars</option>
            <option value="4">4 Stars</option>
            <option value="3">3 Stars</option>
            <option value="2">2 Stars</option>
            <option value="1">1 Star</option>
          </select>

          <button
            type="button"
            onClick={() => fetchAdminReviews(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-sand"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* Reviews List */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
          <p className="mt-2 text-xs">Loading customer reviews...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-muted-foreground text-sm">
          No reviews match your filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => {
            const isGoogle = r.postedToGoogle || r.source === "GOOGLE";
            const isHidden = r.status === "HIDDEN";
            return (
              <div
                key={r.id}
                className={cn(
                  "rounded-2xl border p-4 sm:p-5 transition-colors",
                  isHidden ? "border-border/60 bg-card/50 opacity-65" : "border-border bg-card shadow-2xs"
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-cream"
                      style={{ backgroundColor: `hsl(${r.avatarHue ?? 35} 45% 42%)` }}
                    >
                      {r.name.charAt(0).toUpperCase()}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-foreground">{r.name}</h4>
                        {r.city && <span className="text-xs text-muted-foreground">({r.city})</span>}
                        <Stars rating={r.rating} className="[&_svg]:h-3.5 [&_svg]:w-3.5" />
                        {r.isFeatured && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold">
                            <Pin className="h-2.5 w-2.5" /> Featured
                          </span>
                        )}
                        {isHidden && (
                          <span className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
                            Hidden
                          </span>
                        )}
                        {isGoogle && (
                          <span className="rounded-md bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-600 dark:text-sky-400">
                            Google
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {r.propertyId
                          ? r.propertyId === "vc-royal-blossom"
                            ? "Royal Blossom"
                            : "Royal Misty"
                          : "VC Cottages"}{" "}
                        · {r.stayType || "Guest"} · {r.stayDate || new Date(r.createdAt).toLocaleDateString()} · {r.source}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 self-end sm:self-start">
                    <button
                      type="button"
                      onClick={() => handlePatch(r.id, { isFeatured: !r.isFeatured }, r.isFeatured ? "Unpinned" : "Pinned as Featured")}
                      disabled={actionId === r.id}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium border transition",
                        r.isFeatured ? "border-gold bg-gold/15 text-foreground" : "border-border text-muted-foreground hover:bg-sand"
                      )}
                    >
                      <Pin className="h-3 w-3" /> {r.isFeatured ? "Featured" : "Pin"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setReplyTarget(r);
                        setReplyText(r.hostReply || "");
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-sand hover:text-foreground"
                    >
                      <Reply className="h-3 w-3" /> {r.hostReply ? "Edit Reply" : "Reply"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handlePatch(
                          r.id,
                          { status: isHidden ? "APPROVED" : "HIDDEN" },
                          isHidden ? "Review Approved" : "Review Hidden"
                        )
                      }
                      disabled={actionId === r.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-sand hover:text-foreground"
                    >
                      {isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      {isHidden ? "Show" : "Hide"}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handlePatch(
                          r.id,
                          { postedToGoogle: !r.postedToGoogle },
                          !r.postedToGoogle ? "Linked to Google" : "Unlinked from Google"
                        )
                      }
                      disabled={actionId === r.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-1.5 text-[11px] font-medium text-muted-foreground hover:bg-sand hover:text-foreground"
                    >
                      <Share2 className="h-3 w-3" /> {r.postedToGoogle ? "Unlink G" : "Link G"}
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(r)}
                      disabled={actionId === r.id}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <blockquote className="mt-3 text-xs sm:text-sm leading-relaxed text-muted-foreground border-l-2 border-gold/40 pl-3">
                  &ldquo;{r.text}&rdquo;
                </blockquote>

                {r.hostReply && (
                  <div className="mt-3 rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300 block mb-0.5">
                      Host Response:
                    </span>
                    <p className="text-foreground/90">{r.hostReply}</p>
                  </div>
                )}

                <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="h-3 w-3" /> {r.helpfulCount || 0} helpful
                  </span>
                  <span className="font-mono">ID: {r.id.slice(-8)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Import Review Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-lg rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">Log / Import Guest Review</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Record verified feedback received on Google Maps, Airbnb, or WhatsApp.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleAddReview} className="space-y-3.5 text-xs pt-2">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Guest Name *</Label>
                <Input value={newRev.name} onChange={(e) => setNewRev({ ...newRev, name: e.target.value })} required className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <Label className="text-xs">City</Label>
                <Input value={newRev.city} onChange={(e) => setNewRev({ ...newRev, city: e.target.value })} placeholder="e.g. Bengaluru" className="mt-1 h-9 text-xs" />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <Label className="text-xs">Property</Label>
                <select value={newRev.propertyId} onChange={(e) => setNewRev({ ...newRev, propertyId: e.target.value })} className="mt-1 w-full h-9 rounded-lg border border-input bg-background px-2 text-xs">
                  <option value="">General (Both)</option>
                  <option value="ooty-royal-misty">Royal Misty</option>
                  <option value="vc-royal-blossom">Royal Blossom</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Source</Label>
                <select value={newRev.source} onChange={(e) => setNewRev({ ...newRev, source: e.target.value })} className="mt-1 w-full h-9 rounded-lg border border-input bg-background px-2 text-xs">
                  <option value="GOOGLE">Google</option>
                  <option value="VERIFIED_GUEST">Verified Guest</option>
                  <option value="WEBSITE">Website</option>
                </select>
              </div>
              <div>
                <Label className="text-xs">Rating</Label>
                <select value={newRev.rating} onChange={(e) => setNewRev({ ...newRev, rating: Number(e.target.value) })} className="mt-1 w-full h-9 rounded-lg border border-input bg-background px-2 text-xs">
                  <option value={5}>5 Stars</option>
                  <option value={4}>4 Stars</option>
                  <option value={3}>3 Stars</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Stay Type</Label>
                <Input value={newRev.stayType} onChange={(e) => setNewRev({ ...newRev, stayType: e.target.value })} className="mt-1 h-9 text-xs" />
              </div>
              <div>
                <Label className="text-xs">Stay Month</Label>
                <Input value={newRev.stayDate} onChange={(e) => setNewRev({ ...newRev, stayDate: e.target.value })} placeholder="e.g. December 2026" className="mt-1 h-9 text-xs" />
              </div>
            </div>

            <div>
              <Label className="text-xs">Review Text *</Label>
              <Textarea rows={4} value={newRev.text} onChange={(e) => setNewRev({ ...newRev, text: e.target.value })} required className="mt-1 text-xs" />
            </div>

            <DialogFooter className="pt-2 border-t border-border gap-2">
              <button type="button" onClick={() => setAddOpen(false)} className="rounded-xl border border-border px-4 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={addingReview} className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500">
                {addingReview ? "Saving..." : "Publish Review"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Host Reply Dialog */}
      <Dialog open={!!replyTarget} onOpenChange={(o) => !o && setReplyTarget(null)}>
        <DialogContent className="max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold">Reply to {replyTarget?.name}</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Public appreciation reply displayed beneath the guest review.
            </DialogDescription>
          </DialogHeader>
          <Textarea rows={4} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Thank you so much for staying with us..." className="text-xs" />
          <DialogFooter className="gap-2">
            <button type="button" onClick={() => setReplyTarget(null)} className="rounded-xl border border-border px-4 py-2 text-xs font-semibold">
              Cancel
            </button>
            <button type="button" onClick={handleSaveReply} disabled={savingReply} className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white">
              {savingReply ? "Saving..." : "Save Reply"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Review Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Review?</AlertDialogTitle>
            <AlertDialogDescription>
              Permanently remove the review by &ldquo;{deleteTarget?.name}&rdquo;?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-destructive text-white hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
