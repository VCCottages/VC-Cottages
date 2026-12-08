"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Mail,
  Send,
  RotateCcw,
  Save,
  Eye,
  Copy,
  ExternalLink,
  Loader2,
  Code,
  FileText,
  BadgeCheck,
  BookOpen,
  CreditCard,
  Ban,
  Star,
  BellRing,
  Inbox,
  ArrowRight,
  AlertTriangle,
  Check,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { EmailTemplateData } from "@/lib/emailTemplates";
import type { EmailHealthStatus } from "@/types/admin";

function hostHeaders(): HeadersInit {
  return { "Content-Type": "application/json" };
}

const TEMPLATE_ICONS: Record<string, React.ReactNode> = {
  booking: <BookOpen className="h-4 w-4 text-ember" />,
  payment: <CreditCard className="h-4 w-4 text-emerald-500" />,
  cancellation: <Ban className="h-4 w-4 text-rose-500" />,
  checkout_review: <Star className="h-4 w-4 text-gold" />,
  host_alert_booking: <BellRing className="h-4 w-4 text-amber-500" />,
  host_alert_inquiry: <Inbox className="h-4 w-4 text-muted-foreground" />,
};

const VARIABLE_TAGS = [
  { tag: "{{guestName}}", desc: "Guest full name" },
  { tag: "{{confirmationCode}}", desc: "Booking code" },
  { tag: "{{stayType}}", desc: "Villa or Room label" },
  { tag: "{{checkIn}}", desc: "Check-in date" },
  { tag: "{{checkOut}}", desc: "Check-out date" },
  { tag: "{{nights}}", desc: "Number of nights" },
  { tag: "{{guests}}", desc: "Number of adults" },
  { tag: "{{totalAmount}}", desc: "Total price (₹)" },
  { tag: "{{amountPaid}}", desc: "Amount paid online (₹)" },
  { tag: "{{amountDue}}", desc: "Balance due at check-in (₹)" },
  { tag: "{{upiRef}}", desc: "UPI UTR reference" },
  { tag: "{{cancellationReason}}", desc: "Cancellation reason" },
  { tag: "{{message}}", desc: "Guest inquiry message" },
  { tag: "{{guestPhone}}", desc: "Guest phone" },
  { tag: "{{guestEmail}}", desc: "Guest email" },
  { tag: "{{cottagePhone}}", desc: "VC Cottages phone" },
];

