import type { Metadata } from "next";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import AboutView from "@/components/cottage/views/AboutView";
import { faqJsonLd } from "@/lib/structuredData";

export const metadata: Metadata = {
  title: "About Us, Location & FAQs",
  description:
    "Meet the VC Cottages team in Coonoor, Nilgiris. Directions from Coimbatore and Ooty, free station pickup, phone & WhatsApp contact, and stay FAQs.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Us, Location & FAQs — VC Cottages Coonoor",
    description:
      "Meet the VC Cottages reception team in Coonoor. Getting here, contact details, and frequently asked questions.",
    url: "/about",
  },
};

export default function AboutPage() {
  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-cream overflow-x-clip">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: faqJsonLd }}
      />
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-full min-w-0 overflow-x-clip focus:outline-none">
        <AboutView />
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
