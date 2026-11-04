"use client";

import { useEffect, useMemo, useState, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import { useSession, signOut } from "next-auth/react";
import { useStore } from "@/lib/store";
import GoogleIcon from "../GoogleIcon";
import { triggerGoogleSignIn } from "@/lib/googleAuthHelper";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  COTTAGE, PRICING, quoteStay, formatINR, formatDateShort, whatsappLink,
  minNightsFor, maxGuestsFor, roomTypeById, type BookingMode, TAXI_SERVICES,
  UPI, upiLink, FLOORS, floorById, floorIdForRoomType, type FloorId, type Room,
} from "@/lib/cottage";
import AvailabilityCalendar from "../AvailabilityCalendar";
import { Stars } from "../Stars";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  ArrowLeft, ArrowRight, CalendarDays, Users, Smartphone, CheckCircle2,
  PartyPopper, MessageCircle, ShieldCheck, Loader2, BedDouble, Home, Coffee,
  QrCode, Copy, BadgeCheck, Hourglass, Car, X, Building2,
} from "lucide-react";
import QRCode from "qrcode";
import { cn } from "@/lib/utils";

type Step = 1 | 2 | 3 | 4;

type Confirmation = {
  confirmationCode: string;
  mode: string;
  roomType?: string | null;
  checkIn: string;
  checkOut: string;
  guests: number;
  totalAmount: number;
  nights: number;
  paymentPlan: string;
  amountPaid: number;
  amountDue: number;
  upiRef?: string | null;
  paymentStatus?: string;
  guestName: string;
  specialRequests?: string | null;
};

const MODES: {
  id: BookingMode; icon: typeof Home; title: string; price: string; blurb: string; perks: string[];
}[] = [
  {
    id: "room",
    icon: BedDouble,
    title: "A private bedroom",
    price: `from ${formatINR(PRICING.roomNightFrom)}/night`,
    blurb: "Choose a floor below, then pick your bedroom",
    perks: [
      "5 bedrooms across 2 floors · ₹3,000 – ₹4,500 per night",
      "Sleeps 2 adults + 1 child · extra bed ₹500/night",
      "Complimentary breakfast included",
    ],
  },
  {
    id: "villa",
    icon: Home,
    title: "The entire villa",
    price: `${formatINR(PRICING.villaNight)}/night`,
    blurb: "All 5 bedrooms, bonfire corner & 360° view deck to yourselves",
    perks: [
      `Up to ${PRICING.villaMaxGuests} members · extra beds included free`,
      "Complimentary breakfast + bonfire evenings",
      "Free separate room for your drivers",
      "Whole property to yourselves — the villa rate covers breakfast, bonfire, extra beds & the driver room, beyond just the 5 bedrooms",
    ],
  },
];

