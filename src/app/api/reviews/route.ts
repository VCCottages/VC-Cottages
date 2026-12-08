import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

const GOOGLE_REVIEW_URL =
  process.env.GOOGLE_REVIEW_URL ||
  process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
  (process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID
    ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID)}`
    : "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Bengal+7+Acre+Coonoor");

// GET /api/reviews
// Fetches all approved reviews from the database.
export async function GET() {
  try {
    const reviews = await db.review.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
    });

    // Compute statistics from live database records only
    const totalReviews = reviews.length;
    const distribution: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let sumRating = 0;
    let googleCount = 0;

    for (const r of reviews) {
      sumRating += r.rating;
      distribution[r.rating] = (distribution[r.rating] || 0) + 1;
      if (r.source === "GOOGLE" || r.postedToGoogle) {
        googleCount++;
      }
    }

    const avgRating = totalReviews > 0 ? parseFloat((sumRating / totalReviews).toFixed(1)) : 0;

    const publicReviews = reviews.map((r) => ({
      id: r.id,
      propertyId: r.propertyId,
      name: r.name,
      city: r.city,
      rating: r.rating,
      text: r.text,
      stayType: r.stayType,
      stayDate: r.stayDate,
      avatarHue: r.avatarHue,
      status: r.status,
      postedToGoogle: r.postedToGoogle,
      source: r.source,
      helpfulCount: r.helpfulCount,
      isFeatured: r.isFeatured,
      hostReply: r.hostReply,
      repliedAt: r.repliedAt,
      createdAt: r.createdAt,
    }));

    return NextResponse.json({
      ok: true,
      reviews: publicReviews,
      stats: {
        total: totalReviews,
        historicalTotal: totalReviews,
        average: avgRating,
        distribution,
        googleCount,
      },
      googleReviewUrl: GOOGLE_REVIEW_URL,
    });
  } catch (error: any) {
    console.error("Error fetching reviews:", error);
    return NextResponse.json(
      {
        ok: false,
        error: "Failed to fetch reviews",
        reviews: [],
        stats: {
          total: 0,
          historicalTotal: 0,
          average: 0,
          distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
          googleCount: 0,
        },
        googleReviewUrl: GOOGLE_REVIEW_URL,
      },
      { status: 500 }
    );
  }
}

// POST /api/reviews
// Submits a new customer review and saves to database.
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, city, rating, text, stayType, stayDate, postedToGoogle } = body;

    // Validation
    const cleanName = (name || "").trim();
    if (!cleanName || cleanName.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Please enter your name (at least 2 characters)." },
        { status: 400 }
      );
    }

    const parsedRating = parseInt(rating, 10);
    if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return NextResponse.json(
        { ok: false, error: "Please provide a valid rating between 1 and 5 stars." },
        { status: 400 }
      );
    }

    const cleanText = (text || "").trim();
    if (!cleanText || cleanText.length < 10) {
      return NextResponse.json(
        { ok: false, error: "Please write a brief review of at least 10 characters." },
        { status: 400 }
      );
    }

    const avatarHues = [18, 32, 45, 140, 185, 210, 265, 310, 340];
    const randomHue = avatarHues[Math.floor(Math.random() * avatarHues.length)];

    const created = await db.review.create({
      data: {
        name: cleanName.slice(0, 60),
        city: (city || "").trim().slice(0, 60) || null,
        rating: parsedRating,
        text: cleanText.slice(0, 2000),
        stayType: (stayType || "").trim().slice(0, 60) || "Guest Stay",
        stayDate: (stayDate || "").trim().slice(0, 40) || null,
        avatarHue: randomHue,
        status: "APPROVED", // Auto-approved for seamless experience
        postedToGoogle: Boolean(postedToGoogle),
        source: "WEBSITE",
      },
    });

    return NextResponse.json({
      ok: true,
      review: created,
      googleReviewUrl: GOOGLE_REVIEW_URL,
      message: "Thank you! Your review has been saved.",
    });
  } catch (error: any) {
    console.error("Error creating review:", error);
    return NextResponse.json(
      { ok: false, error: error?.message || "Failed to submit review." },
      { status: 500 }
    );
  }
}
