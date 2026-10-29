"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import {
  COTTAGE, PRICING, quoteStay, formatINR, formatDateShort, whatsappLink,
} from "@/lib/cottage";
import AvailabilityCalendar from "../AvailabilityCalendar";
import { Stars } from "../Stars";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, ArrowRight, CalendarDays, Users, CreditCard, CheckCircle2,
  PartyPopper, Lock, MessageCircle, ShieldCheck, Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Step = 1 | 2 | 3 | 4;

type Confirmation = {
  confirmationCode: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalAmount: number;
  guestName: string;
};

export default function BookingView() {
  const { draft, setDraft, setView } = useStore();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>(1);
  const [avail, setAvail] = useState<Set<string>>(new Set());
  const [loadingAvail, setLoadingAvail] = useState(true);
  const [guest, setGuest] = useState({ name: "", email: "", phone: "", requests: "" });
  const [card, setCard] = useState({ number: "", name: "", expiry: "", cvv: "" });
  const [placing, setPlacing] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/availability")
      .then((r) => r.json())
      .then((d) => live && setAvail(new Set(d.unavailable ?? [])))
      .catch(() => {})
      .finally(() => live && setLoadingAvail(false));
    return () => {
      live = false;
    };
  }, []);

  const quote = useMemo(
    () =>
      draft.checkIn && draft.checkOut
        ? quoteStay(draft.checkIn, draft.checkOut, draft.guests)
        : null,
    [draft.checkIn, draft.checkOut, draft.guests]
  );

  const canNext1 = !!quote;
  const canNext2 =
    guest.name.trim().length >= 2 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guest.email) &&
    /^[+\d][\d\s-]{8,}$/.test(guest.phone.trim());

  async function placeBooking() {
    if (!quote || !draft.checkIn || !draft.checkOut) return;
    setPlacing(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkIn: draft.checkIn,
          checkOut: draft.checkOut,
          guests: draft.guests,
          guestName: guest.name.trim(),
          guestEmail: guest.email.trim(),
          guestPhone: guest.phone.trim(),
          specialRequests: guest.requests.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Booking failed",
          description: data.error ?? "Those dates may have just been taken. Please pick again.",
          variant: "destructive",
        });
        setStep(1);
        return;
      }
      setConfirmation(data.booking);
      setStep(4);
    } catch {
      toast({
        title: "Network error",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    } finally {
      setPlacing(false);
    }
  }

  const STEPS = [
    { n: 1, label: "Dates & guests", icon: CalendarDays },
    { n: 2, label: "Your details", icon: Users },
    { n: 3, label: "Payment", icon: CreditCard },
    { n: 4, label: "Confirmed", icon: CheckCircle2 },
  ];

  return (
    <div className="anim-fade-up mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <button
        onClick={() => (step === 1 ? setView("cottage") : setStep((step - 1) as Step))}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-cocoa transition hover:text-bark"
      >
        <ArrowLeft className="h-4 w-4" /> {step === 1 ? "Back to cottage" : "Previous step"}
      </button>

      <h1 className="mt-4 font-display text-3xl font-semibold text-bark sm:text-4xl">
        Book Ooty Royal Mist Retreat
      </h1>

      {/* Stepper */}
      <ol className="mt-8 flex items-center gap-0 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <li key={s.n} className="flex items-center">
            <button
              onClick={() => s.n < step && setStep(s.n as Step)}
              className={cn(
                "flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition",
                step === s.n
                  ? "bg-bark text-cream"
                  : step > s.n
                    ? "text-pine hover:bg-pine-soft"
                    : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold",
                  step === s.n ? "bg-ember text-primary-foreground" : step > s.n ? "bg-pine text-cream" : "bg-sand text-cocoa"
                )}
              >
                {step > s.n ? "✓" : s.n}
              </span>
              <span className="hidden sm:inline">{s.label}</span>
            </button>
            {i < STEPS.length - 1 && <span className="mx-1 h-px w-4 bg-border sm:w-8" />}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          {/* ── Step 1: dates & guests ── */}
          {step === 1 && (
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
              <h2 className="font-display text-xl font-semibold text-bark">
                When are you coming?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {COTTAGE.minNights}-night minimum · checkout day overlaps allowed
              </p>
              <div className="mt-5">
                {loadingAvail ? (
                  <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading availability…
                  </div>
                ) : (
                  <AvailabilityCalendar
                    unavailable={avail}
                    checkIn={draft.checkIn}
                    checkOut={draft.checkOut}
                    onPick={(ci, co) => setDraft({ checkIn: ci, checkOut: co })}
                    months={2}
                    minNights={COTTAGE.minNights}
                    maxNights={COTTAGE.maxNights}
                  />
                )}
              </div>

              <div className="mt-6 rounded-xl bg-sand/60 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-bark">Guests</p>
                    <p className="text-xs text-muted-foreground">
                      {COTTAGE.includedGuests} included · max {COTTAGE.maxGuests} · extra guests {formatINR(PRICING.extraGuestFee)}/night
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setDraft({ guests: Math.max(1, draft.guests - 1) })}
                      disabled={draft.guests <= 1}
                      className="h-9 w-9 rounded-full border border-border bg-card text-lg font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
                      aria-label="Remove guest"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-bold text-bark">{draft.guests}</span>
                    <button
                      onClick={() => setDraft({ guests: Math.min(COTTAGE.maxGuests, draft.guests + 1) })}
                      disabled={draft.guests >= COTTAGE.maxGuests}
                      className="h-9 w-9 rounded-full border border-border bg-card text-lg font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
                      aria-label="Add guest"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              <button
                onClick={() => canNext1 && setStep(2)}
                disabled={!canNext1}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-10"
              >
                {quote ? "Continue to details" : "Select your dates first"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>
          )}

          {/* ── Step 2: guest details ── */}
          {step === 2 && (
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
              <h2 className="font-display text-xl font-semibold text-bark">Who&apos;s coming?</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We&apos;ll send your confirmation here — no account needed.
              </p>
              <form className="mt-6 space-y-4" onSubmit={(e) => { e.preventDefault(); if (canNext2) setStep(3); }}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="bk-name">Full name *</Label>
                    <Input id="bk-name" required value={guest.name}
                      onChange={(e) => setGuest({ ...guest, name: e.target.value })}
                      placeholder="As on your ID" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="bk-phone">Phone / WhatsApp *</Label>
                    <Input id="bk-phone" required value={guest.phone}
                      onChange={(e) => setGuest({ ...guest, phone: e.target.value })}
                      placeholder="+91 98XXX XXXXX" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bk-email">Email *</Label>
                  <Input id="bk-email" type="email" required value={guest.email}
                    onChange={(e) => setGuest({ ...guest, email: e.target.value })}
                    placeholder="you@example.com" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="bk-req">Anything we should prepare?</Label>
                  <Textarea id="bk-req" rows={4} value={guest.requests}
                    onChange={(e) => setGuest({ ...guest, requests: e.target.value })}
                    placeholder="Anniversary setup, dietary preferences, airport pickup, early check-in…" />
                </div>
                <button
                  type="submit" disabled={!canNext2}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-10"
                >
                  Continue to payment <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </section>
          )}

          {/* ── Step 3: payment ── */}
          {step === 3 && (
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-bark">Payment</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-pine-soft px-3 py-1 text-xs font-semibold text-pine">
                  <Lock className="h-3 w-3" /> Test mode — no real charge
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Demo checkout pre-filled with Stripe test card. Click pay to confirm instantly.
              </p>
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => { e.preventDefault(); placeBooking(); }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="cc-num">Card number</Label>
                  <Input id="cc-num" inputMode="numeric" required value={card.number}
                    onChange={(e) => setCard({ ...card, number: e.target.value })}
                    placeholder="4242 4242 4242 4242" className="font-mono" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="cc-name">Name on card</Label>
                  <Input id="cc-name" required value={card.name}
                    onChange={(e) => setCard({ ...card, name: e.target.value })}
                    placeholder={guest.name || "Full name"} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="cc-exp">Expiry</Label>
                    <Input id="cc-exp" required value={card.expiry}
                      onChange={(e) => setCard({ ...card, expiry: e.target.value })}
                      placeholder="12 / 28" className="font-mono" />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="cc-cvv">CVV</Label>
                    <Input id="cc-cvv" required inputMode="numeric" maxLength={4} value={card.cvv}
                      onChange={(e) => setCard({ ...card, cvv: e.target.value })}
                      placeholder="•••" className="font-mono" />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={placing || !quote}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pine py-4 text-base font-semibold text-cream shadow transition hover:bg-pine/90 active:scale-[0.99] disabled:opacity-60"
                >
                  {placing ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" /> Confirming your stay…
                    </>
                  ) : (
                    <>
                      <Lock className="h-4 w-4" /> Pay {quote ? formatINR(quote.totalAmount) : ""} & confirm
                    </>
                  )}
                </button>
                <p className="text-center text-xs text-muted-foreground">
                  Free cancellation until 7 days before check-in · {formatINR(0)} charged today in test mode
                </p>
              </form>
            </section>
          )}

          {/* ── Step 4: confirmation ── */}
          {step === 4 && confirmation && (
            <section className="overflow-hidden rounded-2xl border border-pine/30 bg-card">
              <div className="bg-pine px-6 py-10 text-center text-cream sm:px-10">
                <PartyPopper className="mx-auto h-12 w-12 text-gold" />
                <h2 className="mt-4 font-display text-2xl font-semibold sm:text-3xl">
                  You&apos;re going to the mountains!
                </h2>
                <p className="mt-2 text-sm text-cream/85">
                  Booking confirmed instantly — Murugan has the kettle on and the first fire
                  going.
                </p>
                <p className="mt-5 inline-block rounded-xl bg-cream/15 px-6 py-3 font-mono text-lg font-bold tracking-wider backdrop-blur">
                  {confirmation.confirmationCode}
                </p>
              </div>
              <div className="grid gap-6 p-6 sm:grid-cols-2 sm:p-8">
                <div>
                  <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Your stay</h3>
                  <ul className="mt-3 space-y-2.5 text-sm text-cocoa">
                    <li><strong className="text-bark">Guest:</strong> {confirmation.guestName}</li>
                    <li><strong className="text-bark">Check-in:</strong> {formatDateShort(confirmation.checkIn)}, {COTTAGE.checkInWindow}</li>
                    <li><strong className="text-bark">Check-out:</strong> {formatDateShort(confirmation.checkOut)}, by {COTTAGE.checkOutTime}</li>
                    <li><strong className="text-bark">Guests:</strong> {confirmation.guests}</li>
                    <li><strong className="text-bark">Total (incl. fees):</strong> {formatINR(confirmation.totalAmount)}</li>
                  </ul>
                </div>
                <div className="rounded-xl bg-sand/60 p-5">
                  <h3 className="text-sm font-semibold text-bark">What happens next</h3>
                  <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-sm text-cocoa">
                    <li>Confirmation &amp; receipt emailed to you</li>
                    <li>Host WhatsApps you within an hour</li>
                    <li>Menu &amp; pickup arranged before arrival</li>
                    <li>Free cancellation until 7 days prior</li>
                  </ol>
                </div>
                <div className="sm:col-span-2 flex flex-wrap gap-3">
                  <a
                    href={whatsappLink(
                      `Hi Ooty Royal Mist Retreat! I just booked — confirmation ${confirmation.confirmationCode} (${formatDateShort(confirmation.checkIn)} → ${formatDateShort(confirmation.checkOut)}, ${confirmation.guests} guests). See you soon!`
                    )}
                    target="_blank" rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-3.5 text-base font-semibold text-white shadow transition hover:brightness-105"
                  >
                    <MessageCircle className="h-5 w-5" /> Message your host
                  </a>
                  <button
                    onClick={() => { setView("home"); }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-6 py-3.5 text-base font-semibold text-bark transition hover:bg-sand"
                  >
                    Back to home
                  </button>
                </div>
              </div>
            </section>
          )}
        </div>

        {/* ── Price breakdown sidebar ── */}
        <aside className={cn("lg:sticky lg:top-24 lg:self-start", step === 4 && "hidden")}>
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <div className="flex items-center gap-4">
              <span className="text-sm">
                <Stars rating={COTTAGE.rating} className="mr-1.5 inline-flex [&_svg]:h-3.5 [&_svg]:w-3.5" />
                <strong>{COTTAGE.rating}</strong>
                <span className="text-muted-foreground"> · {COTTAGE.reviewCount} reviews</span>
              </span>
            </div>
            <div className="mt-3 rounded-xl bg-sand/60 p-4 text-sm">
              <p className="font-display text-base font-semibold text-bark">{COTTAGE.name}</p>
              <p className="text-xs text-muted-foreground">{COTTAGE.location}</p>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
                <span className="text-cocoa">
                  {draft.checkIn ? formatDateShort(draft.checkIn) : "—"}
                  {" → "}
                  {draft.checkOut ? formatDateShort(draft.checkOut) : "—"}
                </span>
                <span className="font-medium text-bark">{draft.guests} guest{draft.guests > 1 ? "s" : ""}</span>
              </div>
            </div>

            {quote ? (
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-cocoa">
                  <span>
                    {formatINR(PRICING.baseNight)} × {quote.nights} night{quote.nights > 1 ? "s" : ""}
                    {quote.weekendNights > 0 && (
                      <span className="block text-xs text-muted-foreground">
                        incl. {quote.weekendNights} weekend night{quote.weekendNights > 1 ? "s" : ""} @ {formatINR(PRICING.weekendNight)}
                      </span>
                    )}
                  </span>
                  <span>{formatINR(quote.baseAmount)}</span>
                </div>
                {quote.extraGuestFee > 0 && (
                  <div className="flex justify-between text-cocoa">
                    <span>Extra guests ({draft.guests - COTTAGE.includedGuests} × {quote.nights}n)</span>
                    <span>{formatINR(quote.extraGuestFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-cocoa">
                  <span>Cleaning fee</span>
                  <span>{formatINR(quote.cleaningFee)}</span>
                </div>
                <div className="flex justify-between text-cocoa">
                  <span>Service fee (8%)</span>
                  <span>{formatINR(quote.serviceFee)}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-bark">
                  <span>Total</span>
                  <span>{formatINR(quote.totalAmount)}</span>
                </div>
                <p className="flex items-center gap-1.5 pt-1 text-xs text-pine">
                  <ShieldCheck className="h-3.5 w-3.5" /> Best rate guaranteed — direct booking
                </p>
              </div>
            ) : (
              <p className="mt-4 text-sm text-muted-foreground">
                Pick your dates to see the full price breakdown.
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
