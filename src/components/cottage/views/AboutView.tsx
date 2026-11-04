"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { COTTAGE, whatsappLink, FAQS } from "@/lib/cottage";
import { useStore } from "@/lib/store";
import GoogleIcon from "../GoogleIcon";
import { triggerGoogleSignIn } from "@/lib/googleAuthHelper";
import {
  MessageCircle, Phone, Mail, MapPin, Clock, ChevronDown, Send, Heart,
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
    <div className="anim-fade-up mx-auto max-w-6xl px-4 py-12 sm:px-6">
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
              Superhost since 2022
            </span>
          </div>
          <figure className="mt-8 max-w-md overflow-hidden rounded-2xl border border-border bg-cream shadow-lg">
            <img
              src="/card.jpeg"
              alt="Official card of VC Cottages — A Homely Stay, Peaceful Vibes, Relaxed Moments"
              className="w-full"
            />
            <figcaption className="border-t border-border bg-sand/60 px-4 py-2.5 text-xs leading-relaxed text-cocoa">
              Our official card — the same one we hand you at the gate. Save both numbers:
              {` ${COTTAGE.phone}`} · {COTTAGE.altPhone}
            </figcaption>
          </figure>
        </div>
        <div className="rounded-3xl bg-bark p-8 text-cream sm:p-10">
          <div className="flex items-center gap-4">
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-gold font-display text-2xl font-bold text-bark">
              {COTTAGE.host.initials}
            </span>
            <div>
              <p className="font-display text-xl font-semibold">{COTTAGE.host.name}</p>
              <p className="text-sm text-cream/70">
                <Clock className="mr-1 inline h-3.5 w-3.5" /> Responds {COTTAGE.responseTime}
              </p>
            </div>
          </div>
          <ul className="mt-8 space-y-4 text-sm">
            <li>
              <a
                href={whatsappLink("Hi! I found you on the VC Cottages website and have a question.")}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-3 rounded-xl bg-cream/[0.08] p-4 transition hover:bg-cream/[0.15]"
              >
                <MessageCircle className="h-5 w-5 text-[#25D366]" />
                <span>
                  <span className="block font-semibold">WhatsApp — fastest</span>
                  <span className="text-cream/70">{COTTAGE.phone}</span>
                </span>
              </a>
            </li>
            <li>
              <a
                href={`tel:${COTTAGE.phone.replace(/\s/g, "")}`}
                className="flex items-center gap-3 rounded-xl bg-cream/[0.08] p-4 transition hover:bg-cream/[0.15]"
              >
                <Phone className="h-5 w-5 text-gold-soft" />
                <span>
                  <span className="block font-semibold">Call us</span>
                  <span className="text-cream/70">8 AM – 10 PM IST · {COTTAGE.altPhone}</span>
                </span>
              </a>
            </li>
            <li>
              <a
                href={`mailto:${COTTAGE.email}`}
                className="flex items-center gap-3 rounded-xl bg-cream/[0.08] p-4 transition hover:bg-cream/[0.15]"
              >
                <Mail className="h-5 w-5 text-gold-soft" />
                <span>
                  <span className="block font-semibold">Email</span>
                  <span className="block break-all text-cream/70">{COTTAGE.email}</span>
                </span>
              </a>
            </li>
            <li className="flex items-center gap-3 rounded-xl bg-cream/[0.08] p-4">
              <MapPin className="h-5 w-5 text-gold-soft" />
              <span>
                <span className="block font-semibold">Find us</span>
                <span className="text-cream/70">{COTTAGE.address}</span>
              </span>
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
            Dates not working? Group bigger than 15? Long-stay rates? Write to us — we read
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
      <section className="mt-16 rounded-3xl bg-pine p-8 text-center text-cream sm:p-12">
        <h2 className="font-display text-2xl font-semibold sm:text-3xl">
          The kettle&apos;s already on
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm text-cream/85">
          Weekends fill up 4–6 weeks ahead. Lock your dates now — best direct booking rates,
          pay via UPI with full or 25% advance.
        </p>
        <button
          onClick={() => setView("booking")}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-cream px-8 py-3.5 text-base font-semibold text-pine transition hover:bg-white active:scale-[0.98]"
        >
          <Heart className="h-4 w-4 fill-ember text-ember" /> Book your weekend
        </button>
        <p className="mt-4 text-xs text-cream/60">
          <ChevronDown className="mr-1 inline h-3 w-3" /> Scroll of honour: over 300 weekends hosted, zero bad ones
        </p>
      </section>
    </div>
  );
}
