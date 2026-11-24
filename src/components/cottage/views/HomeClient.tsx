"use client";

import { Suspense, useEffect } from "react";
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

// Lazy-load admin so host code never bloats the public visitor bundle
const AdminView = dynamic(() => import("@/components/cottage/views/AdminView"), { ssr: false });

export default function HomeClient() {
  const { view } = useStore();

  // Load latest pricing from database on startup & tab refocus
  useEffect(() => {
    useStore.getState().fetchPricing();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        useStore.getState().fetchPricing();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, []);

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
      if (["home", "cottage", "gallery", "booking", "about", "policies", "reviews"].includes(h)) {
        useStore.setState({ view: h as ReturnType<typeof useStore.getState>["view"] });
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  return (
    <div className="flex min-h-screen w-full max-w-full flex-col bg-cream overflow-x-clip">
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 w-full max-w-full min-w-0 overflow-x-clip focus:outline-none">
        {view === "home" && <HomeView />}
        {view === "cottage" && <CottageView />}
        {view === "gallery" && <GalleryView />}
        {view === "reviews" && <ReviewsView />}
        {view === "booking" && (
          <Suspense fallback={null}>
            <BookingView />
          </Suspense>
        )}
        {view === "about" && <AboutView />}
        {view === "policies" && <PoliciesView />}
        {view === "admin" && <AdminView />}
      </main>
      <Footer />
      <WhatsAppFloat />
      <Lightbox />
    </div>
  );
}
