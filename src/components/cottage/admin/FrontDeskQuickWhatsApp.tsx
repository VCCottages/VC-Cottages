"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { MessageSquare, Send, MapPin, CreditCard, Key, Car, Star, Check } from "lucide-react";
import { formatINR, formatDateShort, BRAND } from "@/lib/cottage";
import type { AdminBooking } from "@/types/admin";

interface FrontDeskQuickWhatsAppProps {
  booking: AdminBooking | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function FrontDeskQuickWhatsApp({
  booking,
  open,
  onOpenChange,
}: FrontDeskQuickWhatsAppProps) {
  if (!booking) return null;

  return (
    <FrontDeskQuickWhatsAppDialog
      key={booking.id}
      booking={booking}
      open={open}
      onOpenChange={onOpenChange}
    />
  );
}

function FrontDeskQuickWhatsAppDialog({
  booking,
  open,
  onOpenChange,
}: {
  booking: AdminBooking;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {

  const cleanPhone = booking.guestPhone.replace(/[^\d+]/g, "").replace(/^\+?91/, "91");
  const phoneFormatted = cleanPhone.startsWith("91") ? cleanPhone : `91${cleanPhone}`;

  const defaultTemplates = [
    {
      id: "directions",
      title: "Directions & Welcome",
      icon: <MapPin className="h-3.5 w-3.5 text-emerald-600" />,
      text: `Hello ${booking.guestName}, greetings from VC Cottages, Coonoor! Looking forward to hosting you for your upcoming stay (${booking.confirmationCode}, ${formatDateShort(booking.checkIn)} → ${formatDateShort(booking.checkOut)}).

📍 Google Maps Location:
https://maps.app.goo.gl/VC-Cottages-Coonoor

Please let us know your approximate arrival time so we can have your tea, coffee, and keys ready!
Host Contact: ${BRAND.phone}`,
    },
    {
      id: "checkin",
      title: "Check-In & Keys",
      icon: <Key className="h-3.5 w-3.5 text-blue-600" />,
      text: `Hello ${booking.guestName}! Your room at VC Cottages is prepared for check-in today.

Booking Code: ${booking.confirmationCode}
Stay: ${booking.roomType || (booking.mode === "VILLA" ? "Entire Villa" : "Room")}
Adults: ${booking.guests} pax

Our front desk team is on-site to welcome you. Drive safe up the Nilgiris hills!`,
    },
    {
      id: "balance",
      title: "Balance Payment Reminder",
      icon: <CreditCard className="h-3.5 w-3.5 text-amber-600" />,
      text: `Hello ${booking.guestName}, regarding your booking at VC Cottages (${booking.confirmationCode}):

Total Stay Amount: ${formatINR(booking.totalAmount)}
Advance Received: ${formatINR(booking.amountPaid)}
Balance Payable at Check-in: ${formatINR(booking.amountDue)}

You can settle the balance via GPay / PhonePe UPI (vccottage@kbl) or cash at the front desk. Thank you!`,
    },
    {
      id: "checkout",
      title: "Checkout & Taxi Assist",
      icon: <Car className="h-3.5 w-3.5 text-purple-600" />,
      text: `Good morning ${booking.guestName}! We hope you had a peaceful night amidst the Nilgiris mist.

Standard checkout time is 11:00 AM. If you require taxi assistance, luggage hold, or local sightseeing tips for Ooty/Coonoor today, please let our desk team know. Safe travels!`,
    },
    {
      id: "review",
      title: "Review & Feedback Request",
      icon: <Star className="h-3.5 w-3.5 text-gold" />,
      text: `Dear ${booking.guestName}, thank you for choosing VC Cottages for your stay in Coonoor! It was an absolute pleasure hosting you.

If you enjoyed the mountain views and hospitality, could you please take 30 seconds to share your experience on Google? It means the world to our local staff:
${BRAND.googleReviewUrl}

We look forward to welcoming you back on your next hill holiday!`,
    },
  ];

  const [selectedTemplate, setSelectedTemplate] = useState(defaultTemplates[0].id);
  const [message, setMessage] = useState(defaultTemplates[0].text);

  const handleSelectTemplate = (t: typeof defaultTemplates[0]) => {
    setSelectedTemplate(t.id);
    setMessage(t.text);
  };

  const handleSend = () => {
    const encoded = encodeURIComponent(message);
    const url = `https://wa.me/${phoneFormatted}?text=${encoded}`;
    window.open(url, "_blank");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg sm:rounded-2xl border-border bg-card shadow-2xl p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-border bg-sand/30">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs">
              <MessageSquare className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="font-display text-lg font-bold text-bark">
                Dispatch WhatsApp Message
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                To: <strong className="text-bark">{booking.guestName}</strong> ({booking.guestPhone}) · {booking.confirmationCode}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-cocoa block mb-1.5">
              Select Message Template:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {defaultTemplates.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTemplate(t)}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-left text-xs transition ${
                    selectedTemplate === t.id
                      ? "border-emerald-600 bg-emerald-500/10 font-semibold text-emerald-800 dark:text-emerald-300 ring-1 ring-emerald-600"
                      : "border-border bg-card text-cocoa hover:bg-sand/40"
                  }`}
                >
                  <span className="shrink-0">{t.icon}</span>
                  <span className="truncate">{t.title}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-cocoa block mb-1.5">
              Message Preview (Editable):
            </label>
            <Textarea
              rows={8}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="text-xs leading-relaxed font-sans"
            />
          </div>
        </div>

        <DialogFooter className="p-4 border-t border-border bg-sand/20 gap-2 sm:justify-end">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-bark hover:bg-sand"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Open WhatsApp Chat</span>
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default FrontDeskQuickWhatsApp;
