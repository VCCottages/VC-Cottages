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
import { MessageSquare, Send, MapPin, CreditCard, Key, Car, Star } from "lucide-react";
import { formatINR, formatDateShort, BRAND, EPASS_INFO, UPI, getProperty } from "@/lib/cottage";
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
      key={booking.id || booking.confirmationCode}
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
  const prop = getProperty(booking.propertyId);
  const digits = booking.guestPhone.replace(/[^\d]/g, "");
  const phoneFormatted =
    digits.length === 10
      ? `91${digits}`
      : digits.startsWith("0") && digits.length === 11
      ? `91${digits.slice(1)}`
      : digits;

  const stayLabel =
    booking.mode === "VILLA"
      ? `Entire ${prop.name} (${prop.bedrooms} Bedrooms)`
      : booking.roomType || `Private Room at ${prop.shortName}`;

  const defaultTemplates = [
    {
      id: "directions",
      title: "Directions & Welcome",
      icon: <MapPin className="h-3.5 w-3.5 text-emerald-600" />,
      text: `Hello ${booking.guestName}, greetings from ${prop.name} (VC Cottages, Coonoor)! Looking forward to hosting you for your upcoming stay (${booking.confirmationCode}, ${formatDateShort(booking.checkIn)} → ${formatDateShort(booking.checkOut)}).

🏡 Property: ${prop.name}
📍 Address: ${prop.address}
🗺️ Google Maps Pin: https://www.google.com/maps/search/?api=1&query=11.342329,76.761467${
        EPASS_INFO.enabled
          ? `

🚗 Nilgiris E-Pass (Mandatory & Free): Outstation vehicles need a free QR e-pass from ${EPASS_INFO.officialUrl} (entry only; TN-43 local cars, public buses & toy train are exempt). Save a QR screenshot offline before climbing the ghat road & keep cash handy for checkpost Green Tax.`
          : ""
      }

Please let us know your approximate arrival time so we can have your tea, coffee, and keys ready!
Host Contact: ${BRAND.phones.join(" / ")}`,
    },
    {
      id: "checkin",
      title: "Check-In & Keys Ready",
      icon: <Key className="h-3.5 w-3.5 text-sky-600" />,
      text: `Hello ${booking.guestName}! Your stay at ${prop.name} is prepared for check-in today (${prop.checkInWindow}).

Booking Code: ${booking.confirmationCode}
Stay: ${stayLabel}
Adults: ${booking.guests} pax

Our caretaking team is on-site to welcome you.${
        EPASS_INFO.enabled
          ? ` Reminder: outstation vehicles need the free Nilgiris E-Pass QR (${EPASS_INFO.officialDomain}) saved offline for checkpost scanning.`
          : ""
      } Drive safe up the Nilgiris hills!`,
    },
    {
      id: "balance",
      title: "Balance Payment Reminder",
      icon: <CreditCard className="h-3.5 w-3.5 text-amber-600" />,
      text: `Hello ${booking.guestName}, regarding your reservation at ${prop.name} (${booking.confirmationCode}):

Total Stay Amount: ${formatINR(booking.totalAmount)}
Paid / Verified: ${formatINR(booking.amountPaid)}
Balance Payable at Check-in: ${formatINR(booking.amountDue)}

You can settle the balance via GPay / PhonePe UPI (${UPI.id}) or cash at the front desk. Thank you!`,
    },
    {
      id: "checkout",
      title: "Checkout & Taxi Assist",
      icon: <Car className="h-3.5 w-3.5 text-purple-600" />,
      text: `Good morning ${booking.guestName}! We hope you had a peaceful stay at ${prop.name}.

Standard checkout time is ${prop.checkOutTime}. If you require taxi assistance, luggage hold, or Coonoor/Ooty travel tips today, please let our desk team know. Safe travels!`,
    },
    {
      id: "review",
      title: "Review & Feedback Request",
      icon: <Star className="h-3.5 w-3.5 text-gold" />,
      text: `Dear ${booking.guestName}, thank you for choosing ${prop.name} (VC Cottages) in Coonoor! It was a pleasure hosting you.

If you enjoyed the mountain views and hospitality, could you take 30 seconds to share a quick Google review? It means the world to our local team:
${BRAND.googleReviewUrl}

We look forward to welcoming you back soon!`,
    },
  ];

  const [selectedTemplate, setSelectedTemplate] = useState(defaultTemplates[0].id);
  const [message, setMessage] = useState(defaultTemplates[0].text);

  const handleSelectTemplate = (t: (typeof defaultTemplates)[number]) => {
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
              <DialogTitle className="font-display text-lg font-bold text-foreground">
                Dispatch WhatsApp Message
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                To: <strong className="text-foreground">{booking.guestName}</strong> ({booking.guestPhone}) ·{" "}
                {booking.confirmationCode}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="p-5 space-y-4">
          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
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
                      : "border-border bg-card text-muted-foreground hover:bg-sand/40"
                  }`}
                >
                  <span className="shrink-0">{t.icon}</span>
                  <span className="truncate">{t.title}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-muted-foreground block mb-1.5">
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
            className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-foreground hover:bg-sand"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={phoneFormatted.length < 8}
            onClick={handleSend}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 transition disabled:opacity-50"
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
