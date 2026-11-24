import type { Metadata } from "next";
import { Suspense } from "react";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import BookingView from "@/components/cottage/views/BookingView";

export const metadata: Metadata = {
  title: "Direct Booking & Best Tariff Guarantee",
  description:
    "Book direct for best rates guaranteed on private rooms and hillside villas in Coonoor, Nilgiris. Free breakfast, UPI payments, zero platform fees.",
  alternates: { canonical: "/booking" },
  openGraph: {
    title: "Direct Booking & Tariff Guarantee — VC Cottages Coonoor",
    description:
      "Direct booking with up to 15% lower rates than OTAs. Complimentary home breakfast and zero platform fees.",
    url: "/booking",
  },
};

export default function BookingPage() {
  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-cream overflow-x-clip">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-full min-w-0 overflow-x-clip focus:outline-none">
        <Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-12 text-sm text-muted-foreground">Loading booking wizard…</div>}>
          <BookingView />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
