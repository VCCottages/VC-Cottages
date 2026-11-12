"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import dynamic from "next/dynamic";
import HomeView from "@/components/cottage/views/HomeView";
import CottageView from "@/components/cottage/views/CottageView";
import GalleryView from "@/components/cottage/views/GalleryView";
import BookingView from "@/components/cottage/views/BookingView";
import AboutView from "@/components/cottage/views/AboutView";
import PoliciesView from "@/components/cottage/views/PoliciesView";
import ReviewsView from "@/components/cottage/views/ReviewsView";

// Lazy-load admin/config so host code and config schemas never bloat the public visitor bundle
const AdminView = dynamic(() => import("@/components/cottage/views/AdminView"), { ssr: false });
const ConfigView = dynamic(() => import("@/components/cottage/views/ConfigView"), { ssr: false });

export default function Home() {
  const { view, setView } = useStore();

  // Reveal view from URL hash on first load (e.g. #booking, #admin)
  // and keep in sync with browser back/forward navigation.
  useEffect(() => {
    const applyHash = () => {
      const h = window.location.hash.replace("#", "");
      // Cleanly route any #admin hits to the dedicated /admin standalone PWA
      if (h === "admin") {
        window.location.replace("/admin");
        return;
      }
      if (["home", "cottage", "gallery", "booking", "about", "policies", "config", "reviews"].includes(h)) {
        useStore.setState({ view: h as ReturnType<typeof useStore.getState>["view"] });
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-cream overflow-x-hidden">
      <Header />
      <main className="flex-1 w-full max-w-full min-w-0 overflow-x-hidden">
        {view === "home" && <HomeView />}
        {view === "cottage" && <CottageView />}
        {view === "gallery" && <GalleryView />}
        {view === "reviews" && <ReviewsView />}
        {view === "booking" && <BookingView />}
        {view === "about" && <AboutView />}
        {view === "policies" && <PoliciesView />}
        {view === "admin" && <AdminView />}
        {view === "config" && <ConfigView />}
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
