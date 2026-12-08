import type { Metadata } from "next";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import ReviewsView from "@/components/cottage/views/ReviewsView";

export const metadata: Metadata = {
  title: "Guest Reviews & Stories",
  description:
    "Read verified guest reviews and stories for VC Cottages hill retreats in Coonoor, Nilgiris. Homely stay, peaceful vibes, and misty valley views.",
  alternates: { canonical: "/reviews" },
  openGraph: {
    title: "Guest Reviews & Stories — VC Cottages Coonoor",
    description:
      "Read verified guest reviews for VC Cottages hill retreats in Coonoor, The Nilgiris.",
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
