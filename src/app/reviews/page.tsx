import type { Metadata } from "next";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import ReviewsView from "@/components/cottage/views/ReviewsView";

export const metadata: Metadata = {
  title: "Guest Reviews & Ratings (4.88★)",
  description:
    "Read 96+ verified guest reviews for VC Cottages hill retreats in Coonoor, Nilgiris. Homely stay, peaceful vibes, and misty valley views with 4.88/5 guest rating.",
  alternates: { canonical: "/reviews" },
  openGraph: {
    title: "Guest Reviews & Ratings (4.88★) — VC Cottages Coonoor",
    description:
      "Read 96+ verified guest reviews for VC Cottages hill retreats in Coonoor. 4.88/5 guest rating.",
    url: "/reviews",
  },
};

export default function ReviewsPage() {
  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-cream overflow-x-clip">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-full min-w-0 overflow-x-clip focus:outline-none">
        <ReviewsView />
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
