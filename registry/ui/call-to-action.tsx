import type { ReactNode } from "react";
import { cn } from "./lib/cn";
import "./shared/section-title.css";
import "./call-to-action.css";

/**
 * One last ask at the end of a page: a sentence, a reason, a button. On wide containers the words sit left and the
 * actions right, so the eye ends on the button; on narrow ones they stack. `tinted` sets it on a quiet neutral fill.
 */
export function CallToAction({
  title,
  description,
  actions,
  note,
  tone = "tinted",
  className,
}: {
  title: string;
  description?: string;
  actions: ReactNode;
  note?: ReactNode;
  tone?: "plain" | "tinted";
  className?: string;
}) {
  return (
    <section data-slot="cta" data-tone={tone} aria-label={title} className={cn("@container mx-auto w-full max-w-6xl px-4 py-12 sm:px-6", className)}>
      <div className="grid gap-7 rounded-overlay border border-border bg-background p-7 shadow-resting @3xl:grid-cols-[minmax(0,1fr)_auto] @3xl:items-end @3xl:gap-12 @3xl:p-12">
        <div className="grid gap-3">
          <h2 data-slot="section-title" className="max-w-[22ch]">{title}</h2>
          {description && <p className="max-w-[48ch] text-pretty text-muted-foreground">{description}</p>}
        </div>
        <div className="grid gap-3 @3xl:justify-items-end">
          <div className="flex flex-wrap items-center gap-3">{actions}</div>
          {note && <p className="text-xs text-muted-foreground">{note}</p>}
        </div>
      </div>
    </section>
  );
}
