import type { Metadata } from "next";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import CottageView from "@/components/cottage/views/CottageView";

export const metadata: Metadata = {
  title: "Our Boutique Hill Villas — Ooty Royal Misty & Royal Blossom",
  description:
    "Explore Ooty Royal Misty Retreat (5-bed hill villa) & VC Royal Blossom Villa (4-bed villa) in Coonoor, Nilgiris. Valley views, attached baths, home breakfast & bonfire.",
  alternates: { canonical: "/villas" },
  openGraph: {
    title: "Our Boutique Hill Villas — Ooty Royal Misty & Royal Blossom | VC Cottages",
    description:
      "Explore 5-bed Ooty Royal Misty Retreat & 4-bed VC Royal Blossom Villa in Coonoor. Best direct rates guaranteed, complimentary breakfast & mountain views.",
    url: "/villas",
  },
};

export default function VillasPage() {
  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-cream overflow-x-clip">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-full min-w-0 overflow-x-clip focus:outline-none">
        <CottageView />
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
