"use client";
import type { ComponentProps } from "react";
import { cn } from "./lib/cn";
import "./status-signal.css";

export type SignalState = "ok" | "warn" | "fail" | "running" | "idle";

export type StatusSignalProps = Omit<ComponentProps<"div">, "children"> & {
  state: SignalState;
  /** The word beside the lamps. Defaults to a plain name for the state; pass "" to show the lamps only. */
  label?: string;
  orientation?: "horizontal" | "vertical";
};

const names: Record<SignalState, string> = { ok: "Healthy", warn: "Degraded", fail: "Down", running: "Running", idle: "Idle" };
const lamps = ["fail", "warn", "ok"] as const;

/**
 * Health in three lamps: down, degraded, healthy. Unlit lamps are hairline rings and the one that applies is filled,
 * so the position reads even before the colour does. "Running" breathes the middle lamp and "idle" fills none. A lamp
 * comes on quickly and goes out slowly. The state is always written beside the lamps, so colour never carries it
 * alone; under reduced motion the running lamp stays lit.
 */
export function StatusSignal({ state, label, orientation = "horizontal", className, ...props }: StatusSignalProps) {
  const text = label ?? names[state];
  const lit = state === "running" ? "warn" : state === "idle" ? null : state;
  return (
    <div
      role="status"
      aria-label={text ? undefined : names[state]}
      data-slot="status-signal"
      data-state={state}
      data-orientation={orientation}
      className={cn("inline-flex items-center gap-2", className)}
      {...props}
    >
      <span data-slot="ss-lamps" aria-hidden="true">
        {lamps.map((lamp) => (
          <i key={lamp} data-slot="ss-lamp" data-lamp={lamp} data-on={lamp === lit ? "" : undefined} />
        ))}
      </span>
      {text ? <span data-slot="ss-label">{text}</span> : null}
    </div>
  );
}