export default function BookingView() {
  const { draft, setDraft, setView } = useStore();
  const { toast } = useToast();
  const { data: session } = useSession();
  const [step, setStep] = useState<Step>(1);
  const [roomUnavail, setRoomUnavail] = useState<Set<string>>(new Set());
  const [villaUnavail, setVillaUnavail] = useState<Set<string>>(new Set());
  const [loadingAvail, setLoadingAvail] = useState(true);
  const [guest, setGuest] = useState({ name: "", email: "", phone: "", requests: "" });

  // Auto-fill guest details from Google Session if empty
  useEffect(() => {
    if (session?.user) {
      setGuest((prev) => ({
        ...prev,
        name: prev.name.trim() ? prev.name : session.user?.name || "",
        email: prev.email.trim() ? prev.email : session.user?.email || "",
      }));
    }
  }, [session]);
  const [upiRef, setUpiRef] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [payPlan, setPayPlan] = useState<"FULL" | "ADVANCE">("FULL");
  const [placing, setPlacing] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [taxis, setTaxis] = useState<string[]>([]);
  const [taxiPopup, setTaxiPopup] = useState<"closed" | "ask" | "choose">("closed");
  const [upiFallback, setUpiFallback] = useState(false);
  // ── Floor-first room picker — two floor options, then the rooms on that floor ──
  const [pickedFloor, setPickedFloor] = useState<FloorId | null>(
    draft.mode === "room" ? floorIdForRoomType(draft.roomTypeId) : null
  );
  const [pickedRoom, setPickedRoom] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/availability")
      .then((r) => r.json())
      .then((d) => {
        if (!live) return;
        setRoomUnavail(new Set(d.roomUnavailable ?? []));
        setVillaUnavail(new Set(d.villaUnavailable ?? []));
      })
      .catch(() => {})
      .finally(() => live && setLoadingAvail(false));
    return () => {
      live = false;
    };
  }, []);

  // lock page scroll while the taxi popup is open
  useEffect(() => {
    if (taxiPopup === "closed") return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setTaxiPopup("closed");
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [taxiPopup]);

  const mode = draft.mode;
  const avail = mode === "room" ? roomUnavail : villaUnavail;
  const gMax = maxGuestsFor(mode);

  // keep guests within bounds when mode changes
  useEffect(() => {
    if (draft.guests > maxGuestsFor(draft.mode)) {
      setDraft({ guests: maxGuestsFor(draft.mode) });
    }
  }, [draft.mode]);

  function switchMode(m: BookingMode) {
    if (m === mode) return;
    // availability differs per mode — reset picked dates
    setDraft({ mode: m, checkIn: null, checkOut: null });
  }

  // Tapping a floor reveals its bedrooms and pre-selects the first one —
  // the underlying rate card only changes if it sits on the other floor.
  function pickFloor(f: FloorId) {
    setPickedFloor(f);
    const first = floorById(f).rooms[0];
    setPickedRoom(first.id);
    if (floorIdForRoomType(draft.roomTypeId) !== f) setDraft({ roomTypeId: first.roomTypeId });
  }

  function pickRoom(room: Room) {
    setPickedRoom(room.id);
    setDraft({ roomTypeId: room.roomTypeId });
  }

  const quote = useMemo(
    () =>
      draft.checkIn && draft.checkOut
        ? quoteStay(draft.checkIn, draft.checkOut, draft.guests, mode, draft.roomTypeId)
        : null,
    [draft.checkIn, draft.checkOut, draft.guests, mode, draft.roomTypeId]
  );

  // Room bookings must have a floor picked before moving on
  const canNext1 = !!quote && (mode === "villa" || pickedFloor !== null);

  // Amount the guest pays via UPI right now — full total or 25% advance
  const payAmount = quote ? (payPlan === "ADVANCE" ? quote.advanceAmount : quote.totalAmount) : 0;
  const utrValid = /^[a-zA-Z0-9-]{6,40}$/.test(upiRef.trim());

  // QR code — encodes the UPI deep link with the amount pre-filled
  useEffect(() => {
    if (!quote) {
      setQrDataUrl("");
      return;
    }
    QRCode.toDataURL(
      upiLink(payAmount, payPlan === "ADVANCE" ? "Stay booking advance" : "Stay booking payment"),
      { margin: 1, width: 480, color: { dark: "#3a2000", light: "#ffffff" } }
    )
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(""));
  }, [quote, payPlan, payAmount]);

  function copyUpiId() {
    navigator.clipboard
      ?.writeText(UPI.id)
      .then(() => {
        setCopiedUpi(true);
        setTimeout(() => setCopiedUpi(false), 2000);
      })
      .catch(() => {});
  }

  // ── Launch the guest's UPI app with the amount pre-filled ──
  // Android: intent:// hand-off — Chrome parses it and offers every installed UPI
  // app (works even where plain upi:// anchors are swallowed by in-app browsers).
  // iOS: raw upi:// deep link. Desktop: no UPI apps exist — steer to the QR.
  const upiNote = payPlan === "ADVANCE" ? "Stay booking advance" : "Stay booking payment";
  function openUpiApp(e: ReactMouseEvent<HTMLAnchorElement>) {
    if (!quote) {
      e.preventDefault();
      return;
    }
    const link = upiLink(payAmount, upiNote);
    const ua = navigator.userAgent;
    const isAndroid = /android/i.test(ua);
    const isIOS = /iphone|ipad|ipod/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (isAndroid) {
      e.preventDefault();
      window.location.href = link.replace(/^upi:\/\//i, "intent://") + "#Intent;scheme=upi;end";
      setUpiFallback(true);
    } else if (isIOS) {
      e.preventDefault();
      window.location.href = link;
      setUpiFallback(true);
    } else {
      e.preventDefault();
      toast({
        title: "Scan the QR with your phone",
        description:
          "Tap to pay opens UPI apps (GPay / PhonePe / Paytm) on a phone. On a laptop, scan the QR with your phone's UPI app — or open this page on your mobile.",
      });
    }
  }

  const canNext2 =
    guest.name.trim().length >= 2 &&
    /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(guest.email) &&
    /^[+\d][\d\s-]{8,}$/.test(guest.phone.trim());

  async function placeBooking() {
    if (placing) return;
    if (!quote || !draft.checkIn || !draft.checkOut) return;
    setPlacing(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: mode === "room" ? "ROOM" : "VILLA",
          checkIn: draft.checkIn,
          checkOut: draft.checkOut,
          guests: draft.guests,
          guestName: guest.name.trim(),
          guestEmail: guest.email.trim(),
          guestPhone: guest.phone.trim(),
          specialRequests: [
            guest.requests.trim(),
            taxis.length
              ? `Taxi requested: ${taxis
                  .map((id) => TAXI_SERVICES.find((t) => t.id === id)?.label)
                  .filter(Boolean)
                  .join(" · ")}`
              : "",
          ]
            .filter(Boolean)
            .join(" | "),
          paymentPlan: payPlan,
          upiRef: upiRef.trim(),
          roomTypeId: mode === "room" ? draft.roomTypeId : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({
          title: "Booking failed",
          description: data.error ?? "Those dates may have just been taken. Please pick again.",
          variant: "destructive",
        });
        if (res.status === 409) {
          setStep(1);
        }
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
    { n: 1, label: "Stay & dates", icon: CalendarDays },
    { n: 2, label: "Your details", icon: Users },
    { n: 3, label: "Payment", icon: Smartphone },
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
        Book VC Cottages
      </h1>

      {/* Stepper */}
      <ol className="mt-8 flex items-center gap-0 overflow-x-auto pb-1">
        {STEPS.map((s, i) => (
          <li key={s.n} className="flex items-center">
            <button
              onClick={() => s.n < step && setStep(s.n as Step)}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition",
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
          {/* ── Step 1: mode, dates & guests ── */}
          {step === 1 && (
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
              <h2 className="font-display text-xl font-semibold text-bark">
                How would you like to stay?
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Both ways feel like home — pick what suits your crew.
              </p>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {MODES.map((m) => {
                  const Icon = m.icon;
                  const active = mode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => switchMode(m.id)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-xl border-2 p-4 text-left transition",
                        active
                          ? "border-ember bg-ember-soft/60 shadow-sm"
                          : "border-border bg-card hover:border-gold/60"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2 font-semibold text-bark">
                          <Icon className={cn("h-5 w-5", active ? "text-ember" : "text-cocoa")} />
                          {m.title}
                        </span>
                        <span
                          className={cn(
                            "h-4 w-4 rounded-full border-2",
                            active ? "border-ember bg-ember" : "border-border"
                          )}
                        />
                      </div>
                      <p className="mt-1.5 font-display text-lg font-semibold text-ember">
                        {m.price}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{m.blurb}</p>
                      <ul className="mt-2.5 space-y-1 text-xs text-cocoa">
                        {m.perks.map((p) => (
                          <li key={p} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-pine" /> {p}
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>

              {/* ── Floor-first room picker (room mode only): two floors, then rooms ── */}
              {mode === "room" && (
                <div className="mt-5">
                  <h3 className="font-display text-lg font-semibold text-bark">
                    Pick your floor
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Ground floor has 2 bedrooms, first floor has 3 — rates ₹3,000 – ₹4,500 per
                    night, breakfast included.
                  </p>

                  {/* Two floor options */}
                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    {FLOORS.map((f) => {
                      const active = pickedFloor === f.id;
                      const from = Math.min(...f.rooms.map((r) => r.rate));
                      const FloorIcon = f.id === "ground" ? Home : Building2;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => pickFloor(f.id)}
                          aria-pressed={active}
                          className={cn(
                            "rounded-xl border-2 p-3.5 text-left transition sm:p-4",
                            active
                              ? "border-ember bg-ember-soft/60 shadow-sm"
                              : "border-border bg-card hover:border-gold/60"
                          )}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-bark">
                              <FloorIcon className={cn("h-4 w-4 shrink-0", active ? "text-ember" : "text-cocoa")} />
                              {f.label}
                            </span>
                            <span
                              className={cn(
                                "h-4 w-4 shrink-0 rounded-full border-2",
                                active ? "border-ember bg-ember" : "border-border"
                              )}
                            />
                          </span>
                          <span className="mt-1.5 block font-display text-base font-semibold text-ember">
                            {f.rooms.length} bedroom{f.rooms.length > 1 ? "s" : ""}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">
                            from {formatINR(from)}/night
                          </span>
                          <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">
                            {f.tagline}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Bedrooms on the picked floor */}
                  {pickedFloor && (
                    <div className="mt-4" role="region" aria-label={`Bedrooms on the ${floorById(pickedFloor).label}`}>
                      <h4 className="text-sm font-semibold text-bark">
                        Bedrooms on the {floorById(pickedFloor).label}
                      </h4>
                      <div className="mt-2.5 space-y-2.5">
                        {floorById(pickedFloor).rooms.map((room) => {
                          const active =
                            (pickedRoom ?? floorById(pickedFloor).rooms[0].id) === room.id;
                          return (
                            <button
                              key={room.id}
                              type="button"
                              onClick={() => pickRoom(room)}
                              aria-pressed={active}
                              aria-label={`${room.label} — ${floorById(pickedFloor).label} ${room.bed}, ${formatINR(room.rate)} per night`}
                              className={cn(
                                "flex w-full items-center gap-3 rounded-xl border-2 p-2.5 text-left transition sm:gap-4 sm:p-3",
                                active
                                  ? "border-ember bg-ember-soft/60 shadow-sm"
                                  : "border-border bg-card hover:border-gold/60"
                              )}
                            >
                              <img
                                src={room.photo}
                                alt={`${room.label} — ${floorById(pickedFloor).label} bedroom`}
                                className="h-16 w-24 shrink-0 rounded-lg object-cover sm:h-20 sm:w-28"
                                loading="lazy"
                              />
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                                  <span className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-semibold text-bark">{room.label}</span>
                                    <span className="rounded-full bg-sand px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-cocoa">
                                      {room.bed}
                                    </span>
                                  </span>
                                  <span className="font-display text-sm font-semibold text-ember">
                                    {formatINR(room.rate)}
                                    <span className="ml-0.5 font-sans text-[11px] font-normal text-muted-foreground">/night</span>
                                  </span>
                                </span>
                                <span className="mt-0.5 block text-xs leading-relaxed text-muted-foreground">
                                  {room.detail}
                                </span>
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                        <BedDouble className="mt-0.5 h-3 w-3 shrink-0 text-cocoa" />
                        Your bedroom preference is noted — Reception confirms the exact room at
                        check-in (same floor, same rate). Every bedroom has an attached bathroom
                        &amp; toilet.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <h3 className="mt-7 font-display text-xl font-semibold text-bark">
                When are you coming?
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Standard check-in {COTTAGE.checkInWindow} · check-out {COTTAGE.checkOutTime}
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
                    minNights={minNightsFor(mode)}
                    maxNights={COTTAGE.maxNights}
                  />
                )}
              </div>

              <div className="mt-6 rounded-xl bg-sand/60 p-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-bark">Guests</p>
                    <p className="text-xs text-muted-foreground">
                      {mode === "room"
                        ? `2 adults included · max 2 adults + 1 child (extra bed ${formatINR(PRICING.extraMattressFee)}/night)`
                        : `Up to ${PRICING.villaMaxGuests} members — extra beds included free · separate driver room free`}
                    </p>
                  </div>
                  <div className="flex items-center justify-end gap-3 sm:justify-start">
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
                      onClick={() => setDraft({ guests: Math.min(gMax, draft.guests + 1) })}
                      disabled={draft.guests >= gMax}
                      className="h-9 w-9 rounded-full border border-border bg-card text-lg font-semibold text-bark transition hover:bg-sand disabled:opacity-30"
                      aria-label="Add guest"
                    >
                      +
                    </button>
                  </div>
                </div>
                {mode === "room" && (
                  <p className="mt-3 flex items-start gap-1.5 border-t border-border pt-3 text-xs text-cocoa">
                    <Coffee className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-deep" />
                    Complimentary home-style Nilgiris breakfast is included with your bedroom
                    too — on the house, every morning.
                  </p>
                )}
                {mode === "villa" && (
                  <p className="mt-3 flex items-start gap-1.5 border-t border-border pt-3 text-xs text-cocoa">
                    <Coffee className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-deep" />
                    Complimentary home-style breakfast for everyone · bonfire evenings and a
                    free separate room for your drivers included.
                  </p>
                )}
              </div>

              <button
                onClick={() => canNext1 && setStep(2)}
                disabled={!canNext1}
                className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-10"
              >
                {!quote
                  ? mode === "room" && !pickedFloor
                    ? "Pick a floor & dates to continue"
                    : "Select your dates first"
                  : mode === "room" && !pickedFloor
                    ? "Pick a floor to continue"
                    : "Continue to details"}
                <ArrowRight className="h-4 w-4" />
              </button>
            </section>
          )}

          {/* ── Step 2: guest details ── */}
          {step === 2 && (
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
              <h2 className="font-display text-xl font-semibold text-bark">Who&apos;s coming?</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                We&apos;ll send your confirmation here — book as a guest or sign in with Google optionally.
              </p>

              {/* Optional Google Auth prompt / indicator */}
              {session?.user ? (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-pine/30 bg-pine/5 p-3.5 sm:p-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-9 w-9 border border-border">
                      {session.user.image && (
                        <AvatarImage src={session.user.image} alt={session.user.name || "User"} />
                      )}
                      <AvatarFallback className="bg-bark text-xs font-semibold text-cream">
                        {(session.user.name || "U")[0]}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs font-semibold text-bark sm:text-sm">
                          Signed in as {session.user.name || "Guest"}
                        </p>
                        <span className="inline-flex items-center gap-1 rounded bg-sand px-1.5 py-0.5 text-[10px] font-medium text-cocoa">
                          <GoogleIcon className="h-2.5 w-2.5" />
                          Google
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Your contact details have been pre-filled. You can edit them below.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="shrink-0 text-xs text-muted-foreground underline decoration-dotted hover:text-destructive"
                  >
                    Switch account
                  </button>
                </div>
              ) : (
                <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-border bg-sand/30 p-3.5 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-background shadow-2xs">
                      <GoogleIcon className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-bark sm:text-sm">
                        Speed up with Google <span className="font-normal text-muted-foreground">(Optional)</span>
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Sign in to auto-fill your contact details and track your reservation.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => triggerGoogleSignIn(toast)}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-bark shadow-2xs transition hover:bg-sand active:scale-95"
                  >
                    <GoogleIcon className="h-3.5 w-3.5" />
                    <span>Continue with Google</span>
                  </button>
                </div>
              )}
              <form
                className="mt-6 space-y-4"
                onSubmit={(e) => {
                  e.preventDefault();
                  // “Continue to payment” first asks about taxis in a popup —
                  // Yes → taxi options · No → straight to the payment step
                  if (canNext2) setTaxiPopup("ask");
                }}
              >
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
                <p className="rounded-xl bg-sand/50 px-4 py-3 text-xs leading-relaxed text-cocoa">
                  <Car className="mr-1.5 -mt-0.5 inline h-3.5 w-3.5 text-gold-deep" />
                  Need a pickup or a sightseeing taxi? You&apos;ll be asked on the next screen —
                  fares are always paid directly to the driver, never online.
                </p>
                <button
                  type="submit" disabled={!canNext2}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto sm:px-10"
                >
                  Continue to payment <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </section>
          )}

          {/* ── Step 3: UPI payment with manual verification ── */}
          {step === 3 && (
            <section className="rounded-2xl border border-border bg-card p-5 sm:p-7">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-bark">Payment</h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-gold-soft px-3 py-1 text-xs font-semibold text-gold-deep">
                  <BadgeCheck className="h-3 w-3" /> UPI · verified by Reception
                </span>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Pay <span className="font-mono font-semibold text-bark">{UPI.id}</span> from any
                UPI app — scan the QR or tap to pay, then enter your transaction reference below.
              </p>

              {/* ── Payment plan: full or 25% advance ── */}
              <div className="mt-5">
                <p className="text-sm font-semibold text-bark">How would you like to pay?</p>
                <div className="mt-2.5 grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setPayPlan("FULL")}
                    aria-pressed={payPlan === "FULL"}
                    className={cn(
                      "rounded-xl border-2 p-4 text-left transition",
                      payPlan === "FULL"
                        ? "border-ember bg-ember-soft/60 shadow-sm"
                        : "border-border bg-card hover:border-gold/60"
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-bark">Pay in full</span>
                      <span className={cn(
                        "h-4 w-4 rounded-full border-2",
                        payPlan === "FULL" ? "border-ember bg-ember" : "border-border"
                      )} />
                    </span>
                    <span className="mt-1 block font-display text-lg font-semibold text-ember">
                      {quote ? formatINR(quote.totalAmount) : "—"}
                      <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">pay now via UPI</span>
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">Nothing to settle at check-in</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPayPlan("ADVANCE")}
                    aria-pressed={payPlan === "ADVANCE"}
                    className={cn(
                      "rounded-xl border-2 p-4 text-left transition",
                      payPlan === "ADVANCE"
                        ? "border-ember bg-ember-soft/60 shadow-sm"
                        : "border-border bg-card hover:border-gold/60"
                    )}
                  >
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-bark">
                        25% advance
                        <span className="ml-1.5 rounded-full bg-gold/20 px-1.5 py-0.5 align-middle text-[10px] font-bold uppercase text-gold-deep">popular</span>
                      </span>
                      <span className={cn(
                        "h-4 w-4 rounded-full border-2",
                        payPlan === "ADVANCE" ? "border-ember bg-ember" : "border-border"
                      )} />
                    </span>
                    <span className="mt-1 block font-display text-lg font-semibold text-ember">
                      {quote ? formatINR(quote.advanceAmount) : "—"}
                      <span className="ml-1 font-sans text-xs font-normal text-muted-foreground">pay now via UPI</span>
                    </span>
                    <span className="mt-1 block text-xs text-muted-foreground">
                      Balance {quote ? formatINR(quote.dueAtStay) : "—"} payable at check-in
                    </span>
                  </button>
                </div>
              </div>

              {/* ── UPI pay panel: QR + tap to pay ── */}
              <div className="mt-6 rounded-2xl border border-gold/40 bg-gradient-to-br from-gold-soft/40 via-transparent to-transparent p-5">
                <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
                  <div className="flex flex-col items-center">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="UPI QR code — scan to pay"
                        className="h-44 w-44 rounded-xl border-4 border-card bg-white shadow-sm"
                      />
                    ) : (
                      <div className="flex h-44 w-44 items-center justify-center rounded-xl border border-border bg-sand">
                        <QrCode className="h-8 w-8 text-muted-foreground" />
                      </div>
                    )}
                    <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                      <QrCode className="h-3 w-3" /> Scan with GPay · PhonePe · Paytm · BHIM
                    </p>
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Amount to pay</p>
                    <p className="font-display text-3xl font-bold text-bark">
                      {quote ? formatINR(payAmount) : "—"}
                    </p>
                    <div className="mt-2.5 inline-flex items-center gap-2 rounded-lg bg-card px-3 py-1.5 shadow-sm">
                      <span className="font-mono text-sm font-semibold text-bark">{UPI.id}</span>
                      <button
                        type="button"
                        onClick={copyUpiId}
                        aria-label="Copy UPI ID"
                        title="Copy UPI ID"
                        className="text-muted-foreground transition hover:text-ember"
                      >
                        {copiedUpi ? <CheckCircle2 className="h-4 w-4 text-pine" /> : <Copy className="h-4 w-4" />}
                      </button>
                    </div>
                    <div>
                      <a
                        href={quote ? upiLink(payAmount, upiNote) : undefined}
                        onClick={openUpiApp}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember px-6 py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark active:scale-[0.99] sm:w-auto"
                      >
                        <Smartphone className="h-5 w-5" />
                        Tap to pay {quote ? formatINR(payAmount) : ""}
                      </a>
                      {upiFallback && (
                        <div className="mt-3 rounded-xl border border-gold/40 bg-gold-soft/40 p-3 text-left">
                          <p className="text-xs font-semibold text-bark">No UPI app opened?</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                            Some in-app browsers (WhatsApp, Instagram, Facebook) block app
                            switching — open this page in Chrome or Safari, or copy the UPI ID
                            above and pay manually from your UPI app, then enter the UTR below.
                          </p>
                        </div>
                      )}
                    </div>
                    <p className="mt-2 text-xs text-muted-foreground">
                      Opens your UPI app with the amount ready — on your phone.
                    </p>
                  </div>
                </div>
              </div>

              {/* ── UTR — manual verification by Reception ── */}
              <form
                className="mt-5 space-y-4"
                onSubmit={(e) => { e.preventDefault(); if (utrValid) placeBooking(); }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="upi-ref">UPI transaction ID (UTR) *</Label>
                  <Input
                    id="upi-ref"
                    required
                    value={upiRef}
                    onChange={(e) => setUpiRef(e.target.value)}
                    placeholder="e.g. 408952734501"
                    className="font-mono"
                    autoComplete="off"
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    After paying, open the payment in your UPI app and copy the reference / UTR
                    number (usually 12 digits). Reception checks it against our bank statement —
                    your booking is confirmed straight away.
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={placing || !quote || !utrValid}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-pine py-4 text-base font-semibold text-cream shadow transition hover:bg-pine/90 active:scale-[0.99] disabled:opacity-60"
                >
                  {placing ? (
                    <>
                      <Loader2 className="h-5 w-5 animate-spin" /> Confirming your stay…
                    </>
                  ) : (
                    <>
                      <BadgeCheck className="h-5 w-5" /> I&apos;ve paid{" "}
                      {quote ? formatINR(payAmount) : ""} — confirm my booking
                    </>
                  )}
                </button>
                <p className="text-center text-xs text-muted-foreground">
                  Free cancellation until 24 hours before check-in ·{" "}
                  {payPlan === "ADVANCE" && quote
                    ? `balance ${formatINR(quote.dueAtStay)} due at check-in`
                    : "nothing more to pay at check-in"}
                </p>
                <p className="text-center text-[11px] text-muted-foreground">
                  GSTIN {COTTAGE.gstin} · payment verified manually by Reception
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
                  Your dates are blocked — Murugan has the kettle on while Reception verifies
                  your UPI payment.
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
                    <li>
                      <strong className="text-bark">Stay:</strong>{" "}
                      {confirmation.mode === "ROOM"
                        ? confirmation.roomType ?? "Private bedroom"
                        : "Entire villa (all 5 bedrooms)"}
                    </li>
                    <li><strong className="text-bark">Check-in:</strong> {formatDateShort(confirmation.checkIn)}, {COTTAGE.checkInWindow}</li>
                    <li><strong className="text-bark">Check-out:</strong> {formatDateShort(confirmation.checkOut)}, by {COTTAGE.checkOutTime}</li>
                    <li><strong className="text-bark">Guests:</strong> {confirmation.guests}</li>
                    <li><strong className="text-bark">Total:</strong> {formatINR(confirmation.totalAmount)}</li>
                    <li>
                      <strong className="text-bark">Paid now:</strong> {formatINR(confirmation.amountPaid)}{" "}
                      <span className="text-xs text-muted-foreground">({confirmation.paymentPlan === "ADVANCE" ? "25% advance" : "full payment"})</span>
                    </li>
                    {confirmation.upiRef && (
                      <li>
                        <strong className="text-bark">UPI reference:</strong>{" "}
                        <span className="font-mono text-xs font-semibold">{confirmation.upiRef}</span>
                      </li>
                    )}
                    <li>
                      <strong className="text-bark">Payment check:</strong>{" "}
                      <span
                        className={cn(
                          "ml-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          confirmation.paymentStatus === "VERIFIED"
                            ? "bg-pine-soft text-pine"
                            : "bg-gold-soft text-gold-deep"
                        )}
                      >
                        {confirmation.paymentStatus === "VERIFIED" ? (
                          <>
                            <BadgeCheck className="h-3 w-3" /> Verified
                          </>
                        ) : (
                          <>
                            <Hourglass className="h-3 w-3" /> Verification pending
                          </>
                        )}
                      </span>
                      {confirmation.paymentStatus !== "VERIFIED" && (
                        <span className="block text-xs text-muted-foreground">
                          We&apos;ll match your UTR against our bank statement and receipt you on
                          WhatsApp shortly.
                        </span>
                      )}
                    </li>
                    <li>
                      <strong className="text-bark">GSTIN:</strong>{" "}
                      <span className="font-mono text-xs">{COTTAGE.gstin}</span>
                    </li>
                    {confirmation.amountDue > 0 && (
                      <li>
                        <strong className="text-bark">Due at check-in:</strong>{" "}
                        <span className="font-semibold text-gold-deep">{formatINR(confirmation.amountDue)}</span>
                      </li>
                    )}
                    {confirmation.specialRequests?.includes("Taxi requested:") && (
                      <li>
                        <strong className="text-bark">Taxi:</strong>{" "}
                        {confirmation.specialRequests?.split("Taxi requested: ")[1]}
                        <span className="block text-xs text-muted-foreground">
                          Paid to the driver · fare confirmed on WhatsApp
                        </span>
                      </li>
                    )}
                  </ul>
                </div>
                <div className="rounded-xl bg-sand/60 p-5">
                  <h3 className="text-sm font-semibold text-bark">What happens next</h3>
                  <ol className="mt-2.5 list-decimal space-y-1.5 pl-4 text-sm text-cocoa">
                    <li>We verify your UPI payment &amp; email the receipt</li>
                    <li>Reception WhatsApps you within an hour</li>
                    {confirmation.amountDue > 0 && (
                      <li>Pay the balance of {formatINR(confirmation.amountDue)} at check-in (cash / card / UPI)</li>
                    )}
                    <li>
                      {confirmation.mode === "ROOM"
                        ? "Breakfast menu arranged on arrival — it's on the house"
                        : "Breakfast, bonfire & driver room arranged before arrival"}
                    </li>
                    {confirmation.specialRequests?.includes("Taxi requested:") && (
                      <li>Taxi fare confirmed on WhatsApp — pay the driver directly (cash / UPI)</li>
                    )}
                    <li>Free cancellation until 24 hours before check-in</li>
                  </ol>
                </div>
                <div className="sm:col-span-2 flex flex-wrap gap-3">
                  <a
                    href={whatsappLink(
                      `Hi VC Cottages! I just booked the ${confirmation.mode === "ROOM" ? "private bedroom" : "entire villa"} — confirmation ${confirmation.confirmationCode} (${formatDateShort(confirmation.checkIn)} → ${formatDateShort(confirmation.checkOut)}, ${confirmation.guests} guests). See you soon!`
                    )}
                    target="_blank" rel="noreferrer"
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-6 py-3.5 text-base font-semibold text-white shadow transition hover:brightness-105"
                  >
                    <MessageCircle className="h-5 w-5" /> Message Reception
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
                  {mode === "room" ? "Private bedroom" : "Entire villa"}
                </span>
                <span className="font-medium text-bark">{draft.guests} guest{draft.guests > 1 ? "s" : ""}</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-cocoa">
                  {draft.checkIn ? formatDateShort(draft.checkIn) : "—"}
                  {" → "}
                  {draft.checkOut ? formatDateShort(draft.checkOut) : "—"}
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
                <span>Check-in {COTTAGE.checkInWindow}</span>
                <span>Check-out {COTTAGE.checkOutTime}</span>
              </div>
            </div>

            {quote ? (
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-cocoa">
                  <span>
                    {formatINR(quote.nightRate)} × {quote.nights} night{quote.nights > 1 ? "s" : ""}
                    <span className="block text-xs text-muted-foreground">
                      {mode === "room"
                        ? roomTypeById(draft.roomTypeId).label
                        : "all 5 bedrooms · breakfast, bonfire & driver room included"}
                    </span>
                  </span>
                  <span>{formatINR(quote.baseAmount)}</span>
                </div>
                {quote.extraGuestFee > 0 && (
                  <div className="flex justify-between text-cocoa">
                    <span>
                      {mode === "room"
                        ? `Extra bed (${quote.extraGuests} × ${quote.nights}n)`
                        : `Extra guests beyond ${PRICING.villaIncludedGuests} (${quote.extraGuests} × ${quote.nights}n)`}
                    </span>
                    <span>{formatINR(quote.extraGuestFee)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-border pt-3 text-base font-bold text-bark">
                  <span>Total</span>
                  <span>{formatINR(quote.totalAmount)}</span>
                </div>
                {step >= 3 ? (
                  <>
                    <div className="flex justify-between font-semibold text-cocoa">
                      <span>Pay via UPI now</span>
                      <span>{formatINR(payPlan === "ADVANCE" ? quote.advanceAmount : quote.totalAmount)}</span>
                    </div>
                    {payPlan === "ADVANCE" && (
                      <div className="flex justify-between text-cocoa">
                        <span>Due at check-in</span>
                        <span>{formatINR(quote.dueAtStay)}</span>
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    At the payment step you scan our UPI QR (or tap to pay) for the full amount or the 25% advance — balance at check-in.
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Complimentary breakfast included. All prices final — no extra taxes.
                </p>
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

      {/* ── Taxi & transfers popup — opened by "Continue to payment" on Step 2 ──
          Portalled to <body> so position:fixed isn't trapped by the anim-fade-up
          transform on this view's root (a transformed ancestor would otherwise
          become the containing block and push the dialog off-viewport). */}
      {taxiPopup !== "closed" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-[#142a1d]/60 p-3 backdrop-blur-sm sm:items-center sm:p-6"
            onClick={() => setTaxiPopup("closed")}
            role="presentation"
          >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Taxi and transfers"
            className="relative max-h-[88vh] w-full max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-2xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setTaxiPopup("closed")}
              aria-label="Close"
              className="absolute right-3.5 top-3.5 rounded-full p-1.5 text-muted-foreground transition hover:bg-sand hover:text-bark"
            >
              <X className="h-5 w-5" />
            </button>

            {taxiPopup === "ask" ? (
              <div className="text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gold-soft text-gold-deep">
                  <Car className="h-6 w-6" />
                </span>
                <h3 className="mt-3 font-display text-xl font-semibold text-bark">
                  Need a taxi or transfer?
                </h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
                  Reception arranges station &amp; bus-stand pickups, Coimbatore airport
                  transfers, sightseeing trips and full-day taxis — fares are paid directly to
                  the driver, never online.
                </p>
                <div className="mt-5 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setTaxiPopup("choose")}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark"
                  >
                    <Car className="h-4 w-4" /> Yes — show taxi options
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTaxis([]);
                      setTaxiPopup("closed");
                      setStep(3);
                    }}
                    className="inline-flex w-full items-center justify-center rounded-xl border border-border py-3 text-base font-semibold text-bark transition hover:bg-sand"
                  >
                    No thanks — take me to payment
                  </button>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">
                  You can also arrange taxis later on WhatsApp — nothing is charged online.
                </p>
              </div>
            ) : (
              <div>
                <h3 className="font-display text-xl font-semibold text-bark">
                  Pick your taxi &amp; transfers
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Tick what you need — Reception confirms each fare on WhatsApp before the trip.
                </p>
                <div className="mt-4 space-y-2">
                  {TAXI_SERVICES.map((t) => {
                    const checked = taxis.includes(t.id);
                    return (
                      <label
                        key={t.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition",
                          checked ? "border-ember bg-ember-soft/40" : "border-border bg-card hover:border-gold/50"
                        )}
                      >
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            setTaxis((prev) =>
                              v ? [...prev, t.id] : prev.filter((x) => x !== t.id)
                            )
                          }
                          className="mt-0.5"
                          aria-label={t.label}
                        />
                        <span>
                          <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-bark">
                            {t.label}
                            <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-semibold text-gold-deep">
                              {t.rate}
                            </span>
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">{t.detail}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Fares are paid directly to the driver (cash / UPI) at the property — never
                  added to your online payment.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTaxiPopup("closed");
                    setStep(3);
                  }}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark"
                >
                  Continue to payment <ArrowRight className="h-4 w-4" />
                  {taxis.length > 0 && (
                    <span className="text-sm font-normal opacity-90">· {taxis.length} selected</span>
                  )}
                </button>
              </div>
            )}
          </div>
          </div>,
          document.body
        )}
    </div>
  );
}
