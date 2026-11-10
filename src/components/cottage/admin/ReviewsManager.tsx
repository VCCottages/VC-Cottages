"use client";

import { useEffect, useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { Stars } from "../Stars";
import { COTTAGE } from "@/lib/cottage";
import {
  Star,
  Eye,
  EyeOff,
  Trash2,
  ExternalLink,
  ShieldCheck,
  RefreshCw,
  Search,
  Filter,
  CheckCircle2,
  Loader2,
  Sparkles,
  MessageSquare,
  ThumbsUp,
  Share2,
  Info,
} from "lucide-react";
import { cn } from "@/lib/utils";

type AdminReview = {
  id: string;
  name: string;
  city?: string | null;
  rating: number;
  text: string;
  stayType?: string | null;
  stayDate?: string | null;
  avatarHue?: number;
  status: string;
  postedToGoogle: boolean;
  source: string;
  helpfulCount: number;
  createdAt: string;
};

interface ReviewsManagerProps {
  hostHeaders: () => HeadersInit;
}

export function ReviewsManager({ hostHeaders }: ReviewsManagerProps) {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterRating, setFilterRating] = useState<string>("all");
  const [actionId, setActionId] = useState<string | null>(null);

  const fetchAdminReviews = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch("/api/admin/reviews", {
        headers: hostHeaders(),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setReviews(data.reviews || []);
        if (isManual) {
          toast({ title: "Reviews refreshed" });
        }
      } else {
        toast({
          title: "Failed to load reviews",
          description: data.error || "Please check host passcode.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Connection error",
        description: "Could not fetch reviews from server.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAdminReviews();
  }, []);

  const handleToggleStatus = async (review: AdminReview) => {
    const nextStatus = review.status === "APPROVED" ? "HIDDEN" : "APPROVED";
    setActionId(review.id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({ id: review.id, status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setReviews((prev) =>
          prev.map((r) => (r.id === review.id ? { ...r, status: nextStatus } : r))
        );
        toast({
          title: nextStatus === "APPROVED" ? "Review Approved" : "Review Hidden",
          description: `This review is now ${nextStatus === "APPROVED" ? "visible" : "hidden"} on the public website.`,
        });
      }
    } catch {
      toast({ title: "Action failed", variant: "destructive" });
    } finally {
      setActionId(null);
    }
  };

  const handleToggleGoogle = async (review: AdminReview) => {
    const nextVal = !review.postedToGoogle;
    setActionId(review.id);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: hostHeaders(),
        body: JSON.stringify({ id: review.id, postedToGoogle: nextVal }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setReviews((prev) =>
          prev.map((r) => (r.id === review.id ? { ...r, postedToGoogle: nextVal } : r))
        );
        toast({
          title: nextVal ? "Marked as Posted to Google" : "Removed Google Badge",
        });
      }
    } catch {
      toast({ title: "Action failed", variant: "destructive" });
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (reviewId: string) => {
    if (!confirm("Are you sure you want to permanently delete this customer review?")) return;
    setActionId(reviewId);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "DELETE",
        headers: hostHeaders(),
        body: JSON.stringify({ id: reviewId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
        toast({ title: "Review deleted" });
      }
    } catch {
      toast({ title: "Delete failed", variant: "destructive" });
    } finally {
      setActionId(null);
    }
  };

  // Filtered reviews
  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      const q = searchQuery.toLowerCase();
      const matchQuery =
        r.name.toLowerCase().includes(q) ||
        r.text.toLowerCase().includes(q) ||
        (r.city && r.city.toLowerCase().includes(q));

      const matchRating =
        filterRating === "all" || r.rating === parseInt(filterRating, 10);

      return matchQuery && matchRating;
    });
  }, [reviews, searchQuery, filterRating]);

  // Aggregate stats
  const total = reviews.length;
  const avg = total > 0 ? (reviews.reduce((acc, r) => acc + r.rating, 0) / total).toFixed(1) : "5.0";
  const googleCount = reviews.filter((r) => r.postedToGoogle || r.source === "GOOGLE").length;
  const hiddenCount = reviews.filter((r) => r.status === "HIDDEN").length;

  return (
    <div className="space-y-6">
      {/* ── Top Overview Banner ── */}
      <div className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Average Rating</span>
            <Star className="h-4 w-4 fill-gold text-gold" />
          </div>
          <p className="mt-2 text-2xl font-bold text-bark">{avg} / 5.0</p>
          <p className="mt-1 text-xs text-muted-foreground">From all customer entries</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Total Reviews</span>
            <MessageSquare className="h-4 w-4 text-cocoa" />
          </div>
          <p className="mt-2 text-2xl font-bold text-bark">{total}</p>
          <p className="mt-1 text-xs text-muted-foreground">{hiddenCount} hidden from public</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-medium">
            <span>Google Linked</span>
            <svg className="h-4 w-4" viewBox="0 0 24 24">
              <path
                fill="#EA4335"
                d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"
              />
              <path
                fill="#4285F4"
                d="M23.5 12.3c0-.8-.1-1.7-.2-2.3H12v4.6h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5.1 3.7-8.9z"
              />
              <path
                fill="#FBBC05"
                d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.3 0-.8.2-1.6.4-2.3L1.9 7.3C.7 9.7 0 12.3 0 15.1c0 2.8.7 5.4 1.9 7.8l3.7-3z"
              />
              <path
                fill="#34A853"
                d="M12 23.5c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16.5C3.7 20.4 7.5 23.5 12 23.5z"
              />
            </svg>
          </div>
          <p className="mt-2 text-2xl font-bold text-bark">{googleCount}</p>
          <p className="mt-1 text-xs text-muted-foreground">Posted / reflected to Google</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 shadow-2xs flex flex-col justify-between">
          <div className="text-xs text-muted-foreground font-medium">Google Maps Link</div>
          <a
            href={COTTAGE.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-gold-deep hover:underline"
          >
            Check VC Cottages on Google <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <p className="text-[11px] text-muted-foreground">Configured in .env</p>
        </div>
      </div>

      {/* ── Pre-Launch Reminder Notice: Google Business Profile Verification ── */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs">
        <div className="flex items-start gap-3">
          <Info className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
          <div className="space-y-1">
            <span className="font-semibold text-bark">
              Pre-Launch Checklist Item: Google Business Profile Verification
            </span>
            <p className="text-cocoa leading-relaxed">
              Once you finish verifying <strong>VC Cottages</strong> with Google, copy your official direct review link (e.g. <code>https://g.page/r/.../review</code> or your Place ID link) and replace <code>GOOGLE_REVIEW_URL</code> in <code>.env</code> before launching to production!
            </p>
          </div>
        </div>
      </div>

      {/* ── Filter & Search Toolbar ── */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search by reviewer name, city, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-xs sm:text-sm text-bark placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-gold"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={filterRating}
            onChange={(e) => setFilterRating(e.target.value)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-xs font-medium text-bark focus:outline-none focus:ring-1 focus:ring-gold"
          >
            <option value="all">All Ratings</option>
            <option value="5">5 Stars only</option>
            <option value="4">4 Stars only</option>
            <option value="3">3 Stars only</option>
            <option value="2">2 Stars only</option>
            <option value="1">1 Star only</option>
          </select>

          <button
            onClick={() => fetchAdminReviews(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-medium text-bark transition hover:bg-sand"
            title="Reload reviews"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", refreshing && "animate-spin")} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </div>

      {/* ── Reviews Table / List ── */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-gold" />
          <p className="mt-2 text-xs">Loading customer reviews...</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
          <p className="text-sm">No reviews match your search or filter.</p>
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
                  isHidden
                    ? "border-border/60 bg-card/50 opacity-60"
                    : "border-border bg-card shadow-2xs"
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
                        <h4 className="text-sm font-bold text-bark">{r.name}</h4>
                        {r.city && (
                          <span className="text-xs text-muted-foreground">({r.city})</span>
                        )}
                        <Stars rating={r.rating} className="[&_svg]:h-3.5 [&_svg]:w-3.5" />
                        {isHidden && (
                          <span className="rounded-md bg-rose-500/10 px-2 py-0.5 text-[10px] font-semibold text-rose-600">
                            Hidden from site
                          </span>
                        )}
                        {isGoogle && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 px-2 py-0.5 text-[10px] font-semibold text-blue-600">
                            Google Review
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Stay: {r.stayType || "Guest"} · {r.stayDate || new Date(r.createdAt).toLocaleDateString()} · Source: {r.source}
                      </p>
                    </div>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center gap-1.5 self-end sm:self-start">
                    <button
                      onClick={() => handleToggleStatus(r)}
                      disabled={actionId === r.id}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                        isHidden
                          ? "bg-sand text-bark hover:bg-sand/80"
                          : "border border-border text-muted-foreground hover:bg-sand hover:text-bark"
                      )}
                      title={isHidden ? "Unhide review" : "Hide review from site"}
                    >
                      {isHidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                      <span className="text-[11px]">{isHidden ? "Show" : "Hide"}</span>
                    </button>

                    <button
                      onClick={() => handleToggleGoogle(r)}
                      disabled={actionId === r.id}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground hover:bg-sand hover:text-bark"
                      title="Toggle Google reflection badge"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      <span className="text-[11px]">{isGoogle ? "Unlink G" : "Link G"}</span>
                    </button>

                    <button
                      onClick={() => handleDelete(r.id)}
                      disabled={actionId === r.id}
                      className="rounded-lg p-1.5 text-muted-foreground hover:bg-rose-500/10 hover:text-rose-600"
                      title="Delete review"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Review Body */}
                <blockquote className="mt-3 text-xs sm:text-sm leading-relaxed text-cocoa border-l-2 border-gold/40 pl-3">
                  “{r.text}”
                </blockquote>

                <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <ThumbsUp className="h-3 w-3" /> {r.helpfulCount || 0} found helpful
                  </span>
                  <span>ID: {r.id.slice(-8)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
