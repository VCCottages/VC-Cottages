"use client";

import { whatsappLink } from "@/lib/cottage";
import { useStore } from "@/lib/store";
import { MessageCircle } from "lucide-react";

export default function WhatsAppFloat() {
  const view = useStore((s) => s.view);

  // Mobile placement depends on the page:
  //  · cottage — a fixed Reserve bar sits at the bottom, keep the bubble above it
  //  · config  — a tall sticky save bar occupies the bottom, hide the bubble there
  //  · elsewhere — standard bottom-right spot
  const pos =
    view === "config"
      ? "hidden sm:flex bottom-5 right-5"
      : view === "cottage"
        ? "flex bottom-24 right-4 sm:bottom-5 sm:right-5"
        : "flex bottom-5 right-4 sm:bottom-5 sm:right-5";

  return (
    <a
      href={whatsappLink(
        "Hi Ooty Royal Mist Retreat! 👋 I'd like to know more about booking the villa."
      )}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Reception on WhatsApp"
      className={`fixed z-50 h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition hover:scale-105 hover:shadow-xl active:scale-95 ${pos}`}
    >
      <MessageCircle className="h-7 w-7 fill-white" />
      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ember text-[10px] font-bold">
        1
      </span>
    </a>
  );
}
