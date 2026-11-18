import type { Metadata } from "next";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import BookingView from "@/components/cottage/views/BookingView";

export const metadata: Metadata = {
  title: "Direct Booking & Best Tariff Guarantee — VC Cottages",
  description:
    "Book direct for best rates guaranteed on rooms from ₹2,500/night and private villas from ₹12,500/night in Coonoor, Nilgiris. Free breakfast, UPI payments, no platform fees.",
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
      <main className="flex-1 w-full max-w-full min-w-0 overflow-x-clip">
        <BookingView />
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
