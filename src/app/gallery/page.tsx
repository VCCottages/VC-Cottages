import type { Metadata } from "next";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import GalleryView from "@/components/cottage/views/GalleryView";

export const metadata: Metadata = {
  title: "Photo Gallery — Boutique Hill Villas",
  description:
    "Browse photos of Ooty Royal Misty Retreat and VC Royal Blossom Villa in Coonoor. Bedrooms, balconies, 360° rooftop terrace deck, misty valleys, lawns, and bonfires.",
  alternates: { canonical: "/gallery" },
  openGraph: {
    title: "Photo Gallery — VC Cottages Boutique Hill Villas, Coonoor",
    description:
      "Explore photos of bedrooms, living areas, rooftop views, and bonfire evenings at VC Cottages in Coonoor.",
    url: "/gallery",
  },
};

export default function GalleryPage() {
  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-cream overflow-x-clip">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-full min-w-0 overflow-x-clip focus:outline-none">
        <GalleryView />
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
