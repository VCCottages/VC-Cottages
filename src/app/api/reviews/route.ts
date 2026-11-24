import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { REVIEWS as INITIAL_REVIEWS } from "@/lib/cottage";

export const dynamic = "force-dynamic";

const GOOGLE_REVIEW_URL =
  process.env.GOOGLE_REVIEW_URL ||
  process.env.NEXT_PUBLIC_GOOGLE_REVIEW_URL ||
  (process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID
    ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(process.env.NEXT_PUBLIC_GOOGLE_PLACE_ID)}`
    : "https://www.google.com/maps/search/?api=1&query=VC+Cottages+Bengal+7+Acre+Coonoor");

// GET /api/reviews
// Fetches all approved reviews from the database.
// Auto-seeds initial curated reviews if the table is empty.
export async function GET() {
  try {
    let count = await db.review.count();

    if (count === 0) {
      // Seed initial high-quality reviews from cottage.ts
      await Promise.all(
        INITIAL_REVIEWS.map((r, index) =>
          db.review.create({
            data: {
              name: r.name,
              city: r.city,
              rating: r.rating,
              text: r.text,
              stayType: index % 2 === 0 ? "Full Villa Stay" : "Mountain View Room",
              stayDate: r.date,
              avatarHue: r.avatarHue ?? 35,
              status: "APPROVED",
              postedToGoogle: true,
              source: "GOOGLE",
              helpfulCount: Math.floor(Math.random() * 8) + 2,
            },
          })
        )
      );
    }

    const reviews = await db.review.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
    });

    // Compute statistics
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

    const avgRating = totalReviews > 0 ? (sumRating / totalReviews).toFixed(1) : "5.0";

    const publicReviews = reviews.map((r) => ({
      id: r.id,
      name: r.name,
      city: r.city,
      rating: r.rating,
      text: r.text,
      stayType: r.stayType,
      stayDate: r.stayDate,
      helpfulCount: r.helpfulCount,
    }));

    return NextResponse.json({
      ok: true,
      reviews: publicReviews,
      stats: {
        total: totalReviews,
        historicalTotal: Math.max(96, totalReviews), // Preserves historical count badge
        average: parseFloat(avgRating),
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
        reviews: INITIAL_REVIEWS.map((r, i) => ({
          id: `static-${i}`,
          name: r.name,
          city: r.city,
          rating: r.rating,
          text: r.text,
          stayDate: r.date,
          avatarHue: r.avatarHue,
          status: "APPROVED",
          postedToGoogle: true,
          source: "GOOGLE",
          helpfulCount: 4,
          createdAt: new Date().toISOString(),
        })),
        stats: {
          total: INITIAL_REVIEWS.length,
          historicalTotal: 96,
          average: 4.9,
          distribution: { 5: 5, 4: 1, 3: 0, 2: 0, 1: 0 },
          googleCount: 6,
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
