"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Mail,
  Send,
  RotateCcw,
  Save,
  Eye,
  CheckCircle2,
  Copy,
  ExternalLink,
  Loader2,
  Sparkles,
  Info,
  Check,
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
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { EmailTemplateData } from "@/lib/emailTemplates";

const PASSCODE_KEY = "orm-admin-passcode";

function hostHeaders(): HeadersInit {
  return {
    "Content-Type": "application/json",
    "x-host-passcode":
      typeof window !== "undefined" ? sessionStorage.getItem(PASSCODE_KEY) ?? "" : "",
  };
}

const TEMPLATE_ICONS: Record<string, React.ReactNode> = {
  booking: <BookOpen className="h-4 w-4 text-ember" />,
  payment: <CreditCard className="h-4 w-4 text-emerald-500" />,
  cancellation: <Ban className="h-4 w-4 text-rose-500" />,
  checkout_review: <Star className="h-4 w-4 text-gold-deep" />,
  host_alert_booking: <BellRing className="h-4 w-4 text-amber-500" />,
  host_alert_inquiry: <Inbox className="h-4 w-4 text-cocoa" />,
};

const VARIABLE_TAGS = [
  { tag: "{{guestName}}", desc: "Guest full name" },
  { tag: "{{confirmationCode}}", desc: "Booking code (e.g. VC-8942-BENGAL)" },
  { tag: "{{stayType}}", desc: "Villa or Room label" },
  { tag: "{{checkIn}}", desc: "Check-in date" },
  { tag: "{{checkOut}}", desc: "Check-out date" },
  { tag: "{{nights}}", desc: "Number of nights" },
  { tag: "{{guests}}", desc: "Number of guests" },
  { tag: "{{totalAmount}}", desc: "Total price (₹)" },
  { tag: "{{amountPaid}}", desc: "Amount paid online (₹)" },
  { tag: "{{amountDue}}", desc: "Balance due at check-in (₹)" },
  { tag: "{{upiRef}}", desc: "UPI UTR reference number" },
  { tag: "{{cancellationReason}}", desc: "Reason for cancellation" },
  { tag: "{{message}}", desc: "Guest inquiry message" },
  { tag: "{{guestPhone}}", desc: "Guest phone number" },
  { tag: "{{guestEmail}}", desc: "Guest email address" },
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
  const [previewHtml, setPreviewHtml] = useState<string>("");
  const [activeTab, setActiveTab] = useState<"edit" | "preview">("edit");
  const [copiedTag, setCopiedTag] = useState<string | null>(null);

  // Draft editing state for currently selected template
  const [draft, setDraft] = useState<Partial<EmailTemplateData>>({});

  const loadTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/email/templates", {
        headers: hostHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        const list: EmailTemplateData[] = data.templates || [];
        setTemplates(list);
        const current = list.find((t) => t.key === selectedKey) || list[0];
        if (current) {
          setDraft(current);
        }
      }
    } catch (err) {
      console.error("Failed to load templates:", err);
    } finally {
      setLoading(false);
    }
  }, [selectedKey]);

  useEffect(() => {
    loadTemplates();
  }, [loadTemplates]);

  // When selected template changes, update draft
  const handleSelectTemplate = (key: string) => {
    setSelectedKey(key);
    const found = templates.find((t) => t.key === key);
    if (found) {
      setDraft(found);
    }
  };

  // Live preview generator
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

  // Save changes to Neon DB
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
          title: "Template updated! 💾",
          description: `Custom changes saved for "${draft.name || draft.key}". Automated emails will now use this template.`,
        });
        await loadTemplates();
      } else {
        const data = await res.json();
        toast({
          title: "Save failed",
          description: data.error || "Could not save template changes.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Network error",
        description: "Failed to connect to the server.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Reset template to default
  const handleReset = async () => {
    if (!draft.key) return;
    setResetting(true);
    try {
      const res = await fetch(`/api/admin/email/templates/${draft.key}/reset`, {
        method: "POST",
        headers: hostHeaders(),
      });

      if (res.ok) {
        toast({
          title: "Template reset",
          description: `"${draft.name}" has been restored to factory default text.`,
        });
        await loadTemplates();
      } else {
        toast({ title: "Failed to reset template", variant: "destructive" });
      }
    } catch {
      toast({ title: "Failed to reset template", variant: "destructive" });
    } finally {
      setResetting(false);
    }
  };

  // Send live test of this template
  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.key || !testEmail) return;

    setSendingTestEmail(true);
    try {
      const res = await fetch(`/api/admin/email/templates/${draft.key}/test`, {
        method: "POST",
        headers: hostHeaders(),
        body: JSON.stringify({
          recipientEmail: testEmail,
          customTemplate: draft,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        toast({
          title: "Test email dispatched! ✉️",
          description: data.message || `Sent test copy to ${testEmail}. Check your inbox.`,
        });
      } else {
        toast({
          title: "Failed to send test",
          description: data.error || "Please check your SMTP credentials in .env.",
          variant: "destructive",
        });
      }
    } catch {
      toast({
        title: "Network error",
        description: "Failed to connect to the email server.",
        variant: "destructive",
      });
    } finally {
      setSendingTestEmail(false);
    }
  };

  const copyVariable = (tag: string) => {
    navigator.clipboard.writeText(tag);
    setCopiedTag(tag);
    toast({ title: `Copied ${tag} to clipboard` });
    setTimeout(() => setCopiedTag(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-gold-deep">
              <Mail className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-display text-lg font-semibold text-bark">
                Email Templates Manager
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Customize subjects, greetings, instructions, and messages across all automated guest &amp; host emails.
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <BadgeCheck className="h-3.5 w-3.5" /> Database Synced
          </span>
        </div>
      </div>

      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Template Selector List */}
          <div className="lg:col-span-4 space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cocoa px-1">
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
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        {TEMPLATE_ICONS[t.key] || <Mail className="h-4 w-4" />}
                        <span className="font-semibold text-xs text-bark">{t.name}</span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                        {t.description}
                      </p>
                    </div>

                    <ArrowRight
                      className={cn(
                        "h-4 w-4 shrink-0 transition",
                        isSelected
                          ? "text-ember translate-x-0.5"
                          : "text-muted-foreground/40 group-hover:text-bark"
                      )}
                    />
                  </button>
                );
              })}
            </div>

            {/* Variable Tag Legend Box */}
            <div className="mt-4 rounded-xl border border-border bg-sand/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-cocoa">
                  Placeholder Variables
                </span>
                <Code className="h-3.5 w-3.5 text-muted-foreground" />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Click any tag to copy it. When emails are dispatched, placeholders are dynamically filled with live booking values:
              </p>

              <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto pr-1 nice-scroll">
                {VARIABLE_TAGS.map((v) => (
                  <button
                    key={v.tag}
                    type="button"
                    onClick={() => copyVariable(v.tag)}
                    title={v.desc}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-bark hover:border-ember hover:text-ember transition"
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

          {/* Right Column: Template Editor & Live Preview */}
          <div className="lg:col-span-8 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
            {/* Template Header & Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="font-display text-lg font-semibold text-bark">
                    {draft.name || draft.key}
                  </h4>
                  <span className="rounded-md bg-sand px-2 py-0.5 font-mono text-[10px] text-cocoa">
                    {draft.key}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">{draft.description}</p>
              </div>

              {/* Edit / Preview Toggle Buttons */}
              <div className="flex items-center gap-1 rounded-lg border border-border bg-sand/60 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setActiveTab("edit")}
                  className={cn(
                    "flex items-center gap-1 rounded-md px-3 py-1 font-semibold transition",
                    activeTab === "edit"
                      ? "bg-background text-bark shadow-xs"
                      : "text-muted-foreground hover:text-bark"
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
                    activeTab === "preview"
                      ? "bg-background text-bark shadow-xs"
                      : "text-muted-foreground hover:text-bark"
                  )}
                >
                  <Eye className="h-3.5 w-3.5" /> Live Preview
                </button>
              </div>
            </div>

            {/* TAB CONTENT: EDIT */}
            {activeTab === "edit" && (
              <div className="space-y-4">
                {/* Subject Line */}
                <div>
                  <Label htmlFor="tpl-subject" className="text-xs font-semibold text-bark">
                    Email Subject Line <span className="text-ember">*</span>
                  </Label>
                  <Input
                    id="tpl-subject"
                    value={draft.subject || ""}
                    onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                    placeholder="e.g. Booking Confirmation — VC Cottages ({{confirmationCode}})"
                    className="mt-1.5 text-xs font-mono"
                    required
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    This appears as the email subject in the recipient&apos;s inbox.
                  </p>
                </div>

                {/* Preheader Preview Text */}
                <div>
                  <Label htmlFor="tpl-preheader" className="text-xs font-semibold text-bark">
                    Inbox Preheader Snippet
                  </Label>
                  <Input
                    id="tpl-preheader"
                    value={draft.preheader || ""}
                    onChange={(e) => setDraft({ ...draft, preheader: e.target.value })}
                    placeholder="Brief 1-line preview visible in Gmail / Apple Mail message lists"
                    className="mt-1.5 text-xs"
                  />
                </div>

                {/* Greeting Pill & Salutation Row */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="tpl-badge" className="text-xs font-semibold text-bark">
                      Top Greeting Pill
                    </Label>
                    <Input
                      id="tpl-badge"
                      value={draft.badgeText || ""}
                      onChange={(e) => setDraft({ ...draft, badgeText: e.target.value })}
                      placeholder="e.g. Vanakkam &amp; Greetings from Coonoor"
                      className="mt-1.5 text-xs"
                    />
                  </div>

                  <div>
                    <Label htmlFor="tpl-headline" className="text-xs font-semibold text-bark">
                      Greeting Salutation
                    </Label>
                    <Input
                      id="tpl-headline"
                      value={draft.headline || ""}
                      onChange={(e) => setDraft({ ...draft, headline: e.target.value })}
                      placeholder="e.g. Dear {{guestName}},"
                      className="mt-1.5 text-xs"
                    />
                  </div>
                </div>

                {/* Body Message */}
                <div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="tpl-body" className="text-xs font-semibold text-bark">
                      Main Body Paragraphs <span className="text-ember">*</span>
                    </Label>
                    <span className="text-[10px] text-muted-foreground">
                      Supports <strong>**bold**</strong> and line breaks
                    </span>
                  </div>
                  <Textarea
                    id="tpl-body"
                    rows={6}
                    value={draft.bodyText || ""}
                    onChange={(e) => setDraft({ ...draft, bodyText: e.target.value })}
                    placeholder="Enter email content with placeholders like {{guestName}}, {{stayType}}..."
                    className="mt-1.5 text-xs leading-relaxed"
                    required
                  />
                </div>

                {/* Notice / Instructions Callout */}
                <div>
                  <Label htmlFor="tpl-notice" className="text-xs font-semibold text-bark">
                    Important Notice / Policy Box
                  </Label>
                  <Textarea
                    id="tpl-notice"
                    rows={2}
                    value={draft.noticeText || ""}
                    onChange={(e) => setDraft({ ...draft, noticeText: e.target.value })}
                    placeholder="e.g. UPI Verification / Check-in instructions / Cancellation policy notice"
                    className="mt-1.5 text-xs"
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Highlighted inside a warm gold notification box in the email body.
                  </p>
                </div>

                {/* Signoff Quote */}
                <div>
                  <Label htmlFor="tpl-quote" className="text-xs font-semibold text-bark">
                    Cottage Signoff Quote
                  </Label>
                  <Input
                    id="tpl-quote"
                    value={draft.footerQuote || ""}
                    onChange={(e) => setDraft({ ...draft, footerQuote: e.target.value })}
                    placeholder="“A homely stay, peaceful vibes, relaxed moments amidst tea gardens & mist.”"
                    className="mt-1.5 text-xs italic"
                  />
                </div>
              </div>
            )}

            {/* TAB CONTENT: LIVE PREVIEW */}
            {activeTab === "preview" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-xl bg-sand/40 p-3 border border-border">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-bark">
                      Subject: <span className="font-normal">{draft.subject}</span>
                    </p>
                    {draft.preheader && (
                      <p className="text-[11px] text-muted-foreground">
                        Preheader: {draft.preheader}
                      </p>
                    )}
                  </div>
                  <a
                    href={`/api/admin/email/preview?type=${draft.key}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-semibold text-bark hover:bg-sand transition"
                  >
                    Open in New Tab <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {/* Responsive iframe rendering the actual email */}
                <div className="overflow-hidden rounded-xl border border-border bg-[#0b110d] shadow-inner">
                  {previewHtml ? (
                    <iframe
                      srcDoc={previewHtml}
                      title="Email Preview"
                      className="w-full h-[520px] border-none"
                    />
                  ) : (
                    <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
                      <Loader2 className="h-5 w-5 animate-spin mr-2" /> Rendering luxury preview...
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Actions Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={handleReset}
                disabled={resetting}
                className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-cocoa hover:bg-sand transition disabled:opacity-50"
              >
                {resetting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                Reset to Default
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 px-5 py-2 text-xs font-bold text-white transition disabled:opacity-50 shadow-md cursor-pointer"
                >
                  {saving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save Changes to Database
                </button>
              </div>
            </div>

            {/* Test Email Dispatcher for this Template */}
            <div className="mt-6 rounded-xl border border-border bg-sand/30 dark:bg-sand/10 p-4">
              <h5 className="font-display text-xs font-bold uppercase tracking-wider text-foreground">
                Send a Live Test to Your Inbox
              </h5>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Dispatches this customized template with sample booking data directly through Gmail SMTP.
              </p>

              <form onSubmit={handleSendTest} className="mt-3 flex flex-wrap gap-2">
                <Input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="recipient@gmail.com"
                  className="flex-1 min-w-[200px] h-9 text-xs text-foreground"
                  required
                />
                <button
                  type="submit"
                  disabled={sendingTest}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 active:scale-95 px-4 py-2 text-xs font-bold text-white transition disabled:opacity-50 cursor-pointer"
                >
                  {sendingTest ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Dispatching...
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" /> Send Test
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

