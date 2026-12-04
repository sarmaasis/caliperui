"use client";

import { useEffect, useRef, type ComponentProps } from "react";
import { cn } from "./lib/cn";
import "./shake.css";

/**
 * Nudges what it wraps sideways once, the way a login box says "no": use it
 * on a field whose value was refused, or a code that did not match. It plays
 * each time `signal` changes (pass a counter you bump on each refusal). The
 * reason must still be written out; under reduced motion the nudge is a
 * brief dim instead.
 */
export function Shake({
  signal,
  className,
  children,
  ...props
}: ComponentProps<"div"> & {
  /** Bump it to shake again, e.g. the number of failed attempts. */
  signal: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const node = box.current;
    if (!node) return;
    node.removeAttribute("data-shaking");
    // Reading layout restarts the animation when the attribute comes back.
    void node.offsetWidth;
    node.setAttribute("data-shaking", "");
  }, [signal]);
  return (
    <div ref={box} data-slot="shake" className={cn(className)} onAnimationEnd={(event) => event.target === box.current && box.current?.removeAttribute("data-shaking")} {...props}>
      {children}
    </div>
  );
}
