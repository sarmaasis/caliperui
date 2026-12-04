"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { createContext, useContext, useEffect, useState, type ComponentProps } from "react";
import { cn } from "./lib/cn";
import { Button } from "./button";
import "./shared/dialog-overlay.css";
import "./dialog.css";

// Whether the dialog is open, for the overlay, which is ours rather than Radix's (see DialogContent).
const OpenContext = createContext(false);

/**
 * A modal dialog. Focus is trapped, the page behind is hidden from assistive technology, Escape and a press on the
 * overlay close it, and page scroll is locked with an inline overflow on <html>: Radix's own lock injects a
 * stylesheet and rewrites <body>, which re-styles and re-lays out the whole page on every open (~60ms).
 */
export function Dialog({ open, defaultOpen = false, onOpenChange, ...props }: ComponentProps<typeof DialogPrimitive.Root>) {
  const [own, setOwn] = useState(defaultOpen);
  const shown = open ?? own;
  useEffect(() => (shown && (props.modal ?? true) ? lockScroll() : undefined), [shown, props.modal]);
  return (
    <OpenContext.Provider value={shown}>
      <DialogPrimitive.Root
        open={shown}
        onOpenChange={(next) => {
          if (open === undefined) setOwn(next);
          onOpenChange?.(next);
        }}
        {...props}
      />
    </OpenContext.Provider>
  );
}

// Counted, so dialogs that close out of order never unlock the page under one still open.
let locks = 0;
let release: (() => void) | null = null;
// Whether a touch on this element can scroll something other than the page.
function canScroll(target: Element | null) {
  for (let el = target; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    const { overflowY } = getComputedStyle(el);
    if ((overflowY === "auto" || overflowY === "scroll") && el.scrollHeight > el.clientHeight) return true;
  }
  return false;
}

function lockScroll() {
  if (locks++ === 0) {
    const root = document.documentElement;
    const before = { overflow: root.style.overflow, gutter: root.style.scrollbarGutter };
    // The gutter stays reserved, so the page does not shift sideways when its scrollbar goes.
    if (root.scrollHeight > root.clientHeight) root.style.scrollbarGutter = "stable";
    root.style.overflow = "hidden";
    // iOS Safari still pans an overflow-hidden page under a finger, so a drag is cancelled unless it starts on
    // something that can scroll itself: the dialog's content, or a list opened from it.
    const hold = (event: TouchEvent) => {
      if (!canScroll(event.target as Element | null)) event.preventDefault();
    };
    document.addEventListener("touchmove", hold, { passive: false });
    release = () => {
      root.style.overflow = before.overflow;
      root.style.scrollbarGutter = before.gutter;
      document.removeEventListener("touchmove", hold);
    };
  }
  let done = false;
  return () => {
    if (done) return;
    done = true;
    if (--locks === 0) {
      release?.();
      release = null;
    }
  };
}
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export type DialogContentProps = ComponentProps<
  typeof DialogPrimitive.Content
> & {
  showCloseButton?: boolean;
};

export function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <Overlay />
      <DialogPrimitive.Content
        data-slot="dialog-content"
        className={cn(
          "fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 gap-5 overflow-y-auto overscroll-contain rounded-overlay border border-border bg-elevated p-5 text-foreground shadow-overlay outline-none sm:p-6",
          // Phones: the dialog becomes a sheet resting on the bottom edge.
          props["data-motion" as keyof typeof props] !== "sheet" &&
            "max-sm:top-auto max-sm:bottom-2 max-sm:left-2 max-sm:w-[calc(100%-1rem)] max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:max-h-[calc(100dvh-1.5rem)]",
          className,
        )}
        {...props}
      >
        {children}
        {showCloseButton && (
          <DialogPrimitive.Close asChild>
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-3.5 right-3.5 size-8 rounded-control max-sm:size-11"
              aria-label="Close dialog"
            >
              <X aria-hidden="true" />
            </Button>
          </DialogPrimitive.Close>
        )}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

/** The dimmed page behind the dialog. A press on it closes the dialog: it lies outside the content. Radix turns pointer
    events off on <body> while a dialog is open, so the overlay turns them back on. */
// Takes the ref and props the portal's Presence passes, so a closing overlay stays until its fade-out ends.
// touch-none: iOS Safari still pans an overflow-hidden page under a finger, so a drag on the overlay must not start one.
function Overlay({ className, ...props }: ComponentProps<"div">) {
  const open = useContext(OpenContext);
  return <div {...props} data-slot="dialog-overlay" data-state={open ? "open" : "closed"} aria-hidden="true" className={cn("pointer-events-auto fixed inset-0 z-50 touch-none bg-[var(--overlay)]", className)} />;
}

export function DialogHeader({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn("flex min-w-0 flex-col gap-2 pr-8", className)}
      {...props}
    />
  );
}

export function DialogFooter({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "sticky bottom-[-1.25rem] z-10 -mx-5 -mb-5 flex flex-col-reverse gap-2 border-t border-border bg-[var(--elevated-glass)] px-4 py-3.5 sm:bottom-[-1.5rem] sm:-mx-6 sm:-mb-6 sm:flex-row sm:justify-end",
        className,
      )}
      {...props}
    />
  );
}

export function DialogTitle({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn(
        "text-base leading-6 font-semibold tracking-tight break-words",
        className,
      )}
      {...props}
    />
  );
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn("text-sm leading-5 text-muted-foreground", className)}
      {...props}
    />
  );
}
