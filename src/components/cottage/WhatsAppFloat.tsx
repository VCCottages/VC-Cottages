"use client";

import { whatsappLink } from "@/lib/cottage";
import { MessageCircle } from "lucide-react";

export default function WhatsAppFloat() {
  return (
    <a
      href={whatsappLink(
        "Hi Ooty Royal Mist Retreat! 👋 I'd like to know more about booking the villa."
      )}
      target="_blank"
      rel="noreferrer"
      aria-label="Chat with Reception on WhatsApp"
      className="fixed bottom-24 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/20 transition hover:scale-105 hover:shadow-xl active:scale-95 sm:bottom-5 sm:right-5"
    >
      <MessageCircle className="h-7 w-7 fill-white" />
      <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-ember text-[10px] font-bold">
        1
      </span>
    </a>
  );
}
