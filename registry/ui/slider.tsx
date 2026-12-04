"use client";

import { useImperativeHandle, useLayoutEffect, useRef, type ComponentProps } from "react";
import "./slider.css";

export type SliderProps = Omit<ComponentProps<"input">, "type">;

/**
 * A native range input with an ink fill that tracks the value and a raised
 * thumb that grows slightly while dragged. A press on the track or an arrow
 * key glides the thumb and fill to the new value; a drag follows the pointer
 * exactly. Pair it with a number field when people need exact entry.
 */
export function Slider({ ref, onInput, onPointerDown, onKeyDown, ...props }: SliderProps) {
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current!, []);
  // Inputs since the pointer went down: the first is a jump to the press point, the rest are a drag.
  const moves = useRef(-1);

  function sync() {
    const element = input.current;
    if (!element) return;
    const min = Number(element.min || 0);
    const max = Number(element.max || 100);
    const ratio = Math.min(1, Math.max(0, max > min ? (Number(element.value) - min) / (max - min) : 0));
    // --slider-ratio is a registered number, so it can transition; the thumb is shifted by how far it still has to go.
    element.style.setProperty("--slider-ratio", String(ratio));
    element.style.setProperty("--slider-to", String(ratio));
    element.style.setProperty("--slider-track", `${element.clientWidth}px`);
    element.style.setProperty("--fill", `${ratio * 100}%`);
  }

  // Controlled values change without an input event; resync every render.
  useLayoutEffect(sync);

  const glide = (on: boolean) => {
    if (on) input.current?.setAttribute("data-glide", "");
    else input.current?.removeAttribute("data-glide");
  };

  return (
    <input
      data-slot="slider"
      {...props}
      ref={input}
      type="range"
      onPointerDown={(event) => {
        moves.current = 0;
        glide(true);
        onPointerDown?.(event);
      }}
      onKeyDown={(event) => {
        moves.current = -1;
        glide(true);
        onKeyDown?.(event);
      }}
      onInput={(event) => {
        if (moves.current >= 0 && ++moves.current > 1) glide(false);
        sync();
        onInput?.(event);
      }}
    />
  );
}
