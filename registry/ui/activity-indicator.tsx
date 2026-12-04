"use client";
import { useId, type ComponentProps, type CSSProperties } from "react";
import { cn } from "./lib/cn";
import "./activity-indicator.css";

export type ActivityIndicatorProps = Omit<ComponentProps<"div">, "children"> & {
  /** Says what is happening, e.g. "Exporting". Pass "" when a visible label sits beside it: the cradle then hides itself, the bar and ring keep their value. */
  label?: string;
  /** A trace along a bar, the same trace around a ring, or a desk cradle for waiting with no amount. */
  variant?: "bar" | "ring" | "cradle";
  /** Amount done, for the bar and the ring. Leave it out while the amount is unknown; the cradle never takes one. */
  value?: number;
  max?: number;
  /** Writes the percentage beside the bar or inside the ring. */
  showValue?: boolean;
  /** The ring's diameter and the cradle's scale. The bar always fills its container. */
  size?: "sm" | "md" | "lg";
  /** Holds the motion still, e.g. while the work is paused. */
  paused?: boolean;
};

const ringSize = { sm: 20, md: 32, lg: 48 } as const;
const cradleBalls = { sm: 3, md: 5, lg: 5 } as const;

/** A closed ring with `waves` gentle crests around radius r, centred on c. */
function ringPath(r: number, amplitude: number, waves: number, c: number) {
  const steps = waves * 16;
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const rr = r + amplitude * Math.sin(a * waves);
    d += `${i ? "L" : "M"}${(c + rr * Math.cos(a)).toFixed(2)} ${(c + rr * Math.sin(a)).toFixed(2)}`;
  }
  return `${d}Z`;
}

/**
 * One indicator for work in progress. The bar and the ring draw the done part as a thin travelling trace over a
 * hairline track; the trace lies flat when the work is finished, and without a value it runs as an indeterminate
 * sweep. The cradle is for waiting with no amount: the end balls swing in turn with pendulum timing. Every variant
 * is a named progress bar or status, and under reduced motion the trace is a plain line and the cradle holds still
 * with one ball raised.
 */
export function ActivityIndicator({
  label = "Loading",
  variant = "bar",
  value,
  max = 100,
  showValue = false,
  size = "md",
  paused,
  className,
  style,
  ...props
}: ActivityIndicatorProps) {
  const id = useId();
  const known = variant !== "cradle" && value !== undefined;
  const pct = known ? Math.min(100, Math.max(0, (value / max) * 100)) : 30;
  const done = known && pct >= 100;
  const text = `${Math.round(pct)}%`;
  const named = label ? { "aria-label": label } : { "aria-hidden": true as const };
  const common = {
    "data-slot": "activity-indicator",
    "data-variant": variant,
    "data-size": size,
    "data-indeterminate": variant !== "cradle" && !known ? "" : undefined,
    "data-done": done ? "" : undefined,
    "data-paused": paused ? "" : undefined,
  };

  if (variant === "cradle") {
    const count = cradleBalls[size];
    return (
      <div role={label ? "status" : undefined} {...named} {...common} className={cn("inline-grid", className)} style={style} {...props}>
        <span data-slot="ai-cradle" style={{ "--ai-n": count } as CSSProperties}>
          {Array.from({ length: count }, (_, index) => (
            <i key={index} data-slot="ai-ball" data-end={index === 0 ? "start" : index === count - 1 ? "end" : undefined} />
          ))}
        </span>
      </div>
    );
  }

  const a11y = {
    role: "progressbar",
    // An empty label still leaves the bar readable; name it with aria-labelledby when the words sit beside it.
    ...(label ? { "aria-label": label } : {}),
    "aria-valuemin": 0,
    "aria-valuemax": max,
    ...(known ? { "aria-valuenow": value, "aria-valuetext": text } : {}),
  } as const;

  if (variant === "ring") {
    const diameter = ringSize[size];
    const c = diameter / 2;
    const stroke = size === "sm" ? 2 : 2.5;
    const r = c - stroke - 1.5;
    // About one crest every 12px of circumference, shallower on smaller rings: a slow ripple, not a saw.
    const waves = Math.max(6, Math.round((2 * Math.PI * r) / 12));
    return (
      <div {...a11y} {...common} className={cn("relative inline-grid shrink-0 place-items-center", className)} style={{ width: diameter, height: diameter, ...style }} {...props}>
        <svg viewBox={`0 0 ${diameter} ${diameter}`} width={diameter} height={diameter} aria-hidden="true">
          <mask id={`${id}-arc`}>
            <circle data-slot="ai-arc" cx={c} cy={c} r={r} pathLength={100} fill="none" stroke="#fff" strokeWidth={stroke * 4} strokeDasharray={`${pct} 100`} />
          </mask>
          {/* The track starts and stops a little clear of the done part, so the two never touch. */}
          <circle data-slot="ai-track" cx={c} cy={c} r={r} fill="none" strokeWidth={1.5} pathLength={100} strokeDasharray={known ? `0 ${pct + 5} ${Math.max(0, 90 - pct)} 100` : undefined} />
          <g mask={`url(#${id}-arc)`}>
            <path data-slot="ai-wave" d={ringPath(r, stroke * 0.38 * (diameter / 48), waves, c)} fill="none" strokeWidth={stroke} />
            <circle data-slot="ai-flat" cx={c} cy={c} r={r} fill="none" strokeWidth={stroke} />
          </g>
        </svg>
        {showValue && known && size === "lg" && <span data-slot="ai-value">{text}</span>}
      </div>
    );
  }

  return (
    <div {...a11y} {...common} className={cn("flex w-full min-w-0 items-center gap-3", className)} style={{ "--ai-pct": `${pct}%`, ...style } as CSSProperties} {...props}>
      <span data-slot="ai-bar" aria-hidden="true">
        <span data-slot="ai-fill">
          <span data-slot="ai-wave" />
          <span data-slot="ai-flat" />
        </span>
        <span data-slot="ai-rest" />
      </span>
      {showValue && known && <span data-slot="ai-value">{text}</span>}
    </div>
  );
}
