"use client";

import { useRef, useState } from "react";
import { Label } from "./label";
import { cn } from "./lib/cn";
import "./otp-input.css";

export function OtpInput({
  label = "One-time code",
  length = 6,
  value,
  defaultValue = "",
  onValueChange,
  status = "idle",
  message,
  disabled,
  name,
  className,
}: {
  label?: string;
  length?: number;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  status?: "idle" | "error" | "success";
  /** Replaces the status line, e.g. why a code was refused or “Checking the code…”. */
  message?: string;
  disabled?: boolean;
  name?: string;
  className?: string;
}) {
  const [local, setLocal] = useState(defaultValue);
  const [focused, setFocused] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const current = (value ?? local).slice(0, length);
  const digits = Array.from({ length }, (_, index) => current[index] ?? "");
  // The box the next digit goes into (the last when full).
  const active = Math.min(current.length, length - 1);

  function commit(next: string) {
    const clipped = next.replace(/\D/g, "").slice(0, length);
    if (value == null) setLocal(clipped);
    onValueChange?.(clipped);
  }
  // The code is entered in order: the caret always sits at the end, so a press anywhere types into the next empty box.
  function toEnd() {
    const input = field.current;
    if (input) input.setSelectionRange(input.value.length, input.value.length);
  }

  return (
    <div className={cn("grid gap-2", className)}>
      <Label>{label}</Label>
      {/* One real field under the row of boxes. Separate inputs per digit lose keystrokes on iOS Safari, which keeps
          the keyboard on the old box for a moment after focus moves, and break one-time-code autofill. */}
      <div data-slot="otp" data-invalid={status === "error" || undefined} data-success={status === "success" || undefined} className="relative grid w-fit max-w-full gap-2" style={{ gridTemplateColumns: `repeat(${length}, minmax(0, 2.75rem))` }}>
        <input
          ref={field}
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9]*"
          aria-label={label}
          disabled={disabled}
          value={current}
          maxLength={length}
          // 16px: iOS Safari zooms into any focused field under 16px. The text itself is invisible; the boxes draw it.
          className="absolute inset-0 z-30 h-full w-full cursor-text bg-transparent text-base text-transparent caret-transparent outline-none selection:bg-transparent"
          onChange={(event) => commit(event.currentTarget.value)}
          onFocus={() => {
            setFocused(true);
            toEnd();
          }}
          onBlur={() => setFocused(false)}
          onSelect={toEnd}
          onPointerUp={toEnd}
        />
        {digits.map((digit, index) => (
          <span
            key={index}
            aria-hidden="true"
            data-active={(focused && index === active) || undefined}
            className="grid h-11 min-w-0 place-items-center rounded-control bg-[var(--field)] shadow-[var(--shadow-field)] transition-shadow data-[active]:shadow-[var(--shadow-field-focus)]"
          >
            <span data-slot="otp-digit" key={digit || "empty"} className="text-sm font-medium text-foreground tabular-nums">
              {digit}
            </span>
          </span>
        ))}
      </div>
      {name ? <input type="hidden" name={name} value={current} /> : null}
      <p role="status" className={cn("min-h-5 text-xs", status === "error" ? "text-destructive" : "text-muted-foreground")}>
        {message ?? (status === "error" ? "That code was not accepted." : status === "success" ? "Code accepted." : `${current.length} of ${length} digits.`)}
      </p>
    </div>
  );
}
