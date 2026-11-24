import type { Metadata } from "next";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import PoliciesView from "@/components/cottage/views/PoliciesView";

export const metadata: Metadata = {
  title: "Booking Policies, Cancellation & House Rules",
  description:
    "Review our transparent cancellation policy: 100% refund up to 24 hours before check-in. Smoke-free interiors, driver stay details, and DPDP Act compliance.",
  alternates: { canonical: "/policies" },
  openGraph: {
    title: "Booking Policies & House Rules — VC Cottages Coonoor",
    description:
      "Review cancellation policies, house rules, and guest guidelines for VC Cottages in Coonoor.",
    url: "/policies",
  },
};

export default function PoliciesPage() {
  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-cream overflow-x-clip">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-full min-w-0 overflow-x-clip focus:outline-none">
        <PoliciesView />
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
