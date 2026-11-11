"use client";

import { useEffect, useMemo, useState } from "react";
import { CONFIG_SECTIONS, type ConfigItem } from "@/lib/configDoc";
import { useStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2, ClipboardList, Loader2, RotateCcw, Save, Settings2,
  ShieldCheck, PenLine, ListChecks, Sparkles, ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

type SavedRequest = {
  id: string;
  itemKey: string;
  section: string;
  label: string;
  currentValue: string;
  requestedValue: string;
  clientName: string;
  clientContact: string;
  status: string;
  createdAt: string;
};

export default function ConfigView() {
  const { setView } = useStore();
  const { toast } = useToast();
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [clientName, setClientName] = useState("");
  const [clientContact, setClientContact] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedInfo, setSavedInfo] = useState<{ saved: number; when: string } | null>(null);
  const [previous, setPrevious] = useState<SavedRequest[]>([]);
  const [loading, setLoading] = useState(true);
  // mobile save bar: null = auto (collapsed when the owner's details are already known)
  const [barExpanded, setBarExpanded] = useState<boolean | null>(null);

  // load previously saved responses → prefill the form so the owner can continue
  useEffect(() => {
    let live = true;
    const passcode = typeof window !== "undefined" ? sessionStorage.getItem("orm-admin-passcode") : "";
    const headers: HeadersInit = passcode ? { "x-host-passcode": passcode } : {};
    fetch("/api/config-requests", { headers })
      .then((r) => (r.ok ? r.json() : { requests: [] }))
      .then((d) => {
        if (!live) return;
        const reqs: SavedRequest[] = d.requests ?? [];
        setPrevious(reqs);
        if (reqs.length > 0) {
          // latest value per item wins
          const latest: Record<string, string> = {};
          const names: string[] = [];
          const contacts: string[] = [];
          for (const r of reqs) {
            if (!latest[r.itemKey]) latest[r.itemKey] = r.requestedValue;
            if (r.clientName) names.push(r.clientName);
            if (r.clientContact) contacts.push(r.clientContact);
          }
          setAnswers(latest);
          if (names.length) setClientName(names[0]);
          if (contacts.length) setClientContact(contacts[0]);
        }
      })
      .catch(() => {})
      .finally(() => live && setLoading(false));
  }, []);

  // only count answers that differ from the current value
  const changedKeys = useMemo(() => {
    const keys: string[] = [];
    for (const section of CONFIG_SECTIONS) {
      for (const item of section.items) {
        const v = (answers[item.key] ?? "").trim();
        if (v && v !== item.current) keys.push(item.key);
      }
    }
    return keys;
  }, [answers]);

  const previousLatest = useMemo(() => {
    const map: Record<string, SavedRequest> = {};
    for (const r of previous) if (!map[r.itemKey]) map[r.itemKey] = r;
    return map;
  }, [previous]);

  function setAnswer(key: string, value: string) {
    setAnswers((a) => ({ ...a, [key]: value }));
  }

  async function save() {
    // name & contact are required — on mobile the compact bar expands so they're visible
    if (clientName.trim().length < 2 || clientContact.trim().length < 5) {
      setBarExpanded(true);
      toast({
        title: "Almost there",
        description: "Add your name and phone / WhatsApp / email, then save again.",
      });
      return;
    }
    const items = changedKeys.map((key) => {
      for (const section of CONFIG_SECTIONS) {
        const item = section.items.find((i) => i.key === key);
        if (item) {
          return {
            itemKey: key,
            section: section.title,
            label: item.label,
            currentValue: item.current,
            requestedValue: answers[key].trim(),
          };
        }
      }
      return null;
    }).filter(Boolean);

    if (items.length === 0) {
      toast({
        title: "Nothing to save yet",
        description: "Type a new value or pick an option under any setting first.",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/config-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientName, clientContact, items }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Couldn't save", description: data.error, variant: "destructive" });
        return;
      }
      setSavedInfo({ saved: data.saved, when: new Date().toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) });
      toast({
        title: `Saved — ${data.saved} change${data.saved > 1 ? "s" : ""} sent`,
        description: "Our team will confirm each change with you before it goes live.",
      });
      // refresh previous list
      const r2 = await fetch("/api/config-requests").then((r) => r.json());
      setPrevious(r2.requests ?? []);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast({ title: "Network error", description: "Please check your connection and try again.", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="anim-fade-up mx-auto max-w-4xl px-4 py-12 sm:px-6">
      {/* ── Navigation Back to Dashboard ── */}
      <div className="mb-6">
        <button
          type="button"
          onClick={() => {
            if (typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
              setView("admin");
            } else {
              if (typeof window !== "undefined") {
                window.location.href = "/admin";
              } else {
                setView("admin");
              }
            }
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-xs font-semibold text-cocoa transition hover:bg-sand hover:text-bark active:scale-95 shadow-2xs"
        >
          <ArrowLeft className="h-4 w-4" /> Return to Host Dashboard
        </button>
      </div>

      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-bark text-cream">
          <Settings2 className="h-6 w-6" />
        </span>
        <div>
          <h1 className="font-display text-3xl font-semibold text-bark sm:text-4xl">
            Website Configuration
          </h1>
          <p className="text-sm text-muted-foreground">VC Cottages · owner&apos;s control sheet</p>
        </div>
      </div>

      <p className="mt-5 max-w-2xl text-sm leading-relaxed text-cocoa">
        Every setting the website currently uses is listed below — nothing about coding, just what
        the site shows and does. Tick through each section: if you are happy, leave it as is. If you
        want something different, <strong className="text-bark">write the new value or pick an option</strong>,
        fill your name at the bottom and press <strong className="text-bark">Save my responses</strong>.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        {[
          { icon: <ClipboardList className="h-4 w-4 text-ember" />, t: "1 · Check", d: "Compare each CURRENT value with what you want." },
          { icon: <PenLine className="h-4 w-4 text-ember" />, t: "2 · Change or select", d: "Type a new value or choose one of the options." },
          { icon: <Save className="h-4 w-4 text-ember" />, t: "3 · Save", d: "Your responses are stored — we confirm & make it live." },
        ].map((s) => (
          <div key={s.t} className="rounded-xl bg-sand/60 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-bark">{s.icon} {s.t}</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{s.d}</p>
          </div>
        ))}
      </div>

      {previous.length > 0 && !savedInfo && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-pine/30 bg-pine-soft/60 px-4 py-3 text-sm text-pine">
          <ListChecks className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            You saved <strong>{previous.length} response{previous.length > 1 ? "s" : ""}</strong> before —
            your earlier answers are filled in below. Edit anything and save again; we always work
            from your latest version.
          </p>
        </div>
      )}

      {savedInfo && (
        <div className="mt-6 rounded-2xl border border-pine/40 bg-pine-soft/70 p-5">
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-pine">
            <CheckCircle2 className="h-5 w-5" /> Responses saved — thank you!
          </h2>
          <p className="mt-1.5 text-sm text-pine">
            {savedInfo.saved} change{savedInfo.saved > 1 ? "s" : ""} stored on {savedInfo.when}. Reception
            will WhatsApp you to confirm each one before it goes live.
          </p>
          <button
            onClick={() => setSavedInfo(null)}
            className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-pine/40 px-4 py-1.5 text-xs font-semibold text-pine transition hover:bg-card"
          >
            <RotateCcw className="h-3 w-3" /> Continue reviewing the sheet
          </button>
        </div>
      )}

      {/* ── Sections ── */}
      {loading ? (
        <div className="flex h-40 items-center justify-center text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading your saved responses…
        </div>
      ) : (
        <div className="mt-8 space-y-8">
          {CONFIG_SECTIONS.map((section, si) => (
            <section key={section.id} className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="border-b border-border bg-sand/50 px-5 py-4 sm:px-7">
                <h2 className="font-display text-xl font-semibold text-bark">
                  <span className="mr-2 text-sm font-bold text-ember">{String(si + 1).padStart(2, "0")}</span>
                  {section.title}
                </h2>
                {section.intro && <p className="mt-0.5 text-xs text-muted-foreground">{section.intro}</p>}
              </div>
              <div className="divide-y divide-border">
                {section.items.map((item) => (
                  <ConfigItemRow
                    key={item.key}
                    item={item}
                    value={answers[item.key] ?? ""}
                    previousValue={previousLatest[item.key]?.requestedValue}
                    previousWhen={previousLatest[item.key]?.createdAt}
                    previousStatus={previousLatest[item.key]?.status}
                    onChange={(v) => setAnswer(item.key, v)}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* ── Sticky save bar — compact & expandable on mobile, full form on desktop ── */}
      <div className="sticky bottom-3 z-30 mt-10 sm:bottom-4">
        <div className="rounded-2xl border border-border bg-card/95 p-3 shadow-lg shadow-bark/10 backdrop-blur sm:p-5">
          {(() => {
            const prefilled = clientName.trim().length > 1 && clientContact.trim().length > 4;
            const barOpen = barExpanded ?? !prefilled;
            const valid = clientName.trim().length >= 2 && clientContact.trim().length >= 5;
            return (
              <>
                {/* Mobile */}
                <div className="sm:hidden">
                  {barOpen ? (
                    <div className="space-y-2.5">
                      <Input
                        className="h-9 text-sm"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Your name *"
                        aria-label="Your name"
                      />
                      <Input
                        className="h-9 text-sm"
                        value={clientContact}
                        onChange={(e) => setClientContact(e.target.value)}
                        placeholder="Phone / WhatsApp / email *"
                        aria-label="Phone, WhatsApp or email"
                        inputMode="tel"
                      />
                      <div className="flex items-center gap-2">
                        {prefilled && (
                          <button
                            onClick={() => setBarExpanded(false)}
                            className="rounded-xl border border-border px-3 py-2.5 text-xs font-semibold text-cocoa transition hover:bg-sand"
                          >
                            Hide
                          </button>
                        )}
                        <button
                          onClick={save}
                          disabled={saving}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-ember px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                          Save my responses{changedKeys.length > 0 ? ` (${changedKeys.length})` : ""}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setBarExpanded(true)}
                        className="min-w-0 flex-1 rounded-xl bg-sand/70 px-3 py-2 text-left transition hover:bg-sand"
                      >
                        <span className="block truncate text-xs font-semibold text-bark">
                          {clientName.trim() || "Add your name & contact"}
                        </span>
                        <span className="block truncate text-[10px] text-muted-foreground">
                          {changedKeys.length > 0
                            ? `${changedKeys.length} marked for change · tap to review`
                            : "Tap to add your details"}
                        </span>
                      </button>
                      <button
                        onClick={save}
                        disabled={saving}
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-ember px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow transition hover:bg-ember-dark",
                          !valid && "opacity-70"
                        )}
                      >
                        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save
                      </button>
                    </div>
                  )}
                  <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">
                    {changedKeys.length === 0
                      ? "Nothing marked yet — the site keeps working exactly as it does now."
                      : `${changedKeys.length} setting${changedKeys.length > 1 ? "s" : ""} marked · nothing goes live until Reception confirms with you.`}
                  </p>
                </div>

                {/* Desktop */}
                <div className="hidden sm:block">
                  <div className="flex flex-wrap items-end gap-x-3 gap-y-2.5 sm:gap-4">
                    <div className="min-w-[180px] flex-1 space-y-1.5">
                      <Label htmlFor="cfg-name" className="text-sm">Your name *</Label>
                      <Input id="cfg-name" className="h-10" value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="e.g. Vikram" />
                    </div>
                    <div className="min-w-[180px] flex-1 space-y-1.5">
                      <Label htmlFor="cfg-contact" className="text-sm">Phone / WhatsApp or email *</Label>
                      <Input id="cfg-contact" className="h-10" value={clientContact} onChange={(e) => setClientContact(e.target.value)} placeholder="+91 98XXX XXXXX" />
                    </div>
                    <button
                      onClick={save}
                      disabled={saving || changedKeys.length === 0 || !valid}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-ember px-7 py-3 text-base font-semibold text-primary-foreground shadow transition hover:bg-ember-dark disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                      Save my responses{changedKeys.length > 0 ? ` (${changedKeys.length})` : ""}
                    </button>
                  </div>
                  <p className="mt-2.5 text-xs leading-snug text-muted-foreground">
                    {changedKeys.length === 0
                      ? "Nothing marked yet — the site keeps working exactly as it does now."
                      : `${changedKeys.length} setting${changedKeys.length > 1 ? "s" : ""} marked for change · nothing goes live until Reception confirms with you.`}
                  </p>
                </div>
              </>
            );
          })()}
        </div>
      </div>

      <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground">
        <ShieldCheck className="h-3.5 w-3.5 text-pine" />
        Only you and our team see this sheet · guest-facing pages are untouched until changes are confirmed.
      </p>
    </div>
  );
}

// ── One setting row ─────────────────────────────────────────────────────────

function ConfigItemRow({
  item,
  value,
  previousValue,
  previousWhen,
  previousStatus,
  onChange,
}: {
  item: ConfigItem;
  value: string;
  previousValue?: string;
  previousWhen?: string;
  previousStatus?: string;
  onChange: (v: string) => void;
}) {
  const [customToggled, setCustomToggled] = useState<boolean | null>(null);
  // a previously saved response that isn't one of the stock options → custom input open
  const prefilledCustom = item.type === "choice" && !!previousValue && !item.options?.includes(previousValue);
  const customOpen = customToggled ?? prefilledCustom;

  const answered = value.trim().length > 0 && value.trim() !== item.current;

  return (
    <div className={cn("px-5 py-5 sm:px-7", answered && "bg-ember-soft/30")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-semibold text-bark">
          {item.label}
          {item.tag && (
            <span
              className={cn(
                "ml-2 rounded-full px-2 py-0.5 align-middle text-[10px] font-bold uppercase tracking-wide",
                item.tag === "QUICK" ? "bg-pine-soft text-pine" : "bg-gold/20 text-gold-deep"
              )}
            >
              {item.tag === "QUICK" ? "quick change" : "needs building"}
            </span>
          )}
        </p>
        {answered && (
          <button
            onClick={() => { onChange(""); setCustomToggled(false); }}
            className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition hover:bg-sand"
            aria-label="Reset this setting"
          >
            <RotateCcw className="h-3 w-3" /> keep current
          </button>
        )}
      </div>

      {/* CURRENT value */}
      <div className="mt-2 rounded-lg bg-sand/70 px-3.5 py-2.5">
        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Current on the site</p>
        <p className="mt-0.5 text-sm leading-relaxed text-cocoa">{item.current}</p>
      </div>

      {item.note && <p className="mt-1.5 text-xs italic text-muted-foreground">{item.note}</p>}

      {/* CHANGE TO */}
      <div className="mt-3">
        <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-ember">Change to — write here or leave empty to keep</p>

        {item.type === "text" && (
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={item.placeholder ?? "Type the new value…"}
            aria-label={`Change ${item.label}`}
          />
        )}

        {item.type === "textarea" && (
          <Textarea
            rows={3}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={item.placeholder ?? "Type the new wording / values…"}
            aria-label={`Change ${item.label}`}
          />
        )}

        {item.type === "choice" && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {(item.options ?? []).map((opt) => {
                const selected = !customOpen && value === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => { setCustomToggled(false); onChange(opt); }}
                    aria-pressed={selected}
                    className={cn(
                      "rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                      selected
                        ? "border-ember bg-ember text-primary-foreground shadow-sm"
                        : "border-border bg-card text-cocoa hover:border-ember/50"
                    )}
                  >
                    {selected ? "✓ " : ""}{opt}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => { setCustomToggled(!customOpen); if (!customOpen) onChange(""); }}
                aria-pressed={customOpen}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 text-xs font-medium transition",
                  customOpen
                    ? "border-ember bg-ember text-primary-foreground shadow-sm"
                    : "border-border bg-card text-cocoa hover:border-ember/50"
                )}
              >
                <Sparkles className="h-3 w-3" /> My own version
              </button>
            </div>
            {customOpen && (
              <Input
                autoFocus
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder="Write exactly what you want…"
                aria-label={`Custom value for ${item.label}`}
              />
            )}
          </div>
        )}
      </div>

      {/* previously saved marker */}
      {previousValue && previousWhen && (
        <p className="mt-2 text-[11px] text-pine">
          ✓ Saved on {new Date(previousWhen).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
          {previousStatus === "DONE" ? " · done on the site" : previousStatus === "IN_PROGRESS" ? " · being done" : " · with our team"}
        </p>
      )}
    </div>
  );
}
