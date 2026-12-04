"use client";
import type { ComponentProps, CSSProperties } from "react";
import { cn } from "./lib/cn";
import "./balance-meter.css";

export type BalanceMeterProps = Omit<ComponentProps<"div">, "children"> & {
  /** How far off centre: negative leans left, positive leans right. */
  value: number;
  /** The reading at either end of the scale. */
  max?: number;
  /** How far off centre still counts as balanced. */
  tolerance?: number;
  /** Names the meter for assistive technology. */
  label?: string;
  /** Writes a reading; defaults to degrees with a side, such as "6.4° right". */
  format?: (value: number) => string;
};

const degrees = (value: number) => `${Math.abs(value).toFixed(1)}° ${value > 0 ? "right" : "left"}`;

/**
 * A reading that should sit at the centre, such as a tilt, a balance or a drift. A bubble rides a hairline scale and
 * springs to the reading with one small overshoot. The tolerance is a shaded band around the centre mark; inside it the
 * band and the bubble take the success colour and the reading says "Level". The reading is written under the scale and
 * exposed as a meter, so the bubble is never the only carrier. Under reduced motion the bubble moves without easing.
 */
export function BalanceMeter({ value, max = 10, tolerance = 0.5, label = "Level", format = degrees, className, style, ...props }: BalanceMeterProps) {
  const clamped = Math.max(-max, Math.min(max, value));
  const level = Math.abs(value) <= tolerance;
  const text = level ? "Level" : format(value);
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0 - max}
      aria-valuemax={max}
      aria-valuenow={clamped}
      aria-valuetext={text}
      data-slot="balance-meter"
      data-level={level ? "" : undefined}
      className={cn("grid w-full gap-2", className)}
      style={{ "--bm-x": clamped / max, "--bm-band": Math.min(1, tolerance / max), ...style } as CSSProperties}
      {...props}
    >
      <span data-slot="bm-scale" aria-hidden="true">
        <i data-slot="bm-band" />
        {Array.from({ length: 11 }, (_, index) => (
          <i key={index} data-slot="bm-tick" data-centre={index === 5 ? "" : undefined} style={{ "--bm-t": index / 10 } as CSSProperties} />
        ))}
        <i data-slot="bm-bubble" />
      </span>
      <span data-slot="bm-read" aria-hidden="true">
        {text}
      </span>
    </div>
  );
}