export function EmailTemplateManager() {
  const { toast } = useToast();
  const [templates, setTemplates] = useState<EmailTemplateData[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>("booking");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [resetting, setResetting] = useState<boolean>(false);
  const [testEmail, setTestEmail] = useState<string>("vccottageooty@gmail.com");
  const [sendingTest, setSendingTestEmail] = useState<boolean>(false);
  const [runningCron, setRunningCron] = useState<boolean>(false);
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [smtpStatus, setSmtpStatus] = useState<EmailHealthStatus | null>(null);

  const [draft, setDraft] = useState<Partial<EmailTemplateData>>({});

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const [tplRes, statusRes] = await Promise.all([
        fetch("/api/admin/email/templates", { headers: hostHeaders() }),
        fetch("/api/admin/email/status", { headers: hostHeaders() }),
      ]);
      if (tplRes.ok) {
        const data = await tplRes.json();
        const list: EmailTemplateData[] = data.templates || [];
        setTemplates(list);
        const current = list.find((t) => t.key === selectedKey) || list[0];
        if (current) setDraft(current);
      }
      if (statusRes.ok) {
        const st = await statusRes.json();
        setSmtpStatus(st);
      }
    } catch (err) {
      console.error("Failed to load email engine:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedKey]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  const handleSelectTemplate = (key: string) => {
    setSelectedKey(key);
    const found = templates.find((t) => t.key === key);
    if (found) setDraft(found);
  };

  const updatePreview = useCallback(async () => {
    if (!draft.key) return;
    try {
      const res = await fetch("/api/admin/email/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ template: draft }),
      });
      if (res.ok) {
        const data = await res.json();
        setPreviewHtml(data.html || "");
      }
    } catch (e) {
      console.error("Preview generation error:", e);
    }
  }, [draft]);

  useEffect(() => {
    if (activeTab === "preview") {
      updatePreview();
    }
  }, [activeTab, updatePreview]);

  const handleSave = async () => {
    if (!draft.key || !draft.subject || !draft.bodyText) {
      toast({
        title: "Validation error",
        description: "Subject and Body text are required.",
        variant: "destructive",
      });
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/admin/email/templates", {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify(draft),
      });
      if (res.ok) {
        toast({
          title: "Template updated",
          description: `Saved changes for "${draft.name || draft.key}".`,
        });
        await loadTemplates();
      } else {
        const data = await res.json().catch(() => ({}));
        toast({
          title: "Save failed",
          description: data.error || "Could not save template.",
          variant: "destructive",
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    if (!draft.key) return;
    setResetting(true);
    try {
      const res = await fetch(`/api/admin/email/templates/${draft.key}/reset`, {
        method: "POST",
        headers: hostHeaders(),
      });
      if (res.ok) {
        toast({ title: "Template reset to default" });
        await loadTemplates();
      } else {
        toast({ title: "Reset failed", variant: "destructive" });
      }
    } finally {
      setResetting(false);
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.key || !testEmail) return;
    setSendingTestEmail(true);
    try {
      const res = await fetch(`/api/admin/email/templates/${draft.key}/test`, {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify({ recipientEmail: testEmail, customTemplate: draft }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        toast({ title: "Test email sent", description: data.message });
      } else {
        toast({
          title: "Failed to send test",
          description: data.error || "Check SMTP credentials.",
          variant: "destructive",
        });
      }
    } finally {
      setSendingTestEmail(false);
    }
  };

  const handleRunCheckoutBatch = async () => {
    setRunningCron(true);
    try {
      const res = await fetch("/api/cron/checkout-reviews", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.ok) {
        toast({
          title: "Checkout Review Batch Complete",
          description: `Processed ${data.processed ?? 0} recent checkouts (${data.successful ?? 0} sent).`,
        });
      } else {
        toast({ title: "Batch failed", description: data.error, variant: "destructive" });
      }
    } finally {
      setRunningCron(false);
    }
  };

  const copyVariable = (tag: string) => {
    navigator.clipboard.writeText(tag);
    setCopiedTag(tag);
    toast({ title: `Copied ${tag}` });
    setTimeout(() => setCopiedTag(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Authentic SMTP Health & Automation Banner */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-xl",
                smtpStatus?.configured === false
                  ? "bg-amber-500/15 text-amber-500"
                  : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              )}
            >
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-foreground">
                Automated Email Engine
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {smtpStatus === null
                  ? "Checking SMTP transport..."
                  : smtpStatus.configured
                  ? `SMTP Configured (${smtpStatus.smtpHost || "SMTP"}) · Sender: ${smtpStatus.fromEmail}`
                  : "SMTP credentials (SMTP_HOST / SMTP_USER / SMTP_PASS) are not configured in environment."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {smtpStatus && (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                  smtpStatus.configured
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                )}
              >
                {smtpStatus.configured ? (
                  <>
                    <BadgeCheck className="h-3.5 w-3.5" /> SMTP Ready
                  </>
                ) : (
                  <>
                    <AlertTriangle className="h-3.5 w-3.5" /> SMTP Missing
                  </>
                )}
              </span>
            )}

            <button
              type="button"
              disabled={runningCron}
              onClick={handleRunCheckoutBatch}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gold/40 bg-gold/10 px-3 py-1.5 text-xs font-bold text-foreground hover:bg-gold/20 transition disabled:opacity-50"
            >
              {runningCron ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5 text-gold" />}
              Run Review Batch Now
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Template Selector List */}
          <div className="lg:col-span-4 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground px-1">
              Automated Templates ({templates.length})
            </h4>

            <div className="space-y-2">
              {templates.map((t) => {
                const isSelected = t.key === selectedKey;
                return (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => handleSelectTemplate(t.key)}
                    className={cn(
                      "w-full rounded-xl border p-3.5 text-left transition shadow-2xs group flex items-start justify-between gap-3",
                      isSelected
                        ? "border-ember bg-amber-500/10 ring-1 ring-ember"
                        : "border-border bg-card hover:bg-sand/40"
                    )}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        {TEMPLATE_ICONS[t.key] || <Mail className="h-4 w-4" />}
                        <span className="font-semibold text-xs text-foreground">{t.name}</span>
                        {t.isActive === false && (
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[9px] font-bold text-muted-foreground uppercase">
                            Paused
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                        {t.description}
                      </p>
                    </div>
                    <ArrowRight
                      className={cn(
                        "h-4 w-4 shrink-0 transition",
                        isSelected ? "text-ember translate-x-0.5" : "text-muted-foreground/40 group-hover:text-foreground"
                      )}
                    />
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border border-border bg-sand/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Placeholder Variables
                </span>
                <Code className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Click any tag to copy it into your template fields:
              </p>
              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1 nice-scroll">
                {VARIABLE_TAGS.map((v) => (
                  <button
                    key={v.tag}
                    type="button"
                    onClick={() => copyVariable(v.tag)}
                    title={v.desc}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-foreground hover:border-ember hover:text-ember transition"
                  >
                    {copiedTag === v.tag ? (
                      <Check className="h-2.5 w-2.5 text-emerald-600" />
                    ) : (
                      <Copy className="h-2.5 w-2.5 text-muted-foreground" />
                    )}
                    <span>{v.tag}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Editor & Live Preview */}
          <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-display text-lg font-semibold text-foreground">
                    {draft.name || draft.key}
                  </h4>
                  <span className="rounded-md bg-sand px-2 py-0.5 font-mono text-[10px] text-foreground">
                    {draft.key}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{draft.description}</p>
              </div>

              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                  <Switch
                    checked={draft.isActive !== false}
                    onCheckedChange={(checked) => setDraft({ ...draft, isActive: checked })}
                  />
                  <span>{draft.isActive !== false ? "Active" : "Paused"}</span>
                </label>

                <div className="flex items-center gap-1 rounded-lg border border-border bg-sand/60 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setActiveTab("edit")}
                    className={cn(
                      "flex items-center gap-1 rounded-md px-3 py-1 font-semibold transition",
                      activeTab === "edit" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
                    )}
                  >
                    <FileText className="h-3.5 w-3.5" /> Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab("preview");
                      updatePreview();
                    }}
                    className={cn(
                      "flex items-center gap-1 rounded-md px-3 py-1 font-semibold transition",
                      activeTab === "preview" ? "bg-background text-foreground shadow-xs" : "text-muted-foreground"
                    )}
                  >
                    <Eye className="h-3.5 w-3.5" /> Preview
                  </button>
                </div>
              </div>
            </div>

            {activeTab === "edit" && (
              <div className="space-y-4">
                <div>
                  <Label htmlFor="tpl-subject" className="text-xs font-semibold">
                    Email Subject Line <span className="text-ember">*</span>
                  </Label>
                  <Input
                    id="tpl-subject"
                    value={draft.subject || ""}
                    onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                    className="mt-1.5 text-xs font-mono"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="tpl-preheader" className="text-xs font-semibold">
                    Inbox Preheader Snippet
                  </Label>
                  <Input
                    id="tpl-preheader"
                    value={draft.preheader || ""}
                    onChange={(e) => setDraft({ ...draft, preheader: e.target.value })}
                    className="mt-1.5 text-xs"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="tpl-badge" className="text-xs font-semibold">
                      Top Greeting Pill
                    </Label>
                    <Input
                      id="tpl-badge"
                      value={draft.badgeText || ""}
                      onChange={(e) => setDraft({ ...draft, badgeText: e.target.value })}
                      className="mt-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <Label htmlFor="tpl-headline" className="text-xs font-semibold">
                      Greeting Salutation
                    </Label>
                    <Input
                      id="tpl-headline"
                      value={draft.headline || ""}
                      onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                      className="mt-1.5 text-xs"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="tpl-body" className="text-xs font-semibold">
                      Main Body Paragraphs <span className="text-ember">*</span>
                    </Label>
                    <span className="text-[10px] text-muted-foreground">Supports **bold** and line breaks</span>
                  </div>
                  <Textarea
                    id="tpl-body"
                    rows={6}
                    value={draft.bodyText || ""}
                    onChange={(e) => setDraft({ ...draft, bodyText: e.target.value })}
                    className="mt-1.5 text-xs leading-relaxed"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="tpl-notice" className="text-xs font-semibold">
                    Important Notice / Policy Box
                  </Label>
                  <Textarea
                    id="tpl-notice"
                    rows={2}
                    value={draft.noticeText || ""}
                    onChange={(e) => setDraft({ ...draft, noticeText: e.target.value })}
                    className="mt-1.5 text-xs"
                  />
                </div>

                <div>
                  <Label htmlFor="tpl-quote" className="text-xs font-semibold">
                    Cottage Signoff Quote
                  </Label>
                  <Input
                    id="tpl-quote"
                    value={draft.footerQuote || ""}
                    onChange={(e) => setDraft({ ...draft, footerQuote: e.target.value })}
                    className="mt-1.5 text-xs italic"
                  />
                </div>
              </div>
            )}

            {activeTab === "preview" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-sand/40 p-3 border border-border">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-foreground">
                      Subject: <span className="font-normal">{draft.subject}</span>
                    </p>
                    {draft.preheader && (
                      <p className="text-[11px] text-muted-foreground">Preheader: {draft.preheader}</p>
                    )}
                  </div>
                  <a
                    href={`/api/admin/email/preview?type=${draft.key}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold hover:bg-sand transition"
                  >
                    Open Tab <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <div className="overflow-hidden rounded-xl border border-border bg-[#0b110d] shadow-inner">
                  {previewHtml ? (
                    <iframe srcDoc={previewHtml} title="Email Preview" className="w-full h-[520px] border-none" />
                  ) : (
                    <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin mr-2" /> Rendering preview...
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={handleReset}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-muted-foreground hover:bg-sand hover:text-foreground transition disabled:opacity-50"
              >
                {resetting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
                Reset Default
              </button>

              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-5 py-2 text-xs font-bold text-white transition disabled:opacity-50 shadow-md"
              >
                {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                Save Template
              </button>
            </div>

            <div className="rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-4">
              <h5 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                Send a Live Test to Your Inbox
              </h5>
              <form onSubmit={handleSendTest} className="mt-2.5 flex flex-wrap gap-2">
                <Input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="recipient@gmail.com"
                  className="flex-1 min-w-[200px] h-9 text-xs"
                  required
                />
                <button
                  type="submit"
                  disabled={sendingTest}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition disabled:opacity-50"
                >
                  {sendingTest ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                  <span>Send Test</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
