"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { COTTAGE, whatsappLink, FAQS } from "@/lib/cottage";
import { useStore } from "@/lib/store";
import GoogleIcon from "../GoogleIcon";
import EPassNotice from "../EPassNotice";
import { triggerGoogleSignIn } from "@/lib/googleAuthHelper";
import {
  MessageCircle, Phone, Mail, MapPin, Clock, ChevronDown, Send, Heart, ArrowRight,
} from "lucide-react";
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function AboutView() {
  const setView = useStore((s) => s.setView);
  const { toast } = useToast();
  const { data: session } = useSession();
  const [form, setForm] = useState({ name: "", email: "", phone: "", message: "" });
  const [sending, setSending] = useState(false);

  // Auto-fill inquiry form from Google session
  useEffect(() => {
    if (session?.user) {
      setForm((prev) => ({
        ...prev,
        name: prev.name.trim() ? prev.name : session.user?.name || "",
        email: prev.email.trim() ? prev.email : session.user?.email || "",
      }));
    }
  }, [session]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Please check your details and try again.");
      }
      toast({
        title: "Message sent!",
        description: "We typically reply on WhatsApp within an hour.",
      });
      setForm({ name: "", email: "", phone: "", message: "" });
    } catch (err: any) {
      toast({
        title: "Couldn't send message",
        description: err.message || "Please try again or reach us directly on WhatsApp.",
        variant: "destructive",
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="anim-fade-up mx-auto max-w-6xl px-3 sm:px-6 py-8 sm:py-12 w-full max-w-full min-w-0 overflow-x-hidden">
      {/* Host story */}
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ember">Reception &amp; contact</p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-bark sm:text-4xl">
            See you at the gate
          </h1>
          <p className="mt-5 leading-relaxed text-cocoa">{COTTAGE.host.bio}</p>
          <p className="mt-4 leading-relaxed text-cocoa">
            We opened VC Cottages because weekends in the hills had started to feel like
            production runs — crowded viewpoints, buffet queues, hourly check-ins. Ours is
            the opposite: one villa, one guest family at a time, and everything arranged
            before you arrive. When you book direct with us, there&apos;s no platform between
            you and Reception — you get our best rate, our full attention, and a phone number
            that actually answers.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <span className="rounded-full bg-sand px-4 py-1.5 text-sm font-medium text-bark">
              {COTTAGE.host.joined}
            </span>
            <span className="rounded-full bg-sand px-4 py-1.5 text-sm font-medium text-bark">
              250+ weekends hosted
            </span>
            <span className="rounded-full bg-sand px-4 py-1.5 text-sm font-medium text-bark">
              Verified Nilgiris Retreat
            </span>
          </div>
          <figure className="mt-8 max-w-md overflow-hidden rounded-2xl border border-border bg-cream shadow-lg">
            <img
              src="/card.jpeg"
              alt="Official card of VC Cottages — A Homely Stay, Peaceful Vibes, Relaxed Moments"
              className="w-full"
            />
            <figcaption className="border-t border-border bg-sand/60 px-4 py-2.5 text-xs leading-relaxed text-cocoa">
              Our official card — the same one we hand you at the gate. Reception numbers:
              {` ${COTTAGE.phones.join(" · ")}`}
            </figcaption>
          </figure>
        </div>
        <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card p-6 text-card-foreground shadow-xl transition-all sm:p-8 isolate">
          {/* Ambient subtle glow */}
          <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-gold/10 blur-3xl" />

          {/* Header */}
          <div className="relative flex items-center gap-4">
            <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-gold/40 bg-gold/15 p-2 shadow-xs">
              <img
                src="/images/logo/vc-logo.svg"
                alt="VC Cottages crest"
                className="h-full w-auto object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-display text-xl font-bold tracking-tight text-bark">
                  VC Cottages Reception
                </h3>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Online
                </span>
              </div>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-gold-deep dark:text-gold shrink-0" />
                <span>Responds {COTTAGE.responseTime} · Direct Host Desk</span>
              </p>
            </div>
          </div>

          {/* Contact options */}
          <ul className="relative mt-7 space-y-3 text-sm">
            {/* WhatsApp */}
            <li>
              <a
                href={whatsappLink("Hi! I found you on the VC Cottages website and have a question.")}
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-3.5 transition-all hover:border-emerald-500/50 hover:bg-emerald-500/[0.12] hover:shadow-xs sm:p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/15 text-[#25D366] transition group-hover:scale-105">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-bark">WhatsApp</span>
                      <span className="rounded-full bg-[#25D366]/15 px-2 py-0.5 text-[10px] font-bold text-[#25D366]">
                        Fastest
                      </span>
                    </div>
                    <span className="block truncate text-xs text-muted-foreground mt-0.5">
                      {COTTAGE.phone}
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-bark" />
              </a>
            </li>

            {/* Direct Phone Call (All 3 Reception Numbers) */}
            <li className="rounded-2xl border border-border/80 bg-secondary/40 p-3.5 transition-all hover:border-gold/50 hover:bg-secondary/70 hover:shadow-xs sm:p-4 space-y-3">
              <a
                href={`tel:${COTTAGE.phone.replace(/\s/g, "")}`}
                className="group flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold-deep dark:text-gold transition group-hover:scale-105">
                    <Phone className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="block text-sm font-semibold text-bark">Call Us</span>
                      <span className="rounded-full bg-gold/15 px-2 py-0.5 text-[10px] font-bold text-gold-deep dark:text-gold">
                        Main Line
                      </span>
                    </div>
                    <span className="block truncate text-xs text-muted-foreground mt-0.5">
                      8 AM – 10 PM IST · {COTTAGE.phone}
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-bark" />
              </a>

              <div className="flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-2.5">
                {COTTAGE.phones.map((num, idx) => (
                  <a
                    key={num}
                    href={`tel:${num.replace(/\s/g, "")}`}
                    className="inline-flex items-center gap-1 rounded-lg border border-border/80 bg-background/70 px-2.5 py-1 text-xs font-medium text-bark transition hover:border-gold/60 hover:bg-background"
                  >
                    <Phone className="h-3 w-3 text-gold-deep dark:text-gold" />
                    <span>{num}</span>
                    {idx === 0 && (
                      <span className="text-[10px] text-muted-foreground">(Main)</span>
                    )}
                  </a>
                ))}
              </div>
            </li>

            {/* Official Email */}
            <li>
              <a
                href={`mailto:${COTTAGE.email}`}
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-secondary/40 p-3.5 transition-all hover:border-gold/50 hover:bg-secondary/70 hover:shadow-xs sm:p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary transition group-hover:scale-105">
                    <Mail className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-bark">Email</span>
                    <span className="block truncate text-xs text-muted-foreground mt-0.5">
                      {COTTAGE.email}
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-bark" />
              </a>
            </li>

            {/* Location / Google Maps */}
            <li>
              <a
                href="https://www.google.com/maps/search/?api=1&query=11.342329,76.761467"
                target="_blank"
                rel="noreferrer"
                className="group flex items-center justify-between gap-3 rounded-2xl border border-border/80 bg-secondary/40 p-3.5 transition-all hover:border-gold/50 hover:bg-secondary/70 hover:shadow-xs sm:p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 transition group-hover:scale-105">
                    <MapPin className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <span className="block text-sm font-semibold text-bark">Find Us</span>
                    <span className="block text-xs text-muted-foreground leading-relaxed mt-0.5">
                      {COTTAGE.address}
                    </span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-bark" />
              </a>
            </li>
          </ul>
        </div>
      </section>

      {/* Inquiry form + map */}
      <section className="mt-16 grid gap-10 lg:grid-cols-2">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-bark">Send an inquiry</h2>
            {session?.user ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-sand px-2.5 py-1 text-xs font-medium text-cocoa">
                <GoogleIcon className="h-3 w-3" />
                Signed in as {session.user.name}
              </span>
            ) : (
              <button
                type="button"
                onClick={() => triggerGoogleSignIn(toast)}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-bark hover:underline"
              >
                <GoogleIcon className="h-3 w-3" />
                Auto-fill with Google (optional)
              </button>
            )}
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Dates not working? Group bigger than 15 adults? Long-stay rates? Write to us — we read
            everything personally.
          </p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="inq-name">Name *</Label>
                <Input
                  id="inq-name" required value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Your full name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="inq-phone">Phone / WhatsApp</Label>
                <Input
                  id="inq-phone" value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 98XXX XXXXX"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inq-email">Email *</Label>
              <Input
                id="inq-email" type="email" required value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="inq-msg">Message *</Label>
              <Textarea
                id="inq-msg" required rows={5} value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Hi! We're 5 adults looking at the first weekend of December…"
              />
            </div>
            <button
              type="submit" disabled={sending}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ember py-3.5 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:opacity-60 sm:w-auto sm:px-8"
            >
              <Send className="h-4 w-4" />
              {sending ? "Sending…" : "Send inquiry"}
            </button>
          </form>
        </div>
        <div className="flex flex-col">
          <h2 className="font-display text-2xl font-semibold text-bark">Getting here</h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {COTTAGE.address}. Coimbatore airport pickup on request · Coonoor station pickup
            free. The NMR toy train from Mettupalayam takes ≈ 3.5 hrs — book ahead. Drive
            time: Bengaluru ≈ 7 hrs, Coimbatore ≈ 2.5 hrs, Ooty town ≈ 30 min.
          </p>
          <div className="mt-5 flex-1 overflow-hidden rounded-2xl border border-border">
            <iframe
              title="Map — VC Cottages, Coonoor"
              src={COTTAGE.mapEmbed}
              className="h-full min-h-72 w-full"
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* Nilgiris E-Pass Advisory */}
      <EPassNotice id="epass" variant="card" className="mt-10" />

      {/* FAQ */}
      <section className="mt-16">
        <h2 className="font-display text-2xl font-semibold text-bark sm:text-3xl">
          Frequently asked questions
        </h2>
        <Accordion type="single" collapsible className="mt-6">
          {FAQS.map((f, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="border-border">
              <AccordionTrigger className="text-left text-base font-medium text-bark hover:no-underline">
                {f.q}
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-cocoa">
                {f.a}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* Bottom CTA */}
      <section className="relative overflow-hidden mt-16 rounded-3xl bg-gradient-to-br from-[#122e1e] via-[#0d2317] to-[#07150d] p-8 text-center text-white border border-gold/30 shadow-2xl sm:p-12">
        <div className="pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-gold/15 blur-3xl" />
        <h2 className="relative font-display text-2xl font-bold sm:text-3xl text-white">
          The kettle&apos;s already on
        </h2>
        <p className="relative mx-auto mt-2 max-w-lg text-sm text-white/85">
          Weekends fill up 4–6 weeks ahead. Lock your dates now — best direct booking rates,
          pay via UPI with full or 25% advance.
        </p>
        <button
          onClick={() => setView("booking")}
          className="relative mt-6 inline-flex items-center gap-2 rounded-full bg-[#f3c64f] hover:bg-[#d8a834] px-8 py-3.5 text-base font-bold text-[#142a1d] shadow-lg transition active:scale-[0.98]"
        >
          <Heart className="h-4 w-4 fill-[#b54728] text-[#b54728]" /> Book your weekend
        </button>
        <p className="relative mt-4 text-xs text-white/60">
          <ChevronDown className="mr-1 inline h-3 w-3" /> Scroll of honour: 250+ happy weekends hosted across Coonoor
        </p>
      </section>
    </div>
  );
}
