import { EPASS_INFO } from "@/lib/cottage";
import { cn } from "@/lib/utils";
import { ChevronDown, ExternalLink, Info, ShieldAlert } from "lucide-react";

type EPassNoticeProps = {
  id?: string;
  variant?: "inline" | "card";
  className?: string;
  defaultOpen?: boolean;
};

/**
 * Reusable Nilgiris E-Pass advisory driven by `EPASS_INFO` in `@/lib/cottage`.
 * Set `EPASS_INFO.enabled = false` to hide every notice site-wide.
 */
export default function EPassNotice({
  id,
  variant = "card",
  className,
  defaultOpen = false,
}: EPassNoticeProps) {
  if (!EPASS_INFO.enabled) return null;

  if (variant === "inline") {
    return (
      <div
        id={id}
        role="note"
        aria-label="Nilgiris e-pass requirement"
        className={cn(
          "rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-950 dark:text-amber-100",
          className
        )}
      >
        <div className="flex items-start gap-2">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-300" />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              {EPASS_INFO.headline}
            </p>
            <p className="text-amber-900/90 dark:text-amber-100/90">
              {EPASS_INFO.shortNote}{" "}
              <a
                href={EPASS_INFO.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-semibold underline underline-offset-2 hover:text-amber-700 dark:hover:text-amber-300"
              >
                {EPASS_INFO.officialDomain}
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <aside
      id={id}
      aria-label="Nilgiris vehicle e-pass advisory"
      className={cn(
        "scroll-mt-24 rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-4 sm:p-5 text-bark dark:bg-amber-500/10",
        className
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-800 dark:text-amber-300">
            <ShieldAlert className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-sm sm:text-base font-semibold text-bark">
                {EPASS_INFO.headline}
              </h3>
              <span className="rounded-full border border-amber-600/30 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200">
                100% Free · Official Portal
              </span>
            </div>
            <p className="text-xs sm:text-sm leading-relaxed text-cocoa">
              {EPASS_INFO.summary}
            </p>
            <p className="text-xs leading-relaxed text-muted-foreground">
              <strong className="text-bark">Exempt:</strong> {EPASS_INFO.exemptions}
            </p>
          </div>
        </div>

        <a
          href={EPASS_INFO.officialUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-full bg-amber-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-800 dark:bg-amber-500 dark:text-[#171106] dark:hover:bg-amber-400"
        >
          Apply at {EPASS_INFO.officialDomain}
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
        </a>
      </div>

      <details open={defaultOpen} className="group mt-3 border-t border-amber-500/25 pt-2.5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:underline [&::-webkit-details-marker]:hidden">
          <span>Checkpost, Kalhatti route &amp; Green Tax tips</span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <ul className="mt-2.5 space-y-1.5 pl-4 text-xs leading-relaxed text-cocoa list-disc">
          {EPASS_INFO.checkpostTips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
        <p className="mt-2 text-[11px] text-muted-foreground">
          Rules verified {EPASS_INFO.lastVerified}. Always check live slot availability on{" "}
          <a
            href={EPASS_INFO.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 text-pine"
          >
            {EPASS_INFO.officialDomain}
          </a>{" "}
          before departing.
        </p>
      </details>
    </aside>
  );
}
