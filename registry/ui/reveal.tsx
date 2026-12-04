"use client";
import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from "react";
import { cn } from "./lib/cn";
import "./reveal.css";

export type RevealProps = ComponentProps<"div"> & {
  /** A wipe from one edge, an iris from the middle, or blinds that open in stripes. */
  effect?: "wipe" | "iris" | "blinds";
  /** The edge a wipe starts from. Blinds open across it: left or right gives upright stripes, top or bottom lying ones. */
  from?: "bottom" | "top" | "left" | "right";
  /** Stripes for the blinds, 2 to 16. */
  slats?: number;
  /** Controlled state. Leave unset to uncover the content once it scrolls into view. */
  revealed?: boolean;
  /** Covers it again when it scrolls out of view, so the reveal plays each time. */
  repeat?: boolean;
  /** Extra wait before it plays, in ms, for staggering neighbours. */
  delay?: number;
};

/**
 * Uncovers an image or a section as it scrolls into view, or when told to. Every effect cuts the content itself, with
 * no coloured cover, and the content settles from a touch larger behind the edge. It never changes layout and the
 * content is always in the document, so assistive technology reads it from the start. Anything already on screen when
 * the page loads is left as it is, so nothing flashes away and back; under reduced motion everything simply shows.
 */
export function Reveal({ effect = "wipe", from = "bottom", slats = 8, revealed, repeat = false, delay = 0, className, style, children, ...props }: RevealProps) {
  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState<"idle" | "hidden" | "shown">("idle");
  const state = revealed === undefined ? seen : revealed ? "shown" : "hidden";

  useEffect(() => {
    const element = root.current;
    if (revealed !== undefined || !element || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let armed = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!armed) {
          armed = true;
          // Only arm what starts out of view; content already visible stays put.
          if (entry.isIntersecting) {
            if (!repeat) observer.disconnect();
            return;
          }
          setSeen("hidden");
          return;
        }
        if (entry.isIntersecting) {
          setSeen("shown");
          if (!repeat) observer.disconnect();
        } else if (repeat) setSeen("hidden");
      },
      { threshold: 0.2 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [revealed, repeat]);

  return (
    <div
      ref={root}
      data-slot="reveal"
      data-effect={effect}
      data-from={from}
      data-state={state}
      className={cn("relative overflow-hidden", className)}
      style={{ "--rv-n": Math.max(2, Math.min(16, Math.round(slats))), "--rv-delay": `${delay}ms`, ...style } as CSSProperties}
      {...props}
    >
      {/* The cut is on the inner layer: a box clipped to nothing never reports itself in view, so the observed root stays whole. */}
      <div data-slot="rv-inner">{children}</div>
    </div>
  );
}
