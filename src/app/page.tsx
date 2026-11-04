"use client";

import { useEffect } from "react";
import { useStore } from "@/lib/store";
import Header from "@/components/cottage/Header";
import Footer from "@/components/cottage/Footer";
import WhatsAppFloat from "@/components/cottage/WhatsAppFloat";
import Lightbox from "@/components/cottage/Lightbox";
import HomeView from "@/components/cottage/views/HomeView";
import CottageView from "@/components/cottage/views/CottageView";
import GalleryView from "@/components/cottage/views/GalleryView";
import BookingView from "@/components/cottage/views/BookingView";
import AboutView from "@/components/cottage/views/AboutView";
import PoliciesView from "@/components/cottage/views/PoliciesView";
import AdminView from "@/components/cottage/views/AdminView";
import ConfigView from "@/components/cottage/views/ConfigView";

export default function Home() {
  const { view, setView } = useStore();

  // Reveal view from URL hash on first load (e.g. #booking, #admin)
  // and keep in sync with browser back/forward navigation.
  useEffect(() => {
    const applyHash = () => {
      const h = window.location.hash.replace("#", "");
      if (["home", "cottage", "gallery", "booking", "about", "policies", "admin", "config"].includes(h)) {
        useStore.setState({ view: h as ReturnType<typeof useStore.getState>["view"] });
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-cream">
      <Header />
      <main className="flex-1">
        {view === "home" && <HomeView />}
        {view === "cottage" && <CottageView />}
        {view === "gallery" && <GalleryView />}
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
