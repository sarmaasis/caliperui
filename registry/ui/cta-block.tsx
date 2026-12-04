import type { ReactNode } from "react";
import { AvatarGroup, type AvatarGroupMember } from "./avatar-group";
import { cn } from "./lib/cn";
import { BlockActions, BlockEyebrow, BlockRoot, BlockTitle, type BlockAction } from "./block-concept";
import "./cta-block.css";

/**
 * The closing call to action: the promise once more, one specific next step
 * and a reassurance line. `media` rises from the panel's bottom edge in a
 * product window (titled by `mediaTitle`), so the last thing on the page is
 * the product; without it the block centres. `tone="ink"` sets it on an ink
 * panel that inverts its actions; `tone="page"` leaves it on the page.
 * `quote` sets one customer's words beside the window and `people`
 * puts their faces beside the reassurance line.
 */
export function CtaBlock({
  eyebrow,
  title,
  reassurance,
  primary,
  secondary,
  action,
  media,
  mediaTitle,
  quote,
  people,
  peopleLabel = "Customers",
  tone = "ink",
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  /** e.g. "14 days free · no card". */
  reassurance?: string;
  primary?: BlockAction;
  secondary?: BlockAction;
  /** Custom content in place of the actions, e.g. an install command. */
  action?: ReactNode;
  /** A product glimpse under the words, cropped by the panel's bottom edge. */
  media?: ReactNode;
  /** The window's address line, e.g. "halden.app/close/october". */
  mediaTitle?: string;
  /** A customer's words, beside the product window (above it on narrow screens). */
  quote?: { text: string; name: string; role?: string; src?: string };
  /** Faces shown beside the reassurance line. */
  people?: readonly AvatarGroupMember[];
  /** Names the faces for assistive technology. */
  peopleLabel?: string;
  tone?: "ink" | "page";
  className?: string;
}) {
  const ink = tone === "ink";
  const split = Boolean(media);
  const actions = action ? (
    <div className="w-full max-w-[620px] text-left">{action}</div>
  ) : (
    <BlockActions primary={primary} secondary={secondary} className={split ? undefined : "justify-center"} block />
  );
  const text = reassurance && <p className={cn("text-sm", ink ? "opacity-75" : "text-[var(--k-muted)]")}>{reassurance}</p>;
  const note =
    people && people.length > 0 ? (
      <div data-slot="cta-people" className="flex flex-wrap items-center gap-3">
        <AvatarGroup members={people} label={peopleLabel} max={5} />
        {text}
      </div>
    ) : (
      text
    );
  return (
    <BlockRoot className={className}>
      <div
        data-slot={ink ? "cta-band" : "cta-page"}
        data-split={split || undefined}
        className={cn(
          "relative grid overflow-hidden",
          split ? "gap-[clamp(32px,5cqi,56px)]" : "justify-items-center gap-7 text-center",
          ink ? "rounded-[var(--k-radius-xl)] bg-[var(--k-ink)] px-[clamp(24px,5cqi,72px)] pt-[clamp(40px,7cqi,88px)] text-[var(--k-bg)]" : "pt-[clamp(40px,8cqi,104px)]",
          !split && (ink ? "pb-[clamp(40px,7cqi,88px)]" : "pb-[clamp(40px,8cqi,104px)]"),
        )}
      >
        {split ? (
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
            <div className="grid gap-4">
              {eyebrow && <BlockEyebrow className={cn(ink && "!text-current opacity-80")}>{eyebrow}</BlockEyebrow>}
              <BlockTitle className={cn("max-w-[16ch]", ink && "!text-current")}>{title}</BlockTitle>
            </div>
            <div className="grid justify-items-start gap-3">{actions}{note}</div>
          </div>
        ) : (
          <>
            {eyebrow && <BlockEyebrow className={cn(ink && "!text-current opacity-80")}>{eyebrow}</BlockEyebrow>}
            <BlockTitle className={cn("max-w-[16ch]", ink && "!text-current")}>{title}</BlockTitle>
            {actions}
            {note}
          </>
        )}
        {media && (
          <div data-slot="cta-stage" data-quote={quote ? "" : undefined}>
            {quote && (
              <figure data-slot="cta-quote">
                <blockquote>
                  <p>{quote.text}</p>
                </blockquote>
                <figcaption>
                  {quote.src && <img src={quote.src} alt="" loading="lazy" decoding="async" />}
                  <span>
                    <b>{quote.name}</b>
                    {quote.role && <span>{quote.role}</span>}
                  </span>
                </figcaption>
              </figure>
            )}
            <div data-slot="cta-media">
              <div data-slot="block-window">
                <div data-slot="block-window-bar" aria-hidden={mediaTitle ? undefined : true}>
                  {mediaTitle && <span data-slot="block-window-title">{mediaTitle}</span>}
                </div>
                <div data-slot="block-window-body">{media}</div>
              </div>
            </div>
          </div>
        )}
      </div>
    </BlockRoot>
  );
}
