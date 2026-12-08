"use client";

import { useEffect, useState, useMemo } from "react";
import { useToast } from "@/hooks/use-toast";
import { useStore } from "@/lib/store";
import { Stars } from "../Stars";
import { COTTAGE } from "@/lib/cottage";
import {
  Star,
  Sparkles,
  ExternalLink,
  Copy,
  Check,
  ThumbsUp,
  MessageSquare,
  ShieldCheck,
  MapPin,
  Calendar,
  PenLine,
  Filter,
  CheckCircle2,
  ChevronDown,
  Loader2,
  X,
  Share2,
  Mountain,
  Coffee,
  Flame,
  Heart,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type CustomerReview = {
  id: string;
  name: string;
  city?: string | null;
  rating: number;
  text: string;
  stayType?: string | null;
  stayDate?: string | null;
  avatarHue?: number;
  status: string;
  postedToGoogle?: boolean;
  source?: string;
  helpfulCount?: number;
  createdAt: string;
};

type ReviewStats = {
  total: number;
  historicalTotal: number;
  average: number;
  distribution: Record<number, number>;
  googleCount: number;
};

const STAY_OPTIONS = [
  "VC Royal Misty Retreat (Entire Villa)",
  "VC Royal Blossom Villa (Entire Villa)",
  "First Floor Balcony Bedroom",
  "Ground Floor Bedroom",
  "Royal Master Suite",
  "Family Vacation",
  "Romantic Getaway",
  "Workation & Retreat",
  "Weekend Homestay",
];

export default function ReviewsView() {
  const { toast } = useToast();
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [googleUrl, setGoogleUrl] = useState<string>(COTTAGE.googleReviewUrl);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<"all" | "5star" | "google">("all");
  const [sortBy, setSortBy] = useState<"newest" | "highest">("newest");

  // Write Review Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [stayType, setStayType] = useState(STAY_OPTIONS[0]);
  const [stayDate, setStayDate] = useState("");
  const [reviewText, setReviewText] = useState("");
  const [reflectOnGoogle, setReflectOnGoogle] = useState(true);

  // Success / Google Reflection Prompt Modal
  const [submittedReview, setSubmittedReview] = useState<CustomerReview | null>(null);
  const [copiedReview, setCopiedReview] = useState(false);
  const [helpfulVoted, setHelpfulVoted] = useState<Set<string>>(new Set());

  // Fetch reviews on mount
  const fetchReviews = async () => {
    try {
      const res = await fetch("/api/reviews");
      const data = await res.json();
      if (data.ok) {
        setReviews(data.reviews || []);
        if (data.stats) setStats(data.stats);
        if (data.googleReviewUrl) setGoogleUrl(data.googleReviewUrl);
      }
    } catch (e) {
      console.error("Failed to load reviews:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  // Filter and sort reviews
  const filteredReviews = useMemo(() => {
    let list = [...reviews];
    if (activeFilter === "5star") {
      list = list.filter((r) => r.rating === 5);
    } else if (activeFilter === "google") {
      list = list.filter((r) => r.source === "GOOGLE" || r.postedToGoogle);
    }

    if (sortBy === "highest") {
      list.sort((a, b) => b.rating - a.rating);
    } else {
      list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return list;
  }, [reviews, activeFilter, sortBy]);

  // Handle Review Submission
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast({ title: "Name is required", description: "Please enter your name.", variant: "destructive" });
      return;
    }
    if (reviewText.trim().length < 10) {
      toast({
        title: "Review is too short",
        description: "Please share at least a sentence (min 10 characters) about your stay.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          city: city.trim() || undefined,
          rating,
          stayType,
          stayDate: stayDate.trim() || undefined,
          text: reviewText.trim(),
          postedToGoogle: reflectOnGoogle,
        }),
      });

      const data = await res.json();
      if (res.ok && data.ok) {
        toast({
          title: "Thank you for your review! 🌿",
          description: "Your review has been successfully posted to our guest book.",
        });
        setIsModalOpen(false);
        setSubmittedReview(data.review);
        // Refresh list & sync shared store
        fetchReviews();
        useStore.getState().fetchReviews(true);
        // Reset inputs
        setName("");
        setCity("");
        setReviewText("");
        setStayDate("");
        setRating(5);
      } else {
        toast({
          title: "Submission failed",
          description: data.error || "Could not save your review. Please try again.",
          variant: "destructive",
        });
      }
    } catch (err: any) {
      toast({
        title: "Error submitting review",
        description: err?.message || "Please check your network connection.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Copy text & open Google Reviews
  const handleCopyAndOpenGoogle = async (reviewToPost: CustomerReview) => {
    try {
      await navigator.clipboard.writeText(reviewToPost.text);
      setCopiedReview(true);
      toast({
        title: "Review copied to clipboard! 📋",
        description: "Opening Google Reviews now — simply paste your text and click Post!",
      });

      // Update backend record so it tracks that the user clicked to post to Google
      fetch(`/api/reviews/${reviewToPost.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postedToGoogle: true }),
      }).catch(() => {});

      // Open Google Review URL in new tab
      setTimeout(() => {
        window.open(googleUrl, "_blank", "noopener,noreferrer");
      }, 400);
    } catch {
      window.open(googleUrl, "_blank", "noopener,noreferrer");
    }
  };

  // Upvote helpful review
  const handleMarkHelpful = async (reviewId: string) => {
    if (helpfulVoted.has(reviewId)) return;
    setHelpfulVoted((prev) => new Set(prev).add(reviewId));
    setReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, helpfulCount: (r.helpfulCount || 0) + 1 } : r))
    );

    try {
      await fetch(`/api/reviews/${reviewId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ helpful: true }),
      });
    } catch {}
  };

  const ratingLabels: Record<number, string> = {
    5: "5 - Exceptional / Loved everything!",
    4: "4 - Very Good / Peaceful & scenic",
    3: "3 - Average / Met basic expectations",
    2: "2 - Below expectations",
    1: "1 - Poor experience",
  };

  return (
    <div className="anim-fade-up min-h-screen pb-20 pt-6 sm:pt-12 w-full max-w-full min-w-0 overflow-x-hidden">
      <div className="mx-auto max-w-6xl px-3 sm:px-6 w-full max-w-full min-w-0">

        {/* ── Page Hero: Atmospheric Nilgiris Night & Gold Header ── */}
        <div className="relative overflow-hidden rounded-3xl border border-gold/30 bg-gradient-to-br from-[#111913] via-[#18281d] to-[#241a0d] p-5 sm:p-12 text-[#faf7ec] shadow-2xl isolate">
          {/* Subtle warm ambient glow */}
          <div className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-gold/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-16 h-72 w-72 rounded-full bg-emerald-500/10 blur-3xl" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6 sm:gap-8">
            <div className="max-w-2xl">
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#fae19c] border border-gold/35 backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-gold" /> Guest Testimonials
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-emerald-300 border border-emerald-400/30 backdrop-blur-md">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> Google Verified Reviews
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-5xl font-semibold text-white tracking-tight">
                Guest Reviews &amp; Stories
              </h1>
              <p className="mt-3 text-xs sm:text-base leading-relaxed text-[#faf7ec]/85">
                Read real experiences from families, couples, and travelers who made VC Cottages
                their Nilgiris home. We welcome your feedback to help future travelers discover our
                peaceful mountain retreat.
              </p>
            </div>

            {/* CTA action buttons */}
            <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0 w-full sm:w-auto">
              <button
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#d4af37] via-[#f3c959] to-[#c88a1b] px-6 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-sm font-bold text-[#140e04] shadow-lg shadow-black/35 hover:brightness-105 active:scale-[0.98] transition-all w-full sm:w-auto"
              >
                <PenLine className="h-4 w-4" /> Write a Review
              </button>
              <a
                href={googleUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-5 sm:px-6 py-3 sm:py-3.5 text-xs sm:text-sm font-semibold text-white backdrop-blur-md shadow-sm transition-all w-full sm:w-auto"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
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
                Review on Google <ExternalLink className="h-3.5 w-3.5 opacity-80" />
              </a>
            </div>
          </div>
        </div>

        {/* ── Rating Overview & Analytics Dashboard Card ── */}
        <div className="mt-8 rounded-3xl border border-border/80 bg-card p-6 shadow-sm backdrop-blur-sm sm:p-8">
          <div className="grid gap-8 md:grid-cols-12 md:items-center">
            {/* Left Score Block */}
            <div className="flex flex-col items-center justify-center border-b border-border/80 pb-6 text-center md:col-span-5 md:border-b-0 md:border-r md:pb-0 md:pr-8">
              <span className="font-display text-6xl font-bold tracking-tight text-foreground sm:text-7xl">
                {stats && stats.total > 0 ? stats.average.toFixed(1) : "—"}
              </span>
              <div className="mt-2.5">
                <Stars rating={stats?.average ?? 0} className="[&_svg]:h-6 [&_svg]:w-6" />
              </div>
              <p className="mt-2 text-sm font-semibold text-foreground/80">
                {stats && stats.total > 0
                  ? `${stats.average.toFixed(1)} out of 5 · ${stats.total} Verified ${stats.total === 1 ? "Review" : "Reviews"}`
                  : "No verified reviews yet"}
              </p>
              {stats && stats.total > 0 && (
                <div className="mt-3.5 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3.5 py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  <CheckCircle2 className="h-3.5 w-3.5" />{" "}
                  {Math.round(
                    (reviews.filter((r) => r.rating >= 4).length / Math.max(1, reviews.length)) * 100
                  )}
                  % recommended by travelers
                </div>
              )}
            </div>

            {/* Right Breakdown Progress Bars */}
            <div className="space-y-3 md:col-span-7">
              <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                Rating Breakdown
              </h3>
              {[5, 4, 3, 2, 1].map((s) => {
                const count = stats?.distribution?.[s] ?? 0;
                const total = stats?.total ?? 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={s} className="flex items-center gap-3 text-xs sm:text-sm">
                    <span className="flex w-12 items-center gap-1 font-semibold text-foreground">
                      {s} <Star className="h-3.5 w-3.5 fill-gold text-gold" />
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-gold via-amber-400 to-amber-500 transition-all duration-700"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-16 text-right font-medium text-muted-foreground">
                      {count} ({pct}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Highlights Row */}
          <div className="mt-8 grid grid-cols-2 gap-3 border-t border-border/80 pt-6 text-center sm:grid-cols-4">
            <div className="rounded-xl bg-muted/40 p-3">
              <Mountain className="mx-auto h-4 w-4 text-gold mb-1" />
              <p className="text-xs font-semibold text-foreground">Hill &amp; Tea Views</p>
              <p className="text-[11px] text-muted-foreground">Private mountain balconies</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3">
              <Coffee className="mx-auto h-4 w-4 text-gold mb-1" />
              <p className="text-xs font-semibold text-foreground">Breakfast &amp; Chai</p>
              <p className="text-[11px] text-muted-foreground">Complimentary home kitchen</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3">
              <Flame className="mx-auto h-4 w-4 text-gold mb-1" />
              <p className="text-xs font-semibold text-foreground">Bonfire Evenings</p>
              <p className="text-[11px] text-muted-foreground">Outdoor hearth &amp; sit-out</p>
            </div>
            <div className="rounded-xl bg-muted/40 p-3">
              <Heart className="mx-auto h-4 w-4 text-gold mb-1" />
              <p className="text-xs font-semibold text-foreground">Warm Hospitality</p>
              <p className="text-[11px] text-muted-foreground">On-site Reception desk</p>
            </div>
          </div>
        </div>

        {/* ── Direct Google Review Action Banner ── */}
        <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 rounded-2xl border border-gold/40 bg-gradient-to-r from-gold/15 via-muted/40 to-card p-4 sm:p-6 shadow-xs">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-2xl bg-card border border-border shadow-xs">
              <svg className="h-5 w-5 sm:h-6 sm:w-6" viewBox="0 0 24 24">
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
            <div>
              <h4 className="text-xs sm:text-base font-bold text-foreground">
                Prefer to post directly on Google Maps?
              </h4>
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
                Takes 30 seconds and helps travelers worldwide discover VC Cottages in Coonoor.
              </p>
            </div>
          </div>
          <a
            href={googleUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#1a73e8] hover:bg-[#1557b0] text-white px-5 py-2.5 text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 transition-all active:scale-[0.98] w-full sm:w-auto text-center"
          >
            Review on Google Maps <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* ── Filter & Search Bar ── */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-b border-border/80 pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setActiveFilter("all")}
              className={cn(
                "rounded-full px-4 py-2 text-xs font-semibold transition-all",
                activeFilter === "all"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              All Reviews ({reviews.length})
            </button>
            <button
              onClick={() => setActiveFilter("5star")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all",
                activeFilter === "5star"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              <Star className="h-3.5 w-3.5 fill-gold text-gold" /> 5-Star Reviews
            </button>
            <button
              onClick={() => setActiveFilter("google")}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all",
                activeFilter === "google"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
            >
              Google Reviews ({stats?.googleCount ?? 0})
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted-foreground font-medium">Sort by:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="rounded-xl border border-border bg-card px-3 py-1.5 text-xs font-semibold text-foreground focus:outline-none focus:ring-1 focus:ring-gold"
            >
              <option value="newest">Newest First</option>
              <option value="highest">Highest Rating</option>
            </select>
          </div>
        </div>

        {/* ── Reviews Grid ── */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-gold" />
            <p className="mt-3 text-sm">Loading verified guest stories...</p>
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="mt-12 rounded-3xl border border-dashed border-border p-12 text-center bg-card">
            <MessageSquare className="mx-auto h-10 w-10 text-muted-foreground/60" />
            <h3 className="mt-3 text-base font-semibold text-foreground">No reviews in this filter</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Be the first to leave a review for this category!
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground shadow-sm hover:brightness-105"
            >
              <PenLine className="h-3.5 w-3.5" /> Write a Review
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredReviews.map((r) => {
              const isGoogle = r.source === "GOOGLE" || r.postedToGoogle;
              return (
                <article
                  key={r.id}
                  className="flex flex-col justify-between rounded-2xl border border-border/80 bg-card p-6 shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-md"
                >
                  <div>
                    {/* Header: User, City, Star Rating */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white shadow-2xs"
                          style={{
                            backgroundColor: `hsl(${r.avatarHue ?? 35} 55% 38%)`,
                          }}
                        >
                          {r.name.charAt(0).toUpperCase()}
                        </span>
                        <div>
                          <h4 className="text-sm sm:text-base font-bold text-foreground leading-tight">
                            {r.name}
                          </h4>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {r.city ? `${r.city} · ` : ""}
                            {r.stayDate || "Verified Stay"}
                          </p>
                        </div>
                      </div>
                      <Stars rating={r.rating} />
                    </div>

                    {/* Stay Type & Google Badges */}
                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                      {r.stayType && (
                        <span className="inline-flex items-center rounded-md bg-muted px-2.5 py-0.5 text-[11px] font-medium text-foreground/85">
                          {r.stayType}
                        </span>
                      )}
                      {isGoogle && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 text-[11px] font-semibold text-blue-600 dark:text-blue-300">
                          <svg className="h-3 w-3" viewBox="0 0 24 24">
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
                          Google Review
                        </span>
                      )}
                    </div>

                    {/* Review text */}
                    <blockquote className="mt-4 border-l-2 border-gold/40 pl-3 text-xs sm:text-sm leading-relaxed text-foreground/85 italic">
                      “{r.text}”
                    </blockquote>
                  </div>

                  {/* Card Footer: Helpful button & reflect to google CTA */}
                  <div className="mt-6 flex items-center justify-between border-t border-border/80 pt-4 text-xs text-muted-foreground">
                    <button
                      onClick={() => handleMarkHelpful(r.id)}
                      className={cn(
                        "inline-flex items-center gap-1.5 transition-colors",
                        helpfulVoted.has(r.id)
                          ? "text-gold font-bold"
                          : "hover:text-foreground"
                      )}
                      title="Mark as helpful review"
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>Helpful ({r.helpfulCount || 0})</span>
                    </button>

                    {!isGoogle && (
                      <button
                        onClick={() => handleCopyAndOpenGoogle(r)}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-gold-deep dark:text-gold hover:underline"
                        title="Copy this review and post to Google"
                      >
                        Reflect to Google <ExternalLink className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* ── WRITE A REVIEW MODAL ── */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-border bg-card p-6 shadow-2xl text-foreground sm:p-8">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              aria-label="Close dialog"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="mb-5">
              <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-gold-deep dark:text-gold">
                <PenLine className="h-3 w-3" /> Customer Feedback
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold text-foreground">
                Write a Guest Review
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Tell us about your stay at VC Cottages. You can also easily reflect your review on
                Google Maps!
              </p>
            </div>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              {/* Star Rating Selector */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground">
                  Your Overall Rating *
                </label>
                <div className="mt-2 flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((starVal) => {
                    const activeVal = hoverRating || rating;
                    return (
                      <button
                        type="button"
                        key={starVal}
                        onMouseEnter={() => setHoverRating(starVal)}
                        onMouseLeave={() => setHoverRating(0)}
                        onClick={() => setRating(starVal)}
                        className="p-1 transition-transform hover:scale-110 focus:outline-none"
                        aria-label={`${starVal} star`}
                      >
                        <Star
                          className={cn(
                            "h-7 w-7 transition-colors",
                            starVal <= activeVal
                              ? "fill-gold text-gold"
                              : "fill-muted text-muted-foreground/30"
                          )}
                        />
                      </button>
                    );
                  })}
                  <span className="ml-2 text-xs font-semibold text-gold-deep dark:text-gold">
                    {ratingLabels[hoverRating || rating]}
                  </span>
                </div>
              </div>

              {/* Guest Name & City */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-foreground">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-foreground">
                    Your City / Hometown
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Bengaluru, Delhi"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                </div>
              </div>

              {/* Stay Type & Stay Date */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-foreground">
                    Stay Type
                  </label>
                  <select
                    value={stayType}
                    onChange={(e) => setStayType(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm text-foreground focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                  >
                    {STAY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-foreground">
                    Stay Month / Date
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. November 2026"
                    value={stayDate}
                    onChange={(e) => setStayDate(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                  />
                </div>
              </div>

              {/* Review Text */}
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-foreground">
                  Your Review &amp; Experience *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="What made your stay special? (The misty morning views, bonfire evening, Nilgiris tea, home-cooked breakfast, or our team's hospitality?)"
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 text-sm text-foreground placeholder:text-muted-foreground focus:border-gold focus:outline-none focus:ring-1 focus:ring-gold"
                />
              </div>

              {/* Reflect to Google Checkbox */}
              <div className="rounded-xl border border-gold/40 bg-muted/40 p-3.5">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={reflectOnGoogle}
                    onChange={(e) => setReflectOnGoogle(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-border text-gold focus:ring-gold"
                  />
                  <div className="text-xs">
                    <span className="font-semibold text-foreground">
                      Reflect this review on Google Reviews
                    </span>
                    <p className="mt-0.5 text-muted-foreground">
                      After saving, we will provide a 1-click button to copy your review and open Google
                      Maps so you can publish it there in seconds.
                    </p>
                  </div>
                </label>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-full px-5 py-2.5 text-xs font-semibold text-muted-foreground hover:bg-muted"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#d4af37] via-[#f3c959] to-[#c88a1b] px-6 py-2.5 text-xs font-bold text-[#140e04] shadow-md transition hover:brightness-105 active:scale-95 disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Submitting...
                    </>
                  ) : (
                    "Submit Review"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── GOOGLE REFLECTION SUCCESS MODAL ── */}
      {submittedReview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="relative w-full max-w-lg rounded-3xl border border-border bg-card p-6 shadow-2xl text-foreground sm:p-8">
            <button
              onClick={() => setSubmittedReview(null)}
              className="absolute right-4 top-4 rounded-full p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h3 className="mt-3 font-display text-2xl font-bold text-foreground">
                Thank you, {submittedReview.name}!
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Your review has been successfully published to the VC Cottages guest book.
              </p>
            </div>

            {/* Google Reflection card */}
            <div className="mt-6 rounded-2xl border border-gold/40 bg-gradient-to-br from-gold/15 to-muted/40 p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-deep dark:text-gold">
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
                Reflect on Google Reviews
              </div>
              <p className="mt-1 text-xs leading-relaxed text-foreground">
                Google requires reviews to come directly from your Google account. We have copied
                your review text so you can paste it on our Google Maps page in 5 seconds!
              </p>

              {/* Text Preview Box */}
              <div className="mt-3 relative rounded-xl border border-border bg-background p-3 text-xs italic text-foreground/80">
                “{submittedReview.text}”
              </div>

              <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                <button
                  onClick={() => handleCopyAndOpenGoogle(submittedReview)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#d4af37] via-[#f3c959] to-[#c88a1b] px-5 py-3 text-xs font-bold text-[#140e04] shadow-sm transition hover:brightness-105 active:scale-95"
                >
                  {copiedReview ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-800" /> Copied! Opening Google...
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" /> Copy &amp; Open Google Reviews
                    </>
                  )}
                </button>
                <button
                  onClick={() => setSubmittedReview(null)}
                  className="rounded-full border border-border bg-card px-4 py-3 text-xs font-semibold text-muted-foreground hover:bg-muted"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
